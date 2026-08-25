import type { ToolEventType } from "@/lib/tools/constants";
import { percentageChange } from "@/lib/tools/change";
import type { ExtractedPlan } from "@/lib/tools/extract";

export type PlanFact = Pick<
  ExtractedPlan,
  | "plan_slug"
  | "plan_name"
  | "price"
  | "is_free"
  | "is_trial"
  | "is_custom_pricing"
  | "is_enterprise"
  | "trial_days"
  | "free_limit_value"
>;

export type ToolEventDraft = {
  event_type: ToolEventType;
  title: string;
  previous_value: string | null;
  new_value: string | null;
  percentage_change: number | null;
  plan_slug: string | null;
};

function money(value: number | null): string | null {
  return value == null ? null : String(value);
}

export function classifyPlanChange(previous: PlanFact | null, next: PlanFact | null): ToolEventDraft[] {
  if (!previous && next) {
    if (next.is_free) {
      return [
        {
          event_type: "NEW_FREE_PLAN",
          title: `New free plan ${next.plan_name}`,
          previous_value: null,
          new_value: next.plan_name,
          percentage_change: null,
          plan_slug: next.plan_slug,
        },
      ];
    }
    return [
      {
        event_type: "NEW_PAID_PLAN",
        title: `New paid plan ${next.plan_name}`,
        previous_value: null,
        new_value: money(next.price),
        percentage_change: null,
        plan_slug: next.plan_slug,
      },
    ];
  }
  if (previous && !next) {
    return [
      {
        event_type: previous.is_free ? "FREE_PLAN_REMOVED" : "PLAN_REMOVED",
        title: `Removed plan ${previous.plan_name}`,
        previous_value: money(previous.price) ?? previous.plan_name,
        new_value: null,
        percentage_change: null,
        plan_slug: previous.plan_slug,
      },
    ];
  }
  if (!previous || !next) return [];

  const events: ToolEventDraft[] = [];
  const previousName = previous.plan_name.trim();
  const nextName = next.plan_name.trim();
  if (previousName && nextName && previousName !== nextName) {
    events.push({
      event_type: "PLAN_RENAMED",
      title: `Renamed plan ${previousName} to ${nextName}`,
      previous_value: previousName,
      new_value: nextName,
      percentage_change: null,
      plan_slug: next.plan_slug,
    });
  }
  const previousTrial = Boolean(previous.is_trial);
  const nextTrial = Boolean(next.is_trial);
  if (!previousTrial && nextTrial) {
    events.push({
      event_type: "FREE_TRIAL_ADDED",
      title: `Free trial added on ${next.plan_name}`,
      previous_value: null,
      new_value: next.trial_days == null ? next.plan_name : String(next.trial_days),
      percentage_change: null,
      plan_slug: next.plan_slug,
    });
  } else if (previousTrial && !nextTrial) {
    events.push({
      event_type: "FREE_TRIAL_REMOVED",
      title: `Free trial removed from ${next.plan_name}`,
      previous_value: previous.trial_days == null ? previous.plan_name : String(previous.trial_days),
      new_value: null,
      percentage_change: null,
      plan_slug: next.plan_slug,
    });
  } else if (previousTrial && nextTrial && previous.trial_days !== next.trial_days) {
    events.push({
      event_type: "TRIAL_CHANGED",
      title: `${next.plan_name} trial change`,
      previous_value: previous.trial_days == null ? null : String(previous.trial_days),
      new_value: next.trial_days == null ? null : String(next.trial_days),
      percentage_change: percentageChange(previous.trial_days, next.trial_days),
      plan_slug: next.plan_slug,
    });
  }
  if (previous.price != null && next.price != null && previous.price !== next.price) {
    const pct = percentageChange(previous.price, next.price);
    events.push({
      event_type: next.price > previous.price ? "PRICE_INCREASE" : "PRICE_DECREASE",
      title: `${next.plan_name} price ${next.price > previous.price ? "increase" : "decrease"}`,
      previous_value: money(previous.price),
      new_value: money(next.price),
      percentage_change: pct,
      plan_slug: next.plan_slug,
    });
  }
  if (
    previous.free_limit_value != null &&
    next.free_limit_value != null &&
    previous.free_limit_value !== next.free_limit_value
  ) {
    events.push({
      event_type:
        next.free_limit_value > previous.free_limit_value
          ? "FREE_LIMIT_INCREASE"
          : "FREE_LIMIT_DECREASE",
      title: `${next.plan_name} free-limit change`,
      previous_value: String(previous.free_limit_value),
      new_value: String(next.free_limit_value),
      percentage_change: percentageChange(previous.free_limit_value, next.free_limit_value),
      plan_slug: next.plan_slug,
    });
  }
  return events;
}

export function classifyPlanSetChanges(
  previous: PlanFact[],
  next: PlanFact[],
): ToolEventDraft[] {
  const prevBy = new Map(previous.map((plan) => [plan.plan_slug, plan]));
  const nextBy = new Map(next.map((plan) => [plan.plan_slug, plan]));
  const slugs = new Set([...prevBy.keys(), ...nextBy.keys()]);
  const events: ToolEventDraft[] = [];
  for (const slug of slugs) {
    events.push(...classifyPlanChange(prevBy.get(slug) ?? null, nextBy.get(slug) ?? null));
  }
  return events;
}
