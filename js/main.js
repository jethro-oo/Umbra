'use strict';
const $ = (s) => document.querySelector(s);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const icon = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const starIcons = (n) =>
  [0, 1, 2]
    .map((i) => '<svg class="star ' + (i < n ? 'found' : '') + '"><use href="#star"/></svg>')
    .join('');
const pad = $('#near'),
  overlay = $('#overlay'),
  panel = $('#panel');
function readProgress(data) {
  return {
    best: levels.map((_, i) => (Number.isInteger(data?.best?.[i]) ? clamp(data.best[i], -1, 3) : -1)),
    times: levels.map((_, i) =>
      Number.isFinite(data?.times?.[i]) && data.times[i] > 0 ? data.times[i] : 0
    ),
    clean: levels.map((_, i) => data?.clean?.[i] === true),
  };
}
const settings = {
  ...readProgress(),
  mirror: readProgress(),
  sound: true,
  volume: 84,
  timer: false,
};
try {
  const saved = JSON.parse(localStorage.getItem('umbra-moonlit-isles-v1'));
  if (saved && Array.isArray(saved.best)) {
    Object.assign(settings, readProgress(saved));
    settings.mirror = readProgress(saved.mirror);
    settings.timer = saved.timer === true;
    settings.sound = saved.sound !== false;
    if (Number.isFinite(saved.volume)) settings.volume = clamp(saved.volume, 1, 100);
  }
} catch {
  /* Progress is kept in memory if storage is disabled. */
}
function save() {
  try {
    localStorage.setItem('umbra-moonlit-isles-v1', JSON.stringify(settings));
  } catch {}
}
const earned = () => game.stars.filter((s) => s.found).length;
const crowned = () => settings.best.slice(0, 5).every((n) => n === 3);
const scores = (mirrored = game.mirrored) => (mirrored ? settings.mirror : settings);
const total = (mirrored = false) => scores(mirrored).best.reduce((a, b) => a + Math.max(0, b), 0);
function updateScore() {
  const n = earned();
  $('#score').setAttribute('aria-label', n + ' of 3 stars');
  if (!$('#score').children.length) $('#score').innerHTML = starIcons(n);
  Array.from($('#score').children).forEach((e, i) => e.classList.toggle('found', i < n));
}
let newBest = false;
function eventEffect(name, obj) {
  soundFX(name);
  if (name === 'star') {
    renderer.burst(obj.x, obj.y, 22, '#fff0a1', 153);
    updateScore();
    if (game.level.night && earned() === 3) soundFX('openRing');
  }
  if (name === 'jump' || name === 'land') renderer.burst(obj.x, obj.y, 10, '#c1e8ff', 93, obj.z);
  if (name === 'spawn') renderer.burst(obj.x, obj.y - 22, 22, '#a693fd', 125, obj.z);
  if (name === 'fall') {
    renderer.burst(obj.x, 744, 23, '#efffff', 135, obj.z);
    renderer.atmos.common.splash.value.set(obj.x, obj.z, 0);
  }
  if (name === 'finish') {
    renderer.burst(obj.x, obj.y - 65, 56, '#ffe699', 216, obj.z);
    newBest = scores().times[game.index] > 0 && game.time < scores().times[game.index];
    if (!game.falls) scores().clean[game.index] = true;
    if (newBest || !scores().times[game.index]) scores().times[game.index] = game.time;
    scores().best[game.index] = Math.max(scores().best[game.index], earned());
    save();
    resetInput();
    winTime = 0.001;
  }
}
const firstUnfinished = settings.best.findIndex((v) => v < 0);
const game = new Game(Math.max(0, firstUnfinished), eventEffect);
const art = new Art();
let home = true,
  teaching = false,
  footTimer = 0,
  runActive = false;
