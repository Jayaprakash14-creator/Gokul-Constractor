// Tap a project photo to view it full screen, with zoom and drag
(() => {
  const gallery = document.querySelector(".project-gallery");
  const view = document.createElement("dialog");
  view.style.cssText = "width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#000;overflow:hidden;touch-action:none";
  view.innerHTML = `
    <img style="width:100%;height:100%;object-fit:contain;user-select:none" draggable="false" alt="">
    <div style="position:absolute;bottom:20px;left:0;right:0;display:flex;justify-content:center;gap:12px">
      <button type="button" data-a="prev" aria-label="Previous photo">‹</button>
      <button type="button" data-a="out" aria-label="Zoom out">−</button>
      <button type="button" data-a="in" aria-label="Zoom in">+</button>
      <button type="button" data-a="next" aria-label="Next photo">›</button>
      <button type="button" data-a="close" aria-label="Close">✕</button>
    </div>`;
  document.body.appendChild(view);
  const img = view.querySelector("img");
  view.querySelectorAll("button").forEach(b =>
    b.style.cssText = "width:48px;height:48px;border-radius:50%;border:1px solid #d4aa55;background:#12243a;color:#fff;font-size:22px");

  let scale = 1, x = 0, y = 0;
  const points = new Map();

  function draw() {
    scale = Math.min(5, Math.max(1, scale));
    const mx = (scale - 1) * view.clientWidth / 2;
    const my = (scale - 1) * view.clientHeight / 2;
    x = Math.min(mx, Math.max(-mx, x));
    y = Math.min(my, Math.max(-my, y));
    img.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }
  // Zoom so that the spot under the cursor or finger stays where it is
  function zoomAt(next, cx, cy) {
    next = Math.min(5, Math.max(1, next));
    const r = view.getBoundingClientRect();
    const px = cx - r.left - r.width / 2;
    const py = cy - r.top - r.height / 2;
    x = px - (px - x) * next / scale;
    y = py - (py - y) * next / scale;
    scale = next;
    draw();
  }
  const reset = () => { scale = 1; x = y = 0; points.clear(); draw(); };

  let photos = [], index = 0;
  function show(i) {
    index = (i + photos.length) % photos.length;
    img.src = photos[index].src;
    img.alt = photos[index].alt;
    view.querySelectorAll('[data-a="prev"], [data-a="next"]').forEach(b => b.hidden = photos.length < 2);
    reset();
  }
  view.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });

  // Capture phase, so layers or other scripts on the page can't block the tap
  window.addEventListener("click", e => {
    if (view.open) return;
    const photo = document.elementsFromPoint(e.clientX, e.clientY)
      .find(el => el.tagName === "IMG" && gallery.contains(el));
    if (!photo || photo.closest("a")) return; // linked cards open their own page
    photos = [...photo.closest(".gallery-item").querySelectorAll("img")];
    view.showModal();
    show(photos.indexOf(photo));
  }, true);
  view.addEventListener("close", () => points.clear());

  view.addEventListener("click", e => {
    const a = e.target.dataset.a;
    if (a === "close") view.close();
    if (a === "prev") show(index - 1);
    if (a === "next") show(index + 1);
    if (a === "in") { scale += 0.5; draw(); }
    if (a === "out") { scale -= 0.5; draw(); }
  });
  // Click or tap a spot to zoom in there. At full zoom, the next click resets.
  let down = null, moved = false;
  img.style.cursor = "zoom-in";
  img.addEventListener("click", e => {
    if (!moved) zoomAt(scale >= 5 ? 1 : scale + 1, e.clientX, e.clientY);
  });
  view.addEventListener("wheel", e => {
    e.preventDefault();
    zoomAt(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY);
  }, { passive: false });

  // Pinch with two fingers, drag with one
  img.addEventListener("pointerdown", e => {
    img.setPointerCapture(e.pointerId);
    if (!points.size) { down = { x: e.clientX, y: e.clientY }; moved = false; }
    else moved = true; // two fingers: a pinch, not a tap
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  img.addEventListener("pointermove", e => {
    const old = points.get(e.pointerId);
    if (!old) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) moved = true; // a drag, not a click
    const other = [...points].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const before = Math.hypot(old.x - other.x, old.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (before) {
        // zoom around the middle of the two fingers, and follow them if they move
        x += (e.clientX - old.x) / 2;
        y += (e.clientY - old.y) / 2;
        zoomAt(scale * after / before, (e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
      }
    } else {
      x += e.clientX - old.x;
      y += e.clientY - old.y;
    }
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    draw();
  });
  ["pointerup", "pointercancel"].forEach(t => img.addEventListener(t, e => points.delete(e.pointerId)));
})();
