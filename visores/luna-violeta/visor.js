'use strict';
const byId = id => document.getElementById(id);
const player = document.querySelector('video');
const notice = byId('loading');
const bar = byId('advance');
const retry = byId('retry');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function showBuffer() {
  if (player.error || player.ended) return;
  bar.hidden = false;
  retry.hidden = true;
  notice.hidden = false;
  let end = 0;
  for (let i = 0; i < player.buffered.length; i++) {
    if (player.buffered.start(i) <= player.currentTime + 0.05) end = player.buffered.end(i);
  }
  if (end && player.duration) {
    bar.value = Math.round(100 * end / player.duration);
    byId('stage').textContent = 'Cargando animación · ' + bar.value + ' %';
  } else {
    bar.removeAttribute('value');
    byId('stage').textContent = 'Cargando animación…';
  }
}

function showError() {
  notice.hidden = false;
  bar.hidden = true;
  retry.hidden = false;
  byId('stage').textContent = 'No se pudo reproducir el video. Puedes guardar el MP4.';
}

player.addEventListener('error', showError);
player.addEventListener('waiting', showBuffer);
player.addEventListener('progress', () => { if (!notice.hidden) showBuffer(); });
for (const event of ['loadeddata','canplay','playing','ended']) {
  player.addEventListener(event, () => { notice.hidden = true; });
}
retry.onclick = () => {
  player.load();
  showBuffer();
  player.play().catch(() => { if (player.error) showError(); });
};
if (player.error) {
  showError();
} else if (!reduced.matches) {
  if (player.readyState < 2) showBuffer();
  player.play().catch(() => { if (player.error) showError(); else notice.hidden = true; });
}

const shots = Array.from(document.querySelectorAll('.shot'));
const dialog = byId('full');
const view = byId('view');
const big = byId('big');
let index = 0;
function zoom(on, x = .5, y = .5) {
  view.classList.toggle('large', on);
  byId('zoom').setAttribute('aria-pressed', String(on));
  byId('zoom').setAttribute('aria-label', on ? 'Ajustar a pantalla' : 'Ampliar');
  view.scrollLeft = on ? big.offsetWidth * x - view.clientWidth / 2 : 0;
  view.scrollTop = on ? big.offsetHeight * y - view.clientHeight / 2 : 0;
}
function show(n) {
  index = (n + shots.length) % shots.length;
  const selected = shots[index];
  big.src = selected.href;
  big.alt = selected.querySelector('img').alt;
  byId('position').textContent = selected.closest('figure').querySelector('strong').textContent;
  if (!dialog.open) {
    dialog.showModal();
    document.body.classList.add('expanded');
  }
  zoom(false);
}
shots.forEach((link, i) => link.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !dialog.showModal) return;
  e.preventDefault();
  show(i);
}));
byId('close').onclick = () => dialog.close();
dialog.onclose = () => document.body.classList.remove('expanded');
byId('prev').onclick = () => show(index - 1);
byId('next').onclick = () => show(index + 1);
byId('zoom').onclick = () => zoom(!view.classList.contains('large'));
big.onclick = e => {
  const r = big.getBoundingClientRect();
  zoom(!view.classList.contains('large'), (e.clientX-r.x)/r.width, (e.clientY-r.y)/r.height);
};
view.onclick = e => { if (e.target === view) dialog.close(); };
dialog.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    show(index + (e.key === 'ArrowRight' ? 1 : -1));
  }
});
let touch;
big.addEventListener('touchstart', e => {
  touch = e.touches.length === 1 ? e.touches[0] : null;
}, {passive:true});
big.addEventListener('touchend', e => {
  if (!touch || view.classList.contains('large')) return;
  const end = e.changedTouches[0], dx = end.clientX - touch.clientX, dy = end.clientY - touch.clientY;
  if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
  touch = null;
}, {passive:true});
