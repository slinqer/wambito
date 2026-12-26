import { useTranslations } from "use-intl";
import { Loaded, Section } from "./Section.tsx";
import { getServer, useAdminData } from "./use-admin-data.ts";

/** `/admin/server`: what this server has turned on, read only and without any secret. */
export function ServerScreen() {
  const t = useTranslations("admin.server");
  return (
    <Section name="server">
      <Loaded from={useAdminData(getServer)} error={t("error")}>
        {(server) => (
          <dl className="lk-hero m-0 grid grid-cols-1 gap-(--space-4) min-[480px]:grid-cols-2">
            {[
              [t("address"), server.address],
              [t("version"), server.version ?? t("version_unknown")],
              [t("new_users"), t(server.newUsersEncrypted ? "encrypted" : "plain")],
              [t("guests"), t(server.guestSignup ? "allowed" : "not_allowed")],
              [t("assistants"), t(server.assistantsEncrypted ? "on" : "assistants_off")],
              [t("admins"), String(server.adminCount)],
              [t("access"), t(server.ipLimited ? "ip_limited" : "ip_any")],
            ].map(([label, value]) => (
              <div key={label} className="flex min-w-0 flex-col gap-0.5">
                <dt className="text-[13px] font-bold text-ink-muted">{label}</dt>
                <dd className="m-0 break-words text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </Loaded>
    </Section>
  );
}
