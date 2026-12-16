import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** The Android download: the arm64 APK of the latest release, and the release page. */
const PLAY_HREF = "https://play.google.com/store/apps/details?id=com.wambito.app";
const ANDROID_APK_HREF =
  "https://github.com/slinqer/wambito/releases/latest/download/wambito-arm64-v8a.apk";

/**
 * The landing page as shipped: prerendered HTML served statically (playwright.built.config.ts,
 * `pnpm e2e:landing`), read with JavaScript off unless a test turns it on. Everything a visitor or
 * a crawler needs must already be in the HTML.
 */

const ORIGIN = "https://wambito.test";
const GITHUB = "https://github.com/slinqer/wambito";

const LOCALES = [
  {
    locale: "es",
    path: "/",
    headline: "Wambi organiza tus lukas por ti.",
    highlight: "lukas🇨🇴",
    annotation: "¡Gratis, y siempre lo será!",
    lead: "La app de gastos que no tienes que usar.",
    description:
      "La app de gastos que no tienes que usar. Actívala una vez y sigue gastando como siempre.",
    stopLogging: "Deja de anotar a mano: Wambi lee tus pagos y lleva la cuenta por ti.",
    oldLead: "Wambi te acompaña para que cuidar tu plata dé gusto.",
    removedDescription: "Anota un gasto en segundos y mira en qué se va cada luka.",
    newTab: "(se abre en una pestaña nueva)",
    perks: "Gratis para siempre · Código abierto · Sin contraseñas",
    openSourcePerk: "Código abierto",
    removedQuestions: ["¿En qué se me va la plata?", "¿Cuánto me cuesta vivir?"],
    cta: "Crear cuenta",
    download: "Descargar la app",
    iosCta: "Empezar en la web",
    demoCta: "Demo",
    soon: "Pronto",
    ways: ["App para Android", "App para iOS"],
    android: { cta: "Desde GitHub" },
    importStep: "Trae tu historial",
    importQuestion: "¿Puedo traer mi historial de otras apps?",
    freeQuestion: "¿Es gratis?",
    freeAnswer: "Sí, y lo será siempre.",
    openQuestion: "¿Es de código abierto?",
    metaDescription: [/notificaciones de tus pagos/, /código abierto/],
    banned: [/mejor amigo/i, /\bjueg(o|a)\b/i, /Empieza gratis/i],
    // Privacy copy claims only what Wambito does: no "can't leak", no encryption at rest. End-to-end
    // encryption is a feature (Wambito launches with it: the feature grid's card says so), so the
    // FAQ may say the data can't be seen by Wambito, by design.
    overclaims: [/se pueda filtrar/i, /en reposo/i],
    privacyAnswer:
      "Por eso no podríamos vender tus datos aunque quisiéramos: por diseño, no podemos verlos.",
    faq: "Preguntas frecuentes",
    signIn: "Entrar",
    toggleToDay: "Cambiar a modo día",
    toggleToNight: "Cambiar a modo noche",
    name: "Español",
    how: "Cómo funciona",
    questions: "Preguntas",
    other: { name: "English", path: "/en", lang: "en" },
    titlePart: "La app de gastos que no tienes que usar",
  },
  {
    locale: "en",
    path: "/en",
    headline: "Wambi sorts out your money for you.",
    highlight: "money",
    annotation: "Free, and it always will be!",
    lead: "The expense app you don't have to use.",
    description:
      "The expense app you don't have to use. Turn it on once and keep spending as usual.",
    stopLogging: "Stop logging by hand: Wambi reads your payments and keeps count for you.",
    oldLead: "Wambi keeps you company, so looking after your money feels good.",
    removedDescription: "Log an expense in seconds and see where every buck goes.",
    newTab: "(opens in a new tab)",
    perks: "Free forever · Open source · No passwords",
    openSourcePerk: "Open source",
    removedQuestions: ["Where does all my money go?", "How much does living cost me?"],
    cta: "Create account",
    download: "Download the app",
    iosCta: "Start on the web",
    demoCta: "Demo",
    soon: "Soon",
    ways: ["Android app", "iOS app"],
    android: { cta: "From GitHub" },
    importStep: "Bring your history",
    importQuestion: "Can I bring my history from other apps?",
    freeQuestion: "Is it free?",
    freeAnswer: "Yes, and it always will be.",
    openQuestion: "Is it open source?",
    metaDescription: [/payment notifications/, /open source/],
    banned: [/best friend/i, /\bgames?\b/i, /Start free/i],
    overclaims: [/nothing to leak/i, /at rest/i],
    privacyAnswer:
      "So we couldn't sell your data even if we wanted to: by design, we can't see it.",
    faq: "Frequently asked questions",
    signIn: "Sign in",
    toggleToDay: "Switch to day mode",
    toggleToNight: "Switch to night mode",
    name: "English",
    how: "How it works",
    questions: "Questions",
    other: { name: "Español", path: "/", lang: "es" },
    titlePart: "The expense app you don't have to use",
  },
  {
    locale: "it",
    path: "/it",
    headline: "Wambi organizza i tuoi soldi per te.",
    highlight: "soldi",
    annotation: "Gratis, e lo sarà sempre!",
    lead: "L'app delle spese che non devi usare.",
    description:
      "L'app delle spese che non devi usare. Attivala una volta e continua a spendere come sempre.",
    stopLogging: "Basta annotare a mano: Wambi legge i tuoi pagamenti e tiene il conto per te.",
    oldLead: "Wambi ti fa compagnia, così prenderti cura dei tuoi soldi è un piacere.",
    removedDescription: "Annota una spesa in pochi secondi e guarda dove va ogni centesimo.",
    newTab: "(si apre in una nuova scheda)",
    perks: "Gratis per sempre · Open source · Senza password",
    openSourcePerk: "Open source",
    removedQuestions: ["Dove se ne vanno tutti i miei soldi?", "Quanto mi costa vivere?"],
    cta: "Crea un account",
    download: "Scarica l'app",
    iosCta: "Inizia sul web",
    demoCta: "Demo",
    soon: "Presto",
    ways: ["App per Android", "App per iOS"],
    android: { cta: "Da GitHub" },
    importStep: "Porta il tuo storico",
    importQuestion: "Posso portare il mio storico da altre app?",
    freeQuestion: "È gratis?",
    freeAnswer: "Sì, e lo sarà sempre.",
    openQuestion: "È open source?",
    metaDescription: [/notifiche dei tuoi pagamenti/, /open source/],
    banned: [/migliore amico/i, /\bgioc(o|hi)\b/i, /Inizia gratis/i],
    overclaims: [/non possa trapelare/i, /a riposo/i],
    privacyAnswer:
      "Per questo non potremmo vendere i tuoi dati nemmeno se volessimo: per come è progettato Wambito, non possiamo vederli.",
    faq: "Domande frequenti",
    signIn: "Entra",
    toggleToDay: "Passa alla modalità giorno",
    toggleToNight: "Passa alla modalità notte",
    name: "Italiano",
    how: "Come funziona",
    questions: "Domande",
    other: { name: "Português", path: "/pt", lang: "pt" },
    titlePart: "L'app delle spese che non devi usare",
  },
  {
    locale: "pt",
    path: "/pt",
    headline: "O Wambi organiza o teu dinheiro por ti.",
    highlight: "dinheiro",
    annotation: "Grátis, e vai ser sempre!",
    lead: "A app de despesas que não tens de usar.",
    description:
      "A app de despesas que não tens de usar. Ativa-a uma vez e continua a gastar como sempre.",
    stopLogging: "Deixa de registar à mão: o Wambi lê os teus pagamentos e faz as contas por ti.",
    oldLead: "O Wambi faz-te companhia para que cuidar do teu dinheiro seja um prazer.",
    removedDescription: "Regista uma despesa em segundos e vê para onde vai cada cêntimo.",
    newTab: "(abre num novo separador)",
    perks: "Grátis para sempre · Código aberto · Sem palavras-passe",
    openSourcePerk: "Código aberto",
    removedQuestions: ["Para onde vai todo o meu dinheiro?", "Quanto me custa viver?"],
    cta: "Criar conta",
    download: "Descarregar a app",
    iosCta: "Começar na web",
    demoCta: "Demo",
    soon: "Em breve",
    ways: ["App para Android", "App para iOS"],
    android: { cta: "Do GitHub" },
    importStep: "Traz o teu histórico",
    importQuestion: "Posso trazer o meu histórico de outras apps?",
    freeQuestion: "É grátis?",
    freeAnswer: "Sim, e vai ser sempre.",
    openQuestion: "É de código aberto?",
    metaDescription: [/notificações dos teus pagamentos/, /código aberto/],
    banned: [/melhor amigo/i, /\bjogos?\b/i, /Começa grátis/i],
    overclaims: [/não possa vazar/i, /em repouso/i],
    privacyAnswer:
      "Por isso, não podíamos vender os teus dados nem que quiséssemos: pela forma como o Wambito é feito, não os conseguimos ver.",
    faq: "Perguntas frequentes",
    signIn: "Entrar",
    toggleToDay: "Mudar para o modo dia",
    toggleToNight: "Mudar para o modo noite",
    name: "Português",
    how: "Como funciona",
    questions: "Perguntas",
    other: { name: "Italiano", path: "/it", lang: "it" },
    titlePart: "A app de despesas que não tens de usar",
  },
] as const;

