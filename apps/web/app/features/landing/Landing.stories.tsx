import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { expectEdge, expectFocusRing, expectTarget } from "../../../.storybook/story-utils.ts";
import { AgentDemo } from "./AgentDemo.tsx";
import { AutomaticCapture } from "./AutomaticCapture.tsx";
import { Faq } from "./Faq.tsx";
import { Footer } from "./Footer.tsx";
import { Hero } from "./Hero.tsx";
import { HowItWorks } from "./HowItWorks.tsx";
import { Landing } from "./Landing.tsx";
import { ANDROID_APK_HREF, PLAY_HREF } from "./links.ts";
import { SiteHeader } from "./SiteHeader.tsx";
import { UseItYourWay } from "./UseItYourWay.tsx";

const meta = {
  title: "Landing/Landing",
  component: Landing,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="lk-screen lk-landing">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof Landing>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The whole page in Spanish, night theme. */
export const Page: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 1 })).toHaveAccessibleName(
      "Wambi organiza tus lukas por ti.",
    );
    // The hero, the agent's "connect" and the closing all lead to the downloads; the only way to
    // create an account from here is the iOS card's "Empezar en la web".
    for (const section of ["#hero", "#closing"]) {
      await expect(
        within(canvasElement.querySelector(section) as HTMLElement).getByRole("link", {
          name: "Descargar la app",
        }),
      ).toHaveAttribute("href", "#ways");
    }
    await expect(canvas.getByRole("link", { name: /Conecta tu agente/ })).toHaveAttribute(
      "href",
      "#ways",
    );
    await expect(canvas.queryByRole("link", { name: "Crear cuenta" })).toBeNull();
    await expect(canvas.getByRole("link", { name: "Empezar en la web" })).toHaveAttribute(
      "href",
      "/create-account?lang=es",
    );
    await expect(canvas.getByRole("link", { name: "Entrar" })).toHaveAttribute(
      "href",
      "/sign-in?lang=es",
    );
    // No "what's next" section: the header and the footer lead to the roadmap.
    await expect(canvasElement.querySelector("#whats-next")).toBeNull();
    // The day/night switch sits next to "Entrar", in the header.
    await expect(canvas.getByRole("button", { name: "Cambiar a modo día" })).toBeVisible();
  },
};

/** The whole page in English, day theme. */
export const PageDayEnglish: Story = {
  globals: { theme: "day", locale: "en" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 1 })).toHaveAccessibleName(
      "Wambi sorts out your money for you.",
    );
    const downloads = canvas.getAllByRole("link", { name: "Download the app" });
    await expect(downloads.map((link) => link.getAttribute("href"))).toEqual(["#ways", "#ways"]);
    await expect(canvas.getByRole("link", { name: "Start on the web" })).toHaveAttribute(
      "href",
      "/create-account?lang=en",
    );
  },
};

/**
 * Hero: no handwritten note any more, the headline with "lukas" on the gold marker (taking turns with
 * what money is called elsewhere, each with its flag), one primary action
 * on its edge, no perks line under it, and Wambi standing still.
 */
