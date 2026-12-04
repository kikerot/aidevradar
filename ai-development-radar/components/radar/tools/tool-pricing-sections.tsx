"use client";

import {
  CategoryBadge,
  FreeLimitText,
  PricingBadges,
  VerificationBadge,
} from "@/components/radar/tools/badges";
import { useI18n } from "@/components/radar/language-provider";
import type { RadarCatalogItem, ToolPlanRow, ToolSourceRow } from "@/lib/radar/types";
import {
  formatBillingPeriod,
  formatToolDate,
  formatToolMoney,
  listingPricingLabels,
  sourceLooksFailed,
  sourceTypeMessageKey,
} from "@/lib/tools/display";
import type { PricingLabel } from "@/lib/tools/constants";

function PlanPrice({ plan }: { plan: ToolPlanRow }) {
  const { t, locale } = useI18n();
  if (plan.is_custom_pricing || plan.is_enterprise) {
    return <span className="text-on-surface-variant">{t("tools.customPricing")}</span>;
  }
  if (plan.is_free) return <span className="text-on-surface-variant">{t("tools.planFree")}</span>;
  if (plan.is_trial) {
    const days = plan.trial_days != null ? t("tools.trialDays", { n: plan.trial_days }) : t("tools.planTrial");
    return <span className="text-on-surface-variant">{days}</span>;
  }
  const money = formatToolMoney(plan.price, plan.currency, locale);
  if (!money) return <span className="text-on-surface-variant">{t("tools.unknownPricing")}</span>;
  const period = formatBillingPeriod(plan.billing_period, locale);
  return (
    <span className="font-mono text-on-surface">
      {money}
      {period ? ` ${period}` : ""}
    </span>
  );
}

export function ToolPricingSections({
  item,
  plans,
  sources,
}: {
  item: RadarCatalogItem;
  plans: ToolPlanRow[];
  sources: ToolSourceRow[];
}) {
  const { t, locale } = useI18n();
  const labels: PricingLabel[] = listingPricingLabels(item.pricing_labels);
  const lastCheckFailed = sources.some(sourceLooksFailed);
  const verifiedDate = formatToolDate(item.pricing_verified_at, locale);
  const hasFree = labels.some(
    (label) =>
      label === "FREE" ||
      label === "FREE_WITH_LIMITS" ||
      label === "FREE_TRIAL" ||
      label === "SELF_HOSTED_FREE",
  );
  const freePlans = plans.filter((plan) => plan.is_free || plan.is_trial);
  const activeSources = sources.filter((source) => source.active !== false);

  return (
    <div className="mt-10 space-y-10">
      <section>
        <h2 className="text-lg font-semibold text-on-surface">{t("tools.reallyFree")}</h2>
        <div className="mt-3 space-y-3 text-sm text-on-surface-variant">
          <PricingBadges labels={item.pricing_labels} />
          {hasFree ? (
            <p>
              {t("tools.tableFree")}: <FreeLimitText item={item} />
            </p>
          ) : (
            <p>{t("tools.paidOnly")}</p>
          )}
          {item.requires_payment_method ? <p>{t("tools.paymentMethod")}</p> : null}
          {item.byok || labels.includes("BYOK") ? <p>{t("tools.byokCaveat")}</p> : null}
          {item.self_hosted || labels.includes("SELF_HOSTED_FREE") ? <p>{t("tools.selfHostCaveat")}</p> : null}
          {item.free_limit_notes ? <p>{item.free_limit_notes}</p> : null}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-on-surface">{t("tools.plans")}</h2>
        {plans.length ? (
          <>
            <div className="mt-4 grid gap-3 md:hidden">
              {plans.map((plan) => (
                <article key={plan.id} className="rounded-2xl border border-outline-variant p-4">
                  <p className="font-medium text-on-surface">{plan.plan_name}</p>
                  <p className="mt-2">
                    <PlanPrice plan={plan} />
                  </p>
                  <p className="mt-2 text-sm text-on-surface-variant">
                    <FreeLimitText
                      item={{
                        ...plan,
                        pricing_labels: plan.is_free ? ["FREE"] : plan.is_trial ? ["FREE_TRIAL"] : [],
                      }}
                    />
                  </p>
                  {plan.source_url ? (
                    <a
                      href={plan.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block text-sm text-signal hover:underline"
                    >
                      {t("tools.officialSource")}
                    </a>
                  ) : null}
                </article>
              ))}
            </div>
            <div className="mt-4 hidden overflow-x-auto rounded-2xl border border-outline-variant md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-container-low text-[11px] uppercase tracking-wider text-on-surface-variant">
                  <tr>
                    <th className="px-4 py-3 font-medium">{t("table.name")}</th>
                    <th className="px-4 py-3 font-medium">{t("tools.tablePricing")}</th>
                    <th className="px-4 py-3 font-medium">{t("tools.tableFree")}</th>
                    <th className="px-4 py-3 font-medium">{t("tools.tableVerified")}</th>
                  </tr>
                </thead>
                <tbody>
                  {plans.map((plan) => (
                    <tr key={plan.id} className="border-t border-outline-variant/60">
                      <td className="px-4 py-3 text-on-surface">{plan.plan_name}</td>
                      <td className="px-4 py-3">
                        <PlanPrice plan={plan} />
                      </td>
                      <td className="px-4 py-3">
                        <FreeLimitText
                          item={{
                            ...plan,
                            pricing_labels: plan.is_free ? ["FREE"] : plan.is_trial ? ["FREE_TRIAL"] : [],
                          }}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <VerificationBadge verifiedAt={plan.last_verified_at ?? item.pricing_verified_at} lastCheckFailed={lastCheckFailed} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="mt-3 text-sm text-on-surface-variant">{t("tools.noPlans")}</p>
        )}
      </section>

      {hasFree || freePlans.length ? (
        <section>
          <h2 className="text-lg font-semibold text-on-surface">{t("tools.freeTier")}</h2>
          <div className="mt-3 space-y-2 text-sm text-on-surface-variant">
            <FreeLimitText item={item} />
            {freePlans.map((plan) => (
              <p key={plan.id}>
                {plan.plan_name}
                {plan.trial_days != null ? ` — ${t("tools.trialDays", { n: plan.trial_days })}` : ""}
              </p>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="text-lg font-semibold text-on-surface">{t("tools.verification")}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <VerificationBadge verifiedAt={item.pricing_verified_at} lastCheckFailed={lastCheckFailed} />
          {verifiedDate ? <span className="text-on-surface-variant">{t("tools.lastVerifiedOn", { date: verifiedDate })}</span> : null}
          <CategoryBadge category={item.category} />
        </div>
        {item.pricing_source_url ? (
          <a
            href={item.pricing_source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm text-signal hover:underline"
          >
            {t("tools.officialSource")}
          </a>
        ) : null}
      </section>

      {activeSources.length ? (
        <section>
          <h2 className="text-lg font-semibold text-on-surface">{t("tools.sources")}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {activeSources.map((source) => (
              <li key={source.id}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-signal hover:underline"
                >
                  {t(sourceTypeMessageKey(source.source_type))}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
