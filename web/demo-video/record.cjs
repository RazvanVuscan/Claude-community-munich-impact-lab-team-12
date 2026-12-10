// Records the 2-minute demo video of the prototype.
//
// Usage (see README.md): start the app in demo mode on BASE_URL, then
//   node demo-video/record.cjs <outDir>
// It writes <outDir>/frames/*.jpg, <outDir>/frames.txt (ffmpeg concat list)
// and <outDir>/events.json (when Mara's voice lines start). assemble.sh turns
// those into the final MP4.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const BASE = process.env.BASE_URL ?? "http://localhost:3001";
const OUT = path.resolve(process.argv[2] ?? "demo-video/out");
const VOICE = JSON.parse(fs.readFileSync(path.join(OUT, "voice.json"), "utf8")); // [{id, text, duration}]
const OVERLAY = fs.readFileSync(path.join(__dirname, "overlay.js"), "utf8");
const STORAGE_KEY = "team-hackathon-platform/state";
const W = 1920, H = 1080;

let PAGE = null;
const COLORS = { mara: "#c2410c", facilitator: "#1d4f7a", team: "#3f6b3a" };

(async () => {
  fs.rmSync(path.join(OUT, "frames"), { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, "frames"), { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
  const page = await context.newPage();
  PAGE = page;
  page.setDefaultTimeout(8000);

  // ---- Setup, off camera: capture the two demo data sets. ----
  await page.goto(BASE + "/");
  await page.waitForLoadState("networkidle");
  await page.selectOption('select[name="demo-preset"]', "after");
  await page.selectOption('select[name="view-as"]', "p-mara");
  await page.goto(BASE + "/skill-map");
  await page.waitForLoadState("networkidle");
  const keep = page.getByRole("button", { name: /No, keep/ });
  if (await keep.count()) await keep.first().click();
  await page.waitForTimeout(300);
  const AFTER = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY));
  await page.selectOption('select[name="demo-preset"]', "start");
  await page.selectOption('select[name="view-as"]', "p-mara");
  await page.waitForTimeout(300);
  const START = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY));

  await page.goto(BASE + "/interview");
  await page.waitForLoadState("networkidle");
  await page.evaluate(OVERLAY);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    __dv.cursorHide(true);
    __dv.card(`<div class="kicker">Impact Lab · Team Kolibri demo</div><div class="name">Team Hackathon Platform</div><div class="rule"></div><div class="line">From purchased seats to a team that works with AI.</div>`);
  });
  await page.waitForTimeout(900);

  // ---- Recording ----
  const cdp = await context.newCDPSession(page);
  const frames = [];
  let writing = Promise.resolve();
  cdp.on("Page.screencastFrame", (f) => {
    const t = f.metadata.timestamp;
    const file = path.join(OUT, "frames", `f${String(frames.length).padStart(6, "0")}.jpg`);
    frames.push({ t, file });
    const buf = Buffer.from(f.data, "base64");
    writing = writing.then(() => fs.promises.writeFile(file, buf));
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  // A tiny always-on animation keeps frames coming even when nothing moves.
  await page.evaluate(() => {
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:.01;z-index:2147483647;pointer-events:none";
    document.documentElement.appendChild(d);
    let on = false;
    setInterval(() => { on = !on; d.style.background = on ? "#000" : "#fff"; }, 33);
  });
  await page.waitForTimeout(300);
  const T0 = Date.now();
  const events = { t0: T0 / 1000, voice: [], marks: [] };
  const now = () => (Date.now() - T0) / 1000;
  const at = async (t) => {
    const wait = T0 + t * 1000 - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
    else if (wait < -150) console.warn(`late by ${(-wait / 1000).toFixed(2)}s at t=${t}`);
  };
  const mark = (label) => { events.marks.push({ label, t: now() }); console.log(now().toFixed(2), label); };

  // ---- Helpers ----
  const dv = (fn, arg) => page.evaluate(fn, arg);
  const caption = (text) => dv((t) => __dv.caption(t), text);
  const badge = (text, color) => dv(([t, c]) => __dv.badge(t, c), [text, color]);
  const handle = async (loc) => (await loc.first().elementHandle());
  const spot = async (loc, pad = 10) => { const h = loc ? await handle(loc) : null; await page.evaluate(([el, p]) => __dv.spot(el, p), [h, pad]); };
  const zoom = async (loc, s) => { const h = loc ? await handle(loc) : null; await page.evaluate(([el, z]) => __dv.zoomTo(el, z), [h, s]); };
  const unzoom = () => dv(() => __dv.zoomTo(null, 1));
  const scrollTo = (y, ms = 1000) => dv(([yy, m]) => __dv.scrollTo(yy, m), [y, ms]);
  // Scrolls so the element's top sits `offset` px below the top of the screen.
  const scrollToEl = async (loc, offset = 130, ms = 1000) => {
    const y = await loc.first().evaluate((el, o) => el.getBoundingClientRect().top + window.scrollY - o, offset);
    await scrollTo(y, ms);
  };
  let cursor = { x: 960, y: 700 };
  const moveTo = async (loc, ms = 900, dx = 0.5, dy = 0.5) => {
    let b = await loc.first().boundingBox();
    if (b.y < 100 || b.y + b.height > H - 150) {
      await scrollToEl(loc, Math.round(H / 2 - b.height / 2), 600);
      b = await loc.first().boundingBox();
    }
    const x = b.x + b.width * dx, y = b.y + b.height * dy;
    await dv(([xx, yy, m]) => __dv.cursorTo(xx, yy, m), [x, y, ms]);
    await page.waitForTimeout(ms);
    await page.mouse.move(x, y);
    cursor = { x, y };
  };
  const click = async (loc, ms = 900) => {
    await moveTo(loc, ms);
    await dv(([x, y]) => __dv.ripple(x, y), [cursor.x, cursor.y]);
    await page.mouse.click(cursor.x, cursor.y);
  };
  const pickRole = async (value) => {
    await moveTo(page.locator('select[name="view-as"]'), 800);
    await dv(([x, y]) => __dv.ripple(x, y), [cursor.x, cursor.y]);
    await page.selectOption('select[name="view-as"]', value);
  };
  const cover = (on) => dv((o) => __dv.cover(o), on);
  const injectState = (state) =>
    page.evaluate(([k, s]) => {
      localStorage.setItem(k, s);
      window.dispatchEvent(new StorageEvent("storage", { key: k, newValue: s }));
    }, [STORAGE_KEY, JSON.stringify(state)]);
  const navTo = async (label) => {
    await page.getByRole("navigation").getByRole("link", { name: label, exact: true }).click().catch(async () => {
      await page.getByRole("link", { name: label, exact: true }).first().click();
    });
    await page.waitForTimeout(250);
    await page.evaluate(() => window.scrollTo(0, 0));
  };
  const cardOf = (text) => page.locator("section").filter({ has: page.getByText(text) }).last();
  const speakAndType = async (id, input) => {
    const v = VOICE.find((x) => x.id === id);
    events.voice.push({ id, t: now() });
    const perChar = Math.max(12, (v.duration * 1000 * 0.94) / v.text.length - 6);
    await input.pressSequentially(v.text, { delay: perChar });
  };

  // ================= 1. Title card 0:00–0:08 =================
  mark("title");
  await at(7.2);
  await dv(() => __dv.card(null));
  await page.waitForTimeout(400);
  await dv(() => __dv.cursorHide(false));

  // ================= 2. Entry interview 0:08–0:30 =================
  await at(8.0);
  mark("scene2");
  await badge("Mara · Product Owner", COLORS.mara);
  await caption("Before the day, Mara has a short entry interview with Claude.");
  const answer = page.getByPlaceholder("Answer Claude's question");
  await zoom(cardOf("Interview with Claude"), 1.2);
  await page.waitForTimeout(1200);
  await click(answer, 900);
  await at(10.6);
  await caption("She answers by voice; her words land in the chat.");
  await speakAndType("v1", answer);
  await page.waitForTimeout(250);
  await click(page.getByRole("button", { name: "Send", exact: true }), 600);
  await page.waitForTimeout(1500);
  await caption("Claude asks what she does with a draft before using it.");
  await click(answer, 700);
  await at(17.6);
  await speakAndType("v2", answer);
  await page.waitForTimeout(250);
  await click(page.getByRole("button", { name: "Send", exact: true }), 600);
  await caption("Intermediate: drafts with Claude, unsure how to check them.");
  await page.waitForTimeout(1300);
  await unzoom();
  await page.waitForTimeout(400);
  await click(page.getByRole("button", { name: "Finish interview" }), 900);
  await at(25.4);
  await cover(true);
  await page.waitForTimeout(400);
  {
    const cur = JSON.parse(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY));
    const after = AFTER.skillMaps.byParticipant["p-mara"];
    cur.skillMaps.byParticipant["p-mara"] = { ...after, entry: after.entry, current: after.entry, pendingCorrections: [] };
    await injectState(cur);
  }
  await navTo("Skill map / Learning path");
  const map = page.locator("svg:has(pattern)").first();
  await scrollToEl(page.getByRole("heading", { name: "The map" }), 40, 10);
  await page.waitForTimeout(100);
  await dv(() => { const s = document.querySelector("svg:has(pattern)"); if (s) __dv.grow(s); });
  await cover(false);
  await caption("Her skill map before the hackathon: fog over the open fields.");
  await spot(map.locator(".."), 12);
  await at(29.6);
  await spot(null);

  // ================= 3. Templates, facilitator 0:30–0:45 =================
  await at(30.0);
  mark("scene3");
  await cover(true);
  await page.waitForTimeout(380);
  await navTo("Templates");
  await cover(false);
  await caption("The facilitator picks the challenge for the day.");
  await pickRole("facilitator");
  await badge("Lena · Facilitator", COLORS.facilitator);
  await page.waitForTimeout(700);
  const shortlist = cardOf("Recommended for Team Kolibri");
  await caption("Six challenges, each training different skills.");
  const scrollMax = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  await scrollTo(Math.min(2600, scrollMax), 2300);
  await scrollToEl(shortlist, 140, 1500);
  await at(37.2);
  await caption("Only the facilitator sees the team's recommended shortlist.");
  await spot(shortlist, 10);
  await page.waitForTimeout(1900);
  const pick = shortlist.getByRole("link", { name: "The Mars Canteen" });
  await moveTo(pick, 700);
  await spot(pick.locator("xpath=ancestor::li[1]"), 8);
  await page.waitForTimeout(500);
  await dv(([x, y]) => __dv.ripple(x, y), [cursor.x, cursor.y]);
  await spot(null);
  await page.mouse.click(cursor.x, cursor.y);
  await caption("She picks The Mars Canteen and opens its day plan.");
  await page.waitForTimeout(1300);
  const plan = page.locator("#mars-canteen summary, summary").filter({ hasText: "Day plan" }).first();
  await click(plan, 700);
  await page.waitForTimeout(400);
  const timeline = plan.locator("xpath=..");
  await scrollToEl(timeline, 120, 900);
  await spot(timeline, 8);
  await at(44.6);
  await spot(null);

  // ================= 4. Cycle 2, whole team 0:45–1:05 =================
  await at(45.0);
  mark("scene4");
  await cover(true);
  await page.waitForTimeout(380);
  await page.selectOption('select[name="view-as"]', "p-mara");
  await navTo("Hackathon");
  await cover(false);
  await badge("Whole team", COLORS.team);
  await caption("Cycle 2 runs together: one shared Claude session on the big screen.");
  const strip = page.locator("ol").filter({ has: page.getByRole("button", { name: /cycle 2,/ }) }).first();
  await spot(strip.locator(".."), 6);
  await click(page.getByRole("button", { name: /cycle 2,/ }), 900);
  await page.waitForTimeout(900);
  await spot(cardOf(/Cycle 2 · Learning unit/), 8);
  await caption("Shared learning unit: check Claude's output before you use it.");
  await at(51.0);
  await spot(cardOf(/Team task · Cycle 2/), 8);
  await caption("Team task: the architecture map for the canteen.");
  await at(53.2);
  await spot(null);
  const brief = page.getByPlaceholder("Brief Claude on your task");
  await scrollToEl(cardOf(/Your turn at the shared session/), 110, 900);
  await click(brief, 700);
  await caption("Mara drives; the team briefs Claude together.");
  await brief.pressSequentially("Draft the architecture map: menu, ordering, stock and nutrition check.", { delay: 18 });
  await click(page.getByRole("button", { name: "Send", exact: true }), 500);
  await page.waitForTimeout(1300);
  const draft = page.getByText(/Here is a first version/).last();
  await spot(draft.locator(".."), 8);
  await caption("Claude drafts the map and names the assumptions it made.");
  await at(60.4);
  await spot(null);
  await click(brief, 600);
  await caption("The team challenges the draft before anyone uses it.");
  await brief.pressSequentially("You assumed one lunch shift. We run two. What else did you assume?", { delay: 22 });
  await spot(brief, 8);
  await at(64.6);
  await spot(null);

  // ================= 5. Cycle 4 fan-out, Mara 1:05–1:25 =================
  await at(65.0);
  mark("scene5");
  await cover(true);
  await page.waitForTimeout(380);
  await brief.fill("");
  await page.evaluate(() => window.scrollTo(0, 0));
  await cover(false);
  await badge("Mara · Product Owner", COLORS.mara);
  await caption("Cycle 4 fans out: every role works with its own Claude.");
  await click(page.getByRole("button", { name: /cycle 4,/ }), 900);
  await page.waitForTimeout(800);
  await spot(cardOf(/Cycle 4 · Learning unit/), 8);
  await caption("Mara's learning unit is made for Product Owners: user stories.");
  await at(70.6);
  const table = page.getByRole("table").first();
  await spot(table, 8);
  await caption("Every other role builds something different in this cycle.");
  await at(73.6);
  await spot(null);
  const task = page.getByPlaceholder("Brief Claude on your task");
  await scrollToEl(cardOf(/Your task as Product Owner/), 90, 900);
  await click(task, 700);
  await caption("Her own task: the user stories, briefed by voice.");
  await at(75.4);
  await speakAndType("v3", task);
  await page.waitForTimeout(200);
  await click(page.getByRole("button", { name: "Send", exact: true }), 500);
  await page.waitForTimeout(1400);
  const stories = page.getByText(/Here is a first version/).last();
  await spot(stories.locator(".."), 8);
  await caption("Claude drafts the stories and flags two assumptions to check.");
  await at(84.6);
  await spot(null);

  // ================= 6. Sync 1:25–1:42 =================
  await at(85.0);
  mark("scene6");
  await cover(true);
  await page.waitForTimeout(380);
  await page.selectOption('select[name="view-as"]', "facilitator");
  await page.getByRole("link", { name: /Review after cycle|Sync after cycle|run the 10-minute/ }).first().click();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "After cycle 4" }).click();
  await page.waitForTimeout(200);
  await page.evaluate(() => window.scrollTo(0, 0));
  await cover(false);
  await badge("Whole team · Facilitator leads", COLORS.team);
  await caption("The 10-minute sync. Only the facilitator can move it on.");
  await click(page.getByRole("button", { name: /Start the/ }), 650);
  await page.waitForTimeout(250);
  const clock = page.getByText(/\d:\d\d left/).first().locator("..");
  await spot(clock, 8);
  await caption("Show: each person's result, with what Claude did.");
  await at(89.2);
  await spot(null);
  await caption("Connect: who needs what from whom. One conflict is flagged.");
  await click(page.getByRole("button", { name: /Next step/ }), 550);
  await page.waitForTimeout(150);
  await scrollToEl(page.getByText("Conflicts flagged"), 560, 500);
  await spot(page.getByText("Conflicts flagged").locator(".."), 8);
  await at(93.0);
  await spot(null);
  await caption("Decide: Mara's stories go into the shared build, with an approver.");
  await click(page.getByRole("button", { name: /Next step/ }), 550);
  await page.waitForTimeout(200);
  await scrollTo(0, 500);
  const maraRow = page.locator("div").filter({ has: page.getByText("Mara Lindner", { exact: true }) }).filter({ has: page.getByRole("button", { name: "In the shared build" }) }).last();
  await click(maraRow.getByRole("button", { name: "In the shared build" }), 700);
  await page.waitForTimeout(350);
  const approver = maraRow.locator("select");
  await moveTo(approver, 500);
  const tomasz = await approver.evaluate((s) => [...s.options].find((o) => /Tomasz/.test(o.textContent))?.value);
  await approver.selectOption(tomasz);
  await page.waitForTimeout(300);
  await spot(cardOf("Decision log"), 8);
  await caption("Every decision lands in the log, approver named.");
  await at(98.0);
  await spot(null);
  await caption("Next: one task per role for cycle 5, while the clock runs.");
  await click(page.getByRole("button", { name: /Next step/ }), 550);
  await page.waitForTimeout(150);
  await scrollTo(0, 500);
  await spot(cardOf(/Step 4: Next/i), 6);
  await page.waitForTimeout(1500);
  await spot(clock, 8);
  await at(101.6);
  await spot(null);

  // ================= 7. Skill map / learning path, Mara 1:42–1:56 =================
  await at(102.0);
  mark("scene7");
  await cover(true);
  await page.waitForTimeout(380);
  await injectState({ ...AFTER, viewer: { kind: "participant", participantId: "p-mara" } });
  await page.waitForTimeout(150);
  await navTo("Skill map / Learning path");
  await scrollToEl(page.getByRole("heading", { name: "The map" }), 40, 10);
  await cover(false);
  await badge("Mara · Product Owner", COLORS.mara);
  await caption("After the hackathon: Mara's map, before and today.");
  await click(page.getByRole("button", { name: "Before", exact: true }), 800);
  await page.waitForTimeout(1300);
  await click(page.getByRole("button", { name: "Today", exact: true }), 700);
  const mapBox = page.locator("svg:has(pattern)").first().locator("..");
  await zoom(mapBox, 1.3);
  await spot(mapBox, 10);
  await caption("Fields grew with evidence from her work: +1 on each.");
  await at(110.4);
  await spot(null);
  await unzoom();
  await page.waitForTimeout(700);
  await scrollToEl(page.getByRole("heading", { name: "Your learning path" }), 110, 1500);
  await caption("Her learning path: on-the-job practice for the next weeks.");
  const week1 = page.locator("li, article, section, div").filter({ has: page.getByText("Draft the booking stories with Claude", { exact: true }) }).filter({ hasText: "Claude's feedback" }).last();
  await spot(week1, 8).catch(() => {});
  await at(115.6);
  await spot(null);

  // ================= 8. End card 1:56–2:00 =================
  await at(116.0);
  mark("end");
  await dv(() => {
    __dv.caption(null);
    __dv.cursorHide(true);
    __dv.hideBadge();
    __dv.card(`<div class="name">Team Hackathon Platform</div><div class="rule"></div><div class="line">Learn by doing. Together.</div>`);
  });
  await at(121.0);

  await cdp.send("Page.stopScreencast");
  await writing;
  const start = events.t0;
  const list = frames.filter((f) => f.t >= start - 0.05);
  const lines = [];
  for (let i = 0; i < list.length; i++) {
    const next = i + 1 < list.length ? list[i + 1].t : list[i].t + 0.5;
    lines.push(`file '${list[i].file}'`, `duration ${Math.max(0.001, next - Math.max(list[i].t, start)).toFixed(4)}`);
  }
  lines.push(`file '${list[list.length - 1].file}'`);
  fs.writeFileSync(path.join(OUT, "frames.txt"), lines.join("\n") + "\n");
  fs.writeFileSync(path.join(OUT, "events.json"), JSON.stringify(events, null, 2));
  console.log(`frames: ${list.length}, first frame at ${(list[0].t - start).toFixed(3)}s`);
  await browser.close();
})().catch(async (e) => { console.error(e); if (PAGE) await PAGE.screenshot({ path: path.join(OUT, "error.png") }).catch(() => {}); process.exit(1); });