// The tutorial reads the actual platform and player state, so a fall can be retried.
function coaching() {
  if (!teaching || home || game.finished || game.index > 2) return null;
  const p = game.player,
    level = game.index,
    stage = p.floor;
  const lamp = game.lamp,
    beam = game.platforms.find((s) => s.kind === 'beam');
  const pointer = matchMedia('(pointer:coarse)').matches;
  const move = pointer ? 'Hold →' : 'Hold D',
    jump = pointer ? 'tap the gold button' : 'press Space';
  const step = (n, message, target = null) => ({ n, message, target });
  if (level === 0) {
    const solid = beam?.right && beam.b > 1193 && beam.end < 557;
    if (p.x > 1160) return step(3, 'Enter the glowing ring. Stars are optional.');
    if (!solid) return step(1, 'Drag the lantern to the circle to extend the light bridge.', [413, 297]);
    if (Math.abs(p.z) > 65)
      return step(
        2,
        p.z < 0 ? 'Move closer to the middle with S or ↓.' : 'Move back to the middle with W or ↑.'
      );
    if (p.x < 425) return step(2, move + ' to run right. Near the edge, ' + jump + ' to jump.');
    if (p.x < 661 || !stage) return step(2, 'Keep moving right and jump onto the marked island.');
    return step(3, 'Cross the light bridge to the ring.');
  }
  if (level === 1) {
    if (p.x > 1150) return step(3, 'Follow the island to the ring.');
    if (!beam?.right || beam.b < 1140 || beam.end > 413)
      return step(1, 'Lower the lantern to turn the bridge into a ramp.', [225, 450]);
    if (p.x < 520) return step(2, move + ' and ' + jump + ' at the edge to reach the ramp.');
    return step(3, 'Run up the ramp. Jump for the high stars.');
  }
  const lift = game.platforms.find((s) => s.kind === 'lift');
  if (p.x >= 1230 || (p.x >= 1080 && lift.y < 435))
    return step(3, 'Jump right from the lift to the ring.');
  if (stage === 'lift') return step(2, 'Stay on the lift. Drag the lantern down and left.', [267, 505]);
  if (lift.a > 560 || lift.y < 523)
    return step(1, 'Bring the lift back. Move the lantern up and right.', [1242, 190]);
  return step(1, move + ' and ' + jump + ' to land on the glowing lift.');
}
function updateLesson() {
  let tip = coaching();
  const targetDepth = game.level.exitZ - game.player.z;
  const atRing = Math.abs(game.player.x - game.level.gate) < 93;
  if (
    !home &&
    !game.finished &&
    atRing &&
    Math.abs(targetDepth) > 57 &&
    (!game.level.night || earned() === 3)
  )
    tip = {
      n: 0,
      message:
        targetDepth > 0 ? 'Move closer to the ring with S or ↓.' : 'Move farther back with W or ↑.',
    };
  const bar = $('#lesson');
  bar.classList.toggle('night', Boolean(game.level.night));
  if (
    !home &&
    game.level.night &&
    !game.finished &&
    earned() < 3 &&
    (!game.started || game.time < 6 || Math.abs(game.level.gate - game.player.x) < 100)
  ) {
    $('#skip').hidden = true;
    $('#skip').style.display = 'none';
    bar.hidden = false;
    $('#count').textContent = earned() + ' / 3';
    $('#instruction').textContent =
      (game.mirrored ? 'Go right. ' : 'Go left. ') + 'Collect all three stars to open the ring.';
    return;
  }
  $('#skip').hidden = !tip?.n;
  $('#skip').style.display = tip?.n ? '' : 'none';
  if (!tip) {
    if (!bar.hidden) bar.hidden = true;
    return;
  }
  bar.hidden = false;
  if ($('#instruction').textContent !== tip.message) {
    $('#count').textContent = tip.n ? tip.n + ' / 3' : ' ';
    $('#instruction').textContent = tip.message;
  }
}
$('#skip').onclick = () => {
  teaching = false;
  updateLesson();
  soundFX('click');
  pad.focus();
};
function goHome() {
  resetInput();
  teaching = false;
  home = true;
  mode = '';
  overlay.hidden = true;
  $('#game').classList.add('at-home');
  syncHeader();
  renderer.setup(game, true);
  winTime = 0;
  remaining = 0;
  last = performance.now();
  resize();
}

let renderer;
try {
  renderer = new Renderer($('#world'));
} catch (e) {
  overlay.hidden = false;
  panel.textContent =
    'WebGL could not start. Turn on hardware acceleration in your browser, then reload.';
  throw e;
}
const view = {};
let clock = 0,
  last = 0,
  remaining = 0,
  winTime = 0,
  mode = '',
  changing = false,
  drag = null;
const fingers = new Map();
// On slower devices, lower only the 3D resolution. Labels and touch controls stay sharp.
let detail = 1,
  slowFrames = 0;
