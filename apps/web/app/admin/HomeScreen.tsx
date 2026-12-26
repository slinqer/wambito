import { useTranslations } from "use-intl";
import { AuditList } from "./AuditList.tsx";
import { MetricCards } from "./MetricCards.tsx";
import { Loaded, Section, SectionLink } from "./Section.tsx";
import { SignupsChart } from "./SignupsChart.tsx";
import { getAudit, getMetrics, useAdminData } from "./use-admin-data.ts";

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