export const HeroSection: Story = {
  render: () => <Hero />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelectorAll("s")).toHaveLength(0);
    await expect(canvas.queryByText("¡Gratis, y siempre lo será!")).toBeNull();
    const headline = canvas.getByRole("heading", { level: 1 });
    await expect(headline).toHaveAccessibleName("Wambi organiza tus lukas por ti.");
    await expect(headline.querySelector(".lk-landing-marker")).toHaveTextContent("lukas");
    await expect(headline.querySelector(".lk-landing-flag")).toHaveTextContent("🇨🇴");
    // The line under it: the app you don't have to use, then how.
    const description = canvasElement.querySelector(".lk-landing-description");
    await expect(description?.querySelector(".lk-landing-lead")).toHaveTextContent(
      "La app de gastos que no tienes que usar.",
    );
    await expect(description).toHaveTextContent(
      "La app de gastos que no tienes que usar. Actívala una vez y sigue gastando como siempre.",
    );
    // No perks line under the actions any more (free, open source, no passwords).
    await expect(canvasElement.querySelector(".lk-landing-perks")).toBeNull();
    await expect(canvas.queryByRole("link", { name: /Código abierto/ })).toBeNull();
    // Two app-icon tiles inside the headline, decorative.
    const tiles = [...headline.querySelectorAll("[aria-hidden='true'] [data-tile]")];
    await expect(tiles.map((tile) => tile.getAttribute("data-tile"))).toEqual(["app", "notice"]);
    await expect(canvas.getByRole("link", { name: "Demo" })).toHaveAttribute(
      "href",
      "/demo?lang=es",
    );
    // The primary action scrolls down to the downloads ("Úsalo como prefieras").
    const cta = canvas.getByRole("link", { name: "Descargar la app" });
    await expect(cta).toHaveAttribute("href", "#ways");
    await expect(cta).toHaveClass("lk-btn-primary");
    await expectEdge(cta, 6);
    await expectTarget(cta);
    await userEvent.tab();
    await expectFocusRing(cta);
    // No Wambi in the hero any more: he jumps further down, by the feature grid's title.
    await expect(canvasElement.querySelector(".lk-wambi")).toBeNull();
  },
};

/** Hero in English by day, with the demo as the second action. */
export const HeroWithDemoDayEnglish: Story = {
  render: () => <Hero />,
  globals: { theme: "day", locale: "en" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const demo = canvas.getByRole("link", { name: "Demo" });
    await expect(demo).toHaveAttribute("href", "/demo?lang=en");
    await expect(demo).toHaveClass("lk-btn-secondary");
    await expectTarget(demo);
  },
};

/**
 * The headline in English, Portuguese and Italian: the plain word first, with no flag, then what
 * money is called elsewhere, with its flag, and the words around it agreeing with it.
 */
function headlineTurns(first: string, next: string, flag: string, shown: string) {
  return async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const headline = within(canvasElement).getByRole("heading", { level: 1 });
    const marker = headline.querySelector(".lk-landing-marker") as HTMLElement;
    await expect(marker).toHaveTextContent(first);
    await expect(headline.querySelector(".lk-landing-flag")).toHaveTextContent("");
    await waitFor(() => expect(marker).toHaveTextContent(next), { timeout: 5000 });
    await expect(headline.querySelector(".lk-landing-flag")).toHaveTextContent(flag);
    await waitFor(() =>
      expect(headline.querySelector("[aria-hidden='true']")).toHaveTextContent(shown),
    );
  };
}

export const HeadlineEnglish: Story = {
  render: () => <Hero />,
  globals: { locale: "en" },
  play: headlineTurns("money", "bucks", "🇺🇸", "Wambi sorts out your bucks🇺🇸 for you."),
};

export const HeadlinePortuguese: Story = {
  render: () => <Hero />,
  globals: { locale: "pt" },
  play: headlineTurns("dinheiro", "grana", "🇧🇷", "O Wambi organiza a tua grana🇧🇷 por ti."),
};

export const HeadlineItalian: Story = {
  render: () => <Hero />,
  globals: { locale: "it" },
  play: headlineTurns("soldi", "grana", "🇮🇹", "Wambi organizza la tua grana🇮🇹 per te."),
};

/**
 * Android is on Google Play and downloads the APK from GitHub, iOS is coming soon on the App
 * Store, with "Empezar en la web" meanwhile (signing in on the phone later finds everything); no
 * web card, and no agent card (the agent has its own section).
 */