function adjustDetail(dt) {
  slowFrames = dt > 1 / 31 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
  if (slowFrames > 28 && detail > 0.65) {
    detail *= 0.79;
    slowFrames = 0;
    renderer.resize(Math.round(view.w * view.ratio * detail), Math.round(view.h * view.ratio * detail));
  }
}
function resize() {
  const w = innerWidth,
    h = innerHeight,
    ratio = Math.min(1.7, devicePixelRatio, 1920 / w, 1280 / h);
  const scale = Math.min(w / 1600, h / (h < 520 ? 882 : 835));
  Object.assign(view, {
    w,
    h,
    scale,
    ratio,
    shift: h > 1.1 * w ? -h * 0.034 : 0,
  });
  renderer.resize(Math.round(w * ratio * detail), Math.round(h * ratio * detail));
  for (const canvas of [pad]) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }

  render(0);
}
function updateTimer() {
  const score = $('#score');
  const time = game.time.toFixed(1) + 's';
  if (settings.timer && !home) {
    if (score.dataset.time !== time) score.dataset.time = time;
  } else if (score.hasAttribute('data-time')) delete score.dataset.time;
}
function toggleTimer() {
  settings.timer = !settings.timer;
  save();
  updateTimer();
  const button = panel.querySelector('[data-act=timer]');
  if (button) {
    button.setAttribute('aria-pressed', String(settings.timer));
    button.textContent = settings.timer ? 'Timer on' : 'Timer off';
  }
}
function render(dt) {
  updateTimer();
  updateLesson();
  const moving = Math.hypot(game.lamp.vx, game.lamp.vy) > 330;
  if (moving && !runActive && !home && !changing) soundFX('turn');
  runActive = moving;
  footTimer -= dt;
  if (
    !home &&
    game.player.floor &&
    Math.hypot(game.player.vx, game.player.vz) > 150 &&
    footTimer <= 0 &&
    !game.finished
  ) {
    footTimer = 0.173;
    const path = game.platforms.find((s) => s.id === game.player.floor);
    soundFX(path?.kind === 'beam' || path?.kind === 'lift' ? 'lightStep' : 'foot');
  }
  // Stop decorative camera and ambient movement without changing movement or collision timing.
  const phase = reducedMotion.matches ? 2.1 : clock;
  renderer.draw(game, phase, view, dt, Math.min(1, winTime * 1.65));
  art.draw(game, view, phase, dt, !!drag, Math.min(1, winTime * 1.65));
}
function syncHeader() {
  $('#browse').hidden = !home || settings.best[0] < 0;
  $('#play span').textContent =
    settings.best.includes(-1) && settings.best[0] >= 0 ? 'Continue' : 'Play';
  $('#ordinal').textContent = (game.mirrored ? '↔ ' : '') + num(game.index + 1);
  $('#levelName').textContent = game.level.name;
  $('#sound').innerHTML = icon(settings.sound ? 'on' : 'off');
  $('#sound').setAttribute('aria-pressed', String(settings.sound));
  updateScore();
}
const lampKeys = ['KeyI', 'KeyJ', 'KeyK', 'KeyL'];
function resetInput() {
  game.endMove();
  drag = null;
  game.keys.clear();
  fingers.clear();
  game.player.buffer = 0;
  pad.style.cursor = 'default';
  document.querySelectorAll('.pressed').forEach((n) => n.classList.remove('pressed'));
}
function loadLevel(i, mirrored = game.mirrored) {
  if (changing) return;
  changing = true;
  resetInput();
  $('#curtain').style.opacity = 1;
  overlay.hidden = true;
  mode = '';
  setTimeout(
    () => {
      home = false;
      if (mirrored || i > 2) teaching = false;
      $('#game').classList.remove('at-home');
      game.load(i, mirrored);
      remaining = 0;
      pad.focus({ preventScroll: true });
      winTime = 0;

      syncHeader();
      renderer.setup(game, home);
      resize();
      $('#curtain').style.opacity = 0;
      changing = false;
      last = performance.now();
    },
    reducedMotion.matches ? 0 : 245
  );
}
function closePanel() {
  mode = '';
  overlay.hidden = true;
  last = performance.now();
  remaining = 0;
  pad.focus({ preventScroll: true });
}
const rowButton = (action, label, primary = false) =>
  '<button class="action ' +
  (primary ? 'gold' : '') +
  '" data-act="' +
  action +
  '">' +
  label +
  '</button>';