/** The privacy policy and account deletion pages, per language: path, heading and footer link. */
const LEGAL = {
  es: {
    privacy: { path: "/privacy", title: "Política de privacidad", link: "Privacidad" },
    deleteAccount: { path: "/delete-account", title: "Borrar tu cuenta", link: "Borrar cuenta" },
    otherPrivacy: "/en/privacy",
    faqLink: "política de privacidad",
  },
  en: {
    privacy: { path: "/en/privacy", title: "Privacy policy", link: "Privacy" },
    deleteAccount: {
      path: "/en/delete-account",
      title: "Delete your account",
      link: "Delete account",
    },
    otherPrivacy: "/privacy",
    faqLink: "privacy policy",
  },
  it: {
    privacy: { path: "/it/privacy", title: "Informativa sulla privacy", link: "Privacy" },
    deleteAccount: {
      path: "/it/delete-account",
      title: "Elimina il tuo account",
      link: "Elimina account",
    },
    otherPrivacy: "/pt/privacy",
    faqLink: "informativa sulla privacy",
  },
  pt: {
    privacy: { path: "/pt/privacy", title: "Política de privacidade", link: "Privacidade" },
    deleteAccount: {
      path: "/pt/delete-account",
      title: "Apagar a tua conta",
      link: "Apagar conta",
    },
    otherPrivacy: "/it/privacy",
    faqLink: "política de privacidade",
  },
} as const;

/** The roadmap page and the landing's what's-next section, per language. */
const ROADMAP = {
  es: {
    path: "/roadmap",
    otherPath: "/en/roadmap",
    title: "Lo que viene",
    titlePart: "Lo que viene",
    intro: "Esto es lo que tenemos planeado. Puede cambiar con el tiempo.",
    columns: [
      {
        label: "En construcción",
        items: [
          "Captura automática de las notificaciones de tu banco",
          "iPhone: anota tus pagos con Apple Pay",
          "En F-Droid",
        ],
      },
      {
        label: "Próximo",
        items: [
          "Importa y descarga tus datos, cifrados",
          "App para iPhone",
          "Conecta tu IA en un clic",
          "Apoya a Wambito",
        ],
      },
      {
        label: "Más adelante",
        items: [
          "Importa desde Buddy y otras apps",
          "Sin servidor central",
          "Anota por WhatsApp",
          "Tu resumen del mes con IA en tu teléfono",
        ],
      },
      {
        label: "Ya está",
        items: [
          "App web",
          "Pruébalo sin cuenta",
          "App para Android",
          "Android: widget con micrófono",
          "Funciona sin conexión",
          "Sin contraseñas",
          "Pagos recurrentes con avisos",
          "En cuatro idiomas",
          "Instálalo en tu propio servidor",
          "Conecta tu IA",
          "Cifrado de punta a punta",
        ],
      },
    ],
    navLink: "Lo que viene",
    description: /Lo que tenemos planeado para Wambito/,
    logo: "Wambito, inicio",
  },
  en: {
    path: "/en/roadmap",
    otherPath: "/roadmap",
    title: "What's next",
    titlePart: "What's next",
    intro: "This is what we have planned. It may change over time.",
    columns: [
      {
        label: "Being built",
        items: [
          "Automatic capture of your bank's notifications",
          "iPhone: log your Apple Pay payments",
          "On F-Droid",
        ],
      },
      {
        label: "Next",
        items: [
          "Import and download your data, encrypted",
          "iPhone app",
          "Connect your AI in one click",
          "Support Wambito",
        ],
      },
      {
        label: "Later",
        items: [
          "Import from Buddy and other apps",
          "No central server",
          "Log it on WhatsApp",
          "Your monthly recap with AI on your phone",
        ],
      },
      {
        label: "Live",
        items: [
          "Web app",
          "Try it without an account",
          "Android app",
          "Android: widget with a microphone",
          "Works offline",
          "No passwords",
          "Recurring payments with reminders",
          "In four languages",
          "Run it on your own server",
          "Connect your AI",
          "End-to-end encryption",
        ],
      },
    ],
    navLink: "What's next",
    description: /What we have planned for Wambito/,
    logo: "Wambito, home",
  },
  it: {
    path: "/it/roadmap",
    otherPath: "/pt/roadmap",
    title: "In arrivo",
    titlePart: "In arrivo",
    intro: "Questo è quello che abbiamo in programma. Può cambiare nel tempo.",
    columns: [
      {
        label: "In costruzione",
        items: [
          "Cattura automatica delle notifiche della tua banca",
          "iPhone: annota i tuoi pagamenti con Apple Pay",
          "Su F-Droid",
        ],
      },
      {
        label: "Prossimo",
        items: [
          "Importa e scarica i tuoi dati, cifrati",
          "App per iPhone",
          "Collega la tua IA in un clic",
          "Sostieni Wambito",
        ],
      },
      {
        label: "Più avanti",
        items: [
          "Importa da Buddy e da altre app",
          "Senza server centrale",
          "Annota su WhatsApp",
          "Il riepilogo del mese con l'IA sul telefono",
        ],
      },
      {
        label: "Fatto",
        items: [
          "App web",
          "Provala senza account",
          "App per Android",
          "Android: widget con microfono",
          "Funziona offline",
          "Senza password",
          "Pagamenti ricorrenti con avvisi",
          "In quattro lingue",
          "Installalo sul tuo server",
          "Collega la tua IA",
          "Crittografia end-to-end",
        ],
      },
    ],
    navLink: "In arrivo",
    description: /Cosa abbiamo in programma per Wambito/,
    logo: "Wambito, home",
  },
  pt: {
    path: "/pt/roadmap",
    otherPath: "/it/roadmap",
    title: "O que vem aí",
    titlePart: "O que vem aí",
    intro: "Isto é o que temos planeado. Pode mudar com o tempo.",
    columns: [
      {
        label: "Em construção",
        items: [
          "Captura automática das notificações do teu banco",
          "iPhone: regista os teus pagamentos com Apple Pay",
          "No F-Droid",
        ],
      },
      {
        label: "A seguir",
        items: [
          "Importa e descarrega os teus dados, encriptados",
          "App para iPhone",
          "Liga a tua IA num clique",
          "Apoia o Wambito",
        ],
      },
      {
        label: "Mais à frente",
        items: [
          "Importa do Buddy e de outras apps",
          "Sem servidor central",
          "Regista pelo WhatsApp",
          "O resumo do mês com IA no teu telemóvel",
        ],
      },
      {
        label: "Já está",
        items: [
          "App web",
          "Experimenta sem conta",
          "App para Android",
          "Android: widget com microfone",
          "Funciona sem ligação",
          "Sem palavras-passe",
          "Pagamentos recorrentes com avisos",
          "Em quatro línguas",
          "Instala-o no teu próprio servidor",
          "Liga a tua IA",
          "Encriptação ponta a ponta",
        ],
      },
    ],
    navLink: "O que vem aí",
    description: /O que temos planeado para Wambito/,
    logo: "Wambito, início",
  },
} as const;

type Rgba = { rgb: [number, number, number]; alpha: number };

/** A computed color: `rgb(…)`, `rgba(…)` or `color(srgb r g b / a)` (what `color-mix` gives). */
function parseColor(color: string): Rgba {
  const numbers = (color.match(/[\d.]+/g) ?? []).map(Number);
  const srgb = color.startsWith("color(srgb");
  const [r = 0, g = 0, b = 0, alpha = 1] = numbers;
  const scale = srgb ? 255 : 1;
  return { rgb: [r * scale, g * scale, b * scale], alpha };
}

/** `top` painted over the opaque `bottom`. */
function over(top: Rgba, bottom: Rgba): Rgba {
  const rgb = top.rgb.map((c, i) => c * top.alpha + (bottom.rgb[i] ?? 0) * (1 - top.alpha));
  return { rgb: rgb as [number, number, number], alpha: 1 };
}

