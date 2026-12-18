// Interactive 3D tag cloud (DOM-based so text stays crisp and accessible).
export function initTagSphere(container, tags) {
  if (!container) return;
  const items = tags.map((t, i) => {
    const el = document.createElement('span');
    el.className = 'tag';
    el.textContent = t;
    container.appendChild(el);
    // Fibonacci sphere distribution
    const phi = Math.acos(-1 + (2 * i + 1) / tags.length);
    const theta = Math.sqrt(tags.length * Math.PI) * phi;
    return { el, x: Math.cos(theta) * Math.sin(phi), y: Math.sin(theta) * Math.sin(phi), z: Math.cos(phi) };
  });

  let radius = 0;
  const measure = () => (radius = Math.min(container.clientWidth, container.clientHeight) * 0.4);
  measure();
  window.addEventListener('resize', measure);

  let vx = 0.003;
  let vy = 0.002;
  let dragging = false;
  let last = { x: 0, y: 0 };
  let hover = { x: 0, y: 0, active: false };

  container.addEventListener('pointerdown', (e) => {
    dragging = true;
    last = { x: e.clientX, y: e.clientY };
    container.setPointerCapture(e.pointerId);
  });
  container.addEventListener('pointermove', (e) => {
    const r = container.getBoundingClientRect();
    hover = { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5, active: true };
    if (!dragging) return;
    vy = (e.clientX - last.x) * 0.0006;
    vx = -(e.clientY - last.y) * 0.0006;
    last = { x: e.clientX, y: e.clientY };
  });
  const end = () => (dragging = false);
  container.addEventListener('pointerup', end);
  container.addEventListener('pointercancel', end);
  container.addEventListener('pointerleave', () => (hover.active = false));

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(container);

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    if (!dragging) {
      const tx = hover.active ? hover.y * 0.02 : 0.0025;
      const ty = hover.active ? -hover.x * 0.02 : 0.0035;
      vx += (tx - vx) * 0.04;
      vy += (ty - vy) * 0.04;
    }
    const cx = Math.cos(vx), sx = Math.sin(vx), cy = Math.cos(vy), sy = Math.sin(vy);
    for (const it of items) {
      // rotate around X then Y
      let y = it.y * cx - it.z * sx;
      let z = it.y * sx + it.z * cx;
      let x = it.x * cy + z * sy;
      z = -it.x * sy + z * cy;
      it.x = x; it.y = y; it.z = z;
      const depth = (z + 1) / 2; // 0 back → 1 front
      const scale = 0.55 + depth * 0.75;
      it.el.style.transform = `translate(-50%, -50%) translate3d(${x * radius}px, ${y * radius}px, 0) scale(${scale})`;
      it.el.style.opacity = (0.15 + depth * 0.85).toFixed(2);
      it.el.style.zIndex = Math.round(depth * 100);
      it.el.style.filter = depth < 0.4 ? `blur(${((0.4 - depth) * 4).toFixed(1)}px)` : 'none';
    }
  }
  frame();
}