let browsingMirror = false;
function openPanel(type, mirrored = home ? false : game.mirrored) {
  if (changing || (!home && game.finished && type !== 'win' && type !== 'levels')) return;
  mode = type;
  panel.dataset.page = type;
  resetInput();
  overlay.hidden = false;
  let html =
    type === 'win'
      ? ''
      : '<button class="x" data-act="close" aria-label="Close">' + icon('close') + '</button>';
  const title = (text) => '<h1 id="heading">' + text + '</h1>';
  if (type === 'paused') {
    html +=
      title('Paused') +
      '<label class="volume">Volume <input id="volume" type="range" min="1" max="100" step="1" value="' +
      settings.volume +
      '"><output for="volume">' +
      settings.volume +
      '%</output></label>' +
      rowButton('close', 'Resume', true) +
      (game.history.length ? rowButton('undo', 'Undo lantern move') : '') +
      '<div class="tools">' +
      rowButton('restart', icon('reset') + 'Restart') +
      '<button class="action" data-act="timer" aria-pressed="' +
      settings.timer +
      '">' +
      (settings.timer ? 'Timer on' : 'Timer off') +
      '</button></div>' +
      rowButton('levels', icon('levels') + 'Levels') +
      rowButton('hint', icon('hint') + 'How to play') +
      rowButton('home', 'Title screen');
  } else if (type === 'levels') {
    browsingMirror = mirrored && settings.best.every((n) => n >= 0);
    const page = scores(browsingMirror);
    html +=
      title('Levels') +
      (settings.best.every((n) => n >= 0)
        ? '<div class="tools"><button class="action" data-act="classic" aria-pressed="' +
          !browsingMirror +
          '">Classic</button><button class="action" data-act="mirror" aria-pressed="' +
          browsingMirror +
          '">Mirror</button></div>'
        : '') +
      '<div class="summary">' +
      icon('star') +
      total(browsingMirror) +
      ' / ' +
      levels.length * 3 +
      '</div>';
    levels.forEach((l, i) => {
      const locked = i > 0 && page.best[i - 1] < 0;
      html +=
        '<button class="row" data-act="' +
        i +
        '" ' +
        (locked ? 'disabled' : '') +
        '><span>' +
        num(i + 1) +
        ' &nbsp; ' +
        l.name +
        (page.clean[i]
          ? '<span title="Cleared without falling" aria-label="Cleared without falling" class="medal"> ◆</span>'
          : '') +
        '</span>' +
        (locked
          ? icon('lock')
          : '<span class="stars">' +
            (page.times[i] ? '<small>' + page.times[i].toFixed(1) + 's</small>' : '') +
            starIcons(page.best[i]) +
            '</span>') +
        '</button>';
    });
  } else if (type === 'hint') {
    html +=
      title('How to play') +
      '<p>Move the lantern. Walk on light to reach the ring.</p><p>' +
      game.level.hint +
      '</p>' +
      (matchMedia('(pointer: coarse)').matches
        ? '<p>Use the four arrows to move and the separate button to jump. Drag the lantern. Tap the cube to turn the camera.</p>'
        : '<div class="keys"><span>Move</span><b>W A S D or arrows</b><span>Jump</span><b>Space</b><span>Lantern</span><b>Drag &nbsp; / &nbsp; I J K L</b><span>Fine control</span><b>Hold Shift</b><span>View</span><b>Q / E, C to reset</b><span>Undo lamp</span><b>Z</b><span>Timer</span><b>T</b><span>Retry</span><b>R</b></div>') +
      rowButton('close', 'Got it', true);
  } else {
    const end = game.index === levels.length - 1;
    html +=
      '<span class="eyebrow">' +
      (game.mirrored ? 'Mirror · ' : '') +
      game.level.name +
      '</span>' +
      title(end ? 'Journey complete' : 'Level clear') +
      '<div class="stars">' +
      starIcons(earned()) +
      '</div>' +
      '<div class="summary">Time ' +
      game.time.toFixed(1) +
      's &nbsp; · &nbsp; Best ' +
      scores().times[game.index].toFixed(1) +
      's</div>' +
      '<div class="run-stats">' +
      (newBest ? 'New best  ·  ' : '') +
      (game.falls ? game.falls + (game.falls === 1 ? ' fall' : ' falls') : '◆  No falls') +
      '</div>' +
      (crowned() && !game.mirrored && !end
        ? '<p>All 15 daylight stars collected. Star crown unlocked!</p>'
        : end
          ? '<p>' +
            total(game.mirrored) +
            ' of ' +
            levels.length * 3 +
            ' stars collected' +
            (!game.mirrored ? ' · Mirror unlocked' : '') +
            '</p>'
          : '') +
      rowButton(
        end ? 'levels' : 'next',
        end ? 'All levels' : (game.index === 4 ? 'Night crossing ' : 'Next level ') + icon('next'),
        true
      ) +
      rowButton('restart', icon('reset') + 'Play again') +
      rowButton('home', 'Title screen');
  }
  panel.innerHTML = html;
  panel.scrollTop = 0;
  const volume = panel.querySelector('#volume');
  if (volume)
    volume.oninput = () => {
      settings.volume = volume.valueAsNumber;
      if (!settings.sound) {
        settings.sound = true;
        syncHeader();
      }
      panel.querySelector('output').textContent = settings.volume + '%';
      enableSound();
      audioLevel();
      save();
    };
  const focus = panel.querySelector('.gold, .row:enabled');
  if (focus) focus.focus({ preventScroll: true });
}
function dismiss() {
  if (home) {
    closePanel();
    $('#browse').focus();
    return;
  }
  if (game.finished) openPanel('win');
  else closePanel();
}
panel.addEventListener('click', (e) => {
  const action = e.target.closest('button')?.dataset.act;
  if (action === undefined) return;
  soundFX('click');
  if (action === 'home') goHome();
  else if (action === 'close') dismiss();
  else if (action === 'timer') toggleTimer();
  else if (action === 'undo') {
    game.undoMove();
    closePanel();
  } else if (action === 'restart') loadLevel(game.index);
  else if (action === 'next') loadLevel(game.index + 1);
  else if (action === 'classic' || action === 'mirror') openPanel('levels', action === 'mirror');
  else if (/^\d+$/.test(action)) loadLevel(+action, browsingMirror);
  else openPanel(action);
});
overlay.onclick = (e) => {
  if (e.target === overlay && mode !== 'win') dismiss();
};
function toggleSound() {
  settings.sound = !settings.sound;
  save();
  enableSound();
  audioLevel();
  soundFX('click');
  syncHeader();
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('#full').hidden = true;
    $('#full').style.display = 'none';
  }
}
if (!document.fullscreenEnabled) $('#full').style.display = 'none';
document.onfullscreenchange = () =>
  ($('#full').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand'));
$('#play').onclick = () => {
  soundFX('click');
  teaching = false;
  loadLevel(
    Math.max(
      0,
      settings.best.findIndex((v) => v < 0)
    ),
    false
  );
};
$('#learn').onclick = () => {
  soundFX('click');
  teaching = true;
  loadLevel(0, false);
};
$('#sound').onclick = toggleSound;
$('#full').onclick = fullscreen;
function angle(step) {
  renderer.yawTarget = clamp(renderer.yawTarget + step, -0.58, 0.58);
}
$('#angle').onclick = () => {
  renderer.yawTarget = renderer.yawTarget < -0.08 ? 0 : renderer.yawTarget > 0.08 ? -0.48 : 0.43;
  soundFX('click');
};
$('#restart').onclick = () => loadLevel(game.index);
$('#browse').onclick = () => openPanel('levels');
$('#chapters').onclick = () => openPanel('levels');
$('#hold').onclick = () => openPanel('paused');
$('#tip').onclick = () => openPanel('hint');
window.addEventListener('pointerdown', enableSound, { passive: true });
document.addEventListener('click', (e) => {
  if (e.detail && e.target.closest('button')) e.target.closest('button').blur();
});
function locate(e) {
  return renderer.aimFromScreen(e, view);
}
function moveLamp(x, y) {
  // A small snap radius makes the dotted targets usable with a fingertip.
  if (teaching) {
    const target = drag?.target || coaching()?.target;
    if (target && Math.hypot(x - target[0], y - target[1]) < 47) {
      if (drag) drag.target = target;
      game.aim(...target);
      return;
    }
    if (drag) drag.target = null;
  }
  game.aim(x, y);
}
function nearLamp(q) {
  return Math.hypot(q.x - game.lamp.x, q.y - game.lamp.y) < 92;
}
pad.onpointerdown = (e) => {
  if (home || drag || mode || changing || game.finished || e.button !== 0) return;
  const q = locate(e),
    close = nearLamp(q);
  game.beginMove();
  drag = { id: e.pointerId, x: close ? game.lamp.x - q.x : 0, y: close ? game.lamp.y - q.y : 0 };
  pad.setPointerCapture(e.pointerId);
  pad.style.cursor = 'grabbing';
  if (!close) moveLamp(q.x, q.y);
};
pad.onpointermove = (e) => {
  const q = locate(e);
  if (e.pointerId === drag?.id) moveLamp(q.x + drag.x, q.y + drag.y);
  else if (!drag) pad.style.cursor = nearLamp(q) ? 'grab' : 'default';
};
pad.onpointerup =
  pad.onpointercancel =
  pad.onlostpointercapture =
    (e) => {
      if (drag?.id === e.pointerId) {
        game.endMove();
        drag = null;
        pad.style.cursor = 'default';
      }
    };
for (const button of document.querySelectorAll('[data-key]')) {
  const key = button.dataset.key;
  button.onpointerdown = (e) => {
    if (mode || changing) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    button.classList.add('pressed');
    game.press(key);
    fingers.set(e.pointerId, key);
  };
  button.onpointercancel =
    button.onpointerup =
    button.onlostpointercapture =
      (e) => {
        fingers.delete(e.pointerId);
        if (!Array.from(fingers.values()).includes(key)) {
          game.keys.delete(key);
          button.classList.remove('pressed');
        }
      };
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || changing) return;
  const code = e.code;
  if (!e.repeat) enableSound();
  if (mode) {
    if (mode === 'levels' && ['ArrowDown', 'ArrowUp'].includes(code)) {
      e.preventDefault();
      const rows = Array.from(panel.querySelectorAll('.row:enabled'));
      const pos = rows.indexOf(document.activeElement);
      if (rows.length) rows[(pos + (code === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus();
      return;
    }
    if ((code === 'Escape' && mode !== 'win') || (code === 'KeyP' && mode === 'paused' && !e.repeat))
      dismiss();
    if (code === 'Tab') {
      const buttons = [...panel.querySelectorAll('button:enabled,input:enabled')];
      const i = buttons.indexOf(document.activeElement);
      buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
      e.preventDefault();
    }
    return;
  }
  if (home) {
    if (code === 'KeyM') toggleSound();
    if (code === 'KeyF') fullscreen();
    if (document.activeElement.tagName !== 'BUTTON' && !e.repeat) {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        $('#play').click();
      }
      if (code === 'KeyH') $('#learn').click();
    }
    return;
  }
  if (game.finished) return;
  if (['Space', 'Enter'].includes(code) && document.activeElement.tagName === 'BUTTON') return;
  if (['Space', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown'].includes(code)) e.preventDefault();
  if (e.repeat) return;
  if (lampKeys.includes(code)) game.beginMove();
  const actions = {
    KeyT: toggleTimer,
    KeyZ: () => {
      if (!drag && !lampKeys.some((k) => game.keys.has(k)) && game.undoMove()) soundFX('turn');
    },
    KeyQ: () => angle(-0.26),
    KeyE: () => angle(0.26),
    KeyC: () => (renderer.yawTarget = 0),
    KeyR: () => loadLevel(game.index),
    KeyM: toggleSound,
    KeyF: fullscreen,
    Escape: () => openPanel('paused'),
    KeyP: () => openPanel('paused'),
    KeyH: () => openPanel('hint'),
  };
  if (actions[code]) actions[code]();
  else game.press(code);
});
window.addEventListener('keyup', (e) => {
  game.keys.delete(e.code);
  if (!drag && lampKeys.includes(e.code) && !lampKeys.some((k) => game.keys.has(k))) game.endMove();
});
// A short jump can finish while a window is being switched. Pause immediately.
function pauseOnLeave() {
  resetInput();
  if (!home && !mode && !game.finished && !changing && game.started) openPanel('paused');
}
window.addEventListener('blur', pauseOnLeave);
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  if (document.hidden) pauseOnLeave();
});
window.addEventListener('resize', resize);
$('#world').addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  openPanel('paused');
});
$('#world').addEventListener('webglcontextrestored', () => {
  renderer.setup(game, home);
  resize();
});
function frame(now) {
  const dt = clamp((now - last) * 0.001, 0, 0.08);
  last = now;
  if (!changing && !mode && !document.hidden) adjustDetail(dt);
  if (home && !changing && !mode) {
    clock += dt;
    render(dt);
  } else if (!mode && !changing) {
    remaining += dt;
    while (remaining >= STEP) {
      game.step(STEP);
      remaining -= STEP;
    }
    clock += dt;
    if (game.finished) {
      winTime += dt;
      if (winTime > 0.83) openPanel('win');
    }
    render(dt);
  }
  requestAnimationFrame(frame);
}
renderer.setup(game, home);
resize();
syncHeader();
requestAnimationFrame(frame);
