import { useTranslations } from "use-intl";
import { AuditList } from "./AuditList.tsx";
import { MetricCards } from "./MetricCards.tsx";
import { Loaded, Section, SectionLink } from "./Section.tsx";
import { SignupsChart } from "./SignupsChart.tsx";
import { TemplateCounts } from "./TemplatesScreen.tsx";
import { getAudit, getMetrics, getTemplates, useAdminData } from "./use-admin-data.ts";

/** `/admin`: the counts, the weekly sign-ups and the last three actions; the rest is a link away. */
export function HomeScreen() {
  const t = useTranslations("admin.home");
  return (
    <Section name="home">
      <Loaded from={useAdminData(getMetrics)} error={t("error")}>
        {(metrics) => (
          <>
            <MetricCards metrics={metrics} />
            <SignupsChart weekly={metrics.weekly} />
          </>
        )}
      </Loaded>
      <Loaded from={useAdminData(getTemplates)} error={t("templates.error")}>
        {({ templates }) => (
          <section aria-label={t("templates.title")} className="flex flex-col gap-(--space-2)">
            <div className="flex flex-wrap items-center justify-between gap-x-(--space-3)">
              <h2 className="m-0 font-display text-[20px] leading-tight font-bold text-ink">
                {t("templates.title")}
              </h2>
              <SectionLink to="/admin/templates">{t("templates.all")}</SectionLink>
            </div>
            <TemplateCounts templates={templates} />
          </section>
        )}
      </Loaded>
      <Loaded from={useAdminData(getAudit)} error={t("audit.error")}>
        {({ entries }) => (
          <AuditList
            title={t("audit.latest")}
            link={<SectionLink to="/admin/audit">{t("audit.all")}</SectionLink>}
            entries={entries.slice(0, 3)}
          />
        )}
      </Loaded>
    </Section>
  );
}
