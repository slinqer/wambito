import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { useTranslations } from "use-intl";
import { Icon } from "../ui/Icon.tsx";
import { ThemeToggle } from "../ui/ThemeToggle.tsx";
import { SECTION_GROUPS, sectionOf } from "./sections.ts";
import { useAdmin } from "./use-admin.ts";
import { getMe, getServer, useAdminData } from "./use-admin-data.ts";

const MINUTE = 60_000;
/** How long a passkey confirmation lasts (the API's `ADMIN_VERIFY_MS`). */
const VERIFIED_FOR = 15 * MINUTE;

/** Whole minutes since the passkey was confirmed, counting up while the panel is open. */
function useMinutesSince(verifiedUntil: Date | undefined): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!verifiedUntil) return;
    const timer = setInterval(() => setNow(Date.now()), MINUTE / 2);
    return () => clearInterval(timer);
  }, [verifiedUntil]);
  if (!verifiedUntil) return null;
  return Math.max(0, Math.floor((now - (verifiedUntil.getTime() - VERIFIED_FOR)) / MINUTE));
}

/**
 * The panel's navigation (spec 2026-12-07 §6.7): a sidebar with the night/day button, the
 * sections in groups and, at its foot, who is signed in, how long ago the passkey was confirmed and
 * which server this is; on narrow screens a top bar with the same button and links and no foot. A
 * foot line whose call failed is left out: the sections say what went wrong.
 */
export function AdminNav() {
  const t = useTranslations("admin");
  const current = sectionOf(useLocation().pathname);
  const minutes = useMinutesSince(useAdmin().verifiedUntil);
  const me = useAdminData(getMe).state;
  const server = useAdminData(getServer).state;
  return (
    <nav
      aria-label={t("nav.label")}
      className="flex flex-none flex-col gap-(--space-2) border-stroke border-b-2 bg-surface-sunken p-(--space-3) lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:overflow-y-auto lg:border-r-2 lg:border-b-0 lg:p-(--space-4)"
    >
      <div className="flex items-center justify-between gap-(--space-2) px-(--space-2) lg:pb-(--space-2)">
        <div className="flex items-baseline gap-(--space-2) lg:flex-col lg:gap-(--space-1)">
          <span className="lk-logo">Wambito</span>
          <span className="text-[13px] font-bold text-ink-muted">{t("nav.panel")}</span>
        </div>
        <ThemeToggle />
      </div>
      <div className="grid grid-cols-3 min-[600px]:grid-cols-6 gap-(--space-1) lg:flex lg:flex-col">
        {SECTION_GROUPS.map(({ group, sections }) => (
          <div key={group} className="contents">
            <p className="m-0 hidden px-(--space-2) pt-(--space-3) text-[13px] font-bold text-ink-muted lg:block">
              {t(`nav.groups.${group}`)}
            </p>
            {sections.map((s) => (
              <Link
                key={s.key}
                to={s.to}
                aria-current={current === s.key ? "page" : undefined}
                className="lk-side-link flex-col justify-center gap-0.5 px-0! text-[12px]! lg:flex-row lg:justify-start lg:gap-(--space-2) lg:px-(--space-3)! lg:text-[14px]!"
              >
                <Icon name={s.icon} size={20} variant={current === s.key ? "filled" : "outline"} />
                {t(`sections.${s.key}.title`)}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-auto hidden flex-col gap-(--space-1) rounded-lg bg-surface-row p-(--space-3) text-[13px] font-bold text-ink-muted lg:flex">
        {me.status === "ready" && (
          <>
            <span>{t("nav.signed_in")}</span>
            <span className="break-all text-ink">{me.data.email}</span>
          </>
        )}
        {minutes !== null && <span>{t("nav.verified", { minutes })}</span>}
        {server.status === "ready" && (
          <span className="break-all">
            {server.data.version
              ? `${server.data.address} · v${server.data.version}`
              : server.data.address}
          </span>
        )}
      </div>
    </nav>
  );
}
