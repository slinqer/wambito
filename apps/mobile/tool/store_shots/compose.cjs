#!/usr/bin/env node
// The store listing images from the raw screenshots (tool/store_shots/run.sh) and Wambi's art:
// each phone screenshot is framed on the brand's night plum with a headline in the listing's
// language and Wambi beside it (1080×1920, 9:16), and the feature graphic (1024×500) is Wambi and the
// wordmark, no other text, the same in every locale. Rendered with the web app's Playwright Chromium
// and the brand fonts (Fredoka, Nunito), then written as JPEG (Play and F-Droid take it; a PNG of a
// 3D-rendered Wambi is several times bigger).
//
//   node apps/mobile/tool/store_shots/compose.cjs [--only <listing>]
//
// Reads apps/mobile/build/store_shots/<device locale>/*.png and docs/brand/wambi-store-*.webp; writes
// apps/mobile/fastlane/metadata/android/<listing>/images/{phoneScreenshots/*.jpg,featureGraphic.jpg}.
// Needs `magick` (ImageMagick) for the JPEG step.

const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const { spawnSync } = require("node:child_process");
const { agentsArt, autoArt, lockArt } = require("./illustrations.cjs");

const ROOT = path.resolve(__dirname, "../../../..");
const MOBILE = path.join(ROOT, "apps/mobile");
const META = path.join(MOBILE, "fastlane/metadata/android");
const RAW = path.join(MOBILE, "build/store_shots");
const BRAND = path.join(ROOT, "docs/brand");
const webRequire = createRequire(path.join(ROOT, "apps/web/package.json"));

/** Listing folder → the device locale its screenshots were taken in (its currency). */
const LISTINGS = {
  "es-419": "es-CO",
  "es-ES": "es-ES",
  "en-US": "en-US",
  "it-IT": "it-IT",
  "pt-PT": "pt-PT",
};

/**
 * The screens, in listing order: an illustration (`art`, from illustrations.cjs) or a raw
 * screenshot (`shot`) with Wambi's pose beside it; `name` names the listing file after its number.
 */
const SCREENS = [
  { name: "auto", art: "auto", wambi: "wambi-capture-step4.webp" },
  { name: "home", shot: "1_home", wambi: "home" },
  { name: "agents", art: "agents", wambi: "wambi-capture-step1.webp" },
  { name: "insights", shot: "6_insights", wambi: "insights" },
  { name: "review", shot: "2_auto", wambi: "review" },
  { name: "budgets", shot: "5_budgets", wambi: "budget" },
  { name: "lock", art: "lock", wambi: "e2e/wambi-e2e-step1.webp" },
  { name: "capture", shot: "3_capture", wambi: "voice" },
];

