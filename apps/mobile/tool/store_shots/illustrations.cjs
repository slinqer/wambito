// The listing's illustrated screens (no phone screenshot): automatic capture, where bank payment
// notifications fly to Wambi, who files them; and encryption, Wambi locking the expenses in a
// chest with a big padlock. Used by compose.cjs, which gives each the headline, the line under it
// and the background.

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../../../..");
const BRANDS = JSON.parse(
  fs.readFileSync(path.join(ROOT, "docs/design/system/project/icons/brands.json"), "utf8"),
).logos;

/** The AI assistants, as Settings shows them: their brands.json logo on a tile. */
const AGENTS = {
  chatgpt: { bg: "#ffffff", fg: "#0d0d0d" },
  claude: { bg: "#d97757", fg: "#ffffff" },
  grok: { bg: "#0d0d0d", fg: "#ffffff" },
};

/** The payment apps a notification can come from: tile colours and the logo or a text mark. */
const APPS = {
  google_wallet: { name: "Google Wallet", bg: "#1a73e8", fg: "#ffffff", logo: "google-wallet" },
  revolut: { name: "Revolut", bg: "#ffffff", fg: "#191c1f", logo: "revolut" },
  activobank: { name: "ActivoBank", bg: "#7ab800", fg: "#ffffff", logo: "activobank" },
  nequi: { name: "Nequi", bg: "#200020", file: "nequi.svg", size: 54 },
  bancolombia: { name: "Bancolombia", bg: "#2c2a29", file: "bancolombia.svg", size: 92 },
  mbway: { name: "MB WAY", bg: "#d60510", file: "mbway.svg", size: 72 },
};

/** A one-colour logo from brands.json as inline SVG. */
function brandSvg(id, fill) {
  const logo = BRANDS[id];
  if (!logo) throw new Error(`no logo ${id} in brands.json`);
  const paths = logo.paths
    .map((p) => `<path d="${p.d}"${p.evenOdd ? ' fill-rule="evenodd"' : ""}/>`)
    .join("");
  return `<svg viewBox="${logo.viewBox}" fill="${fill}">${paths}</svg>`;
}

/** An app's one-colour logo from brands.json, or its text mark, on its tile. */
function appTile(key) {
  const app = APPS[key];
  if (!app) throw new Error(`no payment app ${key} in illustrations.cjs`);
  let inner;
  if (app.logo) {
    inner = brandSvg(app.logo, app.fg);
  } else {
    const svg = fs.readFileSync(path.join(__dirname, "logos", app.file));
    inner = `<img style="width:${app.size}px;height:${app.size}px" src="data:image/svg+xml;base64,${svg.toString("base64")}">`;
  }
  return `<div class="tile" style="background:${app.bg}">${inner}</div>`;
}

/**
 * Automatic capture: [notes] are {app, amount, merchant}, top to bottom; [ok] is the word on the
 * badge Wambi shows once they are filed.
 */
function autoArt({ notes, wambi, ok, dataUrl }) {
  // Four notifications sit closer so the arrow still clears Wambi.
  const step = notes.length > 3 ? 138 : 165;
  const cards = notes
    .map((n, i) => {
      const tilt = [-3, 2, -1.5, 2.5][i % 4];
      const shift = [-60, 50, -30, 60][i % 4];
      return `<div class="note" style="top:${500 + i * step}px;margin-left:${-370 + shift}px;transform:rotate(${tilt}deg)">
        ${appTile(n.app)}<div class="txt"><div class="app">${APPS[n.app].name}</div>
        <div class="pay"><span class="amt">${n.amount}</span> · ${n.merchant}</div></div></div>`;
    })
    .join("");
  const arrowTop = 500 + notes.length * step + 10;
  return `<style>
  .note { position: absolute; left: 50%; width: 740px; height: 140px; border-radius: 38px; padding: 0 30px;
          display: flex; align-items: center; gap: 26px; background: rgba(255,255,255,.96);
          box-shadow: 0 24px 50px rgba(0,0,0,.45); }
  .tile { width: 92px; height: 92px; border-radius: 26px; flex: none; display: flex; align-items: center;
          justify-content: center; box-shadow: inset 0 0 0 2px rgba(0,0,0,.08); }
  .tile svg { width: 56px; height: 56px; }
  .tile b { font: 700 44px/1 Nunito; letter-spacing: -1px; }
  .txt { min-width: 0; }
  .app { font: 700 30px/1.1 Nunito; color: #6b5b8e; }
  .pay { font: 700 40px/1.25 Nunito; color: #1d1230; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .amt { font-weight: 700; }
  .flow { position: absolute; left: 50%; top: ${arrowTop}px; width: 60px; height: ${notes.length > 3 ? 90 : 150}px; margin-left: -30px; }
  .art { position: absolute; left: 50%; bottom: -20px; width: 760px; height: 760px; margin-left: -380px;
         filter: drop-shadow(0 30px 40px rgba(0,0,0,.5)); }
  .ok { position: absolute; right: 70px; bottom: 380px; padding: 22px 34px; border-radius: 999px;
        background: #2fd38a; color: #0b2a1b; font: 700 44px/1 Nunito; box-shadow: 0 18px 36px rgba(0,0,0,.4);
        transform: rotate(6deg); }
  </style>
  ${cards}
  <svg class="flow" viewBox="0 0 60 150"><path d="M30 0 V120" stroke="#fac417" stroke-width="8"
    stroke-linecap="round" stroke-dasharray="2 20"/><path d="M8 110 L30 140 L52 110" fill="none"
    stroke="#fac417" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>
  <img class="art" src="${dataUrl(wambi, "image/webp")}">
  <div class="ok">✓ ${ok}</div>`;
}