export const UseItYourWaySection: Story = {
  render: () => <UseItYourWay />,
  globals: { theme: "day" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "App para Android",
      "App para iOS",
    ]);
    await expect(canvas.queryByRole("link", { name: "Empezar" })).toBeNull();
    await expect(canvas.getAllByText("Pronto")).toHaveLength(1);
    await expect(canvas.getByRole("link", { name: "Google Play" })).toHaveAttribute(
      "href",
      PLAY_HREF ?? "",
    );
    await expect(canvas.getByText("App Store").parentElement).toHaveTextContent("App StorePronto");
    const apk = canvas.getByRole("link", { name: "Desde GitHub" });
    await expect(apk).toHaveAttribute("href", ANDROID_APK_HREF);
    await expect(apk).not.toHaveAttribute("target");
    // No "other versions" link: the stores are button-shaped, not links.
    await expect(canvas.queryByRole("link", { name: /Otras versiones/ })).toBeNull();
    // iPhone: start on the web now; when the app is out, signing in is all it takes.
    const ios = canvasElement.querySelectorAll("#ways li")[1] as HTMLElement;
    await expect(ios).toHaveTextContent(
      "La estamos terminando. Mientras tanto, empieza en la web: cuando salga, solo inicias sesión y ahí estará todo.",
    );
    const web = within(ios).getByRole("link", { name: "Empezar en la web" });
    await expect(web).toHaveAttribute("href", "/create-account?lang=es");
    await expect(web).toHaveClass("lk-btn-secondary");
    await expectTarget(web);
    await expect(canvas.getAllByRole("link")).toHaveLength(3);
    await expect(canvas.queryByText("Claude / ChatGPT")).toBeNull();
    // Each card shows its brands' logos, decorative: the heading already names them.
    const logos = [...canvasElement.querySelectorAll("#ways li")].map((card) =>
      [...card.querySelectorAll("[data-logo]")].map((logo) => logo.getAttribute("data-logo")),
    );
    await expect(logos).toEqual([
      ["android", "googleplay", "github"],
      ["apple", "appstore"],
    ]);
    for (const logo of canvasElement.querySelectorAll("[data-logo]")) {
      await expect(logo.closest("[aria-hidden='true']")).not.toBeNull();
      await expect(logo.querySelector("path")?.getAttribute("d")).toMatch(/^[Mm]/);
    }
  },
};

/**
 * Automatic capture, under the hero: its heading, the line naming Revolut and Google Wallet, a
 * real link to its page, and the notification turning into an expense, decorative.
 */
export const AutomaticCaptureSection: Story = {
  render: () => <AutomaticCapture pace={0.2} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 2 })).toHaveTextContent(
      "¡Wambi anota los gastos por ti!",
    );
    await expect(canvasElement).toHaveTextContent("Revolut");
    await expect(canvasElement).toHaveTextContent("Google Wallet");
    await expect(canvas.getByRole("link", { name: "¿Cómo funciona?" })).toHaveAttribute(
      "href",
      "/automatic-capture",
    );
    await expect(canvasElement.querySelector(".lk-landing-panel")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    // No "soon" badge: the capture is in the Android app today.
    await expect(canvasElement.querySelector(".lk-landing-soon")).toBeNull();
    // Google Wallet's notification, in pesos in Spanish (the demo currency per language).
    const panel = canvasElement.querySelector<HTMLElement>(".lk-landing-capture-play");
    if (!panel) throw new Error("no panel");
    await expect(panel.querySelector(".lk-capture-notif")).toHaveAttribute(
      "data-source",
      "googlewallet",
    );
    await expect(panel.querySelector(".lk-capture-notif")).toHaveTextContent("Google Wallet");
    await expect(panel.querySelector(".lk-capture-notif")).toHaveTextContent("$50.000");
    // On a loop while on screen: the notification drops in, the arrow, then "logged", and again.
    const seen = new Set<string>();
    await waitFor(
      () => {
        seen.add(panel.dataset.phase ?? "");
        expect([...seen]).toEqual(expect.arrayContaining(["notify", "arrow", "logged"]));
      },
      { timeout: 4000, interval: 20 },
    );
    await waitFor(() => expect(panel.dataset.phase).toBe("notify"), {
      timeout: 2000,
      interval: 20,
    });
  },
};

/**
 * Your agent: the heading, the way in and the four agents' logos (the app's own, as in "Mis
 * agentes"), and a chat whose three examples take turns while it is on screen: Uber this month,
 * the subscriptions it finds in your email and adds, where the money went.
 */