/** WCAG contrast ratio of two opaque colors. */
function contrast(a: Rgba, b: Rgba): number {
  const luminance = ({ rgb }: Rgba) => {
    const [r, g, b] = rgb.map((channel) => {
      const c = channel / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Contrast in the hero, which axe can't measure there (the page background is a gradient, so it
 * reports the hero's text as "incomplete"): the highlighted word is dark ink on solid gold, AA
 * for normal text.
 */
async function expectHeroContrast(page: Page) {
  const colors = await page.locator("#hero").evaluate((hero) => {
    const read = (selector: string) => {
      const style = getComputedStyle(hero.querySelector(selector) as Element);
      return { color: style.color, background: style.backgroundColor };
    };
    const token = (name: string) => {
      const probe = document.createElement("span");
      probe.style.color = `var(${name})`;
      hero.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    };
    return {
      marker: read("h1 .lk-landing-marker"),
    };
  });
  const marker = parseColor(colors.marker.background);
  expect(marker.alpha).toBe(1);
  expect(contrast(parseColor(colors.marker.color), marker)).toBeGreaterThanOrEqual(4.5);
}

/** A text in the hero, as `expectHeroTextContrast` measures it. */
interface HeroText {
  text: string;
  color: string;
  /** Translucent backgrounds between the text and what is behind them, innermost first. */
  layers: string[];
  /** The first opaque background behind the text, or null when it sits on the page's gradient. */
  opaque: string | null;
  large: boolean;
}

/**
 * Every text in the hero, measured, since axe can't (it reports them "incomplete": the page's
 * background is a gradient). Each visible text's color is checked against what is behind it: an
 * opaque background where an element has one (a button), translucent ones composited over it, and
 * otherwise the gradient at both ends, `bg-glow` and `bg` (its lightest and darkest points). AA:
 * 4.5:1, or 3:1 for large text (24px, or 18.66px bold). A failure lists each text with its ratio.
 */
async function expectHeroTextContrast(page: Page) {
  const { texts, gradient } = await page.locator("#hero").evaluate((hero) => {
    const token = (name: string) => {
      const probe = document.createElement("span");
      probe.style.color = `var(${name})`;
      hero.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    };
    const alphaOf = (color: string) => {
      const match = /\/\s*([\d.]+)\)$|rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)$/.exec(color);
      return match ? Number(match[1] ?? match[2]) : 1;
    };
    const texts: HeroText[] = [];
    for (const element of hero.querySelectorAll<HTMLElement>("*")) {
      const own = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent?.trim() ?? "")
        .join(" ")
        .trim();
      const box = element.getBoundingClientRect();
      // Visually hidden text (the new-tab hint for screen readers) is not on screen.
      if (!own || box.width <= 1 || box.height <= 1) continue;
      const style = getComputedStyle(element);
      if (style.visibility === "hidden" || Number(style.opacity) === 0) continue;
      const layers: string[] = [];
      let behind: string | null = null;
      for (let node: HTMLElement | null = element; node; node = node.parentElement) {
        if (node.classList.contains("lk-screen")) break;
        const background = getComputedStyle(node).backgroundColor;
        const alpha = alphaOf(background);
        if (alpha === 0) continue;
        if (alpha === 1) {
          behind = background;
          break;
        }
        layers.push(background);
      }
      const size = Number.parseFloat(style.fontSize);
      const bold = Number(style.fontWeight) >= 700;
      texts.push({
        text: own,
        color: style.color,
        layers,
        opaque: behind,
        large: size >= 24 || (bold && size >= 18.66),
      });
    }
    return { texts, gradient: [token("--bg-glow"), token("--bg")] };
  });
  expect(texts.length).toBeGreaterThan(5);
  const measured = texts.flatMap((t) =>
    (t.opaque ? [t.opaque] : gradient).map((behind) => {
      const background = t.layers.reduceRight(
        (under, layer) => over(parseColor(layer), under),
        parseColor(behind),
      );
      const ratio = contrast(over(parseColor(t.color), background), background);
      return { text: t.text, ratio: Math.round(ratio * 100) / 100, min: t.large ? 3 : 4.5 };
    }),
  );
  expect(measured.filter((m) => m.ratio < m.min)).toEqual([]);
}

/** Axe with the WCAG A/AA rule sets (2.0 to 2.2) plus best practices. */
async function expectNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  expect(
    results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(" ")) })),
  ).toEqual([]);
}

/**
 * Nothing sticks out of the viewport and every target is at least 44px. `.lk-landing` clips
 * horizontal overflow, so the document never scrolls sideways: check every rendered element
 * instead, so content that would be cut off fails here. Nothing on the page is meant to be
 * clipped (no exceptions).
 */
async function expectFitsTheViewport(page: Page) {
  const overflowing = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return [...document.querySelectorAll(".lk-landing *")]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        if (box.width === 0 && box.height === 0) return false;
        return box.left < -0.5 || box.right > width + 0.5;
      })
      .map((el) => `${el.tagName.toLowerCase()}.${el.className} "${el.textContent?.slice(0, 30)}"`);
  });
  expect(overflowing).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
  for (const target of await page.locator("a:visible, button:visible, summary").all()) {
    const box = await target.boundingBox();
    expect(box?.height, await target.innerText()).toBeGreaterThanOrEqual(44);
    expect(box?.width, await target.innerText()).toBeGreaterThanOrEqual(44);
  }
}

/**
 * The header at one width and theme: the wordmark on one line, the CTA and the ☾ switch on the
 * same row, and nothing sticking out of the viewport.
 */
async function expectHeaderFits(
  page: Page,
  path: string,
  width: number,
  theme: "night" | "day",
  cta: string,
) {
  await page.setViewportSize({ width, height: 800 });
  await page.addInitScript((value) => localStorage.setItem("wambito.theme", value), theme);
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  const header = page.getByRole("banner");
  const logo = header.locator(".lk-logo");
  const nav = header.getByRole("navigation");
  const link = nav.getByRole("link", { name: cta });
  // The day/night switch, last in the row (after the language switch).
  const toggle = nav.getByRole("button").last();
  await expect(nav.getByRole("button", { name: /:/ })).toBeVisible();
  await expect(logo).toBeVisible();
  await expect(link).toBeVisible();
  await expect(toggle).toBeVisible();
  const [logoBox, linkBox, toggleBox] = [
    await logo.boundingBox(),
    await link.boundingBox(),
    await toggle.boundingBox(),
  ];
  // One line of the 28px wordmark, not two.
  expect(logoBox?.height).toBeLessThan(40);
  // One row: the three share a vertical band.
  const rowTop = Math.min(logoBox?.y ?? 0, linkBox?.y ?? 0, toggleBox?.y ?? 0);
  const rowBottom = Math.max(
    (logoBox?.y ?? 0) + (logoBox?.height ?? 0),
    (linkBox?.y ?? 0) + (linkBox?.height ?? 0),
    (toggleBox?.y ?? 0) + (toggleBox?.height ?? 0),
  );
  expect(rowBottom - rowTop).toBeLessThan(80);
  // The wordmark clears the CTA, and the switch ends inside the viewport.
  expect((logoBox?.x ?? 0) + (logoBox?.width ?? 0)).toBeLessThanOrEqual(linkBox?.x ?? 0);
  expect((toggleBox?.x ?? 0) + (toggleBox?.width ?? 0)).toBeLessThanOrEqual(width);
  expect(linkBox?.height).toBeGreaterThanOrEqual(44);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
}

test("the tab and home-screen icons are the Wambito coin, none named after the mascot", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const links = await page
    .locator("head link[rel='icon'], head link[rel='apple-touch-icon']")
    .evaluateAll((els) => els.map((el) => [el.getAttribute("rel"), el.getAttribute("href")]));
  expect(links).toEqual([
    ["icon", "/favicon.ico"],
    ["icon", "/favicon.svg"],
    ["apple-touch-icon", "/apple-touch-icon.png"],
  ]);
  const types = { ico: "image/", svg: "image/svg+xml", png: "image/png" } as const;
  for (const [, href] of links) {
    const response = await request.get(href ?? "");
    expect(response.status(), href ?? "").toBe(200);
    const ext = (href ?? "").split(".").pop() as keyof typeof types;
    expect(response.headers()["content-type"]).toContain(types[ext]);
  }
  // The landing never links a file named after the mascot module (see vite.config.ts).
  const hrefs = await page
    .locator("head link[href]")
    .evaluateAll((els) => els.map((el) => el.getAttribute("href") ?? ""));
  expect(hrefs.filter((href) => /wambi/i.test(href.split("/").pop() ?? ""))).toEqual([]);
});

