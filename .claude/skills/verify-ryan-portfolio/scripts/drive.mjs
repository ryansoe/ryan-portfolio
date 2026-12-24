// Drives the portfolio in headless Chromium and writes evidence.
// Invoked by `verify drive <journey> [--viewport desktop|laptop|mobile]`; not meant to run directly.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const require = createRequire(path.join(process.env.VERIFY_PW_HOME, "node_modules", "x.js"));
const { chromium } = require("playwright");

const URL_ = process.env.VERIFY_URL;
const OUT = process.env.VERIFY_OUT;
const args = process.argv.slice(2);
const journey = args[0];
const vpIdx = args.indexOf("--viewport");
const viewport = vpIdx >= 0 ? args[vpIdx + 1] : "desktop";
const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  laptop: { viewport: { width: 1024, height: 768 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};
if (!VIEWPORTS[viewport]) throw new Error(`unknown viewport ${viewport}`);

const failures = [];
const observed = {};
const blockedExternal = [];
const blockedNavigations = [];
const check = (ok, msg) => { if (!ok) failures.push(msg); console.log(`${ok ? "PASS" : "FAIL"} ${msg}`); };
const tag = (name) => `${journey}-${viewport}-${name}`;

const browser = await chromium.launch();
const context = await browser.newContext(VIEWPORTS[viewport]);
// Keep the run offline: anything not served by our dev server is recorded and aborted.
await context.route("**/*", (route) => {
  const u = route.request().url();
  if (u.startsWith(URL_) || u.startsWith("data:") || u.startsWith("blob:")) return route.continue();
  blockedExternal.push(u);
  if (route.request().isNavigationRequest()) blockedNavigations.push(u);
  return route.abort();
});
const consoleErrors = [];
async function freshPage() {
  const p = await context.newPage();
  p.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  p.on("pageerror", (e) => consoleErrors.push(String(e)));
  return p;
}
let page = await freshPage();

async function shot(name, opts = {}) {
  const p = path.join(OUT, `${tag(name)}.png`);
  await page.screenshot({ path: p, ...opts });
  console.log(`evidence ${p}`);
}
async function aria(name, locator) {
  const p = path.join(OUT, `${tag(name)}.aria.yml`);
  writeFileSync(p, await locator.ariaSnapshot());
  console.log(`evidence ${p}`);
}
// Project card hover fills by grid position (globals.css), as computed rgb() strings.
const imgLoaded = (loc) => loc.evaluate((img) => img.complete && img.naturalWidth > 0);

async function openHome() {
  await page.goto(URL_, { waitUntil: "load" });
  // Hide the Next.js dev-mode badge so it does not cover content in screenshots. Harness-only.
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  // Page-load cascade ends ~750ms + 600ms animation; project observers start at 900ms.
  await page.waitForTimeout(2000);
}

// Clicks a new-tab link and returns the URL the new tab tried to navigate to.
// The navigation itself is aborted by the offline route, so the popup ends on a chrome-error page.
async function popupUrl(link) {
  const before = blockedNavigations.length;
  const [popup] = await Promise.all([context.waitForEvent("page"), link.click()]);
  for (let i = 0; i < 50 && blockedNavigations.length === before; i++) await page.waitForTimeout(100);
  await popup.close();
  return blockedNavigations[before] ?? null;
}

const journeys = {
  async hero() {
    await openHome();
    const h1 = page.getByRole("heading", { level: 1 });
    observed.name = (await h1.textContent())?.trim();
    check(!!observed.name, `hero h1 renders a name: "${observed.name}"`);
    const tagline = page.locator("section").first().locator("p").first();
    observed.tagline = (await tagline.textContent())?.trim();
    check(!!observed.tagline && await tagline.isVisible(), `tagline visible: "${observed.tagline}"`);
    const links = page.getByRole("link", { name: /^Visit / });
    const n = await links.count();
    observed.links = [];
    for (let i = 0; i < n; i++) {
      const l = links.nth(i);
      const rec = { label: await l.getAttribute("aria-label"), text: (await l.textContent())?.trim(),
        href: await l.getAttribute("href"), target: await l.getAttribute("target"), rel: await l.getAttribute("rel"), visible: await l.isVisible() };
      observed.links.push(rec);
      check(rec.visible && rec.target === "_blank" && /noopener/.test(rec.rel ?? "") && /^https:\/\//.test(rec.href ?? ""),
        `social link "${rec.text}" visible, https, opens new tab with noopener`);
    }
    check(n > 0, `${n} social links`);
    await aria("hero", page.locator("section").first());
    await shot("hero");

    // Desktop: hovering the name slides a copy-email button out to its right; the name stays.
    // Mobile (< sm): tapping the name swaps it for the button in place. Clicking the button copies the address.
    const mobile = viewport === "mobile";
    const how = mobile ? "tap" : "hover";
    const EMAIL = "ryansoe26@gmail.com", SHOWN = "ryansoe26 [at] gmail (dot) com";
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(URL_).origin });
    const hero = page.locator("section").first();
    const btn = hero.getByRole("button", { name: "Copy email address" });
    const style = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el);
      return { opacity: s.opacity, fontStyle: s.fontStyle, fontWeight: Number(s.fontWeight), fontFamily: s.fontFamily, pointerEvents: s.pointerEvents }; });
    // The button stacks the email and "copied!" and crossfades them; the label is whichever is opaque.
    const label = () => btn.evaluate((el) => [...el.querySelectorAll(".grid > span")]
      .find((s) => getComputedStyle(s).opacity === "1")?.textContent.trim() ?? null);
    const clip = () => page.evaluate(() => navigator.clipboard.readText());
    const taglineY = async () => (await tagline.boundingBox()).y;
    const y0 = await taglineY();
    const hidden = await style(btn);
    check(hidden.opacity === "0" && hidden.pointerEvents === "none", "email hidden and not clickable before hover");
    await page.evaluate(() => navigator.clipboard.writeText(""));
    if (mobile) await h1.tap();
    else await h1.hover();
    // 100ms into the 300ms ease-out the email is still sliding in from the left (desktop only).
    await page.waitForTimeout(100);
    const slideX = await btn.evaluate((el) => parseFloat(getComputedStyle(el).translate.split(" ")[0]) || 0);
    if (!mobile) check(slideX < 0 && slideX > -16, `email slides in from the left (translate-x ${slideX.toFixed(1)}px at 100ms)`);
    await page.waitForTimeout(400);
    const shown = await style(btn);
    observed.email = await label();
    observed.emailStyle = shown;
    check(observed.email === SHOWN, `${how} shows obfuscated email: "${observed.email}"`);
    check(shown.opacity === "1" && shown.pointerEvents === "auto", `email opacity 1 and clickable on ${how}`);
    check(shown.fontStyle === "italic" && shown.fontWeight >= 500 && /Roboto Mono/.test(shown.fontFamily),
      `email is italic, weight ${shown.fontWeight}, ${shown.fontFamily}`);
    observed.italicFaces = await page.evaluate(() => [...document.fonts]
      .filter((f) => /Roboto Mono/.test(f.family) && f.style === "italic" && f.status === "loaded").map((f) => `${f.family} ${f.weight}`));
    check(observed.italicFaces.length > 0, `a real Roboto Mono italic face is loaded (${observed.italicFaces.join(", ")})`);
    const nameOpacity = (await style(h1)).opacity;
    check(mobile ? nameOpacity === "0" : nameOpacity === "1", `name opacity ${nameOpacity} on ${how} (${mobile ? "swapped out" : "stays"})`);
    observed.taglineYShift = (await taglineY()) - y0;
    check(observed.taglineYShift === 0, `tagline does not move on ${how} (shift ${observed.taglineYShift}px)`);
    // Text box, not the button box: on desktop the button's left padding bridges the gap to the name.
    const textBox = () => btn.evaluate((el) => { const r = document.createRange(); r.selectNodeContents(el.querySelector(".grid > span"));
      const b = r.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height, lines: r.getClientRects().length }; });
    const fits = async (w) => { const t = await textBox(); return { ok: t.x >= 0 && t.x + t.width <= w && t.lines === 1, t }; };
    const nb = await h1.boundingBox();
    const tb = await textBox();
    observed.emailBox = tb;
    if (mobile) check(Math.abs(tb.x - nb.x) < 1, `email sits where the name was (x ${Math.round(tb.x)} vs ${Math.round(nb.x)})`);
    else check(tb.x > nb.x + nb.width, `email starts right of the name (${Math.round(tb.x)}px > ${Math.round(nb.x + nb.width)}px)`);
    const vw = VIEWPORTS[viewport].viewport.width;
    const f = await fits(vw);
    check(f.ok, `email fits the ${vw}px viewport on one line (right edge ${Math.round(f.t.x + f.t.width)}px)`);
    check(await clip() === "", `revealing by ${how} does not copy`);
    await shot(`hero-name-${how}`, { clip: await hero.boundingBox() });

    if (mobile) await btn.tap();
    else await btn.click();
    await page.waitForTimeout(400);
    observed.clipboard = await clip();
    check(observed.clipboard === EMAIL, `${mobile ? "tapping" : "clicking"} the email copies "${observed.clipboard}"`);
    check(await label() === "copied!", `label reads "${await label()}" after copy`);
    observed.copiedOffset = await btn.evaluate((el) => { const [e, c] = el.querySelectorAll(".grid > span");
      const x = (n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().x; };
      return x(c) - x(e); });
    check(Math.abs(observed.copiedOffset) < 1, `copied! is left-aligned with the email (offset ${observed.copiedOffset.toFixed(1)}px)`);
    if (!mobile) {
      const c = await style(btn);
      check(c.fontStyle === "italic" && c.opacity === "1", "copied! keeps the email styling");
      await shot("hero-name-copied", { clip: await hero.boundingBox() });
    }
    // copied! holds 900ms then fades back over 300ms: back to the email by ~1.4s after the click.
    await page.waitForTimeout(650);
    observed.revertMidOpacity = await btn.evaluate((el) => getComputedStyle(el.querySelector(".grid > span")).opacity);
    check(Number(observed.revertMidOpacity) > 0 && Number(observed.revertMidOpacity) < 1, `email fades back in, not a cut (opacity ${observed.revertMidOpacity} mid-fade)`);
    await page.waitForTimeout(400);
    check(await label() === SHOWN, `label is back to the email ~1.45s after copying ("${await label()}")`);

    // Desktop: the button keeps mouse focus after the click; moving away must still hide it.
    if (mobile) await page.evaluate(() => document.activeElement?.blur());
    else await page.mouse.move(vw - 1, VIEWPORTS[viewport].viewport.height - 1);
    await page.waitForTimeout(500);
    const back = [(await style(btn)).opacity, (await style(h1)).opacity];
    check(back[0] === "0" && back[1] === "1", `${mobile ? "blur" : "leaving the name"} hides the email (email ${back[0]}, name ${back[1]})`);

    if (!mobile) {
      // Click blank page corner so Tab starts from the top, not after the button focused earlier.
      await page.mouse.click(1, 1);
      await page.keyboard.press("Tab");
      await page.waitForTimeout(500);
      check(await btn.evaluate((el) => el === document.activeElement), "Tab focuses the email button");
      check((await style(btn)).opacity === "1" && (await style(h1)).opacity === "1", "Tab focus reveals the email beside the name");
      check(await btn.evaluate((el) => getComputedStyle(el).textDecorationLine === "underline"), "keyboard focus underlines the email");
      await shot("hero-name-focus", { clip: await hero.boundingBox() });
      await page.keyboard.press("Enter");
      await page.waitForTimeout(400);
      check(await clip() === EMAIL && await label() === "copied!", "Enter on the focused button copies");
      await page.evaluate(() => document.activeElement?.blur());
      await page.waitForTimeout(1900);

      // sm breakpoint: the narrowest width that uses the slide-out layout.
      await page.setViewportSize({ width: 640, height: 900 });
      await page.waitForTimeout(300);
      await h1.hover();
      await page.waitForTimeout(500);
      const f640 = await fits(640);
      const nb640 = await h1.boundingBox();
      check(f640.ok && f640.t.x > nb640.x + nb640.width, `at 640px the email sits right of the name on one line (right edge ${Math.round(f640.t.x + f640.t.width)}px)`);
      await shot("hero-name-hover-640", { clip: await hero.boundingBox() });
      await page.mouse.move(1, 899);
      await page.setViewportSize(VIEWPORTS[viewport].viewport);
      await page.waitForTimeout(500);
    }
    if (n > 0) {
      const u = await popupUrl(links.first());
      observed.firstLinkOpened = u;
      check(u === observed.links[0].href, `clicking "${observed.links[0].text}" opens ${u}`);
    }
  },

  async experience() {
    await openHome();
    const heading = page.getByRole("heading", { name: "Experience" });
    check(await heading.isVisible(), "Experience heading visible");
    check(await imgLoaded(page.getByRole("img", { name: "Work icon" })), "Work icon loaded");
    const rows = page.locator("section:has(h2:text-is('Experience')) h4");
    const n = await rows.count();
    observed.rows = [];
    for (let i = 0; i < n; i++) {
      const row = rows.nth(i).locator("xpath=ancestor::div[contains(@class,'py-2')][1]");
      const company = (await rows.nth(i).textContent())?.trim();
      const date = (await row.locator("span.font-roboto-mono.text-gray-400").textContent())?.trim();
      const type = (await row.locator(".text-right span").textContent())?.trim();
      const logo = row.getByRole("img", { name: `${company} logo` });
      const loaded = await imgLoaded(logo);
      observed.rows.push({ company, date, type, logoLoaded: loaded });
      check(!!company && !!date && !!type && loaded, `row ${i + 1}: ${company} | ${date} | ${type} | logo loaded`);
    }
    check(n > 0, `${n} experience rows (rendered top to bottom = highest preset id first)`);
    const box = page.locator("section:has(h2:text-is('Experience'))");
    await box.scrollIntoViewIfNeeded();
    await aria("experience", box);
    await shot("experience", { clip: await box.boundingBox() });
  },

  async projects() {
    await openHome();
    check(await page.getByRole("heading", { name: "Projects" }).isVisible(), "Projects heading visible");
    const cards = page.locator("section:has(h2:text-is('Projects')) .grid > div");
    const n = await cards.count();
    check(n > 0, `${n} project cards (rendered order = highest preset id first)`);
    observed.cards = [];
    for (let i = 0; i < n; i++) {
      const card = cards.nth(i);
      await card.scrollIntoViewIfNeeded();
      // Stagger (50ms x index) plus a 0.4s transition: wait for the settled state, not a fixed delay.
      const settled = (el) => getComputedStyle(el).opacity === "1" && ["none", "matrix(1, 0, 0, 1, 0, 0)"].includes(getComputedStyle(el).transform);
      await page.waitForFunction(settled, await card.elementHandle(), { timeout: 5000 }).catch(() => {});
      const title = (await card.getByRole("heading", { level: 3 }).textContent())?.trim();
      const tags = await card.locator("span.uppercase.rounded-md").allTextContents();
      const visible = await card.evaluate(settled);
      const img = card.getByRole("img", { name: title, exact: true });
      const loaded = await imgLoaded(img);
      const explore = card.getByRole("link", { name: /^Explore/ });
      const github = card.getByRole("link", { name: /^GitHub/ });
      const rec = { title, tags, visible, imageLoaded: loaded,
        explore: (await explore.count()) ? await explore.getAttribute("href") : null,
        github: (await github.count()) ? await github.getAttribute("href") : null };
      const video = card.locator("video");
      const hasVideo = (await video.count()) > 0;
      if (viewport === "desktop") {
        const face = card.locator(".project-card-hover");
        const look = () => face.evaluate((el) => { const s = getComputedStyle(el), g = getComputedStyle(el, "::before");
          return { image: g.backgroundImage, layerOpacity: g.opacity, shadow: s.boxShadow }; });
        await card.hover();
        // 100ms into the 300ms fade the gradient layer must be partly visible.
        await page.waitForTimeout(100);
        const mid = (await look()).layerOpacity;
        await page.waitForTimeout(700);
        const style = await look();
        Object.assign(rec, { hoverGradient: style.image, hoverShadow: style.shadow, midLayerOpacity: mid });
        check(/^linear-gradient\(rgb/.test(style.image) && style.layerOpacity === "1",
          `"${title}" hover shows the top-to-bottom gradient (layer opacity ${style.layerOpacity})`);
        check(/^rgb\(0, 0, 0\) 8px 8px 0px/.test(style.shadow), `"${title}" hover shadow is black 8px 8px (${style.shadow})`);
        check(Number(mid) > 0 && Number(mid) < 1, `"${title}" gradient fades in (opacity ${mid} at 100ms)`);
        if (i === 0) await shot("card1-hover", { clip: await card.boundingBox() });
        if (i < 2 && n > 1) {
          const [a, b] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()];
          const x = Math.min(a.x, b.x) - 16, y = Math.min(a.y, b.y) - 16;
          await shot(`cards12-card${i + 1}-hover`, { clip: { x, y,
            width: Math.max(a.x + a.width, b.x + b.width) + 16 - x, height: Math.max(a.y + a.height, b.y + b.height) + 16 - y } });
        }
        if (hasVideo) {
          rec.hoverPlays = await video.evaluate((v) => !v.paused && v.currentTime > 0 && v.readyState >= 2);
          rec.hoverVideoOpacity = await video.evaluate((v) => getComputedStyle(v).opacity);
        }
        await page.mouse.move(0, 0);
        await page.waitForTimeout(400);
        if (hasVideo) {
          rec.pausedAfterLeave = await video.evaluate((v) => v.paused);
          check(rec.hoverPlays && rec.hoverVideoOpacity === "1" && rec.pausedAfterLeave, `"${title}" hover plays video, leave pauses it`);
        }
      }
      observed.cards.push(rec);
      check(!!title && visible && loaded && tags.length > 0, `"${title}" visible after scroll, image loaded, ${tags.length} tags`);
      for (const [k, h] of [["Explore", rec.explore], ["GitHub", rec.github]])
        if (h) check(/^https:\/\//.test(h), `"${title}" ${k} link -> ${h}`);
    }
    if (viewport === "mobile" && n > 0) {
      // Touch: a tap puts the card in its hover state (sticky :hover). Every part of that state must apply
      // together: background, lift and tags. Tailwind's hover: variants only fire on hover-capable devices.
      const card = cards.first(), face = card.locator(".project-card-hover"), tag = card.locator("span.uppercase.rounded-md").first();
      await card.scrollIntoViewIfNeeded();
      const read = async () => ({
        background: await face.evaluate((el) => { const b = getComputedStyle(el, "::before");
          return getComputedStyle(el).backgroundImage !== "none" || (b.content !== "none" && b.backgroundImage !== "none" && b.opacity === "1"); }),
        lift: await face.evaluate((el) => getComputedStyle(el).translate),
        tag: await tag.evaluate((el) => getComputedStyle(el).backgroundColor),
      });
      const before = await read();
      await card.getByRole("heading", { level: 3 }).tap();
      await page.waitForTimeout(600);
      const after = await read();
      observed.touch = { before, after };
      check(after.background, "tapping a card shows its hover background on touch");
      check(after.tag !== before.tag, `tapped card's tags change background on touch (${before.tag} -> ${after.tag})`);
      check(after.lift !== before.lift, `tapped card lifts on touch (translate ${before.lift} -> ${after.lift})`);
      await shot("card1-tapped", { clip: await card.boundingBox() });
    }
    const grid = page.locator("section:has(h2:text-is('Projects'))");
    await aria("projects", grid);
    await shot("projects-full", { fullPage: true });
  },

  async writings() {
    await openHome();
    const section = page.locator("section:has(h2:text-is('Writings'))");
    await section.scrollIntoViewIfNeeded();
    // Header and list fade in on scroll (0.4s plus a 100ms stagger on the list).
    await page.waitForFunction((el) => [...el.querySelectorAll(".scroll-fade-animate")]
      .every((e) => getComputedStyle(e).opacity === "1"), await section.elementHandle(), { timeout: 5000 }).catch(() => {});
    check(await section.getByRole("heading", { name: "Writings" }).isVisible(), "Writings heading visible after scroll");
    check(await imgLoaded(section.getByRole("img", { name: "Writings icon" })), "Writings icon loaded");
    const rows = section.getByRole("listitem");
    const n = await rows.count();
    check(n > 0, `${n} writing rows`);
    const mobile = viewport === "mobile";
    const container = await section.locator("> div").boundingBox();
    const vw = VIEWPORTS[viewport].viewport.width;
    // The title must match a project title on the live page (checked against it, not hardcoded).
    const proj = page.locator("section:has(h2:text-is('Projects')) .grid > div").first();
    const look = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el);
      return { fontFamily: s.fontFamily, fontSize: s.fontSize, fontWeight: s.fontWeight, textTransform: s.textTransform, color: s.color,
        rule: `${s.borderBottomWidth} ${s.borderBottomStyle}` }; });
    const refTitle = await look(proj.getByRole("heading", { level: 3 }));
    observed.reference = refTitle;
    // Expected rows from the preset, newest first. Reads id, title and label out of each flat object literal.
    const preset = readFileSync(new URL("../../../../src/presets/writings.ts", import.meta.url), "utf8");
    const str = (o, k) => JSON.parse(o.match(new RegExp(`\\b${k}:\\s*("(?:[^"\\\\]|\\\\.)*")`))?.[1] ?? "null");
    const expected = [...preset.matchAll(/\{[^{}]*\}/g)].map(([o]) => ({ id: Number(o.match(/\bid:\s*(\d+)/)?.[1]),
      title: str(o, "title"), label: str(o, "label") })).filter((w) => w.title).sort((a, b) => b.id - a.id);
    // Rules: a double rule on top (4px bar, 3px gap, 1px line), then thin solid black lines between rows and at the bottom.
    observed.rules = await section.locator("ul").evaluate((ul) => {
      const top = ul.previousElementSibling, t = getComputedStyle(top), u = getComputedStyle(ul);
      // Tailwind v4 divide-y draws each divider as a bottom border on every row but the last.
      const lis = [...ul.children].slice(0, -1).map((li) => { const l = getComputedStyle(li); return `${l.borderBottomWidth} ${l.borderBottomStyle} ${l.borderBottomColor}`; });
      return { top: `${t.borderTopWidth} ${t.borderTopStyle} ${t.borderTopColor}`, topLine: `${t.borderBottomWidth} ${t.borderBottomStyle} ${t.borderBottomColor}`,
        gap: top.clientHeight, listTop: u.borderTopWidth, bottom: `${u.borderBottomWidth} ${u.borderBottomStyle} ${u.borderBottomColor}`, between: lis };
    });
    const black = (w) => `${w} solid rgb(0, 0, 0)`;
    const r = observed.rules;
    check(r.top === black("4px") && r.topLine === black("1px") && r.gap === 3 && r.listTop === "0px",
      `top is a double rule: 4px bar, ${r.gap}px gap, 1px line, all black (${r.top} / ${r.topLine})`);
    check(r.bottom === black("1px") && r.between.every((b) => b === black("1px")), `bottom and between-row lines are thin solid black (${r.bottom}; ${r.between.length} between)`);
    observed.rows = [];
    for (let i = 0; i < n; i++) {
      const row = rows.nth(i);
      const links = row.getByRole("link");
      const link = links.first(), title = row.getByRole("heading", { level: 3 });
      const rec = { links: await links.count(), text: await link.evaluate((el) => el.innerText.trim()),
        title: (await title.textContent())?.trim(), tags: await row.locator("span.rounded-md").count(),
        href: await link.getAttribute("href"), target: await link.getAttribute("target"), rel: await link.getAttribute("rel"),
        titleLook: await look(title), linkLook: await look(link) };
      const want = expected[i]?.label?.toUpperCase();
      check(rec.links === 1 && rec.text === want, `row ${i + 1} has one link reading "${rec.text}" (want "${want}")`);
      check(/^https:\/\//.test(rec.href ?? "") && rec.target === "_blank" && /noopener/.test(rec.rel ?? ""), `row ${i + 1} -> ${rec.href} (new tab, ${rec.rel})`);
      check(["fontFamily", "fontSize", "fontWeight", "color"].every((k) => rec.titleLook[k] === refTitle[k]), `title "${rec.title?.slice(0, 30)}" styled like a project title (${rec.titleLook.fontWeight} ${rec.titleLook.fontSize})`);
      check(rec.tags === 0, `no badge in the row (${rec.tags})`);
      check(/Roboto Mono/.test(rec.linkLook.fontFamily) && rec.linkLook.textTransform === "uppercase" && rec.linkLook.fontWeight === "400",
        `link in uppercase Roboto Mono, weight ${rec.linkLook.fontWeight} (not bold)`);
      check(rec.linkLook.rule === "2px dotted", `link has a dotted underline at rest (${rec.linkLook.rule})`);
      const [tb, lb] = [await title.boundingBox(), await link.boundingBox()];
      Object.assign(rec, { titleBox: tb, linkBox: lb, container });
      if (mobile) {
        check(lb.y >= tb.y + tb.height - 1 && lb.x >= 0 && lb.x + lb.width <= vw, `link below the title on mobile, inside the viewport`);
      } else {
        check(Math.abs(lb.x + lb.width - (container.x + container.width)) <= 2, `link right edge ${Math.round(lb.x + lb.width)} at container right ${Math.round(container.x + container.width)}`);
        const mid = (b) => b.y + b.height / 2;
        check(Math.abs(mid(lb) - mid(tb)) < 3, `link vertically centered on the title`);
        await link.hover();
        await page.waitForTimeout(200);
        rec.hoverRule = (await look(link)).rule;
        check(rec.hoverRule === "2px solid", `dotted underline turns solid on hover (${rec.hoverRule})`);
        if (i === 0 && viewport === "desktop") await shot("writings-hover", { clip: await section.boundingBox() });
        await page.mouse.move(0, 0);
        await page.waitForTimeout(200);
      }
      observed.rows.push(rec);
    }
    // Order: compare against the preset, newest (highest id) first.
    const rendered = observed.rows.map((r) => r.title);
    observed.expectedOrder = expected.map((w) => w.title);
    check(JSON.stringify(rendered) === JSON.stringify(observed.expectedOrder), `rows render in preset order, highest id first (${rendered.map((t) => `"${t.slice(0, 24)}"`).join(", ")})`);
    await aria("writings", section);
    await shot("writings", { clip: await section.boundingBox() });
    if (n > 0) {
      const u = await popupUrl(rows.first().getByRole("link"));
      observed.firstOpened = u;
      check(u === observed.rows[0].href, `clicking the link opens ${u}`);
    }
  },

  async footer() {
    await openHome();
    await page.keyboard.press("End");
    await page.waitForTimeout(1500);
    const footer = page.locator("footer");
    const contact = footer.getByRole("link", { name: /CONTACT ME/i });
    const version = footer.getByRole("link", { name: /VERSION/i });
    observed.contactHref = await contact.getAttribute("href");
    observed.versionText = (await version.textContent())?.trim();
    observed.versionHref = await version.getAttribute("href");
    observed.versionTarget = await version.getAttribute("target");
    const credit = footer.getByText(/DESIGNED AND BUILT BY/i).filter({ visible: true });
    observed.creditVisibleCount = await credit.count();
    check(await contact.isVisible() && /^mailto:.+@.+/.test(observed.contactHref ?? ""), `CONTACT ME visible -> ${observed.contactHref}`);
    check(await version.isVisible() && /^https:\/\//.test(observed.versionHref ?? "") && observed.versionTarget === "_blank", `"${observed.versionText}" visible -> ${observed.versionHref} (new tab)`);
    check(observed.creditVisibleCount === 1, `exactly one credit line visible at ${viewport} (got ${observed.creditVisibleCount})`);
    const faded = await footer.locator(".scroll-fade-animate").evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== "none").every((e) => e.classList.contains("scroll-fade-visible")));
    check(faded, "every displayed footer block faded in on scroll");
    await aria("footer", footer);
    await shot("footer", { clip: await footer.boundingBox() });
    const u = await popupUrl(version);
    observed.versionOpened = u;
    check(u === observed.versionHref, `clicking version opens ${u}`);
  },

  async clock() {
    // Fake clock starts before the page loads, so the first render already shows the frozen date.
    await page.clock.install({ time: new Date("2026-09-04T07:11:30") });
    await openHome();
    // Freeze at a known second so reads are exact; the page-load wait above ran on fake time too.
    await page.clock.pauseAt(new Date("2026-09-04T07:11:40"));
    const [date, time] = [page.locator("time").nth(0), page.locator("time").nth(1)];
    if (viewport === "mobile") {
      check(!(await date.isVisible()) && !(await time.isVisible()), "date and time labels hidden on mobile");
      await shot("viewport");
      return;
    }
    const read = async (l) => (await l.textContent())?.trim();
    observed.date = await read(date);
    observed.time = await read(time);
    check(observed.date === "04 SEP 2026", `left label reads "${observed.date}"`);
    check(observed.time === "07:11:40 AM", `right label reads "${observed.time}"`);
    observed.writingModes = await Promise.all([date, time].map((l) => l.evaluate((e) => getComputedStyle(e).writingMode)));
    check(observed.writingModes.every((m) => m === "vertical-rl"), `both labels set vertically (${observed.writingModes})`);
    const content = await page.locator("section").first().locator("> div").boundingBox();
    const vp = page.viewportSize();
    const [db, tb] = [await date.boundingBox(), await time.boundingBox()];
    observed.boxes = { content, date: db, time: tb, viewport: vp };
    const inViewport = (b) => b.x >= 0 && b.y >= 0 && b.x + b.width <= vp.width && b.y + b.height <= vp.height;
    check(db.x + db.width < content.x && inViewport(db), `date label in left margin (right edge ${Math.round(db.x + db.width)} < content left ${Math.round(content.x)})`);
    check(tb.x > content.x + content.width && inViewport(tb), `time label in right margin (left edge ${Math.round(tb.x)} > content right ${Math.round(content.x + content.width)})`);
    const midY = (b) => b.y + b.height / 2;
    check(Math.abs(midY(db) - vp.height / 2) < 2 && Math.abs(midY(tb) - vp.height / 2) < 2, "both labels vertically centered in the viewport");
    await shot("viewport");
    const heightAt40 = (await time.boundingBox()).height;
    await page.clock.runFor(1_000);
    observed.timeAfterSecond = await read(time);
    check(observed.timeAfterSecond === "07:11:41 AM", `right label after 1s reads "${observed.timeAfterSecond}"`);
    observed.heights = [heightAt40, (await time.boundingBox()).height];
    check(Math.abs(observed.heights[0] - observed.heights[1]) < 0.5, `time label length steady as seconds tick (${observed.heights.map(Math.round)})`);
    await page.clock.runFor(60_000);
    observed.timeAfterMinute = await read(time);
    check(observed.timeAfterMinute === "07:12:41 AM", `right label after 61s reads "${observed.timeAfterMinute}"`);
    // The labels are fixed, so they pass beside every section; Writings rows run to the column's full width.
    const writings = page.locator("section:has(h2:text-is('Writings')) > div");
    await writings.scrollIntoViewIfNeeded();
    // The paused clock also holds the scroll fade's timers; let them run so the screenshot shows the rows.
    await page.clock.runFor(1_000);
    await page.waitForTimeout(600);
    const [wb, wdb, wtb] = [await writings.boundingBox(), await date.boundingBox(), await time.boundingBox()];
    observed.boxes.writings = wb;
    check(wdb.x + wdb.width < wb.x && wtb.x > wb.x + wb.width,
      `labels clear of the Writings column (${Math.round(wdb.x + wdb.width)} < ${Math.round(wb.x)}, ${Math.round(wtb.x)} > ${Math.round(wb.x + wb.width)})`);
    await shot("writings-viewport");
  },

  // Settled full-page screenshot for before/after pixel comparison (scripts/compare.py).
  // Jittering icons are frozen and videos left unplayed so two runs of the same code match.
  async snapshot() {
    await openHome();
    // NoisyIcon jitters its wrapper with an inline transform every 500ms; pin it so runs compare.
    await page.addStyleTag({ content: 'div:has(> img[alt$="icon"]) { transform: none !important; }' });
    // Cards wait 900ms before observing; give them time, then walk the page so every scroll fade fires.
    for (let y = 0; y <= await page.evaluate(() => document.body.scrollHeight); y += 300) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    // Only the load/scroll animations must have finished; hover-only elements (the copy-email button) stay hidden by design.
    const unsettled = await page.evaluate(() => [...document.querySelectorAll(".page-load-animate, .scroll-fade-animate, .pop-out-animate")]
      .filter((e) => getComputedStyle(e).opacity !== "1" && getComputedStyle(e).display !== "none")
      .map((e) => e.className.toString().slice(0, 60)));
    observed.unsettled = unsettled;
    check(unsettled.length === 0, `every element settled at opacity 1 (${unsettled.length} not)`);
    await shot("page", { fullPage: true, animations: "disabled" });
    // Outbound arrows are the ArrowIcon SVG (no text arrows): square, resting right, turning to up-right on link hover.
    observed.arrows = await page.evaluate(() => ({
      textArrows: (document.body.innerText.match(/[→↗]/g) ?? []).length,
      links: [...document.querySelectorAll("a.arrow-link")].map((a) => { const svg = a.querySelector("svg.arrow-icon"), b = svg?.getBoundingClientRect();
        return { text: a.innerText.trim(), newTab: a.target === "_blank", icon: !!svg, square: !!b && Math.abs(b.width - b.height) < 0.5, rotate: svg && getComputedStyle(svg).rotate }; }),
    }));
    const A = observed.arrows;
    check(A.textArrows === 0 && A.links.length > 0 && A.links.every((l) => l.icon && l.newTab && l.square && l.rotate === "none"),
      `${A.links.length} outbound links use the square ArrowIcon, resting right, no text arrows left (${A.textArrows})`);
    if (viewport === "desktop") {
      const rot = (loc) => loc.locator("svg.arrow-icon").evaluate((el) => getComputedStyle(el).rotate);
      const arrowLinks = page.locator("a.arrow-link");
      observed.arrowTurns = [];
      for (let i = 0; i < await arrowLinks.count(); i++) {
        const l = arrowLinks.nth(i);
        await l.scrollIntoViewIfNeeded();
        await l.hover();
        await page.waitForTimeout(100);
        const mid = await rot(l);
        await page.waitForTimeout(400);
        const on = await rot(l);
        await page.mouse.move(0, 0);
        await page.waitForTimeout(100);
        const back = await rot(l);
        await page.waitForTimeout(400);
        const off = await rot(l);
        observed.arrowTurns.push({ text: await l.innerText(), mid, on, back, off });
      }
      const partial = (r) => /^-\d+(\.\d+)?deg$/.test(r) && r !== "-45deg";
      check(observed.arrowTurns.every((t) => t.on === "-45deg" && (t.off === "none" || t.off === "0deg")),
        `every arrow turns to up-right on hover and back to right after (${observed.arrowTurns.map((t) => t.on).join(", ")})`);
      check(observed.arrowTurns.every((t) => partial(t.mid) && partial(t.back)), `the turn is animated both ways (e.g. ${observed.arrowTurns[0]?.mid} in, ${observed.arrowTurns[0]?.back} out)`);
      // The footer version arrow is the exception: always up-right, never turning.
      const version = page.locator("footer a", { hasText: "VERSION" });
      await version.scrollIntoViewIfNeeded();
      const vRot = () => version.locator("svg.arrow-icon").evaluate((el) => getComputedStyle(el).rotate);
      const vRest = await vRot();
      await version.hover();
      await page.waitForTimeout(500);
      observed.versionArrow = { rest: vRest, hover: await vRot() };
      check(vRest === "-45deg" && observed.versionArrow.hover === "-45deg", `footer version arrow stays up-right, rest and hover (${vRest}, ${observed.versionArrow.hover})`);
      await page.mouse.move(0, 0);
      // Hovering a project card (not its links) must not turn its arrows.
      const card = page.locator("section:has(h2:text-is('Projects')) .grid > div").first();
      await card.getByRole("heading", { level: 3 }).hover();
      await page.waitForTimeout(500);
      observed.cardHoverArrow = await rot(card.locator("a.arrow-link").first());
      check(observed.cardHoverArrow === "none", `hovering a card body leaves its arrows pointing right (${observed.cardHoverArrow})`);
      await page.mouse.move(0, 0);
    }
    // Timing probe: cards already in view must still be hidden before the 900ms observer start.
    await page.goto(URL_, { waitUntil: "load" });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    const firstCard = page.locator("section:has(h2:text-is('Projects')) .grid > div").first();
    observed.firstCardOpacityEarly = await firstCard.evaluate((el) => getComputedStyle(el).opacity);
    check(observed.firstCardOpacityEarly === "0", `first card still hidden right after load (opacity ${observed.firstCardOpacityEarly})`);
  },
};
// Each journey gets a fresh page so `all` behaves like running each one alone
// (opening a link popup in hero otherwise stops later taps from setting :hover).
journeys.all = async () => { for (const j of ["hero", "experience", "projects", "writings", "footer"]) {
    await page.close(); page = await freshPage(); console.log(`--- ${j}`); await journeys[j](); } };

if (!journeys[journey]) { console.error(`unknown journey "${journey}"; one of ${Object.keys(journeys).join(", ")}`); process.exit(2); }
try {
  await journeys[journey]();
} catch (e) {
  failures.push(`journey threw: ${e.message}`);
  console.log(`FAIL journey threw: ${e.message}`);
  await shot("error").catch(() => {});
}
const realErrors = consoleErrors.filter((e) => !/ERR_FAILED|net::/.test(e));
check(realErrors.length === 0, `no page/console errors (${realErrors.length})`);
const report = { journey, viewport, url: URL_, at: new Date().toISOString(), observed, failures, consoleErrors, blockedExternal };
const rp = path.join(OUT, `${tag("report")}.json`);
writeFileSync(rp, JSON.stringify(report, null, 2));
console.log(`evidence ${rp}`);
await browser.close();
console.log(failures.length ? `RESULT FAIL (${failures.length})` : "RESULT PASS");
process.exit(failures.length ? 1 : 0);
