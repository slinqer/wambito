import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { expectTarget } from "../../.storybook/story-utils.ts";
import { createApiClient } from "../api/client.ts";
import { ToastProvider } from "../ui/Toast.tsx";
import { AccountsScreen } from "./AccountsScreen.tsx";
import { ActivityScreen } from "./ActivityScreen.tsx";
import { AdminGate } from "./AdminGate.tsx";
import { AdminMessages } from "./AdminMessages.tsx";
import { AuditScreen } from "./AuditScreen.tsx";
import { HomeScreen } from "./HomeScreen.tsx";
import { ServerScreen } from "./ServerScreen.tsx";
import { TemplatesScreen } from "./TemplatesScreen.tsx";
import { AdminSessionContext, createAdminSession } from "./use-admin.ts";

/**
 * The admin panel (spec 2026-12-07 §6.7) against a fake API: the navigation around its sections
 * (summary, activity, accounts, templates, audit, server), each with its own loading, error and retry.
 */

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": status < 300 ? "application/json" : "application/problem+json" },
  });
const problem = (status: number, code: string) =>
  json(status, { type: "about:blank", title: code, status, code });

/** Twelve ISO weeks ending 2026-11-02, growing. */
const WEEKS = Array.from({ length: 12 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 10, 2) - (11 - i) * 7 * 86_400_000);
  return { weekStart: day.toISOString().slice(0, 10), withEmail: 2 + i, guests: 1 + (i % 4) };
});

/** Ninety days ending 2026-11-18, growing. */
const DAILY = Array.from({ length: 90 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 10, 18) - (89 - i) * 86_400_000).toISOString().slice(0, 10),
  count: 20 + i,
}));

const ACTIVITY = {
  dailyActive: DAILY,
  installsByPlatform: [
    { platform: "android", count: 210 },
    { platform: "ios", count: 90 },
    { platform: "web", count: 100 },
    { platform: "unknown", count: 12 },
  ],
  versions: [
    { platform: "android", appVersion: "1.4.0", users: 150 },
    { platform: "web", appVersion: "04565f80", users: 80 },
  ],
  locales: [
    { locale: "es", count: 300 },
    { locale: "en", count: 90 },
    { locale: "pt", count: 22 },
  ],
};

const METRICS = {
  ...ACTIVITY,
  total: 412,
  withEmail: 301,
  guests: 111,
  active30d: 187,
  suspended: 3,
  signups7d: 24,
  signupsPrev7d: 17,
  weekly: WEEKS,
};

const EMPTY_METRICS = {
  dailyActive: [],
  installsByPlatform: [],
  versions: [],
  locales: [],
  total: 0,
  withEmail: 0,
  guests: 0,
  active30d: 0,
  suspended: 0,
  signups7d: 0,
  signupsPrev7d: 0,
  weekly: WEEKS.map((w) => ({ ...w, withEmail: 0, guests: 0 })),
};

const entry = (n: number, over: Record<string, unknown> = {}) => ({
  id: `audit-${n}`,
  at: new Date(Date.UTC(2026, 10, 3, 18, 0) - n * 3_600_000).toISOString(),
  adminUserId: "admin-1",
  action: "sessions.revoke",
  targetUserId: "7a1c0000-0000-4000-8000-000000000001",
  emailHash: null,
  reason: `Reason number ${n}`,
  detail: null,
  ...over,
});

const FIRST_PAGE = {
  entries: [
    entry(1, { action: "account.suspend", reason: "Chargeback abuse" }),
    entry(2, { action: "email.change_requested", detail: { to: "x" } }),
    entry(3, { action: "admin.verified", targetUserId: null, reason: null }),
    ...Array.from({ length: 47 }, (_, i) => entry(i + 4)),
  ],
  next: "cursor-2",
};
const SECOND_PAGE = {
  entries: [entry(51, { action: "account.delete", reason: "Asked by email" })],
  next: null,
};

