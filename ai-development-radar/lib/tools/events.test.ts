import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classifyPlanChange, classifyPlanSetChanges, type PlanFact } from "@/lib/tools/events";

function plan(overrides: Partial<PlanFact> & Pick<PlanFact, "plan_slug" | "plan_name">): PlanFact {
  return {
    price: null,
    is_free: false,
    is_trial: false,
    is_custom_pricing: false,
    is_enterprise: false,
    trial_days: null,
    free_limit_value: null,
    ...overrides,
  };
}

describe("event classification", () => {
  it("emits price increase/decrease with percent when both numbers exist", () => {
    const [up] = classifyPlanChange(
      plan({ plan_slug: "pro", plan_name: "Pro", price: 20 }),
      plan({ plan_slug: "pro", plan_name: "Pro", price: 25 }),
    );
    assert.equal(up.event_type, "PRICE_INCREASE");
    assert.equal(up.percentage_change, 25);
  });

  it("classifies new and removed free plans", () => {
    const events = classifyPlanSetChanges(
      [plan({ plan_slug: "free", plan_name: "Free", price: 0, is_free: true, free_limit_value: 5 })],
      [plan({ plan_slug: "pro", plan_name: "Pro", price: 20 })],
    );
    const types = events.map((event) => event.event_type).sort();
    assert.deepEqual(types, ["FREE_PLAN_REMOVED", "NEW_PAID_PLAN"]);
  });

  it("emits PLAN_RENAMED when the plan name changes on the same slug", () => {
    const events = classifyPlanChange(
      plan({ plan_slug: "pro", plan_name: "Pro", price: 20 }),
      plan({ plan_slug: "pro", plan_name: "Pro Plus", price: 20 }),
    );
    assert.equal(events.length, 1);
    assert.equal(events[0].event_type, "PLAN_RENAMED");
    assert.equal(events[0].previous_value, "Pro");
    assert.equal(events[0].new_value, "Pro Plus");
    assert.equal(events[0].percentage_change, null);
  });

  it("emits FREE_TRIAL_ADDED when is_trial becomes true", () => {
    const [event] = classifyPlanChange(
      plan({ plan_slug: "pro", plan_name: "Pro", price: 20, is_trial: false }),
      plan({ plan_slug: "pro", plan_name: "Pro", price: 20, is_trial: true, trial_days: 14 }),
    );
    assert.equal(event.event_type, "FREE_TRIAL_ADDED");
    assert.equal(event.new_value, "14");
    assert.equal(event.percentage_change, null);
  });

  it("emits FREE_TRIAL_REMOVED when is_trial becomes false", () => {
    const [event] = classifyPlanChange(
      plan({ plan_slug: "pro", plan_name: "Pro", price: 20, is_trial: true, trial_days: 7 }),
      plan({ plan_slug: "pro", plan_name: "Pro", price: 20, is_trial: false }),
    );
    assert.equal(event.event_type, "FREE_TRIAL_REMOVED");
    assert.equal(event.previous_value, "7");
    assert.equal(event.percentage_change, null);
  });

  it("emits TRIAL_CHANGED with a deterministic percent when trial_days change", () => {
    const [event] = classifyPlanChange(
      plan({ plan_slug: "pro", plan_name: "Pro", price: 20, is_trial: true, trial_days: 7 }),
      plan({ plan_slug: "pro", plan_name: "Pro", price: 20, is_trial: true, trial_days: 14 }),
    );
    assert.equal(event.event_type, "TRIAL_CHANGED");
    assert.equal(event.percentage_change, 100);
  });

  it("does not invent a percentage when a trial change has no comparable previous number", () => {
    const [event] = classifyPlanChange(
      plan({ plan_slug: "pro", plan_name: "Pro", price: 20, is_trial: true, trial_days: null }),
      plan({ plan_slug: "pro", plan_name: "Pro", price: 20, is_trial: true, trial_days: 14 }),
    );
    assert.equal(event.event_type, "TRIAL_CHANGED");
    assert.equal(event.percentage_change, null);
    assert.equal(event.new_value, "14");
  });
});