export const AgentDemoSection: Story = {
  render: () => <AgentDemo pace={0.1} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Tu agente analiza tus gastos.",
    );
    // Connecting starts with the app: it leads to the downloads.
    await expect(canvas.getByRole("link", { name: /Conecta tu agente/ })).toHaveAttribute(
      "href",
      "#ways",
    );
    // The four agents "Mis agentes" connects, with the app's logos; the line names two and "your favorite".
    const logos = [...canvasElement.querySelectorAll("[data-brand]")].map((logo) =>
      logo.getAttribute("data-brand"),
    );
    await expect(logos).toEqual(["claude", "chatgpt", "lumo", "grok"]);
    await expect(canvasElement.querySelector(".lk-landing-split-text > p")).toHaveTextContent(
      "Conecta Claude, ChatGPT o tu agente favorito y dale superpoderes a Wambi: pregúntale lo que quieras sobre tu plata. Solo ve lo que tú le autorizas.",
    );
    const chat = canvasElement.querySelector<HTMLElement>(".lk-landing-chat");
    if (!chat) throw new Error("no chat");
    // The conversation is an illustration; the arrows under it are real buttons.
    await expect(chat.querySelector(".lk-landing-chat-log")).toHaveAttribute("aria-hidden", "true");
    // In view, three examples take turns, each with its question, Wambito thinking, then its answer.
    const answer = (example: string) =>
      waitFor(
        () => {
          expect(chat.dataset.example).toBe(example);
          expect(chat.dataset.phase).toBe("answer");
        },
        { timeout: 2000, interval: 20 },
      );
    await answer("uber");
    await expect(chat).toHaveTextContent("¿Cuánto me gasté en Uber este mes?");
    // Pesos in Spanish (the demo currency per language).
    await expect(chat).toHaveTextContent("Este mes llevas $345.600 en Uber, en 7 viajes");
    await expect(chat.querySelectorAll(".lk-landing-chat-card li")).toHaveLength(3);
    await expect(chat.querySelector(".lk-landing-shimmer")).toBeNull();
    await expect(chat.querySelectorAll(".lk-landing-chat-dots > .is-on")).toHaveLength(1);
    await answer("subscriptions");
    await expect(chat).toHaveTextContent("Lee mis correos y agrega las suscripciones que pago.");
    // It read the email and saved them in Wambito as recurring payments.
    await expect(chat).toHaveTextContent("Leyó tu correo y guardó en Wambito");
    await expect(chat).toHaveTextContent(
      "Encontré 4 suscripciones en tus correos y las agregué como pagos recurrentes: $160.000 al mes.",
    );
    const subscriptions = chat.querySelectorAll(".lk-landing-chat-card li");
    await expect(
      [...subscriptions].map(
        (row) => row.querySelector(".lk-landing-bill-name")?.firstChild?.textContent,
      ),
    ).toEqual(["Netflix", "Spotify", "YouTube Premium", "iCloud+"]);
    await expect(chat.querySelectorAll(".lk-landing-chat-card .lk-landing-added")).toHaveLength(4);
    // Each subscription shows its app's real logo on the brand's colour.
    const marks = [...chat.querySelectorAll(".lk-landing-chat-card [data-logo]")].map((logo) =>
      logo.getAttribute("data-logo"),
    );
    await expect(marks).toEqual(["netflix", "spotify", "youtube", "icloud"]);
    await answer("top");
    await expect(chat).toHaveTextContent("¿En qué se me fue más plata este mes?");
    await expect(chat.querySelectorAll(".lk-landing-column")).toHaveLength(4);
    // Then round again.
    await answer("uber");
    // The arrows move between the examples by hand.
    const next = canvas.getByRole("button", { name: "Siguiente ejemplo" });
    const previous = canvas.getByRole("button", { name: "Ejemplo anterior" });
    await expectTarget(next);
    await userEvent.click(next);
    await answer("subscriptions");
    await userEvent.click(previous);
    await answer("uber");
    await userEvent.click(previous);
    await answer("top");
  },
};

