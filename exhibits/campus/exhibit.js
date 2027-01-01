(() => {
  const byId = id => document.getElementById(id);
  const gallery = () => location.replace('./gallery.html');
  const view = byId('scene');
  const dialog = byId('reference-dialog');
  const app = byId('app');
  const loading = byId('loading');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  window.campusNoMotion = motion.matches;
  motion.addEventListener?.('change', e => { window.campusNoMotion = e.matches; });
  window.campusLite = matchMedia('(pointer: coarse)').matches ||
    navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
  if (window.campusLite) byId('quality').value = 'balanced';
  document.querySelectorAll('.still-link').forEach(btn => btn.addEventListener('click', gallery));
  if (!document.fullscreenEnabled) byId('fullscreen').hidden = true;

  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.repeat || dialog.open || document.fullscreenElement ||
        document.body.classList.contains('photo-mode') || e.target.matches('select')) return;
    if (app.classList.contains('guide-open')) {
      app.classList.remove('guide-open');
      byId('mobile-guide').focus();
    } else if (window !== parent && location.origin !== 'null') {
      parent.postMessage({ type: 'campus:close' }, location.origin);
    }
  });

  // Use the same context for feature detection and for the Three.js renderer.
  let gl;
  try {
    gl = view.getContext('webgl2', {
      alpha: false,
      depth: true,
      antialias: !window.campusLite,
      powerPreference: window.campusLite ? 'low-power' : 'high-performance'
    });
  } catch { /* Some embedded WebViews disable WebGL. */ }
  if (!gl || location.protocol === 'file:') return gallery();
  view.addEventListener('webglcontextlost', gallery, { once: true });

  // Reserve space for the navigation and for labels already projected onto the view.
  const controls = app.querySelectorAll('.intro,.places,.view-tools,.caption,.render-controls,#mobile-guide');
  let lastLayout;
  let occupied;
  window.campusLabels = (points, camera, visible) => {
    const layout = [innerWidth, innerHeight, app.className, document.body.className].join('/');
    if (lastLayout !== layout) {
      lastLayout = layout;
      occupied = [...controls].flatMap(node => {
        if (getComputedStyle(node).visibility === 'hidden') return [];
        const rect = node.getBoundingClientRect();
        return rect.width ? [rect] : [];
      });
    }
    const reserved = occupied.slice();
    for (const { el, pos } of points) {
      const p = pos.clone().project(camera);
      const x = (p.x + 1) * innerWidth / 2;
      const y = (1 - p.y) * innerHeight / 2;
      const left = x - 61;
      const right = x + 61;
      const top = y - 34;
      const bottom = y + 12;
      const show = visible && Math.abs(p.z) < 1 && left > 0 && right < innerWidth &&
        top > 86 && bottom < innerHeight - 80 && !reserved.some(rect =>
          left < rect.right && right > rect.left && top < rect.bottom && bottom > rect.top);
      el.style.display = show ? 'flex' : 'none';
      if (!show) continue;
      reserved.push({ left, right, top, bottom });
      el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)';
    }
  };

  // An unavailable bundle, failed shader setup or lost context should not leave a loading screen.
  const watch = new MutationObserver(() => {
    if (loading.classList.contains('failed')) return gallery();
    if (!loading.classList.contains('done')) return;
    watch.disconnect();
    loading.inert = true;
    app.inert = false;
    byId('labels').inert = false;
    if (matchMedia('(pointer: coarse)').matches) {
      document.querySelector('.scale-note').textContent = '单指旋转 · 双指缩放或平移';
    }
  });
  watch.observe(loading, { attributes: true, attributeFilter: ['class'] });
  import('./assets/index-BzlfBs6m.js').catch(gallery);
})();
