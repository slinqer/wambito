import { type ReactNode, useId, useState } from "react";
import { useLocale, useTranslations } from "use-intl";
import type { components } from "../api/schema";
import { SettingSwitch } from "../features/settings/parts.tsx";
import { PressButton } from "../ui/PressButton.tsx";
import { SegmentedControl } from "../ui/SegmentedControl.tsx";
import { useToast } from "../ui/Toast.tsx";
import { ActionSheet } from "./ActionSheet.tsx";
import { Card } from "./MetricCards.tsx";
import { Loaded, Section } from "./Section.tsx";
import { useAdmin } from "./use-admin.ts";
import { getTemplates, useAdminData } from "./use-admin-data.ts";

export type CaptureTemplate = components["schemas"]["AdminCaptureTemplate"];

/** `/admin/templates` (spec 2026-12-07 §6.6): how Wambi reads each bank's notices, and "Retirar". */
export function TemplatesScreen() {
  const t = useTranslations("admin.templates");
  return (
    <Section name="templates">
      <Loaded from={useAdminData(getTemplates)} error={t("error")}>
        {({ templates }) => <Templates loaded={templates} />}
      </Loaded>
    </Section>
  );
}

/** The apps the panel can name; any other shows its package, which is what is stored: it never changes. */
const APP_NAMES: Record<string, string> = {
  "com.revolut.revolut": "Revolut",
  "com.google.android.apps.walletnfcrel": "Google Wallet",
  "wit.android.bcpBankingApp.activoBank": "ActivoBank",
  "pt.sibs.android.mbway": "MB WAY",
  "com.transferwise.android": "Wise",
  "com.davivienda.daviviendaapp": "Davivienda",
  "com.nequi.MobileApp": "Nequi",
};

type StatusFilter = "all" | CaptureTemplate["status"];
type KindFilter = "payments" | CaptureTemplate["kind"];

function Templates({ loaded }: { loaded: CaptureTemplate[] }) {
  const t = useTranslations("admin.templates");
  const { adminFetch, client } = useAdmin();
  const toast = useToast();
  const searchId = useId();
  const [status, setStatus] = useState<StatusFilter>("all");
  // Ignored notices are not payments: they are shown only when asked for.
  const [kind, setKind] = useState<KindFilter>("payments");
  const [query, setQuery] = useState("");
  // What was pulled or restored here, over what the list said when it loaded.
  const [changed, setChanged] = useState<Record<string, CaptureTemplate["status"]>>({});
  const [sheet, setSheet] = useState<{ template: CaptureTemplate; open: boolean } | null>(null);

  const templates = loaded.map((one) => ({ ...one, status: changed[one.id] ?? one.status }));
  const wanted = query.trim().toLowerCase();
  const byPackage = new Map<string, CaptureTemplate[]>();
  for (const one of templates) {
    const shown =
      (status === "all" || one.status === status) &&
      (kind === "payments" ? one.kind !== "ignore" : one.kind === kind) &&
      `${APP_NAMES[one.package] ?? ""}\n${one.package}\n${one.pattern}`
        .toLowerCase()
        .includes(wanted);
    if (shown) byPackage.set(one.package, [...(byPackage.get(one.package) ?? []), one]);
  }

  const target = sheet?.template;
  const verb = target?.status === "pulled" ? "restore" : "pull";
  const close = () => setSheet((s) => s && { ...s, open: false });

  return (
    <>
      <TemplateCounts templates={templates} />
      <div className="flex flex-col gap-(--space-3)">
        <label htmlFor={searchId} className="text-[13px] font-bold text-ink-muted">
          {t("search")}
        </label>
        <span className="lk-input min-h-11">
          <input
            id={searchId}
            type="search"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-9 min-w-0 flex-1 border-0 bg-transparent p-0 font-text text-[16px] text-ink outline-none"
          />
        </span>
        <SegmentedControl<StatusFilter>
          label={t("status_filter")}
          value={status}
          onChange={setStatus}
          options={(["all", "active", "pulled"] as const).map((value) => ({
            value,
            label: t(`statuses.${value}`),
          }))}
        />
        <SegmentedControl<KindFilter>
          label={t("kind_filter")}
          value={kind}
          onChange={setKind}
          options={(["payments", "expense", "income", "ignore"] as const).map((value) => ({
            value,
            label: t(`kinds.${value}`),
          }))}
        />
      </div>
      {byPackage.size === 0 && (
        <p className="m-0 text-ink-muted">{t(loaded.length === 0 ? "none" : "no_match")}</p>
      )}
      {[...byPackage].map(([packageName, ones]) => (
        <section
          key={packageName}
          aria-label={APP_NAMES[packageName] ?? packageName}
          className="flex flex-col gap-(--space-3)"
        >
          <div>
            <h2 className="m-0 font-text text-[16px] font-bold break-all text-ink">
              {APP_NAMES[packageName] ?? packageName}
            </h2>
            {APP_NAMES[packageName] && (
              <p className="m-0 text-[13px] break-all text-ink-muted">{packageName}</p>
            )}
          </div>
          {ones.map((one) => (
            <TemplateCard
              key={one.id}
              template={one}
              action={
                <PressButton
                  variant="secondary"
                  className={one.status === "active" ? "text-over" : ""}
                  onClick={() => setSheet({ template: one, open: true })}
                >
                  {t(one.status === "active" ? "pull.button" : "restore.button")}
                </PressButton>
              }
            />
          ))}
        </section>
      ))}
      {target && (
        <ActionSheet
          key={target.id + verb}
          open={sheet.open}
          onClose={close}
          title={t(`${verb}.title`)}
          lead={t(`${verb}.lead`)}
          submitLabel={t(`${verb}.button`)}
          send={(body) => {
            const request = { params: { path: { id: target.id } }, body };
            return adminFetch(() =>
              verb === "pull"
                ? client.POST("/v1/admin/capture-templates/{id}/pull", request)
                : client.POST("/v1/admin/capture-templates/{id}/restore", request),
            );
          }}
          onDone={() => {
            setChanged((c) => ({ ...c, [target.id]: verb === "pull" ? "pulled" : "active" }));
            toast.show({ message: t(`${verb}.done`) });
            close();
          }}
        />
      )}
    </>
  );
}