for (const l of LOCALES) {
  test.describe(`landing (${l.locale})`, () => {
    test("the prerendered HTML carries the copy, without JavaScript", async ({ page, request }) => {
      // React escapes apostrophes in text ("you'll" → "you&#x27;ll").
      const html = (await (await request.get(l.path)).text()).replaceAll("&#x27;", "'");
      expect(html).toContain(l.lead);
      expect(html).toContain(`<html lang="${l.locale}"`);

      await page.goto(l.path);
      // The words on show take turns; the message itself is the screen-reader text.
      const headline = page.getByRole("heading", { level: 1 });
      await expect(headline.locator(".sr-only")).toHaveText(l.headline);
      await expect(headline).toHaveAccessibleName(l.headline);
      await expect(page).toHaveTitle(new RegExp(l.titlePart));
    });

    test("the hero is simple: no crossed-out questions, the headline comes first", async ({
      page,
      request,
    }) => {
      // The old crossed-out questions are gone, from the copy and from the markup.
      const html = (await (await request.get(l.path)).text()).replaceAll("&#x27;", "'");
      for (const question of l.removedQuestions) expect(html).not.toContain(question);
      await page.goto(l.path);
      const hero = page.locator("#hero");
      await expect(hero.locator("s")).toHaveCount(0);
      // Nor is there a handwritten note above the headline any more.
      await expect(hero).not.toContainText(l.annotation);
      // Headline → description → actions.
      expect(
        await hero
          .locator(".lk-landing-hero-text > *")
          .evaluateAll((nodes) => nodes.map((node) => node.classList[0])),
      ).toEqual(["lk-landing-headline", "lk-landing-description", "lk-landing-cta"]);
    });

    test("the hero: the highlighted word and the lead, with no perks line", async ({ page }) => {
      await page.goto(l.path);
      const hero = page.locator("#hero");
      const headline = hero.getByRole("heading", { level: 1 });
      await expect(headline.locator("[aria-hidden='true'] .lk-landing-marker")).toHaveText(
        l.highlight,
      );

      const description = hero.locator(".lk-landing-description");
      // What Wambito is (the app you don't have to use), then how: turn it on once and keep
      // spending; the old lines are gone.
      await expect(description).toHaveText(l.description);
      await expect(hero).not.toContainText(l.oldLead);
      await expect(hero).not.toContainText(l.stopLogging);
      await expect(description.locator(".lk-landing-lead")).toHaveText(l.lead);
      await expect(hero).not.toContainText(l.removedDescription);

      // No perks line under the actions any more: more room, less going on.
      await expect(hero.locator(".lk-landing-perks")).toHaveCount(0);
      await expect(hero).not.toContainText(l.perks);

      // Beside it, the demo without an account, in this language, as the secondary action.
      const demo = hero.getByRole("link", { name: l.demoCta });
      await expect(demo).toHaveAttribute("href", `/demo?lang=${l.locale}`);
      await expect(demo).toHaveClass(/lk-btn-secondary/);
      expect((await demo.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    });

    test("says nothing about games, best friends or paying later", async ({ page, request }) => {
      const html = await (await request.get(l.path)).text();
      const withoutScripts = html.replace(/<script[\s\S]*?<\/script>/g, "");
      await page.goto(l.path);
      const text = (await page.locator("body").textContent()) ?? "";
      for (const pattern of l.banned) {
        expect(withoutScripts).not.toMatch(pattern);
        expect(text).not.toMatch(pattern);
      }
    });

    test("names the product Wambito everywhere a person or a crawler reads it", async ({
      page,
      request,
    }) => {
      // The product is Wambito, the mascot Wambi; the old names are gone. The
      // slang word "lukas" (money, in lowercase) stays in the Spanish copy, so only the
      // capitalized old names are banned.
      await page.goto(l.path);
      const seen = await page.evaluate(() => {
        const attributes = [...document.querySelectorAll("[aria-label], [alt], [title]")].flatMap(
          (element) =>
            ["aria-label", "alt", "title"].map((name) => element.getAttribute(name) ?? ""),
        );
        const meta = [...document.querySelectorAll("head meta[content]")].map(
          (element) => element.getAttribute("content") ?? "",
        );
        const body = document.body.cloneNode(true) as HTMLElement;
        for (const script of body.querySelectorAll("script, style")) script.remove();
        return {
          body: body.textContent ?? "",
          title: document.title,
          attributes,
          meta,
        };
      });
      expect(seen.body).toContain("Wambito");
      expect(seen.title).toContain("Wambito");
      const everything = [seen.body, seen.title, ...seen.attributes, ...seen.meta].join("\n");
      expect(everything).not.toMatch(/Luk(?:itas)|\bLuk(?:as)\b/);
      const html = await (await request.get(l.path)).text();
      expect(html.replace(/<script[\s\S]*?<\/script>/g, "")).not.toMatch(
        /Luk(?:itas)|\bLuk(?:as)\b/,
      );
      await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
        "content",
        "Wambito",
      );
    });

    test("privacy copy promises only what Wambito does today", async ({ page, request }) => {
      // React escapes apostrophes in text ("can't" → "can&#x27;t"): decode before matching.
      const html = (await (await request.get(l.path)).text()).replaceAll("&#x27;", "'");
      const withoutScripts = html.replace(/<script[\s\S]*?<\/script>/g, "");
      await page.goto(l.path);
      const text = (await page.locator("body").textContent()) ?? "";
      for (const pattern of l.overclaims) {
        expect(withoutScripts).not.toMatch(pattern);
        expect(text).not.toMatch(pattern);
      }
      const privacyAnswer = page.locator("#faq details").filter({ hasText: l.privacyAnswer });
      await expect(privacyAnswer).toHaveCount(1);
      // The answer links to the policy page.
      // (Closed `<details>` content is out of the accessibility tree, so find it by text.)
      await expect(
        privacyAnswer.locator("a", { hasText: LEGAL[l.locale].faqLink }),
      ).toHaveAttribute("href", LEGAL[l.locale].privacy.path);
    });

    test("has its SEO tags: description, Open Graph, canonical and hreflang", async ({ page }) => {
      await page.goto(l.path);
      const head = page.locator("head");
      const self = `${ORIGIN}${l.path === "/" ? "/" : l.path}`;
      const description = head.locator('meta[name="description"]');
      await expect(description).toHaveAttribute("content", /.{60,}/);
      for (const pattern of l.metaDescription) {
        await expect(description).toHaveAttribute("content", pattern);
      }
      await expect(head.locator('link[rel="canonical"]')).toHaveAttribute("href", self);
      await expect(head.locator('link[rel="alternate"][hreflang="es"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/`,
      );
      await expect(head.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/en`,
      );
      await expect(head.locator('link[rel="alternate"][hreflang="it"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/it`,
      );
      await expect(head.locator('link[rel="alternate"][hreflang="pt"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/pt`,
      );
      await expect(head.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/`,
      );
      await expect(head.locator('meta[property="og:title"]')).toHaveAttribute(
        "content",
        new RegExp(l.titlePart),
      );
      await expect(head.locator('meta[property="og:description"]')).toHaveAttribute(
        "content",
        /.{60,}/,
      );
      await expect(head.locator('meta[property="og:url"]')).toHaveAttribute("content", self);
      await expect(head.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
      await expect(head.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        `${ORIGIN}/og-${l.locale}.png`,
      );
      await expect(head.locator('meta[name="twitter:card"]')).toHaveAttribute(
        "content",
        "summary_large_image",
      );
    });

    test("one primary action: download the app → scrolls to the downloads", async ({ page }) => {
      await page.goto(l.path);
      const hero = page.locator("#hero");
      await expect(hero.getByRole("link", { name: l.cta })).toHaveCount(0);
      const cta = hero.getByRole("link", { name: l.download, exact: true });
      await expect(cta).toHaveAttribute("href", "#ways");
      await expect(cta).toHaveClass(/lk-btn-primary/);
      const box = await cta.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      await cta.click();
      await expect(page).toHaveURL(/#ways$/);
      await expect(page.locator("#ways h2")).toBeInViewport();
    });

    test("use it your way: Android is on Google Play and downloads the APK, iOS is coming soon and starts on the web; no agent card", async ({
      page,
    }) => {
      await page.goto(l.path);
      await expect(page.locator("#ways h3")).toHaveText([...l.ways]);
      const [android, ios] = l.ways.map((name) =>
        page.getByRole("listitem").filter({ has: page.getByRole("heading", { name }) }),
      ) as [ReturnType<Page["locator"]>, ReturnType<Page["locator"]>];
      await expect(android.getByRole("link", { name: l.android.cta, exact: true })).toHaveAttribute(
        "href",
        ANDROID_APK_HREF,
      );
      // Google Play first, then GitHub, side by side: both live links.
      await expect(android.getByRole("link")).toHaveCount(2);
      const playLink = android.getByRole("link", { name: "Google Play", exact: true });
      await expect(playLink).toHaveAttribute("href", PLAY_HREF);
      await expect(ios.locator(".lk-landing-store")).toHaveClass(/lk-btn/);
      const [github, play] = [
        await android.getByRole("link", { name: l.android.cta }).boundingBox(),
        await playLink.boundingBox(),
      ];
      // Side by side where they fit; stacked, full width, on phones.
      const wide = (page.viewportSize()?.width ?? 0) >= 640;
      expect(github && play && Math.abs(github.y - play.y) < 4).toBe(wide);
      // Google Play comes first: left of GitHub where they fit, above it on phones.
      expect(play && github && (wide ? play.x < github.x : play.y < github.y)).toBe(true);
      // Nothing on Android is "soon" any more.
      await expect(android.getByText(l.soon, { exact: true })).toHaveCount(0);
      await expect(ios.getByText(l.soon, { exact: true })).toBeVisible();
      await expect(ios.locator(".lk-landing-store")).toHaveText(`App Store${l.soon}`);
      // Until the iPhone app is out, its one link starts on the web.
      await expect(ios.getByRole("link")).toHaveCount(1);
      await expect(ios.getByRole("link", { name: l.iosCta, exact: true })).toHaveAttribute(
        "href",
        `/create-account?lang=${l.locale}`,
      );
      // The agent has its own section (#agent), not a card here.
      await expect(page.locator("#ways [data-logo='claude']")).toHaveCount(0);
    });

    test("the agent's chat shows its Uber answer without JavaScript, and no Excel section is left", async ({
      page,
    }) => {
      await page.goto(l.path);
      const chat = page.locator("#agent .lk-landing-chat");
      await expect(chat).toHaveAttribute("data-phase", "done");
      await expect(chat).toContainText("Uber");
      await expect(chat.locator(".lk-landing-chat-card li")).toHaveCount(3);
      // The four agents "Mis agentes" connects, with the app's logos.
      await expect(page.locator("#agent [data-brand]")).toHaveCount(4);
      // "Connect your agent" starts with the app: down to the downloads.
      await expect(page.locator("#agent .lk-landing-agent-cta a")).toHaveAttribute("href", "#ways");
      await expect(page.locator("#spreadsheet")).toHaveCount(0);
    });

    test("imports come from other apps, soon: Budge first, then Buddy", async ({ page }) => {
      await page.goto(l.path);
      const step = page
        .locator("#how")
        .getByRole("listitem")
        .filter({ has: page.getByRole("heading", { name: l.importStep }) });
      await expect(step).toContainText("Budge");
      await expect(step).toContainText("Buddy");
      const answer = page
        .locator("#faq details")
        .filter({ has: page.getByText(l.importQuestion, { exact: true }) });
      await expect(answer).toContainText("Budge");
      await expect(answer).toContainText("Buddy");
    });

    test("free forever and open source: both in the FAQ, no section of its own", async ({
      page,
    }) => {
      await page.goto(l.path);
      const free = page
        .locator("#faq details")
        .filter({ has: page.getByText(l.freeQuestion, { exact: true }) });
      await free.locator("summary").click();
      await expect(free).toContainText(l.freeAnswer);

      const open = page
        .locator("#faq details")
        .filter({ has: page.getByText(l.openQuestion, { exact: true }) });
      await open.locator("summary").click();
      await expect(open).toContainText("AGPL-3.0");
      const code = open.getByRole("link", { name: "GitHub" });
      await expect(code).toHaveAttribute("href", GITHUB);
      await expect(code).toHaveAttribute("target", "_blank");
      await expect(code).toHaveAttribute("rel", "noopener");
      await expect(code.locator(".sr-only")).toHaveText(l.newTab);

      await expect(page.locator("#open-source")).toHaveCount(0);
    });

    test("no what's next section: the header and the footer lead to the roadmap", async ({
      page,
    }) => {
      await page.goto(l.path);
      await expect(page.locator("#whats-next")).toHaveCount(0);
      await expect(page.locator("main")).not.toContainText(ROADMAP[l.locale].intro);
    });

    test("the footer links to the roadmap, and the header does on a wide screen", async ({
      page,
    }) => {
      const r = ROADMAP[l.locale];
      await page.goto(l.path);
      const footerLink = page.getByRole("contentinfo").getByRole("link", { name: r.navLink });
      await expect(footerLink).toHaveAttribute("href", r.path);
      await expect(footerLink).not.toHaveAttribute("aria-current", /.+/);
      // The active language is marked the same way on the landing.
      await expect(
        page.getByRole("contentinfo").getByRole("link", { name: l.name }),
      ).toHaveAttribute("aria-current", "true");
      const headerLink = page.getByRole("banner").getByRole("link", { name: r.navLink });
      // The phone header has no room for it (hidden, so not in the accessibility tree); from
      // 900px it sits among the section links.
      if ((page.viewportSize()?.width ?? 0) >= 900) {
        await expect(headerLink).toHaveAttribute("href", r.path);
        await expect(headerLink).toBeVisible();
        const names = await page
          .getByRole("banner")
          .getByRole("navigation")
          .getByRole("link")
          .allInnerTexts();
        expect(names.slice(0, 3)).toEqual([l.how, r.navLink, l.questions]);
      } else {
        await expect(headerLink).toHaveCount(0);
        await expect(page.locator("header a[href='" + r.path + "']")).toBeHidden();
      }
    });

    test("the FAQ opens without JavaScript", async ({ page }) => {
      await page.goto(l.path);
      const faq = page.locator("#faq");
      await expect(faq.getByRole("heading", { level: 2 })).toHaveText(l.faq);
      const questions = faq.locator("details");
      expect(await questions.count()).toBeGreaterThanOrEqual(6);
      const first = questions.first();
      await expect(first).not.toHaveAttribute("open");
      await first.locator("summary").click();
      await expect(first).toHaveAttribute("open");
      await expect(first.locator("summary + *")).toBeVisible();
    });

    test("the footer switches language on the same page and links to the legal pages", async ({
      page,
    }) => {
      await page.goto(l.path);
      const footer = page.getByRole("contentinfo");
      const switchLink = footer.getByRole("link", { name: l.other.name });
      await expect(switchLink).toHaveAttribute("href", l.other.path);
      await expect(switchLink).toHaveAttribute("hreflang", l.other.lang);
      await expect(
        footer.getByRole("link", { name: LEGAL[l.locale].privacy.link }),
      ).toHaveAttribute("href", LEGAL[l.locale].privacy.path);
      await expect(
        footer.getByRole("link", { name: LEGAL[l.locale].deleteAccount.link }),
      ).toHaveAttribute("href", LEGAL[l.locale].deleteAccount.path);
      await expect(footer).toContainText("© 2026 Wambito");

      await switchLink.click();
      await expect(page).toHaveURL(new RegExp(`${l.other.path}$`));
      await expect(page.locator("html")).toHaveAttribute("lang", l.other.lang);
    });

    test.describe(() => {
      // Axe runs asynchronously, so it needs JavaScript: keep it on but block the app's own
      // scripts, which leaves exactly the prerendered page (the inline theme script still picks
      // night from the dark color scheme).
      test.use({ javaScriptEnabled: true, colorScheme: "dark" });

      test("the prerendered page is accessible (axe, night theme)", async ({ page }) => {
        await page.route("**/assets/*.js", (route) => route.abort());
        await page.goto(l.path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
        await expectNoA11yViolations(page);
        await expectHeroContrast(page);
        await expectHeroTextContrast(page);
      });
    });

    test.describe(() => {
      // The inline theme script alone (the app's scripts are blocked): with nothing stored the page
      // is night even when the OS prefers light; only a stored "auto" follows the OS.
      test.use({ javaScriptEnabled: true, colorScheme: "light" });

      test("is night by default, even on a light OS", async ({ page }) => {
        await page.route("**/assets/*.js", (route) => route.abort());
        await page.goto(l.path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
      });

      test("follows the OS when the stored preference is auto", async ({ page }) => {
        await page.route("**/assets/*.js", (route) => route.abort());
        await page.addInitScript(() => localStorage.setItem("wambito.theme", "auto"));
        await page.goto(l.path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", "day");
      });
    });

    test("the header has the day/night switch next to sign-in", async ({ page }) => {
      await page.goto(l.path);
      const nav = page.getByRole("banner").getByRole("navigation");
      const toggle = nav.getByRole("button", { name: l.toggleToDay });
      await expect(toggle).toBeVisible();
      await expect(toggle).not.toHaveAttribute("aria-pressed");
      const signIn = nav.getByRole("link", { name: l.signIn });
      const [toggleBox, signInBox] = [await toggle.boundingBox(), await signIn.boundingBox()];
      expect(toggleBox?.width).toBeGreaterThanOrEqual(44);
      expect(toggleBox?.height).toBeGreaterThanOrEqual(44);
      // Same row, to the right of "Sign in".
      expect(Math.abs((toggleBox?.y ?? 0) - (signInBox?.y ?? 0))).toBeLessThan(24);
      expect(toggleBox?.x).toBeGreaterThan((signInBox?.x ?? 0) + (signInBox?.width ?? 0));
    });

    test.describe(() => {
      test.use({ javaScriptEnabled: true });

      for (const width of [320, 390, 1280]) {
        for (const theme of ["night", "day"] as const) {
          test(`the header fits at ${width}px, ${theme} theme`, async ({ page }) => {
            await expectHeaderFits(page, l.path, width, theme, l.signIn);
          });
        }
      }
    });

    test("fits the viewport and keeps every target at 44px", async ({ page }) => {
      await page.goto(l.path);
      await expectFitsTheViewport(page);
    });

    test("shows no Wambi in the hero or by the feature grid's title", async ({ page }) => {
      await page.goto(l.path);
      await expect(page.locator("#hero .lk-wambi")).toHaveCount(0);
      await expect(page.locator("#how .lk-wambi, #how [data-wambi-spot]")).toHaveCount(0);
    });

    test("keeps Wambi only in the closing, standing still", async ({ page }) => {
      await page.goto(l.path);
      // One spot, and no other Wambi anywhere in the page (not even in the demo chips).
      expect(
        await page
          .locator("[data-wambi-spot]")
          .evaluateAll((spots) => spots.map((spot) => (spot as HTMLElement).dataset.wambiSpot)),
      ).toEqual(["closing"]);
      // Only the closing's resting picture: no sprite anywhere.
      await expect(page.locator("main .lk-wambi")).toHaveCount(0);
      await expect(page.locator("#capture .lk-capture-notif").first()).toBeVisible();
      // The closing shows him resting, eyes closed: one still picture.
      const closing = page.locator("[data-wambi-spot='closing'] img");
      await expect(closing).toHaveAttribute("src", "/wambi/resting.webp");
      await expect(closing).toHaveAttribute("alt", "");
      // No traveling Wambi: nothing rolls in, follows the scroll or reacts to the pointer.
      await expect(page.locator("[data-wambi-traveler]")).toHaveCount(0);
      // He sits in the middle of the closing's one big button (his coin on its top edge, his legs
      // between the label's two halves), and the button stays pressable under him, named as it
      // reads; no demo button there.
      const cta = page.locator("#closing .lk-landing-seat-cta");
      await cta.scrollIntoViewIfNeeded();
      await expect(page.locator("#closing a")).toHaveCount(1);
      await expect(cta).toHaveAccessibleName(new RegExp(`^${l.download}`));
      await expect(cta).toHaveAttribute("href", "#ways");
      const [seat, wambi] = [await cta.boundingBox(), await closing.boundingBox()];
      if (!seat || !wambi) throw new Error("no closing seat");
      // Big enough to read as the page's sign-off: at least 150px, even on a phone.
      expect(wambi.width).toBeGreaterThanOrEqual(150);
      expect(wambi.y).toBeLessThan(seat.y);
      expect(wambi.y + wambi.height).toBeGreaterThan(seat.y);
      // His legs sit a little right of the button's centre (12% of his width), still over the gap.
      const legs = wambi.x + wambi.width * 0.66;
      expect(Math.abs(legs - (seat.x + seat.width / 2 + wambi.width * 0.12))).toBeLessThan(4);
      expect(
        await cta.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const under = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return el.contains(under);
        }),
      ).toBe(true);
    });
  });
}

test.describe("landing with JavaScript", () => {
  test.use({ javaScriptEnabled: true });

  for (const width of [375, 1280]) {
    test(`bring your history at ${width}px: the apps, an arrow down, then the count, one after the other`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const card = page.locator("#how .lk-landing-cards > li", {
        has: page.locator(".lk-landing-sources"),
      });
      const [file, arrow, count] = [
        card.locator(".lk-landing-sources"),
        card.locator(".lk-landing-arrow"),
        card.locator(".lk-landing-imported"),
      ];
      await card.scrollIntoViewIfNeeded();
      // The count waits for the apps and the arrow before it shows up and runs.
      await expect(count).toHaveAttribute("data-state", "waiting");
      await expect(count).toHaveAttribute("data-state", "done", { timeout: 6000 });
      // Stacked and centred: the apps on top, the arrow below them, pointing down, the count under it.
      const [a, b, c] = [
        await file.boundingBox(),
        await arrow.boundingBox(),
        await count.boundingBox(),
      ];
      if (!a || !b || !c) throw new Error("no import illustration");
      expect(b.y).toBeGreaterThanOrEqual(a.y + a.height - 1);
      expect(c.y).toBeGreaterThanOrEqual(b.y + b.height - 1);
      expect(Math.abs(a.x + a.width / 2 - (c.x + c.width / 2))).toBeLessThan(4);
      expect(await arrow.evaluate((el) => getComputedStyle(el).rotate)).toBe("90deg");
    });
  }

  test("at 1280px every feature card's illustration fills the card under its text, so a row lines up", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const cards = page.locator("#how .lk-landing-cards > li");
    await expect(cards).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      const card = cards.nth(i);
      const [box, text, demo] = [
        await card.boundingBox(),
        await card.locator("> p").boundingBox(),
        await card.locator(".lk-landing-demo").boundingBox(),
      ];
      if (!box || !text || !demo) throw new Error(`no card ${i}`);
      // No empty band: the illustration's box starts right under the text and ends at the foot.
      expect(demo.y - (text.y + text.height)).toBeLessThan(40);
      expect(box.y + box.height - (demo.y + demo.height)).toBeLessThan(40);
    }
    // Wherever the scroll stops, the cards of a row sit at the same height (they rise together).
    for (const row of [
      [0, 1, 2],
      [3, 4],
    ]) {
      await cards.nth(row[0] ?? 0).evaluate((el) => el.scrollIntoView({ block: "end" }));
      await page.waitForTimeout(100);
      const tops = await Promise.all(
        row.map(async (i) => (await cards.nth(i).boundingBox())?.y ?? 0),
      );
      expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(2);
    }
    // Five cards: the second row's two sit in the middle, under the gaps of the first row.
    const [a, c, d, e] = await Promise.all([0, 2, 3, 4].map((i) => cards.nth(i).boundingBox()));
    if (!a || !c || !d || !e) throw new Error("no cards");
    const middle = (a.x + c.x + c.width) / 2;
    expect(Math.abs((d.x + e.x + e.width) / 2 - middle)).toBeLessThan(2);
  });

  for (const theme of ["night", "day"] as const) {
    test(`two cards show real app screens in phones: insights and budgets (${theme})`, async ({
      page,
    }) => {
      await page.addInitScript((value) => localStorage.setItem("wambito.theme", value), theme);
      await page.goto("/");
      const phones = page.locator("#how .lk-landing-phone");
      await expect(phones).toHaveCount(2);
      for (const [index, shot, layer] of [
        [0, "insights", ".lk-landing-screen-ring"],
        [1, "budgets", ".lk-landing-screen-bars"],
      ] as const) {
        const phone = phones.nth(index);
        await phone.scrollIntoViewIfNeeded();
        // Only the theme in use is shown, and it loads: the screen and what moves over it.
        const screen = phone.locator(`.lk-landing-screen.is-${theme}`);
        await expect(screen).toBeVisible();
        await expect(phone.locator(".lk-landing-screen:visible")).toHaveCount(1);
        for (const img of await screen.locator("img").all()) {
          await expect
            .poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth))
            .toBeGreaterThan(0);
        }
        await expect(screen.locator(".lk-landing-screen-shot")).toHaveAttribute(
          "src",
          `/landing/${shot}-es-${theme}.webp`,
        );
        // The moving layer sits inside the screen.
        const [base, over] = [
          await screen.locator(".lk-landing-screen-shot").boundingBox(),
          await screen.locator(layer).boundingBox(),
        ];
        if (!base || !over) throw new Error(`no ${shot} screen or layer`);
        expect(over.x).toBeGreaterThanOrEqual(base.x);
        expect(over.x + over.width).toBeLessThanOrEqual(base.x + base.width + 1);
        expect(over.y).toBeGreaterThanOrEqual(base.y);
      }
    });
  }

  test("the header's language switch opens the same page in another language", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    const button = header.getByRole("button", { name: "ES, Idioma: Español", exact: true });
    await expect(button).toHaveText("ES");
    await expect(button).toHaveAttribute("aria-expanded", "false");

    // Escape closes it and gives focus back to the button.
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    const options = header.getByRole("link", { name: /^(Español|English|Italiano|Português)$/ });
    await expect(options).toHaveCount(4);
    await expect(header.getByRole("link", { name: "Español" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();
    await expect(options).toHaveCount(0);

    await button.click();
    await header.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const english = header.getByRole("button", { name: "EN, Language: English", exact: true });
    await expect(english).toHaveText("EN");
    await expect(english).toHaveAttribute("aria-expanded", "false");
  });

  for (const turn of [
    {
      path: "/",
      first: "lukas🇨🇴",
      next: "lana🇲🇽",
      flag: "🇲🇽",
      shown: "Wambi organiza tu lana🇲🇽 por ti.",
      message: "Wambi organiza tus lukas por ti.",
    },
    {
      path: "/en",
      first: "money",
      next: "bucks🇺🇸",
      flag: "🇺🇸",
      shown: "Wambi sorts out your bucks🇺🇸 for you.",
      message: "Wambi sorts out your money for you.",
    },
    {
      path: "/pt",
      first: "dinheiro",
      next: "grana🇧🇷",
      flag: "🇧🇷",
      shown: "O Wambi organiza a tua grana🇧🇷 por ti.",
      message: "O Wambi organiza o teu dinheiro por ti.",
    },
    {
      path: "/it",
      first: "soldi",
      next: "grana🇮🇹",
      flag: "🇮🇹",
      shown: "Wambi organizza la tua grana🇮🇹 per te.",
      message: "Wambi organizza i tuoi soldi per te.",
    },
  ]) {
    test(`the marker takes turns with what money is called elsewhere (${turn.path})`, async ({
      page,
    }) => {
      await page.goto(turn.path);
      const headline = page.getByRole("heading", { level: 1 });
      const shown = headline.locator("[aria-hidden='true']");
      const marker = shown.locator(".lk-landing-marker");
      await expect(marker).toHaveText(turn.first);

      await expect(marker).toHaveText(turn.next, { timeout: 5000 });
      await expect(shown.locator(".lk-landing-flag")).toHaveText(turn.flag);
      await expect(shown).toHaveText(turn.shown);
      // Assistive technology and search engines keep the message as it is.
      await expect(headline).toHaveAccessibleName(turn.message);
    });

    test(`the marker holds still under reduced motion (${turn.path})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(turn.path);
      await page.waitForTimeout(3500);
      await expect(page.locator("h1 [aria-hidden='true'] .lk-landing-marker")).toHaveText(
        turn.first,
      );
    });
  }

  test.describe("at 320px", () => {
    test.use({ viewport: { width: 320, height: 700 } });

    test("a longer word never moves the page: the headline keeps its height", async ({ page }) => {
      // "Wambi organizza le tue palanche🇮🇹 per te." can take more lines than the soldi one here.
      await page.goto("/it");
      const headline = page.getByRole("heading", { level: 1 });
      const height = async () => (await headline.boundingBox())?.height;
      const first = await height();
      await expect(headline.locator("[aria-hidden='true'] .lk-landing-marker")).toHaveText(
        "palanche🇮🇹",
        { timeout: 12_000 },
      );
      expect(await height()).toBe(first);
    });
  });

  test("hydrates cleanly and keeps the page when switching language", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
      "Wambi organiza tus lukas por ti.",
    );

    await page.getByRole("contentinfo").getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
      "Wambi sorts out your money for you.",
    );
    await expect(page).toHaveTitle(/The expense app you don't have to use/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${ORIGIN}/en`);
    expect(errors).toEqual([]);
  });

  test("lists the four languages, each in its own name, and switches between them", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/it");
    await page.waitForLoadState("networkidle");
    const footer = page.getByRole("contentinfo");
    await expect(footer.locator(".lk-landing-langs a")).toHaveText([
      "Español",
      "English",
      "Italiano",
      "Português",
    ]);
    for (const [name, code] of [
      ["Español", "es"],
      ["English", "en"],
      ["Italiano", "it"],
      ["Português", "pt"],
    ] as const) {
      await expect(footer.getByRole("link", { name })).toHaveAttribute("hreflang", code);
    }
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
      "Wambi organizza i tuoi soldi per te.",
    );

    await footer.getByRole("link", { name: "Português" }).click();
    await expect(page).toHaveURL(/\/pt$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
      "O Wambi organiza o teu dinheiro por ti.",
    );
    await expect(page.locator("html")).toHaveAttribute("lang", "pt");

    await footer.getByRole("link", { name: "Español" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
      "Wambi organiza tus lukas por ti.",
    );
    expect(errors).toEqual([]);
  });

  for (const l of LOCALES) {
    test(`is accessible in the day theme (${l.locale})`, async ({ page }) => {
      // Night is the default: day comes from the stored choice (what the switch saves).
      await page.addInitScript(() => localStorage.setItem("wambito.theme", "day"));
      await page.goto(l.path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "day");
      await expect(
        page.getByRole("banner").getByRole("button", { name: l.toggleToNight }),
      ).toBeVisible();
      await expectNoA11yViolations(page);
      await expectHeroContrast(page);
      await expectHeroTextContrast(page);
    });

    test(`the switch changes the theme and it persists after a reload (${l.locale})`, async ({
      page,
    }) => {
      await page.goto(l.path);
      await page.waitForLoadState("networkidle");
      const html = page.locator("html");
      await expect(html).toHaveAttribute("data-theme", "night");

      const header = page.getByRole("banner");
      await header.getByRole("button", { name: l.toggleToDay }).click();
      await expect(html).toHaveAttribute("data-theme", "day");
      expect(await page.evaluate(() => localStorage.getItem("wambito.theme"))).toBe("day");

      // The bootstrap script applies it before paint; the switch then offers the way back.
      await page.reload();
      await expect(html).toHaveAttribute("data-theme", "day");
      await page.waitForLoadState("networkidle");
      await header.getByRole("button", { name: l.toggleToNight }).click();
      await expect(html).toHaveAttribute("data-theme", "night");
      expect(await page.evaluate(() => localStorage.getItem("wambito.theme"))).toBe("night");
    });
  }
});

for (const l of LOCALES) {
  const r = ROADMAP[l.locale];
  const self = `${ORIGIN}${r.path}`;

  test.describe(`roadmap (${l.locale})`, () => {
    test("the prerendered HTML carries the plan, without JavaScript", async ({ page, request }) => {
      const html = (await (await request.get(r.path)).text()).replaceAll("&#x27;", "'");
      expect(html).toContain(`<html lang="${l.locale}"`);
      expect(html).toContain(r.intro);
      for (const column of r.columns) {
        expect(html).toContain(column.label);
        for (const item of column.items) expect(html).toContain(item);
      }

      await page.goto(r.path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(r.title);
      await expect(page.getByRole("main")).toContainText(r.intro);
      await expect(page).toHaveTitle(new RegExp(r.titlePart));
    });

    test("shows a column per status that has items, with its items", async ({ page }) => {
      await page.goto(r.path);
      const main = page.getByRole("main");
      // Only the columns with items render (every status has some since the demo went live).
      await expect(main.getByRole("heading", { level: 2 })).toHaveText(
        r.columns.map((column) => column.label),
      );
      for (const column of r.columns) {
        const section = main.getByRole("region", { name: column.label });
        await expect(section.getByRole("heading", { level: 3 })).toHaveText(column.items);
        await expect(section.getByRole("listitem")).toHaveCount(column.items.length);
        // Each item: a glyph, its title and one line.
        for (const card of await section.getByRole("listitem").all()) {
          expect(await card.locator("p").count()).toBe(1);
          expect(((await card.locator("p").innerText()) ?? "").trim().length).toBeGreaterThan(8);
          await expect(card.locator(".lk-landing-icon")).toHaveAttribute("aria-hidden", "true");
          expect(
            (await card.locator(".lk-landing-icon").innerText()).trim().length,
          ).toBeGreaterThan(0);
        }
      }
    });

    test("is one column on a phone and side by side on a desktop", async ({ page }) => {
      await page.goto(r.path);
      const sections = page.getByRole("main").getByRole("region");
      await expect(sections).toHaveCount(r.columns.length);
      const boxes = await sections.evaluateAll((nodes) =>
        nodes.map((node) => {
          const box = node.getBoundingClientRect();
          return { left: box.left, top: box.top };
        }),
      );
      const wide = (page.viewportSize()?.width ?? 0) >= 900;
      const tops = new Set(boxes.map((box) => Math.round(box.top)));
      const lefts = new Set(boxes.map((box) => Math.round(box.left)));
      if (wide) {
        expect(tops.size).toBe(1);
        expect(lefts.size).toBe(boxes.length);
      } else {
        expect(tops.size).toBe(boxes.length);
        expect(lefts.size).toBe(1);
      }
    });

    test("promises no dates, asks for no proposals or votes and is not a game", async ({
      page,
      request,
    }) => {
      const html = (await (await request.get(r.path)).text()).replaceAll("&#x27;", "'");
      // The page's words as a crawler reads them: no scripts, no tags (asset names have hashes).
      const withoutScripts = html
        .replace(/<script[\s\S]*?<\/script>/g, "")
        .replace(/<[^>]+>/g, " ")
        // The copyright year is the one year on the page.
        .replace(/©\s*\d{4}/, "©");
      await page.goto(r.path);
      const text = await page.getByRole("main").evaluate((main) => main.textContent ?? "");
      const forbidden = [
        ...l.banned,
        /\b(20\d\d|Q[1-4])\b/,
        /discussions/i,
        /\bvot(a|o|e|ar|ing|es)\b/i,
        /\bpropon(e|er|ga)\b|\bpropose\b/i,
      ];
      for (const pattern of forbidden) {
        expect(text).not.toMatch(pattern);
        expect(withoutScripts).not.toMatch(pattern);
      }
      // The only links in the content are the header's and the footer's: none leads out.
      await expect(page.getByRole("main").getByRole("link")).toHaveCount(0);
      expect(
        await page
          .locator("a[href]")
          .evaluateAll((nodes) =>
            nodes
              .map((node) => node.getAttribute("href") ?? "")
              .filter((href) => /github/i.test(href)),
          ),
      ).toEqual([]);
    });

    test("names the product Wambito in the text, the title and the share tags", async ({
      page,
      request,
    }) => {
      await page.goto(r.path);
      const seen = await page.evaluate(() => {
        const attributes = [...document.querySelectorAll("[aria-label], [alt], [title]")].flatMap(
          (element) =>
            ["aria-label", "alt", "title"].map((name) => element.getAttribute(name) ?? ""),
        );
        const meta = [...document.querySelectorAll("head meta[content]")].map(
          (element) => element.getAttribute("content") ?? "",
        );
        const body = document.body.cloneNode(true) as HTMLElement;
        for (const script of body.querySelectorAll("script, style")) script.remove();
        return { body: body.textContent ?? "", title: document.title, attributes, meta };
      });
      expect(seen.body).toContain("Wambito");
      expect(seen.title).toContain("Wambito");
      const everything = [seen.body, seen.title, ...seen.attributes, ...seen.meta].join("\n");
      expect(everything).not.toMatch(/Luk(?:itas)|\bLuk(?:as)\b/);
      const html = await (await request.get(r.path)).text();
      expect(html.replace(/<script[\s\S]*?<\/script>/g, "")).not.toMatch(
        /Luk(?:itas)|\bLuk(?:as)\b/,
      );
      await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
        "content",
        "Wambito",
      );
    });

    test("has its own SEO tags: title, description, Open Graph, canonical and hreflang", async ({
      page,
    }) => {
      await page.goto(r.path);
      const head = page.locator("head");
      const description = head.locator('meta[name="description"]');
      await expect(description).toHaveAttribute("content", /.{60,}/);
      await expect(description).toHaveAttribute("content", r.description);
      await expect(head.locator('link[rel="canonical"]')).toHaveAttribute("href", self);
      await expect(head.locator('link[rel="alternate"][hreflang="es"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/roadmap`,
      );
      await expect(head.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/en/roadmap`,
      );
      await expect(head.locator('link[rel="alternate"][hreflang="it"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/it/roadmap`,
      );
      await expect(head.locator('link[rel="alternate"][hreflang="pt"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/pt/roadmap`,
      );
      await expect(head.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
        "href",
        `${ORIGIN}/roadmap`,
      );
      await expect(head.locator('meta[property="og:title"]')).toHaveAttribute(
        "content",
        new RegExp(r.titlePart),
      );
      await expect(head.locator('meta[property="og:description"]')).toHaveAttribute(
        "content",
        r.description,
      );
      await expect(head.locator('meta[property="og:url"]')).toHaveAttribute("content", self);
      await expect(head.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
      await expect(head.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        `${ORIGIN}/og-${l.locale}.png`,
      );
      await expect(head.locator('meta[name="twitter:card"]')).toHaveAttribute(
        "content",
        "summary_large_image",
      );
    });

    test("has the landing's header and footer: logo home, sign-in, theme switch, language", async ({
      page,
    }) => {
      await page.goto(r.path);
      const header = page.getByRole("banner");
      await expect(header.getByRole("link", { name: r.logo })).toHaveAttribute("href", l.path);
      await expect(header.getByRole("link", { name: l.signIn })).toHaveAttribute(
        "href",
        `/sign-in?lang=${l.locale}`,
      );
      await expect(header.getByRole("button", { name: l.toggleToDay })).toBeVisible();
      if ((page.viewportSize()?.width ?? 0) >= 900) {
        const link = header.getByRole("link", { name: r.navLink });
        await expect(link).toHaveAttribute("aria-current", "page");
        // The section links lead back to the landing's sections.
        await expect(header.getByRole("link", { name: l.how })).toHaveAttribute(
          "href",
          `${l.path}#how`,
        );
      }
      const footer = page.getByRole("contentinfo");
      await expect(footer.getByRole("link", { name: r.navLink })).toHaveAttribute(
        "aria-current",
        "page",
      );
      // Only the page link is "current": the active language is marked another way.
      await expect(footer.locator('a[aria-current="page"]')).toHaveCount(1);
      await expect(footer.getByRole("link", { name: l.name })).toHaveAttribute(
        "aria-current",
        "true",
      );
      await expect(
        footer.getByRole("link", { name: LEGAL[l.locale].privacy.link }),
      ).toHaveAttribute("href", LEGAL[l.locale].privacy.path);
      await expect(footer).toContainText("© 2026 Wambito");

      // The language switch keeps the page.
      const switchLink = footer.getByRole("link", { name: l.other.name });
      await expect(switchLink).toHaveAttribute("href", r.otherPath);
      await switchLink.click();
      await expect(page).toHaveURL(new RegExp(`${r.otherPath}$`));
      await expect(page.locator("html")).toHaveAttribute("lang", l.other.lang);
    });

    test("fits the viewport and keeps every target at 44px", async ({ page }) => {
      await page.goto(r.path);
      await expectFitsTheViewport(page);
    });

    test.describe("at 320px", () => {
      test.use({ viewport: { width: 320, height: 700 } });

      test("nothing overflows", async ({ page }) => {
        await page.goto(r.path);
        await expectFitsTheViewport(page);
      });

      test("the landing does not overflow either", async ({ page }) => {
        await page.goto(l.path);
        await expectFitsTheViewport(page);
      });
    });

    test.describe(() => {
      test.use({ javaScriptEnabled: true, colorScheme: "dark" });

      test("the prerendered page is accessible (axe, night theme)", async ({ page }) => {
        await page.route("**/assets/*.js", (route) => route.abort());
        await page.goto(r.path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
        await expectNoA11yViolations(page);
      });
    });

    test.describe(() => {
      test.use({ javaScriptEnabled: true });

      test("is accessible in the day theme and hydrates cleanly", async ({ page }) => {
        const errors: string[] = [];
        page.on("console", (message) => {
          if (message.type() === "error") errors.push(message.text());
        });
        page.on("pageerror", (error) => errors.push(error.message));
        await page.addInitScript(() => localStorage.setItem("wambito.theme", "day"));
        await page.goto(r.path);
        await page.waitForLoadState("networkidle");
        await expect(page.locator("html")).toHaveAttribute("data-theme", "day");
        await expectNoA11yViolations(page);
        expect(errors).toEqual([]);
      });

      test("the landing's footer opens the roadmap and the logo comes back", async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(l.path);
        await page.waitForLoadState("networkidle");
        await page.getByRole("contentinfo").getByRole("link", { name: r.navLink }).click();
        await expect(page).toHaveURL(new RegExp(`${r.path}$`));
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(r.title);
        await expect(page.locator("html")).toHaveAttribute("lang", l.locale);
        await page.getByRole("banner").getByRole("link", { name: r.logo }).click();
        await expect(page).toHaveURL(new RegExp(`${l.path === "/" ? "/" : l.path}$`));
        expect(errors).toEqual([]);
      });
    });
  });
}

for (const l of LOCALES) {
  const legal = LEGAL[l.locale];

  test.describe(`legal pages (${l.locale})`, () => {
    for (const key of ["privacy", "deleteAccount"] as const) {
      const page_ = legal[key];

      test(`${page_.path} is prerendered, 200, with its heading, and the footer leads to it`, async ({
        page,
        request,
      }) => {
        const response = await request.get(page_.path);
        expect(response.status()).toBe(200);
        expect(await response.text()).toContain(`<html lang="${l.locale}"`);

        await page.goto(l.path);
        await page
          .getByRole("contentinfo")
          .getByRole("link", { name: page_.link, exact: true })
          .click();
        await expect(page).toHaveURL(new RegExp(`${page_.path}$`));
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(page_.title);
        // The page's own footer marks it as the current one.
        await expect(
          page.getByRole("contentinfo").getByRole("link", { name: page_.link, exact: true }),
        ).toHaveAttribute("aria-current", "page");
      });
    }
  });
}

/** Automatic capture: the landing's card and its "how it works" page, per language. */
const CAPTURE = {
  es: {
    path: "/automatic-capture",
    card: "¡Wambi anota los gastos por ti!",
    link: "¿Cómo funciona?",
    title: "¿Cómo funciona la captura automática?",
    soon: "Pronto en la app de Android.",
  },
  en: {
    path: "/en/automatic-capture",
    card: "Wambi logs your expenses for you!",
    link: "How does it work?",
    title: "How does automatic capture work?",
    soon: "Soon in the Android app.",
  },
  it: {
    path: "/it/automatic-capture",
    card: "Wambi annota le spese per te!",
    link: "Come funziona?",
    title: "Come funziona la cattura automatica?",
    soon: "Presto nell’app Android.",
  },
  pt: {
    path: "/pt/automatic-capture",
    card: "O Wambi regista as despesas por ti!",
    link: "Como funciona?",
    title: "Como funciona a captura automática?",
    soon: "Em breve na app Android.",
  },
} as const;

for (const l of LOCALES) {
  const c = CAPTURE[l.locale];

  test.describe(`automatic capture (${l.locale})`, () => {
    test("the landing leads with it right under the hero, no badge, and a real link to the page", async ({
      page,
    }) => {
      await page.goto(l.path);
      const sections = await page
        .locator("main > section")
        .evaluateAll((nodes) => nodes.map((node) => node.id));
      expect(sections.slice(0, 4)).toEqual(["hero", "capture", "how", "agent"]);
      const section = page.locator("#capture");
      await expect(section.getByRole("heading", { level: 2, name: c.card })).toBeVisible();
      await expect(section.locator(".lk-landing-soon")).toHaveCount(0);
      await expect(section.getByRole("link", { name: c.link })).toHaveAttribute("href", c.path);
      // The feature grid holds five cards: none of them the capture, nor signing in (the FAQ's).
      await expect(page.locator("#how ul.is-how > li")).toHaveCount(5);
    });

    test("the page works without JavaScript: five steps, five scenes, the soon line", async ({
      page,
      request,
    }) => {
      const response = await request.get(c.path);
      expect(response.status()).toBe(200);
      expect(await response.text()).toContain(`<html lang="${l.locale}"`);
      await page.goto(c.path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(c.title);
      await expect(page.getByRole("heading", { level: 2 })).toHaveCount(5);
      await expect(page.locator("img.lk-capture-scene")).toHaveCount(5);
      await expect(page.getByText(c.soon, { exact: true })).toBeVisible();
      await expect(
        page.getByRole("contentinfo").getByRole("link", { name: l.other.name }),
      ).toHaveAttribute("href", CAPTURE[l.other.lang].path);
    });

    test("the how-it-works page on a computer: each step's text beside its picture, sides taking turns", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(c.path);
      await expectFitsTheViewport(page);
      const steps = page.locator(".lk-capture-steps > li");
      await expect(steps).toHaveCount(5);
      const sides: string[] = [];
      for (const i of [0, 1, 2, 3]) {
        const step = steps.nth(i);
        const [title, demo] = [
          await step.locator("h2").boundingBox(),
          await step.locator(".lk-capture-demo").boundingBox(),
        ];
        if (!title || !demo) throw new Error(`no step ${i}`);
        // Side by side: they overlap in height, not in width.
        expect(demo.y).toBeLessThan(title.y + title.height);
        const textLeft = title.x < demo.x;
        expect(textLeft ? title.x + title.width <= demo.x : demo.x + demo.width <= title.x).toBe(
          true,
        );
        sides.push(textLeft ? "text-left" : "text-right");
      }
      expect(sides).toEqual(["text-left", "text-right", "text-left", "text-right"]);
      // The last step has no picture of its own: its text sits in the middle.
      const last = steps.nth(4);
      const [card, lastTitle] = [await last.boundingBox(), await last.locator("h2").boundingBox()];
      if (!card || !lastTitle) throw new Error("no last step");
      expect(Math.abs(lastTitle.x + lastTitle.width / 2 - (card.x + card.width / 2))).toBeLessThan(
        4,
      );
    });

    test.describe("at 320px", () => {
      test.use({ viewport: { width: 320, height: 700 } });

      test("nothing overflows on the page nor on #how", async ({ page }) => {
        await page.goto(c.path);
        await expectFitsTheViewport(page);
        await page.goto(l.path);
        await expectFitsTheViewport(page);
      });
    });

    test("on a phone the picture comes first, then the title; on a desktop, side by side", async ({
      page,
    }) => {
      const top = async () => {
        const [picture, title] = [
          await page.locator("#capture .lk-landing-capture-play").boundingBox(),
          await page.locator("#capture h2").boundingBox(),
        ];
        if (!picture || !title) throw new Error("no capture picture or title");
        return { picture, title };
      };
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(l.path);
      const phone = await top();
      expect(phone.picture.y + phone.picture.height).toBeLessThanOrEqual(phone.title.y);
      await page.setViewportSize({ width: 1280, height: 900 });
      const desktop = await top();
      expect(desktop.title.x).toBeLessThan(desktop.picture.x);
    });
  });
}

test("the language switch on the privacy policy keeps the page", async ({ page }) => {
  await page.goto("/it/privacy");
  const pt = page.getByRole("contentinfo").getByRole("link", { name: "Português" });
  await expect(pt).toHaveAttribute("href", "/pt/privacy");
  await pt.click();
  await expect(page).toHaveURL(/\/pt\/privacy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(LEGAL.pt.privacy.title);
});

test.describe("static files", () => {
  test("robots.txt, sitemap.xml and the Open Graph images are served", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Sitemap: https://wambito.test/sitemap.xml");
    expect(robots).toContain("Disallow: /app");

    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("<loc>https://wambito.test/</loc>");
    expect(sitemap).toContain("<loc>https://wambito.test/en</loc>");
    expect(sitemap).toContain('hreflang="x-default"');
    expect(sitemap).toContain("<loc>https://wambito.test/roadmap</loc>");
    expect(sitemap).toContain("<loc>https://wambito.test/en/roadmap</loc>");
    for (const path of ["/it", "/pt", "/it/roadmap", "/pt/roadmap"]) {
      expect(sitemap).toContain(`<loc>https://wambito.test${path}</loc>`);
    }
    for (const entry of Object.values(LEGAL)) {
      for (const key of ["privacy", "deleteAccount"] as const) {
        expect(sitemap).toContain(`<loc>https://wambito.test${entry[key].path}</loc>`);
      }
    }

    for (const locale of ["es", "en", "it", "pt"]) {
      const image = await request.get(`/og-${locale}.png`);
      expect(image.headers()["content-type"]).toBe("image/png");
      const bytes = await image.body();
      // PNG IHDR: width and height are big-endian at bytes 16 and 20.
      expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
    }
  });
});
