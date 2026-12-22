import type { ReactNode } from "react";
import { Link } from "react-router";
import { useTranslations } from "use-intl";
import { PressButton } from "../ui/PressButton.tsx";
import type { SectionKey } from "./sections.ts";
import type { AdminData } from "./use-admin-data.ts";

/** A section's page beside the navigation: its name, a line on what it is for, and its blocks. */
export function Section({ name, children }: { name: SectionKey; children: ReactNode }) {
  const t = useTranslations(`admin.sections.${name}`);
  return (
    <main className="mx-auto flex w-full max-w-[900px] flex-col gap-(--space-4) px-(--space-4) py-(--space-5) lg:px-(--space-6)">
      <div className="flex flex-col gap-(--space-1)">
        <h1 className="m-0 font-display text-[28px] leading-tight font-bold text-ink">
          {t("title")}
        </h1>
        <p className="m-0 text-[14px] font-bold text-ink-muted">{t("lead")}</p>
      </div>
      {children}
    </main>
  );
}

/** What a call answered: a line while it loads, `error` and a retry when it failed, or its data. */
export function Loaded<T>({
  from: { state, retry },
  error,
  children,
}: {
  from: { state: AdminData<T>; retry(): void };
  error: string;
  children: (data: T) => ReactNode;
}) {
  const t = useTranslations("admin.home");
  if (state.status === "ready") return children(state.data);
  if (state.status === "loading")
    return (
      <p role="status" className="m-0 text-ink-muted">
        {t("loading")}
      </p>
    );
  return (
    <div className="flex flex-col items-start gap-(--space-3)">
      <p role="alert" className="m-0 text-over">
        {error}
      </p>
      <PressButton variant="secondary" onClick={retry}>
        {t("retry")}
      </PressButton>
    </div>
  );
}

/** A link from a block to the section that has the rest of it. */
export function SectionLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-11 items-center text-[14px] font-bold text-ink underline focus-visible:outline-3 focus-visible:outline-focus focus-visible:outline-offset-2"
    >
      {children}
    </Link>
  );
}