const SERVER = {
  address: "app.wambito.test",
  version: "1.14.0+abc1234",
  newUsersEncrypted: true,
  guestSignup: true,
  assistantsEncrypted: false,
  adminCount: 2,
  ipLimited: true,
};

const template = (n: number, over: Record<string, unknown> = {}) => ({
  id: `template-${n}`,
  package: "co.bancoejemplo.app",
  pattern: "Banco Ejemplo\nCompraste {amount} en {merchant} con tu tarjeta *{skip}, el {skip}.",
  kind: "expense",
  status: "active",
  uses: 1,
  createdAt: "2026-12-08T15:00:00.000Z",
  lastUsedAt: "2026-12-10T15:00:00.000Z",
  ...over,
});

const TEMPLATES = {
  templates: [
    template(1, { uses: 4 }),
    template(2, { kind: "income", pattern: "Recibiste {amount} de {person} en tu cuenta" }),
    template(3, { kind: "ignore", pattern: "Tu clave es {skip}. No la compartas." }),
    template(4, {
      package: "com.google.android.apps.walletnfcrel",
      pattern: "{merchant}\n{amount} con Visa {skip}",
      status: "pulled",
    }),
  ],
};

type Handler = (request: Request) => Response | Promise<Response>;

interface Spies {
  onRequest(line: string): void;
}

/** The panel as `routes/admin.tsx` mounts it, opened at `path`, on a fake API. */
function Stage({
  handlers,
  onRequest,
  path,
}: {
  handlers: Record<string, Handler>;
  onRequest: Spies["onRequest"];
  path: string;
}) {
  const [session] = useState(() => {
    const fetch = async (input: RequestInfo | URL) => {
      const request = input as Request;
      const url = new URL(request.url);
      const route = url.pathname.replace("/api", "");
      onRequest(`${request.method} ${route}${url.search}`);
      const handler = handlers[`${request.method} ${route}`];
      return handler ? handler(request) : problem(404, "not_found");
    };
    const client = createApiClient({
      fetch,
      baseUrl: "http://localhost/api",
      onUnauthorized: fn(),
    });
    return createAdminSession({
      client,
      authenticate: async () => Promise.reject(new Error("no")),
    });
  });
  useEffect(() => {
    void session.load();
  }, [session]);
  return (
    <MemoryRouter initialEntries={[path]}>
      <AdminMessages>
        <AdminSessionContext value={session}>
          <ToastProvider>
            <Routes>
              <Route path="/admin" element={<AdminGate />}>
                <Route index element={<HomeScreen />} />
                <Route path="activity" element={<ActivityScreen />} />
                <Route path="accounts" element={<AccountsScreen />} />
                <Route path="templates" element={<TemplatesScreen />} />
                <Route path="audit" element={<AuditScreen />} />
                <Route path="server" element={<ServerScreen />} />
                <Route path="users/:id" element={<Landed />} />
              </Route>
            </Routes>
          </ToastProvider>
        </AdminSessionContext>
      </AdminMessages>
    </MemoryRouter>
  );
}

function Landed() {
  return <p>Landed on {useLocation().pathname}</p>;
}

const happy = (): Record<string, Handler> => ({
  // Confirmed three minutes ago: the verification lasts fifteen.
  "GET /v1/admin/me": () =>
    json(200, { id: "admin-1", verifiedUntil: new Date(Date.now() + 12 * 60_000).toISOString() }),
  "GET /v1/me": () => json(200, { email: "admin@wambito.test" }),
  "GET /v1/admin/server": () => json(200, SERVER),
  "GET /v1/admin/metrics": () => json(200, METRICS),
  "GET /v1/admin/capture-templates": () => json(200, TEMPLATES),
  "GET /v1/admin/audit": (request) =>
    json(200, new URL(request.url).searchParams.has("before") ? SECOND_PAGE : FIRST_PAGE),
});

const PHONE = { viewport: { value: "phone", isRotated: false } };
const DESKTOP = { viewport: { value: "desktop", isRotated: false } };

