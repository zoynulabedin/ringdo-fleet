import assert from "node:assert/strict";
import test from "node:test";
import {
  applyFleetChange,
  assignmentIssue,
  fleetMetrics,
  overlaps,
  seedFleet,
  type FleetCategory,
  type FleetOperationsState,
} from "../app/fleet/operations-data";

const categories: FleetCategory[] = [
  "passenger",
  "delivery",
  "cargo",
  "moving",
];
const dhaka = () => seedFleet("dhaka", categories);
const cargoAssignment = {
  type: "assign",
  bookingId: "DHK-B03",
  vehicleId: "DHK-V03",
  driverId: "DHK-D03",
} as const;
const serviceWindow = {
  id: "DHK-M11",
  resourceId: "DHK-V03",
  start: "2026-12-10T12:30",
  end: "2026-12-10T14:10",
  note: "Scheduled inspection",
};

test("workspace capabilities scope every operational fixture and observation", () => {
  const state = seedFleet("gazipur", categories);
  assert.deepEqual(state.categories, ["delivery", "cargo"]);
  assert.ok(
    state.bookings.every(
      (b) => b.id.startsWith("GZP-") && state.categories.includes(b.category),
    ),
  );
  assert.ok(
    state.vehicles.every((v) =>
      v.categories.every((c) => state.categories.includes(c)),
    ),
  );
  assert.ok(
    state.observations.every((o) =>
      state.bookings.some(
        (b) => b.id === o.bookingId && b.phase === "in_service",
      ),
    ),
  );
  assert.equal(applyFleetChange(state, cargoAssignment).issue, "scope");
  assert.equal(
    applyFleetChange(state, { type: "maintenance", entry: serviceWindow })
      .issue,
    "delegation",
  );
  assert.equal(fleetMetrics(state, "moving").vehicles, 0);
});

test("saving a plan allocates every required resource in one change", () => {
  const state = dhaka();
  const before = fleetMetrics(state, "cargo");
  const result = applyFleetChange(state, cargoAssignment);
  assert.ok(result.state);
  const assigned = result.state.bookings.find(
    (b) => b.id === cargoAssignment.bookingId,
  );
  assert.deepEqual(assigned?.assignment, {
    vehicleId: "DHK-V03",
    driverId: "DHK-D03",
    crewIds: ["DHK-C01"],
    equipmentIds: ["DHK-E01"],
  });
  assert.equal(
    fleetMetrics(result.state, "cargo").awaitingAssignment,
    before.awaitingAssignment - 1,
  );
  assert.equal(
    fleetMetrics(result.state, "cargo").assigned,
    before.assigned + 1,
  );
  assert.equal(applyFleetChange(result.state, cargoAssignment).issue, "phase");
  assert.equal(
    applyFleetChange(result.state, {
      type: "maintenance",
      entry: serviceWindow,
    }).issue,
    "conflict",
  );
  assert.equal(
    state.bookings.find((b) => b.id === cargoAssignment.bookingId)?.assignment,
    undefined,
  );
});

test("crew and exclusive equipment conflicts block a different exact pair", () => {
  const state = applyFleetChange(dhaka(), cargoAssignment).state!;
  const secondPair: FleetOperationsState = {
    ...state,
    shifts: [
      ...state.shifts,
      {
        ...state.shifts.find((w) => w.resourceId === "DHK-D03")!,
        id: "DHK-S06",
        resourceId: "DHK-D06",
      },
    ],
    vehicles: [
      ...state.vehicles,
      { ...state.vehicles.find((v) => v.id === "DHK-V03")!, id: "DHK-V06" },
    ],
    drivers: [
      ...state.drivers,
      {
        ...state.drivers.find((d) => d.id === "DHK-D03")!,
        id: "DHK-D06",
        vehicleIds: ["DHK-V06"],
      },
    ],
  };
  for (const keepCrew of [true, false]) {
    const isolated = {
      ...secondPair,
      bookings: secondPair.bookings.map((b) =>
        b.id === "DHK-B04"
          ? {
              ...b,
              crewIds: keepCrew ? b.crewIds : [],
              equipmentIds: keepCrew ? [] : b.equipmentIds,
            }
          : b,
      ),
    };
    assert.equal(
      assignmentIssue(isolated, "DHK-B04", "DHK-V06", "DHK-D06"),
      "conflict",
    );
  }
});

test("tasks respect acceptance, exact pairs, safety holds and eligibility", () => {
  const state = dhaka();
  assert.equal(
    assignmentIssue(state, "DHK-B05", "DHK-V02", "DHK-D02"),
    "phase",
  );
  assert.equal(assignmentIssue(state, "DHK-B03", "DHK-V05", "DHK-D03"), "hold");
  assert.equal(assignmentIssue(state, "DHK-B03", "DHK-V04", "DHK-D02"), "pair");
  assert.equal(assignmentIssue(state, "DHK-B03", "DHK-V03", "DHK-D04"), "pair");
  const withdrawn = {
    ...state,
    drivers: state.drivers.map((d) =>
      d.role === "crew" ? { ...d, consented: false } : d,
    ),
  };
  assert.equal(
    assignmentIssue(withdrawn, "DHK-B03", "DHK-V03", "DHK-D03"),
    "crew",
  );
  assert.equal(assignmentIssue(state, "DHK-B01", "DHK-V01", "DHK-D01"), null);
});

