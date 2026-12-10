import test from "node:test";
import assert from "node:assert/strict";
import {
  cashMovement,
  companyEarned,
  economicResult,
  expenseCash,
  measures,
  settlementState,
  statementsFor,
  total,
} from "../app/fleet/review-data";

test("sample reports limit all statement sources to the selected company and category", () => {
  assert.deepEqual(
    statementsFor("dhaka", "delivery").map((s) => s.reference),
    ["DHK-H82"],
  );
  assert.deepEqual(statementsFor("gazipur", "passenger"), []);
  assert.ok(
    statementsFor("gazipur", "all").every((s) => s.workspace === "gazipur"),
  );
});

test("economic and cash views distinguish wages owed, reimbursement, direct tips and principal", () => {
  const [delivery] = statementsFor("dhaka", "delivery");
  assert.equal(companyEarned(delivery), 40_000);
  assert.equal(expenseCash(delivery), 0);
  assert.equal(measures.reimbursement.read(delivery), 6_000);
  assert.equal(economicResult(delivery), 14_000);
  assert.equal(cashMovement(delivery), 40_000);
  const [ride] = statementsFor("dhaka", "passenger");
  assert.equal(economicResult(ride), 52_500);
  assert.equal(cashMovement(ride), 49_500);
  assert.equal(settlementState(ride), "matched");
});

test("missing evidence propagates to the dependent total while actual zero stays visible", () => {
  const rows = statementsFor("dhaka", "all");
  assert.equal(total(rows, economicResult), null);
  assert.equal(total(rows, cashMovement), null);
  assert.equal(total([], companyEarned), null);
  assert.equal(
    total(statementsFor("dhaka", "delivery"), (r) => r.emptyKm),
    0,
  );
  assert.equal(
    settlementState(statementsFor("dhaka", "cargo")[0]),
    "unmatched",
  );
  assert.equal(
    settlementState(statementsFor("dhaka", "moving")[0]),
    "outstanding",
  );
  assert.equal(
    settlementState(statementsFor("gazipur", "cargo")[0]),
    "outstanding",
  );
});
