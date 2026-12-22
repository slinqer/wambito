import { useTranslations } from "use-intl";
import { ActivityBlocks } from "./ActivityBlocks.tsx";
import { Loaded, Section } from "./Section.tsx";
import { getMetrics, useAdminData } from "./use-admin-data.ts";

/** `/admin/activity`: daily actives, cohorts, installs, languages and versions. */
export function ActivityScreen() {
  const t = useTranslations("admin.home");
  return (
    <Section name="activity">
      <Loaded from={useAdminData(getMetrics)} error={t("error")}>
        {(metrics) => <ActivityBlocks metrics={metrics} />}
      </Loaded>
    </Section>
  );
}
