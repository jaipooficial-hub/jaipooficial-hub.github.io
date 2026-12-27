export const input = { up: false, down: false, left: false, right: false, fire: false };
const keyboard = new Set(), touch = new Map();
const keyMap = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyC: 'fire', Space: 'fire' };
function sync() {
  for (const dir of Object.keys(input)) input[dir] = [...keyboard].some(k => keyMap[k] === dir) || [...touch.values()].includes(dir);
}
export function clearInput() { keyboard.clear(); touch.clear(); sync(); document.querySelectorAll('[data-drive]').forEach(button => button.classList.remove('pressed')); }
export function bindControls(actions) {
  const vibration = document.getElementById('touch-vibration');
  const vibrationKey = 'axbyz-racer-touch-vibration';
  vibration.disabled = typeof window.navigator?.vibrate !== 'function';
  vibration.checked = !vibration.disabled;
  try {
    if (window.localStorage.getItem(vibrationKey) === 'off') vibration.checked = false;
  } catch { /* The setting still works for this session. */ }
  vibration.addEventListener('change', () => {
    try { window.localStorage.setItem(vibrationKey, vibration.checked ? 'on' : 'off'); } catch {}
  });
  // One click on contact, independent of held input and auto-fire.
  function pulseOnTouch(e) {
    if (!vibration.checked || (e.pointerType !== 'touch' && e.type !== 'touchstart')) return;
    try { window.navigator.vibrate(15); } catch { /* A blocked pulse must never block a control. */ }
  }

  // The embedded game has its own document: desktop selection rules do not
  // reach these controls. Cancel long-press selection without blocking clicks.
  const blockControlSelection = event => {
    if (event.target?.closest?.('button, canvas')) event.preventDefault();
  };
  document.addEventListener('selectstart', blockControlSelection);
  document.addEventListener('contextmenu', blockControlSelection);
  document.addEventListener('keydown', e => {
    if (e.target?.closest?.('dialog, input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target?.id === 'btn-ranking' && ['Space','Enter'].includes(e.code)) return;
    if (e.code === 'KeyT') { e.preventDefault(); if (!e.repeat) actions.showRanking(); return; }
    if (keyMap[e.code]) { e.preventDefault(); if (!e.repeat) { actions.start(); keyboard.add(e.code); sync(); } }
    else if (['Enter', 'KeyP', 'Escape', 'KeyR'].includes(e.code)) {
      e.preventDefault(); if (e.repeat) return;
      if (e.code === 'KeyR') actions.nitro();
      else if (e.code === 'KeyP' || e.code === 'Escape') actions.pause();
      else actions.start();
    }
  });
  document.addEventListener('keyup', e => { if (keyMap[e.code]) { e.preventDefault(); keyboard.delete(e.code); sync(); } });
  const bindHold = (button, dir) => {
    const begin = (id, e) => {
      e.preventDefault();
      pulseOnTouch(e);
      document.getElementById('canvas').focus({preventScroll:true});
      actions.start(); touch.set(id, dir); sync(); button.classList.add('pressed');
    };
    const end = id => { if (touch.get(id) !== dir) return; touch.delete(id); sync(); button.classList.toggle('pressed', [...touch.values()].includes(dir)); };
    if ('PointerEvent' in window) {
      button.addEventListener('pointerdown', e => { begin(e.pointerId, e); button.setPointerCapture(e.pointerId); });
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(event, e => end(e.pointerId));
    } else {
      button.addEventListener('mousedown', e => begin('mouse', e));
      window.addEventListener('mouseup', () => end('mouse'));
      button.addEventListener('touchstart', e => { for (const t of e.changedTouches) begin(t.identifier, e); }, { passive: false });
      for (const event of ['touchend', 'touchcancel']) button.addEventListener(event, e => { e.preventDefault(); for (const t of e.changedTouches) end(t.identifier); }, { passive: false });
    }
  };
  for (const button of document.querySelectorAll('[data-drive]')) bindHold(button, button.dataset.drive);
  const nitro = document.getElementById('btn-touch-nitro');
  // React on contact, including a second finger while driving. Ignore the
  // synthetic click after a press, but allow assistive activation.
  const pressNitro = e => {
    if (e.button != null && e.button !== 0) return;
    e.preventDefault();
    pulseOnTouch(e);
    document.getElementById('canvas').focus({preventScroll:true});
    actions.nitro();
  };
  if ('PointerEvent' in window) nitro.addEventListener('pointerdown', pressNitro);
  else {
    nitro.addEventListener('touchstart', pressNitro, {passive:false});
    nitro.addEventListener('mousedown', pressNitro);
  }
  nitro.addEventListener('click', e => { if (e.detail === 0) actions.nitro(); });
  document.getElementById('btn-start').addEventListener('click', actions.start);
  document.getElementById('btn-pause').addEventListener('click', actions.pause);
  document.getElementById('btn-reload-mini').addEventListener('click', actions.reset);
  document.getElementById('canvas').addEventListener('click', actions.start);
  window.addEventListener('blur', () => { clearInput(); actions.suspend(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); actions.suspend(); } });
}
