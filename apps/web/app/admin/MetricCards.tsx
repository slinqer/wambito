import { type ReactNode, useId } from "react";
import { useLocale, useTranslations } from "use-intl";
import type { components } from "../api/schema";
import { SectionLink } from "./Section.tsx";

export type AdminMetrics = components["schemas"]["AdminMetrics"];

/** One figure with its name and, under it, a note or a link. */
export function Card({
  label,
  value,
  note,
  link,
}: {
  label: string;
  value: string;
  note?: string;
  link?: ReactNode;
}) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="lk-hero flex flex-col gap-(--space-1)">
      <span id={id} className="lk-hero-label">
        {label}
      </span>
      <span className="font-display text-[34px] leading-none font-bold text-ink tabular-nums">
        {value}
      </span>
      {note && <span className="text-[13px] font-bold text-ink-muted">{note}</span>}
      {link}
    </div>
  );
}

/**
 * The user counts that lead the summary: accounts (with and without email), active in the last 30
 * days, the sign-ups of the last 7 days with the 7 before them, and the suspended ones.
 */
export function MetricCards({ metrics }: { metrics: AdminMetrics }) {
  const t = useTranslations("admin.home.cards");
  const number = new Intl.NumberFormat(useLocale());
  const n = (value: number) => number.format(value);
  return (
    <div className="grid grid-cols-2 gap-(--space-3) xl:grid-cols-4">
      <Card
        label={t("total")}
        value={n(metrics.total)}
        note={t("by_email", { withEmail: n(metrics.withEmail), guests: n(metrics.guests) })}
      />
      <Card label={t("active")} value={n(metrics.active30d)} />
      <Card
        label={t("signups")}
        value={n(metrics.signups7d)}
        note={t("previous", { count: n(metrics.signupsPrev7d) })}
      />
      <Card
        label={t("suspended")}
        value={n(metrics.suspended)}
        link={<SectionLink to="/admin/accounts">{t("see_accounts")}</SectionLink>}
      />
    </div>
  );
}