/** [headline, line under it] per screen, in SCREENS order. */
const WORDS = {
  "es-419": [
    ["Tus gastos se anotan solos", "Pagas como siempre y Wambi lo anota"],
    ["Tu mes, claro de un vistazo", "Cuánto llevas, qué viene y qué te queda"],
    ["Pregúntale a tu IA", "ChatGPT, Claude o Grok, conectados a tus cuentas"],
    ["Mira en qué se te va la plata", "Tu mes por categoría, sin hojas de cálculo"],
    ["Tú solo confirmas", "Un toque y queda guardado"],
    ["Presupuestos que se entienden", "Mira cuánto te queda en cada categoría"],
    ["Tus datos, bajo llave", "Cifrados en tu teléfono: ni nosotros podemos verlos"],
    ["Dilo o escríbelo", "«15 mil en almuerzo y 3 lukas en uber»: listo"],
  ],
  "es-ES": [
    ["Tus gastos se apuntan solos", "Pagas como siempre y Wambi lo apunta"],
    ["Tu mes, claro de un vistazo", "Cuánto llevas, qué viene y qué te queda"],
    ["Pregúntale a tu IA", "ChatGPT, Claude o Grok, conectados a tus cuentas"],
    ["Mira en qué se va tu dinero", "Tu mes por categoría, sin hojas de cálculo"],
    ["Tú solo confirmas", "Un toque y queda guardado"],
    ["Presupuestos que se entienden", "Mira cuánto te queda en cada categoría"],
    ["Tus datos, bajo llave", "Cifrados en tu móvil: ni nosotros podemos verlos"],
    ["Dilo o escríbelo", "«12 euros en el súper y 3 en el metro»: listo"],
  ],
  "en-US": [
    ["Expenses that log themselves", "Pay as usual and Wambi writes it down"],
    ["Your month, clear at a glance", "What you've spent, what's due, what's left"],
    ["Ask your AI", "ChatGPT, Claude or Grok, connected to your budget"],
    ["See where your money goes", "Your month by category, no spreadsheets"],
    ["You just confirm", "One tap and it's saved"],
    ["Budgets that make sense", "See what's left in every category"],
    ["Your data, under lock and key", "Encrypted on your phone: not even we can see it"],
    ["Say it or type it", "“15 on lunch and 3 on the bus”: done"],
  ],
  "it-IT": [
    ["Le spese si annotano da sole", "Paghi come sempre e Wambi le annota"],
    ["Il tuo mese, chiaro a colpo d'occhio", "Quanto hai speso, cosa arriva, cosa resta"],
    ["Chiedi alla tua IA", "ChatGPT, Claude o Grok, collegati ai tuoi conti"],
    ["Scopri dove vanno i tuoi soldi", "Il tuo mese per categoria, senza fogli di calcolo"],
    ["Tu confermi e basta", "Un tocco ed è salvato"],
    ["Budget che si capiscono", "Guarda quanto resta in ogni categoria"],
    ["I tuoi dati, sotto chiave", "Cifrati sul telefono: nemmeno noi possiamo vederli"],
    ["Dillo o scrivilo", "«12 euro di spesa e 3 di autobus»: fatto"],
  ],
  "pt-PT": [
    ["As despesas registam-se sozinhas", "Pagas como sempre e o Wambi regista"],
    ["O teu mês, claro num relance", "Quanto gastaste, o que vem e o que sobra"],
    ["Pergunta à tua IA", "ChatGPT, Claude ou Grok, ligados às tuas contas"],
    ["Vê para onde vai o teu dinheiro", "O teu mês por categoria, sem folhas de cálculo"],
    ["Só tens de confirmar", "Um toque e fica guardado"],
    ["Orçamentos que se percebem", "Vê quanto sobra em cada categoria"],
    ["Os teus dados, a sete chaves", "Encriptados no telemóvel: nem nós os conseguimos ver"],
    ["Di-lo ou escreve-o", "«12 euros no supermercado e 3 no metro»: feito"],
  ],
};

/** The AI assistants illustration per listing: a question about the budget and its answer. */
const AGENTS_CHAT = {
  "es-419": ["¿Cuánto llevo en comida este mes?", "$412.000. Te quedan $88.000 de tu presupuesto."],
  "es-ES": ["¿Cuánto llevo en comida este mes?", "312,40 €. Te quedan 37,60 € de tu presupuesto."],
  "en-US": [
    "How much have I spent on food this month?",
    "$186.20. You have $33.80 left in that budget.",
  ],
  "it-IT": ["Quanto ho speso in cibo questo mese?", "287,50 €. Ti restano 72,50 € di budget."],
  "pt-PT": ["Quanto gastei em comida este mês?", "264,30 €. Ainda tens 55,70 € no orçamento."],
};

/** The automatic capture illustration per listing: the payment notifications and the badge. */
const AUTO = {
  "es-419": {
    ok: "Anotado",
    notes: [
      { app: "nequi", amount: "−$32.000", merchant: "Rappi" },
      { app: "bancolombia", amount: "−$87.000", merchant: "Éxito" },
      { app: "google_wallet", amount: "−$14.000", merchant: "Juan Valdez" },
    ],
  },
  "es-ES": {
    ok: "Apuntado",
    notes: [
      { app: "revolut", amount: "−23,00 €", merchant: "Mercadona" },
      { app: "google_wallet", amount: "−4,00 €", merchant: "Café Central" },
      { app: "revolut", amount: "−12,00 €", merchant: "Renfe" },
    ],
  },
  "en-US": {
    ok: "Logged",
    notes: [
      { app: "google_wallet", amount: "−$6.00", merchant: "Blue Bottle Coffee" },
      { app: "revolut", amount: "−$38.00", merchant: "Trader Joe's" },
      { app: "google_wallet", amount: "−$14.00", merchant: "Lyft" },
    ],
  },
  "it-IT": {
    ok: "Annotato",
    notes: [
      { app: "revolut", amount: "−27,00 €", merchant: "Esselunga" },
      { app: "google_wallet", amount: "−3,00 €", merchant: "Bar Roma" },
      { app: "revolut", amount: "−15,00 €", merchant: "Trenitalia" },
    ],
  },
  "pt-PT": {
    ok: "Registado",
    notes: [
      { app: "mbway", amount: "−26,00 €", merchant: "Pingo Doce" },
      { app: "activobank", amount: "−45,00 €", merchant: "Galp" },
      { app: "google_wallet", amount: "−4,00 €", merchant: "Pastelaria Aurora" },
      { app: "revolut", amount: "−9,00 €", merchant: "Uber" },
    ],
  },
};

