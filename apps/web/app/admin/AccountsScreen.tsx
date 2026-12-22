import { useLocale, useTranslations } from "use-intl";
import { LookupBox } from "./LookupBox.tsx";
import { Card } from "./MetricCards.tsx";
import { Loaded, Section } from "./Section.tsx";
import { getMetrics, useAdminData } from "./use-admin-data.ts";

/** `/admin/accounts`: the look-up, and how many accounts are suspended (the API lists none). */
export function AccountsScreen() {
  const t = useTranslations("admin.home");
  const number = new Intl.NumberFormat(useLocale());
  return (
    <Section name="accounts">
      <LookupBox />
      <Loaded from={useAdminData(getMetrics)} error={t("error")}>
        {({ suspended }) => (
          <Card
            label={t("cards.suspended")}
            value={number.format(suspended)}
            note={t("cards.suspended_note")}
          />
        )}
      </Loaded>
    </Section>
  );
}
