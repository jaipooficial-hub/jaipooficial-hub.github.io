// Shared by the desktop and the standalone racer. Never run from a game loop.
(() => {
  const setting = document.querySelector('[data-game-touch]');
  if (!setting) return;
  const game = setting.dataset.gameTouch;
  const key = 'axbyz-' + game + '-touch-vibration';
  const targets = game === 'racer' ? '.retro-touch-controls button' : '#bomberman-joystick, #btn-touch-bomb-main';
  const test = document.getElementById('test-vibration');
  let host = window;
  try {
    // The game is launched from an already activated, same-origin desktop.
    if (window.parent.location.origin === location.origin) host = window.parent;
  } catch { /* An unrelated embed can only use its own document. */ }

  const native = typeof host.navigator.vibrate === 'function';
  const status = document.getElementById('vibration-result');
  setting.disabled = !native;
  setting.checked = native;
  try { if (localStorage.getItem(key) === 'off') setting.checked = false; } catch {}
  if (test) { test.hidden = !native; test.disabled = !setting.checked; }

  let feedbackTimer;
  function report(message) {
    if (!status) return;
    status.textContent = message;
    clearTimeout(feedbackTimer);
    if (game === 'bomber') feedbackTimer = setTimeout(() => { status.textContent = ''; }, 4500);
  }
  function pulse(ms = 50) {
    if (!native || !setting.checked || document.hidden) return false;
    try { return host.navigator.vibrate(ms); }
    catch { return false; }
  }
  // Called once by the game when a touch drag selects a new direction.
  window.pulseGameDirection = () => pulse();
  function probe() {
    // The API can report a rejected request, never whether a motor actually moved.
    report(pulse(180)
      ? 'Pulso enviado. Si no lo sientes, revisa la vibración y el modo No molestar del teléfono.'
      : 'El navegador rechazó la vibración.');
  }
  setting.addEventListener('change', () => {
    try { localStorage.setItem(key, setting.checked ? 'on' : 'off'); } catch {}
    if (test) test.disabled = !setting.checked;
    if (setting.checked) pulse();
    else report('');
  });
  test?.addEventListener('click', probe);

  const pointers = 'PointerEvent' in window;
  document.addEventListener(pointers ? 'pointerdown' : 'touchstart', event => {
    if (!setting.checked || (pointers && event.pointerType !== 'touch') ||
        !event.target.closest?.(targets)) return;
    if (native && host.navigator.userActivation?.hasBeenActive === false) {
      // A first touchscreen tap activates the document on pointerup. Never
      // produce a second click, or a delayed buzz after holding a button.
      const end = pointers ? 'pointerup' : 'touchend';
      const cancel = pointers ? 'pointercancel' : 'touchcancel';
      const finish = e => {
        if (pointers && e.pointerId !== event.pointerId) return;
        document.removeEventListener(end, finish, true);
        document.removeEventListener(cancel, finish, true);
        if (e.type === end && e.timeStamp - event.timeStamp < 220) pulse();
      };
      document.addEventListener(end, finish, true);
      document.addEventListener(cancel, finish, true);
    } else pulse();
  }, {capture:true, passive:true});
})();