/** Six features, each with its name, a line and a decorative illustration, money in the locale's format. */
export const HowItWorksSection: Story = {
  render: () => <HowItWorks />,
  globals: { locale: "en" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByRole("heading", { level: 2 });
    await expect(title).toHaveAccessibleName("Your whole month, in one app.");
    // No Wambi by the title: the section is busy enough with its six cards.
    await expect(canvasElement.querySelector(".lk-wambi, [data-wambi-spot]")).toBeNull();
    // Each card's name (the badge aside).
    const names = canvas
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.firstChild?.textContent);
    await expect(names).toEqual([
      // Bringing your history first: that is where people start.
      "Bring your history",
      "See where it goes",
      "Budgets that give you a heads-up",
      "Your subscriptions, under control",
      "Only you can read your data",
    ]);
    const demos = canvasElement.querySelectorAll(".lk-landing-demo");
    await expect(demos).toHaveLength(5);
    for (const demo of demos) {
      await expect(demo).toHaveAttribute("aria-hidden", "true");
    }
    // "Bring your history": the apps on top, each with its mark, all tagged as coming soon
    // (encrypted accounts cannot import yet); no file name.
    const history = canvas.getByRole("heading", { name: "Bring your history" }).closest("li");
    await expect(history?.querySelector("p")).toHaveTextContent(
      "You won't have to start from scratch: soon you'll be able to bring your transactions from other apps, now encrypted.",
    );
    const apps = [...(history?.querySelectorAll(".lk-landing-sources li") ?? [])];
    await expect(apps.map((li) => li.firstChild?.nextSibling?.textContent)).toEqual([
      "Budge",
      "Buddy",
      "Excel",
      "Sheets",
    ]);
    await expect(
      apps.map((li) => li.querySelector(".lk-landing-soon")?.textContent ?? null),
    ).toEqual(["Soon", "Soon", "Soon", "Soon"]);
    await expect(apps.map((li) => li.querySelector("img")?.getAttribute("src"))).toEqual([
      "/landing/logos/budge.png",
      "/landing/logos/buddy.png",
      "/landing/logos/microsoft-excel.svg",
      "/landing/logos/google-sheets.svg",
    ]);
    await expect(history?.textContent).not.toContain(".csv");
    // Subscriptions: each with its brand's mark, what it costs and when it is due; the total a month.
    const subs = canvas
      .getByRole("heading", { name: "Your subscriptions, under control" })
      .closest("li");
    const rows = [...(subs?.querySelectorAll<HTMLElement>(".lk-landing-subs li") ?? [])];
    await expect(
      rows.map((row) => row.querySelector(".lk-landing-bill-name")?.firstChild?.textContent),
    ).toEqual(["Netflix", "Spotify", "YouTube Premium"]);
    for (const row of rows) {
      await expect(row.querySelector(".lk-landing-sub-logo img")).toHaveAttribute(
        "src",
        expect.stringMatching(/^\/landing\/logos\/(netflix|spotify|youtube)\.svg$/),
      );
    }
    await expect(subs?.querySelector(".lk-landing-subs-total")).toHaveTextContent(
      "Subscriptions$38.97 a month",
    );
    // "See where it goes" shows the app's real insights screen in a phone, in the page's language
    // and both themes (only the one in use shows), not a drawn donut: the screen, and over it the
    // donut's ring, which sweeps in as the app draws it.
    const spend = canvas.getByRole("heading", { name: "See where it goes" }).closest("li");
    await expect(spend?.querySelector(".lk-landing-donut")).toBeNull();
    const srcs = (selector: string) =>
      [...(spend?.querySelectorAll<HTMLImageElement>(selector) ?? [])].map((img) =>
        img.getAttribute("src"),
      );
    await expect(srcs(".lk-landing-phone img.lk-landing-screen-shot")).toEqual([
      "/landing/insights-en-night.webp",
      "/landing/insights-en-day.webp",
    ]);
    await expect(srcs(".lk-landing-phone img.lk-landing-screen-ring")).toEqual([
      "/landing/donut-en-night.webp",
      "/landing/donut-en-day.webp",
    ]);
    const shots = [...(spend?.querySelectorAll<HTMLImageElement>(".lk-landing-phone img") ?? [])];
    for (const img of shots) {
      await expect(img).toHaveAttribute("alt", "");
      await expect(img).toHaveAttribute("loading", "lazy");
    }
    const screens = [...(spend?.querySelectorAll<HTMLElement>(".lk-landing-screen") ?? [])];
    await expect(screens.filter((el) => getComputedStyle(el).display !== "none")).toHaveLength(1);
    // "Budgets that give you a heads-up" shows the app's real budgets (home's Categories tab), its
    // bars' fills laid over the screen so they grow as in the app.
    const budgets = canvas
      .getByRole("heading", { name: "Budgets that give you a heads-up" })
      .closest("li");
    const budgetSrcs = (selector: string) =>
      [...(budgets?.querySelectorAll<HTMLImageElement>(selector) ?? [])].map((img) =>
        img.getAttribute("src"),
      );
    await expect(budgetSrcs(".lk-landing-phone img.lk-landing-screen-shot")).toEqual([
      "/landing/budgets-en-night.webp",
      "/landing/budgets-en-day.webp",
    ]);
    await expect(budgetSrcs(".lk-landing-phone img.lk-landing-screen-bars")).toEqual([
      "/landing/budget-bars-en-night.webp",
      "/landing/budget-bars-en-day.webp",
    ]);
    // Automatic capture has its own section now, and the voice and month cards are gone.
    await expect(canvasElement).not.toHaveTextContent("Wambi logs your expenses for you!");
    await expect(canvasElement).not.toHaveTextContent("I spent 3 euros on coffee");
    await expect(canvasElement).not.toHaveTextContent("Your month at a glance");
    await expect(canvasElement).toHaveTextContent("Due in 3 days");
    await expect(canvasElement).toHaveTextContent("Due in 9 days");
    // End-to-end encryption, live (no "soon"): not even Wambito reads it; the expense on the phone,
    // scrambled on the server.
    const vault = canvas
      .getByRole("heading", { name: "Only you can read your data" })
      .closest("li");
    await expect(vault).toHaveTextContent("not even Wambito");
    await expect(vault).not.toHaveTextContent("Soon");
    await expect(vault).toHaveTextContent("On your phone");
    await expect(vault).toHaveTextContent("What the server sees");
    // Dollars in English (the demo currency per language).
    await expect(vault).toHaveTextContent("−$4.50");
    // Signing in without a password is told in the FAQ, not in a card.
    await expect(canvasElement).not.toHaveTextContent("482 913");
    await expect(canvasElement).toHaveTextContent("1,248 transactions ready");
    await expect(canvasElement).toHaveTextContent("You won't have to start from scratch");
  },
};

