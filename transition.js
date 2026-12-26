// Crane hook page transition: the hook comes down, catches the next page and lifts it into view
(() => {
  if (window !== window.top) return; // not inside the preview frame
  const PAGES = /(^|\/)(index\.html|projects\.html|project\.html)?$/;
  let layer = null;

  // Drawn hook: cables, pulley block with red stripes, steel hook and sling
  const HOOK = `<svg viewBox="0 0 200 420" width="100%" height="100%" style="overflow:visible">
    <g stroke="#6b7280" stroke-width="5"><path d="M78 -2000V70M88 -2000V70M112 -2000V70M122 -2000V70"/></g>
    <path d="M70 62h60l22 40-18 112-20 22H86l-20-22L48 102z" fill="#e5e7eb" stroke="#6b7280" stroke-width="3"/>
    <clipPath id="plate"><path d="M68 100h64v80H68z"/></clipPath>
    <path d="M68 100h64v80H68z" fill="#fff"/>
    <g clip-path="url(#plate)" stroke="#c81e2b" stroke-width="18"><path d="M50 150l70-70M60 196l90-90M100 212l60-60"/></g>
    <circle cx="100" cy="120" r="9" fill="#374151"/><circle cx="100" cy="212" r="12" fill="#374151"/>
    <path d="M100 236v40c42 16 40 76-4 78-24 0-38-20-32-40" fill="none" stroke="#8b93a1" stroke-width="18" stroke-linecap="round"/>
    <path d="M45 420L100 345l55 75" fill="none" stroke="#d1d5db" stroke-width="4"/>
  </svg>`;

  const div = (css, parent) => {
    const el = parent.appendChild(document.createElement("div"));
    el.style.cssText = css;
    return el;
  };
  let drop = null;
  const clear = () => {
    layer?.remove(); layer = null;
    drop?.cancel(); drop = null;
    document.documentElement.style.overflow = "";
  };
  // Home is level 0, the projects list 1, a single project 2
  const level = path => path.endsWith("project.html") ? 2 : path.endsWith("projects.html") ? 1 : 0;
  window.addEventListener("pageshow", clear); // tidy up after the Back button

  async function lift(url) {
    layer = div("position:fixed;inset:0;z-index:99999;overflow:hidden", document.body);
    const shade = div("position:absolute;inset:0;background:rgba(5,10,20,.82)", layer);
    const panel = div("position:absolute;inset:0;background:#071426;border-top:3px solid #ffd37a;box-shadow:0 -8px 30px rgba(255,190,80,.7)", layer);
    const frame = panel.appendChild(document.createElement("iframe"));
    frame.src = url;
    frame.tabIndex = -1;
    frame.style.cssText = "width:100%;height:100%;border:0;pointer-events:none";

    const h = Math.min(innerHeight * 0.6, 420);
    const hook = div(`position:absolute;top:0;left:calc(50% - ${h * 0.238}px);width:${h * 0.476}px;height:${h}px;filter:drop-shadow(0 10px 14px rgba(0,0,0,.6))`, layer);
    hook.innerHTML = HOOK;

    const edge = innerHeight * 0.78;
    const move = (el, from, to, ms, easing = "ease-in-out") =>
      el.animate([{ transform: from }, { transform: to }], { duration: ms, easing, fill: "forwards" }).finished;

    move(panel, "translateY(105%)", "translateY(105%)", 1);
    shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, fill: "forwards" });
    await move(hook, `translateY(${-h - 40}px)`, `translateY(${edge - h}px)`, 800, "ease-out");
    await move(panel, "translateY(105%)", `translateY(${edge}px)`, 250);
    await Promise.all([
      move(hook, `translateY(${edge - h}px)`, `translateY(${-h - 40}px)`, 1100),
      panel.animate([
        { transform: `translateY(${edge}px) rotate(0deg)` },
        { transform: `translateY(${edge / 2}px) rotate(-3deg)`, offset: 0.5 },
        { transform: "translateY(-4px) rotate(0deg)" }
      ], { duration: 1100, easing: "ease-in-out", fill: "forwards" }).finished
    ]);
    location.href = url;
  }

  // Going back: the hook lowers the current page out of sight, then goes up again
  async function lower(url) {
    layer = div("position:fixed;inset:0;z-index:99999;overflow:hidden", document.documentElement);
    const under = layer.appendChild(document.createElement("iframe"));
    under.tabIndex = -1;
    under.style.cssText = "width:100%;height:100%;border:0;background:#071426;clip-path:inset(0 0 100% 0)";
    const loaded = new Promise(done => { under.onload = done; setTimeout(done, 1500); });
    under.src = url;
    const line = div("position:absolute;left:0;right:0;top:0;height:3px;background:#ffd37a;box-shadow:0 0 30px rgba(255,190,80,.9);opacity:0", layer);

    const h = Math.min(innerHeight * 0.6, 420);
    const hook = div(`position:absolute;top:0;left:calc(50% - ${h * 0.238}px);width:${h * 0.476}px;height:${h}px;filter:drop-shadow(0 10px 14px rgba(0,0,0,.6))`, layer);
    hook.innerHTML = HOOK;
    hook.style.transform = `translateY(${-h - 40}px)`;

    const start = innerHeight * 0.22, end = innerHeight + 10;
    const opts = (duration, easing = "ease-in-out") => ({ duration, easing, fill: "forwards" });
    const move = (el, from, to, ms, easing) =>
      el.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], opts(ms, easing)).finished;

    await Promise.all([move(hook, -h - 40, start - h, 700, "ease-out"), loaded]);
    document.documentElement.style.overflow = "hidden";

    // The page, the glowing edge, the hook and the reveal all move together
    const slide = (from, to, ms) => {
      drop = document.body.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], opts(ms));
      under.animate([
        { clipPath: `inset(0 0 ${innerHeight - from}px 0)` },
        { clipPath: `inset(0 0 ${Math.max(0, innerHeight - to)}px 0)` }
      ], opts(ms));
      return Promise.all([drop.finished, move(line, from, to, ms), move(hook, from - h, to - h, ms)]);
    };
    line.style.opacity = 1;
    await slide(0, start, 300);
    await slide(start, end, 900);
    await move(hook, end - h, -h - 40, 600, "ease-in");
    location.href = url;
  }

  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || a.target === "_blank") return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !PAGES.test(url.pathname)) return;
    const samePage = url.pathname.replace(/index\.html$/, "") === location.pathname.replace(/index\.html$/, "") && url.search === location.search;
    if (samePage || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    if (!layer) (level(url.pathname) < level(location.pathname) ? lower : lift)(url.href);
  });
})();
