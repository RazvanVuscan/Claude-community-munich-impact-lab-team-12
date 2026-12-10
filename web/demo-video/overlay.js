// Video-only overlay, injected by record.cjs into the running app. Nothing here
// ships with the app: it adds the role badge, captions, a visible cursor,
// spotlight and zoom, title and end cards, and hides demo-only controls.
(() => {
  if (window.__dv) return;
  const root = document.documentElement;
  const paper = getComputedStyle(document.body).backgroundColor || "#f3efe6";
  root.style.background = paper;

  const css = document.createElement("style");
  css.textContent = `
    #dv-layer, #dv-layer * { box-sizing: border-box; font-family: "Bricolage Grotesque", "Inter", system-ui, sans-serif; }
    #dv-layer { position: fixed; inset: 0; pointer-events: none; z-index: 2147483000; }
    body { transform-origin: 0 0; transition: transform 1100ms cubic-bezier(.45,0,.2,1); will-change: transform; }
    nextjs-portal, [data-nextjs-toast], [data-next-badge-root] { display: none !important; }
    .dv-hidden { display: none !important; }
    #dv-spot { position: fixed; border-radius: 14px; box-shadow: 0 0 0 4000px rgba(24, 22, 18, 0); outline: 3px solid rgba(214, 92, 38, 0); transition: box-shadow 600ms ease, outline-color 600ms ease; }
    #dv-spot.on { box-shadow: 0 0 0 4000px rgba(24, 22, 18, .52); outline-color: rgba(214, 92, 38, .95); }
    #dv-badge { position: fixed; top: 18px; right: 22px; padding: 12px 20px 12px 16px; border-radius: 999px; color: #fff; font-size: 22px; font-weight: 700; display: flex; align-items: center; gap: 10px; box-shadow: 0 6px 24px rgba(0,0,0,.22); transition: background 400ms ease, opacity 400ms ease, transform 400ms ease; opacity: 0; transform: translateY(-8px); }
    #dv-badge.show { opacity: 1; transform: none; }
    #dv-badge .dot { width: 12px; height: 12px; border-radius: 50%; background: #fff; }
    #dv-badge.flash { animation: dvflash 900ms ease; }
    @keyframes dvflash { 0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255,255,255,.9); } 30% { transform: scale(1.12); box-shadow: 0 0 0 14px rgba(255,255,255,0); } 100% { transform: scale(1); } }
    #dv-now { position: fixed; top: 86px; right: 22px; padding: 10px 18px; border-radius: 10px; background: rgba(24,22,18,.88); color: #fff; font-size: 22px; font-weight: 600; opacity: 0; transition: opacity 250ms ease; }
    #dv-now.show { opacity: 1; }
    #dv-cap { position: fixed; left: 50%; bottom: 56px; transform: translateX(-50%); max-width: 1500px; white-space: nowrap; padding: 14px 30px; border-radius: 14px; background: rgba(24,22,18,.9); color: #fff; font-size: 32px; font-weight: 600; letter-spacing: -.01em; opacity: 0; transition: opacity 350ms ease, bottom 500ms ease, top 500ms ease; }
    #dv-cap.show { opacity: 1; }
    #dv-cap.top { bottom: auto; top: 150px; }
    #dv-cursor { position: fixed; left: 0; top: 0; width: 34px; height: 34px; transform: translate(960px, 700px); transition-property: transform; transition-timing-function: cubic-bezier(.45,0,.25,1); filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); }
    #dv-cursor.hide { opacity: 0; }
    #dv-ripple { position: fixed; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; border: 3px solid rgba(214,92,38,.9); opacity: 0; }
    #dv-ripple.go { animation: dvrip 500ms ease-out; }
    @keyframes dvrip { from { opacity: 1; transform: scale(.3); } to { opacity: 0; transform: scale(1.4); } }
    #dv-cover { position: fixed; inset: 0; background: ${paper}; opacity: 0; transition: opacity 350ms ease; }
    #dv-cover.on { opacity: 1; }
    #dv-card { position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 28px; background: #1f2a33; color: #f6f1e7; opacity: 0; transition: opacity 700ms ease; }
    #dv-card.on { opacity: 1; }
    #dv-card .kicker { font-family: "IBM Plex Mono", ui-monospace, monospace; font-size: 22px; letter-spacing: .2em; text-transform: uppercase; color: #e8875a; }
    #dv-card .name { font-size: 96px; font-weight: 800; letter-spacing: -.03em; }
    #dv-card .line { font-size: 42px; font-weight: 500; color: #d9d2c3; }
    #dv-card .rule { width: 120px; height: 4px; background: #d65c26; border-radius: 2px; }
    @keyframes dvgrow { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: none; } }
    .dv-grow { transform-box: fill-box; transform-origin: center; animation: dvgrow 600ms cubic-bezier(.2,.8,.2,1) both; }
  `;
  root.appendChild(css);

  const layer = document.createElement("div");
  layer.id = "dv-layer";
  layer.innerHTML = `
    <div id="dv-spot"></div>
    <div id="dv-cap"></div>
    <div id="dv-badge"><span class="dot"></span><span class="txt"></span></div>
    <div id="dv-now"></div>
    <div id="dv-ripple"></div>
    <div id="dv-cover"></div>
    <div id="dv-card"></div>
    <svg id="dv-cursor" viewBox="0 0 24 24"><path d="M4 2 L4 19 L8.6 14.8 L11.6 21.6 L14.6 20.3 L11.7 13.6 L18 13.4 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>
  `;
  root.appendChild(layer);
  const $ = (id) => document.getElementById(id);

  // Demo-only controls and build notes stay out of the picture.
  const tidy = () => {
    document.querySelectorAll('select[name="demo-preset"]').forEach((s) => s.closest("label")?.classList.add("dv-hidden"));
    document.querySelectorAll("button, span, div, p").forEach((el) => {
      if (el.classList.contains("dv-hidden") || el.closest("#dv-layer")) return;
      const t = el.textContent?.trim() ?? "";
      if (el.children.length <= 2 && (t === "Claude demo mode" || t === "Night camp" || t === "Day camp")) el.classList.add("dv-hidden");
      if (el.tagName === "P" && t.startsWith("Skeleton:")) el.classList.add("dv-hidden");
    });
  };
  tidy();
  new MutationObserver(tidy).observe(document.body, { childList: true, subtree: true });

  // In-page anchors scroll smoothly instead of jumping.
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    const target = document.getElementById(a.getAttribute("href").slice(1));
    if (target) dv.scrollTo(target.getBoundingClientRect().top + window.scrollY - 140, 1200);
  }, true);

  let spotEl = null;
  let spotPad = 10;
  let zoom = { s: 1, tx: 0, ty: 0 };
  const tick = () => {
    const spot = $("dv-spot");
    if (spotEl && spotEl.isConnected) {
      const r = spotEl.getBoundingClientRect();
      spot.style.left = `${r.left - spotPad}px`;
      spot.style.top = `${r.top - spotPad}px`;
      spot.style.width = `${r.width + 2 * spotPad}px`;
      spot.style.height = `${r.height + 2 * spotPad}px`;
      const cap = $("dv-cap");
      const capTop = window.innerHeight - 56 - 70;
      cap.classList.toggle("top", r.bottom + spotPad > capTop && r.top - spotPad > 230);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const dv = {
    caption(text) {
      const cap = $("dv-cap");
      if (!text) { cap.classList.remove("show"); return; }
      if (cap.classList.contains("show") && cap.textContent !== text) {
        cap.classList.remove("show");
        setTimeout(() => { cap.textContent = text; cap.classList.add("show"); }, 220);
      } else { cap.textContent = text; cap.classList.add("show"); }
    },
    badge(text, color) {
      const b = $("dv-badge");
      b.querySelector(".txt").textContent = text;
      b.style.background = color;
      b.classList.add("show");
      b.classList.remove("flash");
      void b.offsetWidth;
      b.classList.add("flash");
      const now = $("dv-now");
      now.textContent = `Now acting: ${text}`;
      now.classList.add("show");
      setTimeout(() => now.classList.remove("show"), 1000);
    },
    hideBadge() { $("dv-badge").classList.remove("show"); },
    spot(el, pad = 10) {
      spotEl = el; spotPad = pad;
      const s = $("dv-spot");
      if (el) { s.classList.add("on"); } else { s.classList.remove("on"); $("dv-cap").classList.remove("top"); }
    },
    cursorTo(x, y, ms) {
      const c = $("dv-cursor");
      c.style.transitionDuration = `${ms}ms`;
      c.style.transform = `translate(${x - 4}px, ${y - 2}px)`;
    },
    cursorHide(hidden) { $("dv-cursor").classList.toggle("hide", hidden); },
    ripple(x, y) {
      const r = $("dv-ripple");
      r.style.left = `${x}px`; r.style.top = `${y}px`;
      r.classList.remove("go"); void r.offsetWidth; r.classList.add("go");
    },
    cover(on) { $("dv-cover").classList.toggle("on", on); },
    card(html) {
      const c = $("dv-card");
      if (html) { c.innerHTML = html; c.classList.add("on"); } else c.classList.remove("on");
    },
    // Zooms the page so that the element sits in the middle of the screen.
    zoomTo(el, s) {
      if (!el || s === 1) { zoom = { s: 1, tx: 0, ty: 0 }; document.body.style.transform = ""; return; }
      const r = el.getBoundingClientRect();
      // Undo the current zoom to get page coordinates.
      const px = (r.left + r.width / 2 - zoom.tx) / zoom.s;
      const py = (r.top + r.height / 2 + window.scrollY - zoom.ty) / zoom.s;
      const cx = window.innerWidth / 2, cy = window.innerHeight / 2 - 40;
      const tx = cx - s * px;
      const ty = cy + window.scrollY - s * py;
      zoom = { s, tx, ty };
      document.body.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    },
    scrollTo(y, ms) {
      return new Promise((resolve) => {
        const from = window.scrollY;
        const to = Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight));
        const t0 = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - t0) / ms);
          window.scrollTo(0, from + (to - from) * ease(t));
          if (t < 1) requestAnimationFrame(step); else resolve();
        };
        requestAnimationFrame(step);
      });
    },
    grow(el) {
      const parts = [...el.querySelectorAll("polygon, path, text, circle, g > use")].filter((p) => !p.closest("pattern, defs, clipPath, mask"));
      parts.forEach((p, i) => {
        p.classList.add("dv-grow");
        p.style.animationDelay = `${Math.round((i / Math.max(1, parts.length)) * 900)}ms`;
      });
    },
  };
  window.__dv = dv;
})();