/**
 * The cards play by themselves once on screen, no pointer needed, and again every few seconds
 * while they stay there: the app's donut sweeps in clockwise from the top, as on the insights
 * screen; the app's budget bars grow from the left; the file pushes the arrow; the expense is locked and leaves scrambled.
 * Nothing waits for a hover any more. `pace` runs it fast here.
 */
export const HowItWorksPlays: Story = {
  render: () => <HowItWorks pace={0.1} />,
  play: async ({ canvasElement }) => {
    const playing = new Map<string, string>();
    const hovered: string[] = [];
    for (const sheet of document.styleSheets) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      const walk = (list: CSSRuleList) => {
        for (const rule of list) {
          if (rule instanceof CSSStyleRule && rule.selectorText.includes(".lk-landing-card")) {
            // With var() in the shorthand the longhands read empty, so take the whole declaration.
            const animation = rule.style.getPropertyValue("animation");
            if (rule.selectorText.includes("[data-play]"))
              playing.set(rule.selectorText, animation);
            if (/:hover|:active/.test(rule.selectorText) && animation)
              hovered.push(rule.selectorText);
          }
          if ("cssRules" in rule) walk((rule as CSSGroupingRule).cssRules);
        }
      };
      walk(rules);
    }
    const animated = (part: string) =>
      [...playing].some(([selector, name]) => selector.includes(part) && /lk-landing-/.test(name));
    for (const part of [
      ".lk-landing-screen-ring",
      ".lk-landing-screen-bars",
      ".lk-landing-arrow",
      ".lk-landing-lock",
      ".lk-landing-sealed",
    ]) {
      await expect(animated(part), part).toBe(true);
    }
    await expect(hovered).toEqual([]);

    // Each card on screen plays, then plays again while it stays there.
    const cards = [...canvasElement.querySelectorAll<HTMLElement>(".lk-landing-cards.is-how > li")];
    await expect(cards).toHaveLength(5);
    for (const card of cards) {
      card.scrollIntoView({ block: "center" });
      await waitFor(() => expect(card).toHaveAttribute("data-play"));
      const first = Number(card.dataset.play);
      await waitFor(() => expect(Number(card.dataset.play)).toBeGreaterThan(first), {
        timeout: 2000,
      });
    }
  },
};