test("recorded seat and payload limits must cover the actual booking", () => {
  const state = dhaka();
  for (const [id, vehicleId, driverId, unit, value] of [
    ["DHK-B01", "DHK-V01", "DHK-D01", "seats", 5],
    ["DHK-B03", "DHK-V03", "DHK-D03", "kg", 3001],
    ["DHK-B04", "DHK-V03", "DHK-D03", "seats", 2],
  ] as const) {
    const modified = {
      ...state,
      bookings: state.bookings.map((b) =>
        b.id === id ? { ...b, requiredCapacity: { unit, value } } : b,
      ),
    };
    assert.equal(
      assignmentIssue(modified, id, vehicleId, driverId),
      "capacity",
    );
  }
});
test("driver, crew and equipment require category-specific availability for the full window", () => {
  const state = dhaka();
  for (const resourceId of ["DHK-D03", "DHK-C01"]) {
    const missingDuty = {
      ...state,
      shifts: state.shifts.map((w) =>
        w.resourceId === resourceId
          ? { ...w, consentedCategories: undefined }
          : w,
      ),
    };
    assert.equal(applyFleetChange(missingDuty, cargoAssignment).issue, "shift");
    const shortDuty = {
      ...state,
      shifts: state.shifts.map((w) =>
        w.resourceId === resourceId ? { ...w, end: "2026-12-10T12:59" } : w,
      ),
    };
    assert.equal(applyFleetChange(shortDuty, cargoAssignment).issue, "shift");
  }
  const outOfWindow = {
    ...state,
    equipment: state.equipment.map((item) => ({
      ...item,
      window: { ...item.window, start: "2026-12-10T11:01" },
    })),
  };
  assert.equal(
    applyFleetChange(outOfWindow, cargoAssignment).issue,
    "equipment",
  );
  assert.equal(
    applyFleetChange({ ...state, equipment: [] }, cargoAssignment).issue,
    "equipment",
  );
});

test("service and unavailability windows protect assignments and overnight boundaries", () => {
  const state = dhaka();
  for (const invalid of [
    "2026-02-30T09:00",
    "2026-12-10T25:00",
    "2026-12-10T15:00",
  ]) {
    assert.equal(
      applyFleetChange(state, {
        type: "maintenance",
        entry: { ...serviceWindow, start: invalid },
      }).issue,
      "window",
    );
  }
  assert.ok(
    !overlaps(
      { start: "2026-12-10T23:30", end: "2026-12-11T01:00" },
      { start: "2026-12-11T01:00", end: "2026-12-11T03:00" },
    ),
  );
  const service = applyFleetChange(state, {
    type: "maintenance",
    entry: serviceWindow,
  });
  assert.ok(service.state);
  assert.equal(
    applyFleetChange(service.state, cargoAssignment).issue,
    "conflict",
  );
  const unavailable = applyFleetChange(state, {
    type: "unavailability",
    entry: { ...serviceWindow, resourceId: "DHK-C01" },
  });
  assert.ok(unavailable.state);
  assert.equal(
    applyFleetChange(unavailable.state, cargoAssignment).issue,
    "conflict",
  );
  const overlap = applyFleetChange(state, {
    type: "maintenance",
    entry: {
      ...serviceWindow,
      resourceId: "DHK-V02",
      start: "2026-12-10T08:45",
    },
  });
  assert.equal(overlap.issue, "conflict");
  assert.equal(state.maintenance.length, 1);
});

test("overnight shift drafts remain separate from capacity and cannot overlap another shift draft", () => {
  const state = dhaka();
  const shift = {
    id: "DHK-S02",
    resourceId: "DHK-D03",
    start: "2026-12-10T22:00",
    end: "2026-12-11T06:00",
    note: "Overnight shift",
  };
  const proposed = applyFleetChange(state, { type: "shifts", entry: shift });
  assert.ok(proposed.state);
  assert.deepEqual(fleetMetrics(proposed.state), fleetMetrics(state));
  assert.equal(
    applyFleetChange(proposed.state, {
      type: "shifts",
      entry: { ...shift, id: "DHK-S03" },
    }).issue,
    "conflict",
  );
});

test("drafts cannot grant independent operating capabilities or release a new vehicle", () => {
  const state = dhaka();
  const draft = applyFleetChange(state, {
    type: "application",
    draft: { model: "owner-driver", requested: ["cargo"] },
  }).state!;
  assert.deepEqual(draft.categories, state.categories);
  const added = applyFleetChange(draft, {
    type: "register",
    category: "cargo",
    id: "DHK-V12",
    name: "Draft truck",
  }).state!;
  assert.equal(
    added.vehicles.find((v) => v.id === "DHK-V12")?.rightToUse,
    "review",
  );
  assert.equal(assignmentIssue(added, "DHK-B03", "DHK-V12", "DHK-D03"), "pair");
});
