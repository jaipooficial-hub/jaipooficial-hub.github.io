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
  let switchLabel;
  if (!native && 'switch' in document.createElement('input') && navigator.maxTouchPoints) {
    // WebKit can give a single system click when toggling an HTML switch.
    switchLabel = document.createElement('label');
    const control = document.createElement('input');
    control.type = 'checkbox';
    control.setAttribute('switch', '');
    control.tabIndex = -1;
    switchLabel.setAttribute('aria-hidden', 'true');
    switchLabel.style.cssText = 'position:fixed;left:0;top:0;opacity:0;pointer-events:none;width:1px;height:1px;overflow:hidden';
    switchLabel.append(control);
    document.body.append(switchLabel);
  }
  setting.disabled = !native && !switchLabel;
  setting.checked = !setting.disabled;
  try { if (localStorage.getItem(key) === 'off') setting.checked = false; } catch {}
  if (test) test.disabled = !setting.checked;

  function pulse() {
    if (!setting.checked || document.hidden) return;
    try {
      if (native) host.navigator.vibrate(35);
      else switchLabel.click();
    } catch { /* Feedback is optional. Keep the game controls responsive. */ }
  }
  setting.addEventListener('change', () => {
    try { localStorage.setItem(key, setting.checked ? 'on' : 'off'); } catch {}
    if (test) test.disabled = !setting.checked;
    if (setting.checked) pulse();
  });
  test?.addEventListener('click', pulse);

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