/**
 * "Bring your history": once on screen the count runs from 0 up to 1248 transactions, then a check
 * pops to confirm. Without JavaScript it shows the final count, confirmed.
 */
export const HowItWorksImportCount: Story = {
  render: () => <HowItWorks pace={0.5} />,
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>(".lk-landing-imported")?.closest("li");
    if (!card) throw new Error("no import card");
    const imported = () => card.querySelector<HTMLElement>(".lk-landing-imported");
    card.scrollIntoView({ block: "center" });
    await waitFor(() => expect(imported()).toHaveAttribute("data-state", "counting"));
    const midway = Number(imported()?.textContent?.replace(/\D/g, ""));
    await expect(midway).toBeLessThan(1248);
    await waitFor(
      () => {
        expect(imported()).toHaveAttribute("data-state", "done");
        expect(imported()).toHaveTextContent("1248 movimientos listos");
      },
      { timeout: 4000 },
    );
    await expect(imported()?.querySelector(".lk-landing-imported-check")).not.toBeNull();
  },
};

/** Questions open in place; each summary is a 44px pressable card with the focus ring. */
export const FaqSection: Story = {
  render: () => <Faq />,
  play: async ({ canvasElement }) => {
    const summaries = [...canvasElement.querySelectorAll("summary")];
    await expect(summaries).toHaveLength(6);
    const first = summaries[0] as HTMLElement;
    await expectTarget(first);
    // The plus is two bars centred in the circle, not a font glyph (which sat off centre).
    const plus = getComputedStyle(first, "::after");
    await expect(plus.content).toBe('""');
    await expect(plus.backgroundPosition).toBe("50% 50%, 50% 50%, 0% 0%");
    await userEvent.click(first);
    await expect(first.parentElement).toHaveAttribute("open");
    // What it is: an app for your expenses, not a budget app (most people never set a budget).
    await expect(first.parentElement).toHaveTextContent("llevar tus gastos");
    await expect(first.parentElement).not.toHaveTextContent("presupuesto");
    await expect(summaries[3]?.parentElement?.querySelector("a")).toHaveAttribute(
      "href",
      "/privacy",
    );
    // No password: a passkey is the safer way in. Privacy: end-to-end, so the data can't be sold.
    await expect(summaries[2]?.parentElement).toHaveTextContent(
      "Una passkey es más segura que una contraseña",
    );
    await expect(summaries[3]?.parentElement).toHaveTextContent(
      "no podríamos vender tus datos aunque quisiéramos",
    );
    // Open source lives in the FAQ (no section of its own): the licence and the code, in a new tab.
    const open = summaries[5]?.parentElement as HTMLElement;
    await expect(summaries[5]).toHaveTextContent("¿Es de código abierto?");
    await expect(open).toHaveTextContent("AGPL-3.0");
    const code = within(open).getByRole("link", { name: "GitHub (se abre en una pestaña nueva)" });
    await expect(code).toHaveAttribute("href", "https://github.com/slinqer/wambito");
    await expect(code).toHaveAttribute("target", "_blank");
    await userEvent.tab();
    await expectFocusRing(summaries[1] as HTMLElement);
  },
};