const meta = {
  title: "Admin/Panel",
  args: { onRequest: fn() },
  parameters: {
    layout: "fullscreen",
    viewport: {
      options: {
        phone: { name: "Phone", styles: { width: "390px", height: "844px" }, type: "mobile" },
        desktop: { name: "Desktop", styles: { width: "1280px", height: "900px" }, type: "desktop" },
      },
    },
  },
  globals: PHONE,
} satisfies Meta<Spies>;

export default meta;
type Story = StoryObj<Spies>;

const render = (path: string, handlers: Record<string, Handler> = {}): Story["render"] =>
  function Render(args) {
    return <Stage path={path} handlers={{ ...happy(), ...handlers }} onRequest={args.onRequest} />;
  };

const requests = (args: Spies, line: string) =>
  (args.onRequest as ReturnType<typeof fn>).mock.calls.filter(([l]) => l === line);

/** A wide screen: the sidebar with its groups, the current section, and who is signed in. */
export const Summary: Story = {
  globals: DESKTOP,
  render: render("/admin"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("heading", { level: 1, name: "Resumen" });
    const nav = within(canvas.getByRole("navigation", { name: "Secciones del panel" }));
    await expect(nav.getAllByRole("link").map((l) => l.textContent)).toEqual([
      "Resumen",
      "Actividad",
      "Cuentas",
      "Plantillas",
      "Auditoría",
      "Servidor",
    ]);
    await expect(nav.getByRole("link", { name: "Resumen" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    for (const link of nav.getAllByRole("link")) await expectTarget(link);
    await expect(await nav.findByText("admin@wambito.test")).toBeVisible();
    await expect(nav.getByText("Passkey confirmada hace 3 min")).toBeVisible();
    await expect(await nav.findByText("app.wambito.test · v1.14.0+abc1234")).toBeVisible();

    const card = (name: string) => canvas.getByRole("group", { name });
    await waitFor(() => expect(within(card("Cuentas")).getByText("412")).toBeVisible());
    await expect(
      within(card("Cuentas")).getByText("301 con correo · 111 sin correo"),
    ).toBeVisible();
    await expect(within(card("Activas en 30 días")).getByText("187")).toBeVisible();
    await expect(within(card("Altas en 7 días")).getByText("24")).toBeVisible();
    await expect(
      within(card("Altas en 7 días")).getByText("Los 7 días anteriores: 17"),
    ).toBeVisible();
    await expect(within(card("Suspendidas")).getByText("3")).toBeVisible();
    await expect(
      within(card("Suspendidas")).getByRole("link", { name: "Ver cuentas" }),
    ).toHaveAttribute("href", "/admin/accounts");
    // The chart is drawn, and its figures are also a table for screen readers.
    await expect(canvas.getByRole("table", { name: "Altas por semana" })).toBeInTheDocument();
    // The last three actions only, in words; the rest is a section of its own.
    const list = within(canvas.getByRole("list", { name: "Últimas acciones" }));
    await expect(list.getAllByRole("listitem")).toHaveLength(3);
    await expect(list.getAllByRole("listitem")[0]).toHaveTextContent("Cuenta suspendida");
    await expect(canvas.queryByRole("button", { name: "Cargar más" })).toBeNull();
    // The activity blocks and the look-up moved out.
    await expect(canvas.queryByRole("heading", { name: "Versiones" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Buscar" })).toBeNull();
  },
};

/** A phone: the same six links in a top bar, nothing wider than the screen, by day in English. */
export const SummaryPhoneDayEnglish: Story = {
  globals: { ...PHONE, theme: "day", locale: "en" },
  render: render("/admin"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("heading", { level: 1, name: "Summary" });
    await waitFor(() => expect(canvas.getByRole("group", { name: "Accounts" })).toBeVisible());
    const nav = within(canvas.getByRole("navigation", { name: "Panel sections" }));
    await expect(nav.getAllByRole("link")).toHaveLength(6);
    for (const link of nav.getAllByRole("link")) {
      await expect(link).toBeVisible();
      await expectTarget(link);
    }
    const page = canvasElement.ownerDocument.documentElement;
    await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
  },
};

/** The header's button changes the whole panel between night and day, on a phone too. */
export const NightAndDay: Story = {
  render: render("/admin"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = within(await canvas.findByRole("navigation", { name: "Secciones del panel" }));
    const root = canvasElement.ownerDocument.documentElement;
    await expect(root).toHaveAttribute("data-theme", "night");
    const toDay = nav.getByRole("button", { name: "Cambiar a modo día" });
    await expectTarget(toDay);
    await userEvent.click(toDay);
    await waitFor(() => expect(root).toHaveAttribute("data-theme", "day"));
    await userEvent.click(nav.getByRole("button", { name: "Cambiar a modo noche" }));
    await waitFor(() => expect(root).toHaveAttribute("data-theme", "night"));
  },
};

/** The links change the section, and only the current one is marked. */
export const Navigation: Story = {
  globals: DESKTOP,
  render: render("/admin"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = within(await canvas.findByRole("navigation", { name: "Secciones del panel" }));
    for (const name of ["Actividad", "Cuentas", "Plantillas", "Auditoría", "Servidor", "Resumen"]) {
      await userEvent.click(nav.getByRole("link", { name }));
      await expect(await canvas.findByRole("heading", { level: 1, name })).toBeVisible();
      const current = nav.getAllByRole("link").filter((l) => l.hasAttribute("aria-current"));
      await expect(current.map((l) => l.textContent)).toEqual([name]);
    }
  },
};

/** No accounts yet: zeros everywhere and an audit list that says it is empty. */
export const SummaryEmpty: Story = {
  render: render("/admin", {
    "GET /v1/admin/metrics": () => json(200, EMPTY_METRICS),
    "GET /v1/admin/audit": () => json(200, { entries: [], next: null }),
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const accounts = await canvas.findByRole("group", { name: "Cuentas" });
    await expect(within(accounts).getByText("0")).toBeVisible();
    await expect(await canvas.findByText("Aún no hay acciones registradas.")).toBeVisible();
  },
};

/** While the numbers are on their way: it says so, no zeros that could be mistaken for data. */
export const SummaryLoading: Story = {
  render: render("/admin", {
    "GET /v1/admin/metrics": () => new Promise<Response>(() => {}),
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The audit does not wait for the numbers.
    await canvas.findByRole("list", { name: "Últimas acciones" });
    await expect(canvas.getByRole("status")).toHaveTextContent("Cargando…");
    await expect(canvas.queryByRole("group", { name: "Cuentas" })).toBeNull();
  },
};

/** The metrics call failed: the reason and a retry that asks again, beside a working audit. */
export const SummaryError: Story = {
  render: render("/admin", { "GET /v1/admin/metrics": () => problem(500, "internal") }),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("alert")).toBeVisible();
    await expect(await canvas.findByRole("list", { name: "Últimas acciones" })).toBeVisible();
    const retry = canvas.getByRole("button", { name: "Reintentar" });
    await expectTarget(retry);
    await userEvent.click(retry);
    await waitFor(() => expect(requests(args, "GET /v1/admin/metrics")).toHaveLength(2));
  },
};

/**
 * The activity blocks: daily actives, installs by platform, accounts by language and versions.
 */
export const Activity: Story = {
  globals: { ...DESKTOP, theme: "day", locale: "en" },
  render: render("/admin/activity"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("heading", { level: 1, name: "Activity" });
    const daily = await canvas.findByRole("table", { name: "Daily active people" });
    await expect(within(daily).getAllByRole("row")).toHaveLength(91);

    await expect(canvas.queryByRole("heading", { name: "Cohorts" })).toBeNull();

    const installs = canvas.getByRole("list", { name: "Installs by platform" });
    await expect(within(installs).getByText("Android")).toBeVisible();
    await expect(within(installs).getByText("210")).toBeVisible();
    await expect(within(installs).getByText("Unknown")).toBeVisible();

    const languages = canvas.getByRole("list", { name: "Accounts by language" });
    await expect(within(languages).getAllByRole("listitem")[0]).toHaveTextContent("Spanish300");
    await expect(within(languages).getAllByRole("listitem")[2]).toHaveTextContent("Portuguese22");

    const versions = canvas.getByRole("table", { name: "Versions" });
    await expect(within(versions).getByText("1.4.0")).toBeVisible();
    await expect(within(versions).getByText("04565f80")).toBeVisible();
  },
};

/** "Cargar más" asks for the page after the cursor and appends it; no cursor, no button. */
export const Audit: Story = {
  render: render("/admin/audit"),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const list = await canvas.findByRole("list", { name: "Registro de auditoría" });
    await expect(within(list).getAllByRole("listitem")).toHaveLength(50);
    await expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent("Chargeback abuse");
    await expect(canvas.queryByText("account.suspend")).toBeNull();
    const more = canvas.getByRole("button", { name: "Cargar más" });
    await expectTarget(more);
    await userEvent.click(more);
    await waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(51));
    await expect(canvas.queryByRole("button", { name: "Cargar más" })).toBeNull();
    await expect(args.onRequest).toHaveBeenCalledWith("GET /v1/admin/audit?before=cursor-2");
  },
};

/** The next page failed: the rows stay, it says so, and the button tries again. */
export const AuditMoreFails: Story = {
  render: render("/admin/audit", {
    "GET /v1/admin/audit": (request) =>
      new URL(request.url).searchParams.has("before")
        ? problem(500, "internal")
        : json(200, FIRST_PAGE),
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "Cargar más" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("No se pudo cargar más.");
    await expect(canvas.getAllByRole("listitem")).toHaveLength(50);
    await expect(canvas.getByRole("button", { name: "Cargar más" })).toBeEnabled();
  },
};

/** What the server has on, in words, and nothing secret. */
export const Server: Story = {
  globals: DESKTOP,
  render: render("/admin/server"),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const main = within(await canvas.findByRole("main"));
    const value = async (term: string) =>
      (await main.findByText(term)).nextElementSibling?.textContent;
    await expect(await value("Dirección")).toBe("app.wambito.test");
    await expect(await value("Versión")).toBe("1.14.0+abc1234");
    await expect(await value("Cuentas nuevas")).toBe("Cifradas de extremo a extremo");
    await expect(await value("Cuentas sin correo")).toBe("Permitidas");
    await expect(await value("Asistentes en cuentas cifradas")).toBe(
      "Apagado: falta configurar el MCP o su clave pública",
    );
    await expect(await value("Administradores")).toBe("2");
    await expect(await value("Acceso al panel")).toBe("Solo desde las IP permitidas");
  },
};

/** The server call failed: a retry, and the sidebar simply leaves its line out. */
export const ServerError: Story = {
  render: render("/admin/server", { "GET /v1/admin/server": () => problem(500, "internal") }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("alert")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Reintentar" })).toBeVisible();
  },
};

/** An email goes to the API as `email=` (trimmed); the account opens, still under Cuentas. */
export const LookupByEmail: Story = {
  render: render("/admin/accounts", { "GET /v1/admin/users": () => json(200, { id: "u-ana" }) }),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await canvas.findByRole("textbox", { name: "Correo o id de la cuenta" });
    await expect(
      within(await canvas.findByRole("group", { name: "Suspendidas" })).getByText("3"),
    ).toBeVisible();
    await userEvent.type(input, "  Ana@Example.test ");
    await userEvent.click(canvas.getByRole("button", { name: "Buscar" }));
    await expect(await canvas.findByText("Landed on /admin/users/u-ana")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Cuentas" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(args.onRequest).toHaveBeenCalledWith(
      "GET /v1/admin/users?email=Ana%40Example.test",
    );
  },
};

/** Without an @ the input is an account id. */
export const LookupById: Story = {
  render: render("/admin/accounts", { "GET /v1/admin/users": () => json(200, { id: "u-ana" }) }),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const input = await canvas.findByRole("textbox", { name: "Correo o id de la cuenta" });
    await userEvent.type(input, "u-ana{enter}");
    await expect(await canvas.findByText("Landed on /admin/users/u-ana")).toBeVisible();
    await expect(args.onRequest).toHaveBeenCalledWith("GET /v1/admin/users?id=u-ana");
  },
};

/** A miss stays on the section and says so beside the box. */
export const LookupMiss: Story = {
  render: render("/admin/accounts", {
    "GET /v1/admin/users": () => problem(404, "user_not_found"),
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = await canvas.findByRole("textbox", { name: "Correo o id de la cuenta" });
    await userEvent.type(input, "nobody@example.test{enter}");
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Ninguna cuenta con ese correo o id",
    );
    await expect(input).toHaveAttribute("aria-invalid", "true");
  },
};

/** The learned templates by app: drawn, with an example, filtered, and one pulled with a reason. */
export const Templates: Story = {
  render: render("/admin/templates", {
    "POST /v1/admin/capture-templates/template-1/pull": () => new Response(null, { status: 204 }),
  }),
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("region", { name: "co.bancoejemplo.app" });
    // A known app goes by its name, its package under it; both find it.
    const wallet = within(canvas.getByRole("region", { name: "Google Wallet" }));
    await expect(wallet.getByText("com.google.android.apps.walletnfcrel")).toBeVisible();
    await userEvent.type(canvas.getByRole("searchbox"), "google wallet");
    await expect(
      canvas.getAllByRole("region", { name: /Google Wallet|bancoejemplo/ }),
    ).toHaveLength(1);
    await userEvent.clear(canvas.getByRole("searchbox"));
    const bank = within(canvas.getByRole("region", { name: "co.bancoejemplo.app" }));
    // The ignored notice is not a payment: hidden until asked for.
    await expect(bank.getAllByRole("article")).toHaveLength(2);
    const card = within(bank.getAllByRole("article")[0] as HTMLElement);
    await expect(card.getByText("comercio")).toBeVisible();
    await userEvent.click(card.getByRole("switch", { name: "Ver con un ejemplo" }));
    await expect(card.getByText("Café Ejemplo")).toBeVisible();
    await expect(card.queryByText("comercio")).toBeNull();

    const page = canvasElement.ownerDocument.documentElement;
    await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);

    await userEvent.click(card.getByRole("button", { name: "Retirar" }));
    const sheet = within(await within(document.body).findByRole("dialog"));
    await userEvent.type(sheet.getByLabelText("Motivo"), "Lee la fecha como comercio");
    await userEvent.click(sheet.getByRole("button", { name: "Retirar" }));
    await waitFor(() =>
      expect(args.onRequest).toHaveBeenCalledWith(
        "POST /v1/admin/capture-templates/template-1/pull",
      ),
    );
    await waitFor(() => expect(card.getByRole("button", { name: "Volver a usar" })).toBeVisible());

    await userEvent.click(canvas.getByRole("tab", { name: "Ignoradas" }));
    await expect(canvas.getAllByRole("article")).toHaveLength(1);
    await userEvent.type(canvas.getByRole("searchbox"), "nada así");
    await expect(canvas.getByText("Ninguna plantilla con estos filtros.")).toBeVisible();
  },
};

/** By day, in English, on a wide screen: the same section, nothing learned yet. */
export const TemplatesEmptyDayEnglish: Story = {
  globals: { ...DESKTOP, theme: "day", locale: "en" },
  render: render("/admin/templates", {
    "GET /v1/admin/capture-templates": () => json(200, { templates: [] }),
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText(/No templates yet/)).toBeVisible();
  },
};

/** By day: the coloured slots keep their contrast. */
export const TemplatesDay: Story = {
  globals: { ...PHONE, theme: "day" },
  render: render("/admin/templates"),
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findAllByText("monto")).not.toHaveLength(0);
  },
};