/** Encryption: Wambi locking the expenses in a chest, under a big padlock. */
function lockArt({ wambi, dataUrl }) {
  return `<style>
  .halo { position: absolute; left: 50%; top: 700px; width: 980px; height: 980px; margin-left: -490px;
          background: radial-gradient(circle, rgba(124,92,255,.45), rgba(124,92,255,0) 62%); }
  .art { position: absolute; left: 50%; top: 820px; width: 1000px; height: 1000px; margin-left: -500px;
         filter: drop-shadow(0 30px 40px rgba(0,0,0,.5)); }
  .lock { position: absolute; left: 50%; top: 470px; width: 300px; height: 300px; margin-left: -150px;
          filter: drop-shadow(0 24px 40px rgba(250,196,23,.45)); }
  </style>
  <div class="halo"></div>
  <svg class="lock" viewBox="0 0 120 120">
    <path d="M36 54 V38 a24 24 0 0 1 48 0 V54" fill="none" stroke="#fff6d6" stroke-width="12" stroke-linecap="round"/>
    <rect x="18" y="50" width="84" height="64" rx="16" fill="#fac417"/>
    <rect x="18" y="50" width="84" height="64" rx="16" fill="none" stroke="#c98a00" stroke-width="3"/>
    <circle cx="60" cy="78" r="9" fill="#5a3d00"/><rect x="56" y="80" width="8" height="18" rx="4" fill="#5a3d00"/>
  </svg>
  <img class="art" src="${dataUrl(wambi, "image/webp")}">`;
}

/**
 * AI assistants: the three logos, a question about the budget and the assistant's answer, and
 * Wambi with the phone.
 */
function agentsArt({ ask, answer, wambi, dataUrl }) {
  const tiles = Object.entries(AGENTS)
    .map(([id, a]) => `<div class="ai" style="background:${a.bg}">${brandSvg(id, a.fg)}</div>`)
    .join("");
  return `<style>
  .ais { position: absolute; left: 0; right: 0; top: 500px; display: flex; justify-content: center; gap: 40px; }
  .ai { width: 150px; height: 150px; border-radius: 44px; display: flex; align-items: center; justify-content: center;
        box-shadow: 0 22px 44px rgba(0,0,0,.45); }
  .ai svg { width: 84px; height: 84px; }
  .ask, .answer { position: absolute; max-width: 700px; padding: 30px 38px; font: 700 42px/1.25 Nunito;
                  box-shadow: 0 22px 44px rgba(0,0,0,.4); }
  .ask { right: 90px; top: 730px; border-radius: 44px 44px 10px 44px; background: #7c5cff; color: #fff; }
  .answer { left: 90px; top: 920px; border-radius: 44px 44px 44px 10px; background: rgba(255,255,255,.96); color: #1d1230; }
  .art { position: absolute; left: 50%; bottom: -30px; width: 740px; height: 740px; margin-left: -370px;
         filter: drop-shadow(0 30px 40px rgba(0,0,0,.5)); }
  </style>
  <div class="ais">${tiles}</div>
  <div class="ask">${ask}</div>
  <div class="answer">${answer}</div>
  <img class="art" src="${dataUrl(wambi, "image/webp")}">`;
}

module.exports = { APPS, agentsArt, autoArt, lockArt };