/** How many are in use, pulled, and for how many apps; ignored notices are not payments. */
export function TemplateCounts({ templates }: { templates: CaptureTemplate[] }) {
  const t = useTranslations("admin.templates.counts");
  const number = new Intl.NumberFormat(useLocale());
  const payments = templates.filter((one) => one.kind !== "ignore");
  const active = payments.filter((one) => one.status === "active");
  return (
    <div className="grid grid-cols-3 gap-(--space-3)">
      <Card label={t("active")} value={number.format(active.length)} />
      <Card label={t("pulled")} value={number.format(payments.length - active.length)} />
      <Card
        label={t("apps")}
        value={number.format(new Set(active.map((one) => one.package)).size)}
      />
    </div>
  );
}

function TemplateCard({ template, action }: { template: CaptureTemplate; action: ReactNode }) {
  const t = useTranslations("admin.templates");
  const locale = useLocale();
  const [example, setExample] = useState(false);
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  // The phone joins the notice's title and text with a line break.
  const [title = "", ...text] = template.pattern.split("\n");
  return (
    <article className="lk-hero flex min-w-0 flex-col gap-(--space-3)">
      <div className="flex flex-wrap items-center justify-between gap-(--space-2)">
        <span className="flex gap-(--space-2)">
          <span className="lk-pill text-ink">{t(`kind.${template.kind}`)}</span>
          <span className="lk-pill text-ink">{t(`status.${template.status}`)}</span>
        </span>
        {action}
      </div>
      <SettingSwitch label={t("example")} checked={example} onChange={setExample} />
      <div className="flex flex-col gap-(--space-1) rounded-lg bg-surface-sunken px-(--space-4) py-(--space-3)">
        <p className="m-0 text-[14px] font-bold break-words text-ink">
          <Drawn text={title} example={example} />
        </p>
        {text.length > 0 && (
          <p className="m-0 text-[14px] leading-relaxed break-words whitespace-pre-line text-ink">
            <Drawn text={text.join("\n")} example={example} />
          </p>
        )}
      </div>
      <p className="m-0 text-[13px] text-ink-muted">{t(example ? "invented" : "drawn")}</p>
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-[14px] font-bold text-ink">
          {t("details")}
        </summary>
        <pre className="m-0 rounded-lg bg-surface-sunken p-(--space-3) text-[13px] break-words whitespace-pre-wrap text-ink">
          {template.pattern}
        </pre>
        <p className="mt-(--space-2) mb-0 text-[13px] text-ink-muted">
          {t("history", {
            created: day.format(new Date(template.createdAt)),
            uses: template.uses,
            last: day.format(new Date(template.lastUsedAt)),
          })}
        </p>
      </details>
    </article>
  );
}

const SLOTS = {
  amount: { tint: "var(--tint-red)", example: ["$54.900"] },
  merchant: { tint: "var(--tint-sky)", example: ["Café Ejemplo"] },
  person: { tint: "var(--tint-pink)", example: ["Ana Ejemplo"] },
  skip: { tint: "var(--tint-gray)", example: ["4821", "08/12", "12:34"] },
};
type Slot = keyof typeof SLOTS;

/** A template's text with each slot as a coloured chip, or filled with an invented value. */
function Drawn({ text, example }: { text: string; example: boolean }) {
  const t = useTranslations("admin.templates.slots");
  const seen: Record<string, number> = {};
  let at = 0;
  return text.split(/(\{(?:amount|merchant|person|skip)\})/).map((part) => {
    const key = at;
    at += part.length;
    const slot = /^\{(\w+)\}$/.exec(part)?.[1] as Slot | undefined;
    if (!slot || !(slot in SLOTS)) return part;
    const { tint, example: values } = SLOTS[slot];
    const n = seen[slot] ?? 0;
    seen[slot] = n + 1;
    if (example) return <u key={key}>{values[n % values.length]}</u>;
    return (
      <span
        key={key}
        className="inline-block rounded-md px-1.5 text-[13px] font-bold text-ink"
        style={{ background: `color-mix(in srgb, ${tint} 28%, transparent)` }}
      >
        {t(slot)}
      </span>
    );
  });
}
