import assert from "node:assert/strict";
import test from "node:test";
import {
  applyFleetChange,
  availableBookingActions,
  seedFleet,
  type BookingReview,
  type FleetChange,
  type FleetOperationsState,
} from "../app/fleet/operations-data";

const initial = () =>
  seedFleet("dhaka", ["passenger", "delivery", "cargo", "moving"]);
function review(state: FleetOperationsState, id: string, entry: BookingReview) {
  return applyFleetChange(state, {
    type: "review",
    bookingId: id,
    entry,
    reviewed: true,
    expectedReviews:
      state.bookings.find((b) => b.id === id)?.reviews?.length ?? 0,
  });
}
function assign(
  state: FleetOperationsState,
  id: string,
  vehicleId: string,
  driverId: string,
) {
  return applyFleetChange(state, {
    type: "assign",
    bookingId: id,
    vehicleId,
    driverId,
  }).state!;
}
test("passenger pickup and handoff require separate reviews and a current assignment", () => {
  const start = initial();
  const pickup = {
    action: "ride_pickup",
    reference: "PREVIEW-BOARDING",
  } as const;
  const dropoff = {
    action: "ride_handoff",
    reference: "PREVIEW-DROPOFF",
  } as const;
  assert.equal(review(start, "DHK-B01", pickup).issue, "review");
  const planned = assign(start, "DHK-B01", "DHK-V01", "DHK-D01");
  assert.equal(review(planned, "DHK-B01", dropoff).issue, "review");
  const request: FleetChange = {
    type: "review",
    bookingId: "DHK-B01",
    entry: pickup,
    reviewed: false,
    expectedReviews: 0,
  };
  assert.equal(applyFleetChange(planned, request).issue, "evidence");
  const collected = applyFleetChange(planned, {
    ...request,
    reviewed: true,
  }).state!;
  assert.equal(
    collected.bookings.find((b) => b.id === "DHK-B01")?.phase,
    "in_service",
  );
  assert.equal(
    applyFleetChange(collected, { ...request, reviewed: true }).issue,
    "review",
  );
  const handoff = review(collected, "DHK-B01", dropoff).state!.bookings.find(
    (b) => b.id === "DHK-B01",
  )!;
  assert.equal(handoff.phase, "handover_review");
  assert.deepEqual(availableBookingActions(handoff), []);
});
test("branch delivery permits one documented receipt or return and cannot accept an offer", () => {
  const state = initial();
  for (const action of ["delivery_receipt", "delivery_return"] as const) {
    assert.equal(
      review(state, "DHK-B02", { action, reference: " " }).issue,
      "evidence",
    );
    assert.equal(
      review(state, "DHK-B05", { action, reference: "OFFER" }).issue,
      "review",
    );
    const updated = review(state, "DHK-B02", {
      action,
      reference: "BRANCH-RECEIPT",
    }).state!;
    assert.equal(
      updated.bookings.find((b) => b.id === "DHK-B02")?.phase,
      "handover_review",
    );
    assert.equal(
      review(updated, "DHK-B02", { action, reference: "DUPLICATE" }).issue,
      "review",
    );
  }
  const dispatcher = seedFleet("gazipur", ["delivery", "cargo"]);
  assert.equal(
    review(dispatcher, "GZP-B02", {
      action: "delivery_return",
      reference: "SAMPLE",
    }).issue,
    "delegation",
  );
});
test("cargo custody requires reconciled quantities, condition and an independent recipient receipt", () => {
  const state = assign(initial(), "DHK-B03", "DHK-V03", "DHK-D03");
  const manifest: BookingReview = {
    action: "cargo_manifest",
    reference: "LOAD-CHECK",
    cartonsOrCrates: 8,
    condition: "clear",
  };
  const handover: BookingReview = {
    action: "cargo_handover",
    reference: "CARGO-RECEIPT",
  };
  assert.equal(review(state, "DHK-B03", handover).issue, "review");
  const mismatch = review(state, "DHK-B03", {
    ...manifest,
    cartonsOrCrates: 7,
  }).state!;
  assert.equal(review(mismatch, "DHK-B03", handover).issue, "review");
  const damaged = review(mismatch, "DHK-B03", {
    ...manifest,
    condition: "exception",
  }).state!;
  assert.equal(review(damaged, "DHK-B03", handover).issue, "review");
  const resolved = review(damaged, "DHK-B03", manifest).state!;
  const atRecipient = review(
    resolved,
    "DHK-B03",
    handover,
  ).state!.bookings.find((b) => b.id === "DHK-B03")!;
  assert.equal(atRecipient.phase, "handover_review");
  assert.equal(atRecipient.reviews?.length, 4);
  assert.deepEqual(atRecipient.declared, { cartonsOrCrates: 8 });
});
test("a moving change request preserves the original inventory, quote scope and custody requirements", () => {
  const state = initial();
  const baseline = state.bookings.find((b) => b.id === "DHK-B04")!;
  const requested = review(state, baseline.id, {
    action: "moving_change",
    reference: "Request an extra cabinet",
  }).state!;
  const newJob = requested.bookings.find((b) => b.id === baseline.id)!;
  assert.deepEqual(newJob.declared, baseline.declared);
  assert.deepEqual(newJob.brief, baseline.brief);
  assert.deepEqual(newJob.milestone, baseline.milestone);
  assert.deepEqual(newJob.assignment, undefined);
  const planned = assign(requested, baseline.id, "DHK-V03", "DHK-D03");
  const inventory: BookingReview = {
    action: "moving_inventory",
    reference: "SURVEY-CHECK",
    cartonsOrCrates: 12,
    cabinets: 3,
    condition: "clear",
  };
  const discrepancy = review(planned, baseline.id, inventory).state!;
  const handover: BookingReview = {
    action: "moving_handover",
    reference: "RECIPIENT-REVIEW",
  };
  assert.equal(review(discrepancy, baseline.id, handover).issue, "review");
  const matched = review(discrepancy, baseline.id, {
    ...inventory,
    cabinets: 2,
  }).state!;
  assert.equal(
    review(matched, baseline.id, handover).state!.bookings.find(
      (b) => b.id === baseline.id,
    )?.phase,
    "handover_review",
  );
});