const dataUrl = (file, type) => `data:${type};base64,${fs.readFileSync(file).toString("base64")}`;
const font = (pkg, file) =>
  dataUrl(
    path.join(path.dirname(webRequire.resolve(`${pkg}/package.json`)), "files", file),
    "font/woff2",
  );
const FONTS = `
@font-face { font-family: Fredoka; font-weight: 700; src: url(${font("@fontsource/fredoka", "fredoka-latin-700-normal.woff2")}); }
@font-face { font-family: Nunito; font-weight: 700; src: url(${font("@fontsource/nunito", "nunito-latin-700-normal.woff2")}); }
`;

/** Night plum, as the landing's hero: a soft violet glow over a deep plum. */
const BACKGROUND = `radial-gradient(120% 70% at 20% 0%, #3d2470 0%, #24133f 55%, #170c29 100%)`;

const sparkles = (spots) =>
  spots
    .map(
      ([x, y, s, c]) =>
        `<svg style="position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s}px" viewBox="0 0 24 24"><path fill="${c}" d="M12 0c1 6.5 5.5 11 12 12-6.5 1-11 5.5-12 12-1-6.5-5.5-11-12-12C6.5 11 11 6.5 12 0Z"/></svg>`,
    )
    .join("");

function screenshotHtml({ headline, line, shot, wambi, flip }) {
  return `<!doctype html><html><head><style>${FONTS}
  * { margin: 0; box-sizing: border-box; }
  body { width: 1080px; height: 1920px; overflow: hidden; position: relative; background: ${BACKGROUND}; }
  h1 { position: absolute; top: 110px; left: 80px; right: 80px; text-align: center; font: 700 82px/1.08 Fredoka;
       color: #fff6d6; letter-spacing: -0.5px; text-wrap: balance; }
  p { position: absolute; top: 330px; left: 110px; right: 110px; text-align: center; font: 700 40px/1.3 Nunito;
      color: #c9b8ff; text-wrap: balance; }
  .phone { position: absolute; left: 50%; top: 520px; width: 660px; height: 1467px; margin-left: -330px;
           border-radius: 74px; background: #0b0614; padding: 18px;
           box-shadow: 0 40px 90px rgba(0,0,0,.55), 0 0 0 3px #4a3a6e inset; }
  .phone img { width: 624px; height: 1387px; border-radius: 58px; display: block; object-fit: cover; object-position: top; }
  .wambi { position: absolute; bottom: -10px; ${flip ? "right: -30px" : "left: -30px"}; width: 330px; height: 330px;
           filter: drop-shadow(0 24px 30px rgba(0,0,0,.45)); }
  .glow { position: absolute; bottom: -120px; ${flip ? "right" : "left"}: -120px; width: 620px; height: 620px;
          background: radial-gradient(circle, rgba(250,196,23,.28), rgba(250,196,23,0) 65%); }
  </style></head><body>
  ${sparkles([
    [90, 470, 34, "#fac417"],
    [960, 250, 28, "#fac417"],
    [980, 640, 22, "#7ef0c0"],
    [60, 980, 20, "#ff8fd8"],
  ])}
  <h1>${headline}</h1><p>${line}</p>
  <div class="glow"></div>
  <div class="phone"><img src="${dataUrl(shot, "image/png")}"></div>
  <img class="wambi" src="${dataUrl(wambi, "image/webp")}">
  </body></html>`;
}

/** An illustrated screen: the same night plum, headline and line, with [art] below them. */
function artHtml({ headline, line, art }) {
  return `<!doctype html><html><head><style>${FONTS}
  * { margin: 0; box-sizing: border-box; }
  body { width: 1080px; height: 1920px; overflow: hidden; position: relative; background: ${BACKGROUND}; }
  h1 { position: absolute; top: 110px; left: 80px; right: 80px; text-align: center; font: 700 82px/1.08 Fredoka;
       color: #fff6d6; letter-spacing: -0.5px; text-wrap: balance; }
  p { position: absolute; top: 330px; left: 110px; right: 110px; text-align: center; font: 700 40px/1.3 Nunito;
      color: #c9b8ff; text-wrap: balance; }
  </style></head><body>
  ${sparkles([
    [90, 470, 34, "#fac417"],
    [960, 250, 28, "#fac417"],
    [980, 640, 22, "#7ef0c0"],
    [60, 980, 20, "#ff8fd8"],
  ])}
  <h1>${headline}</h1><p>${line}</p>
  ${art}
  </body></html>`;
}