/** Header: the language switch open, the current language marked, each option the same page. */
export const HeaderLanguageMenu: Story = {
  render: () => <SiteHeader page="landing" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "ES, Idioma: Español" });
    await expect(button).toHaveTextContent("ES");
    await expectTarget(button);
    await userEvent.click(button);
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("link", { name: "Español" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    const english = canvas.getByRole("link", { name: "English" });
    await expect(english).toHaveAttribute("href", "/en");
    await expect(english).toHaveAttribute("hreflang", "en");
    for (const option of ["Español", "English", "Italiano", "Português"]) {
      await expectTarget(canvas.getByRole("link", { name: option }));
    }
  },
};

/**
 * Scroll reveals: cards, section headings and FAQ questions rise into place
 * as they scroll in, driven by the scroll itself (CSS view timelines, no JavaScript). The hero and
 * the closing hold still: the traveling Wambi lands on their spots.
 */
export const ScrollReveal: Story = {
  play: async ({ canvasElement }) => {
    const scrollDriven = (el: Element | null) =>
      (el?.getAnimations() ?? []).filter(
        (a) => typeof ViewTimeline !== "undefined" && a.timeline instanceof ViewTimeline,
      );
    if (typeof ViewTimeline === "undefined") return;
    for (const selector of [
      "#ways .lk-landing-card",
      "#how .lk-landing-section-head",
      "#faq .lk-landing-faq > li",
    ]) {
      await expect(scrollDriven(canvasElement.querySelector(selector)), selector).toHaveLength(1);
    }
    await expect(scrollDriven(canvasElement.querySelector("#hero"))).toHaveLength(0);
    await expect(scrollDriven(canvasElement.querySelector(".lk-landing-closing"))).toHaveLength(0);
  },
};

/**
 * Hover halo: with a mouse over "Descargar la app", the light follows the pointer inside the button and
 * the halo around it leans toward that side.
 */
export const ButtonHalo: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [cta] = canvas.getAllByRole("link", { name: "Descargar la app" });
    if (!cta) throw new Error("no primary action");
    const box = cta.getBoundingClientRect();
    cta.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        pointerType: "mouse",
        clientX: box.left + box.width - 4,
        clientY: box.top + 4,
      }),
    );
    await expect(cta.style.getPropertyValue("--lk-glow-x")).toBe(`${Math.round(box.width - 4)}px`);
    await expect(cta.style.getPropertyValue("--lk-glow-y")).toBe("4px");
    await expect(Number(cta.style.getPropertyValue("--lk-lean-x"))).toBeGreaterThan(0.9);
    await expect(Number(cta.style.getPropertyValue("--lk-lean-y"))).toBeLessThan(-0.8);
    // A finger has no hover: touch moves leave the button alone.
    const [other] = canvas.getAllByRole("link", { name: "Demo" });
    other?.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        pointerType: "touch",
        clientX: 1,
        clientY: 1,
      }),
    );
    await expect(other?.style.getPropertyValue("--lk-glow-x") ?? "").toBe("");
  },
};

/** Language switch (current language marked), privacy and account deletion links, copyright. */
export const FooterSection: Story = {
  render: () => <Footer />,
  globals: { locale: "en", theme: "day" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const english = canvas.getByRole("link", { name: "English" });
    await expect(english).toHaveAttribute("aria-current", "true");
    const spanish = canvas.getByRole("link", { name: "Español" });
    await expect(spanish).toHaveAttribute("href", "/");
    await expect(spanish).toHaveAttribute("hreflang", "es");
    await expect(canvas.getByRole("link", { name: "Privacy" })).toHaveAttribute(
      "href",
      "/en/privacy",
    );
    await expect(canvas.getByRole("link", { name: "Delete account" })).toHaveAttribute(
      "href",
      "/en/delete-account",
    );
    for (const link of canvas.getAllByRole("link")) await expectTarget(link);
    await expect(canvasElement).toHaveTextContent("© 2026 Wambito");
  },
};
