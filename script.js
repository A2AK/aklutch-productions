const menu = document.querySelector('.menu');
const links = document.querySelector('nav');
function navigation(open) {
  links.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
}
menu.hidden = false;
menu.onclick = () => navigation(!links.classList.contains('open'));
links.onclick = () => navigation(false);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && links.classList.contains('open')) {
    navigation(false);
    menu.focus();
  }
});

const viewer = document.querySelector('dialog');
const stage = viewer.querySelector('.screen');
const photo = stage.querySelector('img');
const message = stage.querySelector('span');
const original = viewer.querySelector('.original');
const closeButton = viewer.querySelector('.close');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let roll, index, start, revision = 0;

function show(n) {
  const version = ++revision;
  index = (n + roll.length) % roll.length;
  const frame = roll[index];
  stage.classList.remove('zoom');
  stage.scrollTo(0, 0);
  viewer.querySelector('.transport p').textContent = `${index+1} / ${roll.length} · ${frame.querySelector('.frame span').textContent}`;
  photo.hidden = true;
  photo.alt = frame.querySelector('img').alt;
  message.textContent = 'Loading photo…';
  original.href = photo.src = frame.href;
  photo.decode().then(() => {
    if (version !== revision) return;
    photo.hidden = false;
    message.textContent = '';
    if (!reduced.matches && photo.animate) {
      photo.animate([{transform:'scale(.975)',opacity:.6},{transform:'none',opacity:1}],{duration:200,easing:'ease-out'});
    }
  }).catch(() => {
    if (version === revision) message.textContent = 'Photo unavailable. Try Full size or the next photo.';
  });
}

viewer.querySelector('.prev').onclick = () => show(index - 1);
viewer.querySelector('.next').onclick = () => show(index + 1);
viewer.onkeydown = e => {
  if (['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
    show(index + (e.key === 'ArrowRight' ? 1 : -1));
  }
};
closeButton.onclick = () => viewer.close();
viewer.onclose = () => {
  revision++;
  start = null;
  const current = roll[index];
  current.scrollIntoView({inline:'nearest',block:'nearest',behavior:'instant'});
  current.focus({preventScroll:true});
};

// Keep browser pinch zoom available. When enlarged, native scrolling pans the image.
stage.addEventListener('touchstart', e => {
  start = e.touches.length === 1 && !stage.classList.contains('zoom') ? e.touches[0] : null;
},{passive:true});
stage.addEventListener('touchcancel', () => { start = null; });
stage.addEventListener('touchend', e => {
  if (!start) return;
  const dx = e.changedTouches[0].clientX - start.clientX;
  const dy = e.changedTouches[0].clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)*1.4) show(index + (dx < 0 ? 1 : -1));
},{passive:true});
photo.onclick = e => {
  const area = stage.getBoundingClientRect();
  const big = stage.classList.toggle('zoom');
  stage.scrollTo(big ? (e.clientX - area.left) : 0, big ? (e.clientY - area.top) : 0);
};

for (const section of document.querySelectorAll('.roll')) {
  const strip = section.querySelector('.strip');
  const frames = [...strip.querySelectorAll('.print')];
  const prev = section.querySelector('.prev');
  const next = section.querySelector('.next');
  section.querySelector('.moves').hidden = false;
  let active = 0;
  function sync() {
    const inset = parseFloat(getComputedStyle(strip).paddingLeft);
    const distances = frames.map(frame => Math.abs(frame.getBoundingClientRect().left - inset));
    active = distances.indexOf(Math.min(...distances));
    frames.forEach((frame,i) => {
      if (i === active) frame.setAttribute('aria-current','true');
      else frame.removeAttribute('aria-current');
    });
    prev.disabled = strip.scrollLeft < 2;
    next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
  }
  function move(n) {
    const offset = frames[n].getBoundingClientRect().left - parseFloat(getComputedStyle(strip).paddingLeft);
    strip.scrollBy({left:offset,behavior:reduced.matches ? 'instant' : 'smooth'});
  }
  prev.onclick = () => move(Math.max(0,active - 1));
  next.onclick = () => move(Math.min(frames.length - 1,active + 1));
  strip.addEventListener('scroll',sync,{passive:true});
  window.addEventListener('resize',sync);
  sync();
  frames.forEach((frame,i) => {
    frame.onkeydown = e => {
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const target = Math.min(frames.length - 1,Math.max(0,i + (e.key === 'ArrowRight' ? 1 : -1)));
      frames[target].focus({preventScroll:true});
      move(target);
    };
    frame.onclick = e => {
      if (!viewer.showModal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      roll = frames;
      viewer.querySelector('strong').textContent = section.querySelector('h3').textContent;
      viewer.showModal();
      closeButton.focus();
      show(i);
    };
  });
}