function featureHtml({ wambi, logo }) {
  return `<!doctype html><html><head><style>
  * { margin: 0; }
  body { width: 1024px; height: 500px; overflow: hidden; position: relative; background: ${BACKGROUND}; }
  .wambi { position: absolute; left: 70px; top: 30px; width: 440px; height: 440px; filter: drop-shadow(0 20px 26px rgba(0,0,0,.45)); }
  .glow { position: absolute; left: -40px; top: -80px; width: 660px; height: 660px;
          background: radial-gradient(circle, rgba(250,196,23,.25), rgba(250,196,23,0) 62%); }
  .logo { position: absolute; left: 500px; top: 175px; width: 450px; }
  </style></head><body>
  ${sparkles([
    [40, 50, 26, "#fac417"],
    [560, 70, 20, "#fac417"],
    [960, 60, 28, "#fac417"],
    [930, 420, 22, "#7ef0c0"],
  ])}
  <div class="glow"></div>
  <img class="wambi" src="${dataUrl(wambi, "image/webp")}">
  <img class="logo" src="data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}">
  </body></html>`;
}

/** The dark logo without its own backdrop, so the wordmark sits on the night plum. */
function logoOnNight() {
  const svg = fs.readFileSync(path.join(BRAND, "wambito-logo-dark.svg"), "utf8");
  const backdrop = /<rect width="\d+" height="\d+" fill="#[0-9A-Fa-f]{6}"\/>/;
  if (!backdrop.test(svg))
    throw new Error("wambito-logo-dark.svg: no backdrop to drop; check the feature graphic");
  return svg.replace(backdrop, "");
}

function toJpeg(png, jpg) {
  const r = spawnSync(
    "magick",
    [png, "-strip", "-sampling-factor", "4:2:0", "-quality", "86", "-interlace", "JPEG", jpg],
    {
      stdio: "inherit",
    },
  );
  if (r.status !== 0) throw new Error(`magick failed on ${png}`);
  fs.rmSync(png);
}

async function main() {
  const only = process.argv.includes("--only")
    ? process.argv[process.argv.indexOf("--only") + 1]
    : null;
  const { chromium } = webRequire("playwright");
  const browser = await chromium.launch();
  const wambiArt = (pose) => path.join(BRAND, `wambi-store-${pose}.webp`);
  try {
    for (const [listing, device] of Object.entries(LISTINGS)) {
      if (only && only !== listing) continue;
      const images = path.join(META, listing, "images");
      const shotsDir = path.join(images, "phoneScreenshots");
      fs.rmSync(shotsDir, { recursive: true, force: true });
      fs.mkdirSync(shotsDir, { recursive: true });

      const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
      for (const [i, screen] of SCREENS.entries()) {
        const [headline, line] = WORDS[listing][i];
        let html;
        if (screen.art) {
          const wambi = path.join(BRAND, screen.wambi);
          const [ask, answer] = AGENTS_CHAT[listing];
          const art = {
            auto: () => autoArt({ ...AUTO[listing], wambi, dataUrl }),
            lock: () => lockArt({ wambi, dataUrl }),
            agents: () => agentsArt({ ask, answer, wambi, dataUrl }),
          }[screen.art]();
          html = artHtml({ headline, line, art });
        } else {
          const shot = path.join(RAW, device, `${screen.shot}.png`);
          if (!fs.existsSync(shot))
            throw new Error(`no raw screenshot ${shot}: run tool/store_shots/run.sh ${device}`);
          html = screenshotHtml({
            headline,
            line,
            shot,
            wambi: wambiArt(screen.wambi),
            flip: i % 2 === 1,
          });
        }
        await page.setContent(html);
        await page.evaluate(() => document.fonts.ready);
        const png = path.join(shotsDir, `${i + 1}_${screen.name}.png`);
        await page.screenshot({ path: png });
        toJpeg(png, png.replace(/\.png$/, ".jpg"));
      }
      await page.close();

      const feature = await browser.newPage({ viewport: { width: 1024, height: 500 } });
      await feature.setContent(featureHtml({ wambi: wambiArt("feature"), logo: logoOnNight() }));
      const png = path.join(images, "featureGraphic.png");
      await feature.screenshot({ path: png });
      toJpeg(png, path.join(images, "featureGraphic.jpg"));
      await feature.close();
      console.log(`${listing}: ${SCREENS.length} screenshots and the feature graphic`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
