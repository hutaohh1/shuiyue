(() => {
  const views = [
    ['tower', '钟楼与图书馆'],
    ['lake', '中心湖与情人坡'],
    ['gate', '北大门'],
    ['dorm', '学生生活区'],
    ['field', '运动场'],
    ['west', 'Neusoft 校园印记'],
    ['overview', '校园全景']
  ];
  const get = id => document.getElementById(id);
  const picture = get('view');
  let current = 0;
  const thumbs = views.map(([name, title], index) => {
    const button = document.createElement('button');
    button.setAttribute('aria-label', title);
    button.title = title;
    const image = new Image();
    image.src = './stills/' + name + '.jpg';
    image.alt = '';
    button.append(image);
    document.querySelector('nav').append(button);
    button.addEventListener('click', () => select(index));
    return button;
  });
  function select(index) {
    current = (index + views.length) % views.length;
    const [name, title] = views[current];
    picture.src = './stills/' + name + '.jpg';
    picture.alt = title;
    get('caption').textContent = title;
    get('count').textContent = String(current + 1).padStart(2, '0') + ' / 07';
    thumbs.forEach((button, at) => button.setAttribute('aria-current', String(at === current)));
  }
  select(0);
  get('prev').onclick = () => select(current - 1);
  get('next').onclick = () => select(current + 1);
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') select(current - 1);
    if (e.key === 'ArrowRight') select(current + 1);
    if (e.key === 'Escape' && !e.repeat && parent !== window && location.origin !== 'null') {
      parent.postMessage({ type: 'campus:close' }, location.origin);
    }
  });

  let start;
  picture.addEventListener('pointerdown', e => {
    picture.setPointerCapture(e.pointerId);
    start = e.clientX;
  });
  picture.addEventListener('pointerup', e => {
    if (Math.abs(start - e.clientX) > 35) select(current + Math.sign(start - e.clientX));
    start = undefined;
  });
  picture.addEventListener('pointercancel', () => { start = undefined; });
  try {
    if (location.protocol !== 'file:' && document.createElement('canvas').getContext('webgl2')) {
      get('open').hidden = false;
      get('open').onclick = () => location.replace('./index.html');
    }
  } catch { /* The stills remain fully navigable without WebGL. */ }
})();
