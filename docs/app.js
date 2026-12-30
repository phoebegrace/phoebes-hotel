// Phoebe's Hotel. One canvas shows the tower (scene.js), the close views and every room, and blends between them.
{
const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = $('#stage'), still = $('#still'), canvas = $('#gl'), litBox = $('#lit');
const { SETS, cover, picture, FREEZE, Q } = CINE;

// every still picture: [alt text, horizontal point to keep in view on narrow screens]
const VIEWS = {
  ext:    ["Phoebe's Hotel after sunset: a terraced tower with lit rooms, mirrored in calm water beside a lamp-lined walk", .5],
  suite:  ['Suite bedroom with a king bed, timber wall and the sea at dusk', .62],
  bath:   ['Marble bathroom with a freestanding tub', .5],
  detail: ['Bedside table with a lit lamp', .5],
  sea:    ['Sea view room with a king bed facing the water', .62],
  garden: ['Room with two single beds', .6],
  dining: ['Restaurant with round tables and arched alcoves', .5],
  table:  ['A table set for four by candlelight', .5],
  hall:   ['Event hall set with round tables under pendant lamps', .5],
  pool:   ['The pool after dark, with bowls of fire and the lit restaurant behind', .5],
  plan:   ['Cutaway plan of the suite seen from above: bedroom, balcony and bathroom', .5],
  suite_day:  ['Suite bedroom in morning light, with the sea beyond the balcony', .62],
  sea_day:    ['Sea view room in morning light', .62],
  garden_day: ['Twin room in morning light', .6],
};

// the five places in the hotel, and the close view of the tower on the way to each
const PLACES = [
  { clip: 'suite', label: 'Horizon suites', where: 'Floors 10 to 12',
    text: 'The top three floors. A wall of glass, a deep bath and the whole sunset to yourself.',
    rate: 14500, facts: [['Size', '64 m²'], ['Bed', 'King'], ['Sleeps', '2 adults, 1 child']],
    views: [['suite', 'Bedroom'], ['bath', 'Bath'], ['detail', 'Bedside'], ['plan', 'Floor plan']] },
  { clip: 'sea', label: 'Sea view rooms', where: 'Floors 5 to 9',
    text: 'Wake up facing the water. A king bed, a balcony and nothing between you and the horizon.',
    rate: 8900, facts: [['Size', '38 m²'], ['Bed', 'King'], ['Sleeps', '2 adults']],
    views: [['sea', 'Bedroom'], ['bath', 'Bath']] },
  { clip: 'twin', label: 'Twin rooms', where: 'Floors 1 to 4',
    text: 'Two beds for friends, family or colleagues, level with the palms.',
    rate: 6800, facts: [['Size', '34 m²'], ['Bed', 'Two singles'], ['Sleeps', '2 adults']],
    views: [['garden', 'Bedroom']] },
  { clip: 'ground', label: 'Dining room and hall', where: 'Ground floor',
    text: 'The Dining Room for breakfast and dinner, and the Hall for weddings and gatherings.',
    facts: [['Dining Room', '60 seats'], ['Dinner', '6:00 to 10:00 pm'], ['The Hall', '120 at round tables']],
    views: [['dining', 'Dining Room'], ['table', 'Your table'], ['hall', 'The Hall']] },
  { clip: 'pool', label: 'Pool court', where: 'By the water',
    text: 'A long pool between the palms, with bowls of fire along the edge and the lobby glowing behind.',
    facts: [['Open', '6:00 am to 10:00 pm'], ['Towels and loungers', 'Included'], ['Pool bar', 'Until 9:00 pm']],
    views: [['pool', 'Pool']] },
];
// the slider's stops, bottom to top. id is that level's value in the mask picture.
const LEVELS = [{ n: 'P', id: 14, place: 4 }, { n: 'G', id: 13, place: 3 },
  ...Array.from({ length: 12 }, (_, i) => ({ n: String(i + 1), id: i + 1, place: i < 4 ? 2 : i < 9 ? 1 : 0 }))];


const state = { level: 11, place: 0, view: 'ext', inside: false, busy: false, blue: false, touring: false, night: false, live: false };
const base = k => k.replace('_day', '');
const HOTEL = window.HOTEL = { PLACES, VIEWS, state, calm, money: n => '₱' + n.toLocaleString('en-PH'), ask() {} };
const ease = k => k * k * k * (k * (k * 6 - 15) + 10);          // very soft start and stop
const ramp = (a, b, k) => Math.min(1, Math.max(0, (k - a) / (b - a)));
const lerp = (a, b, k) => a + (b - a) * k;

/* ---------- which plate, and where things are on screen ---------- */
let plate = '';                                // 'hero' is the wide picture, 'phone' the tall one
const plateFor = () => stage.clientWidth / stage.clientHeight < .8 ? 'phone' : 'hero';
const marks = () => SETS[plate].focus();
const ROOMY = 1.034;                           // the live picture is a little larger than the screen, so the camera has room to move
let moving = !calm && !Q.has('flat');       // false once only still pictures are shown
const towerFrame = (zoom = moving ? ROOMY : 1) => { const s = SETS[plate]; return cover(stage.clientWidth / stage.clientHeight, s.aspect, plate === 'hero' ? .53 : .5, s.fy, zoom); };
const eye = { x: 0, y: 0, push: 0 }, FOC = () => [marks().x, plate === 'hero' ? .56 : .52];                       // where the camera looks at this moment: turned a little, and a little closer
const seenFrame = () => { const f = towerFrame(), [x, y] = FOC(), k = 1 + eye.push, cx = f[0] + eye.x, cy = f[1] + eye.y; return [x + (cx - x) / k, y + (cy - y) / k, f[2] / k, f[3] / k]; };
const toScreen = ([x, y], f = seenFrame()) => [(x - f[0]) / f[2] + .5, (y - f[1]) / f[3] + .5];
const toPicture = (x, y, f = seenFrame()) => [(x - .5) * f[2] + f[0], (y - .5) * f[3] + f[1]];
const place = (el, f) => Object.assign(el.style, f ? { objectFit: 'fill', width: 100 / f[2] + '%', height: 100 / f[3] + '%', left: (.5 - f[0] / f[2]) * 100 + '%', top: (.5 - f[1] / f[3]) * 100 + '%', right: 'auto', bottom: 'auto', maxWidth: 'none' } : { objectFit: '', width: '', height: '', left: '', top: '', right: '', bottom: '' });
function setStill(file) { still.previousElementSibling?.remove(); still.src = 'img/' + file; if (state.view === 'ext') place(still, seenFrame()); else { place(still); still.style.objectPosition = VIEWS[state.view][1] * 100 + '% 50%'; } }
const towerStill = () => state.night ? (plate === 'phone' ? 'phone_night.webp' : 'hero_night_still.jpg') : plate + '_dusk_still.jpg';

/* ---------- drawing ---------- */
let S, gl, T, dirty = true, seen = true;
const TOWER = { tower: true }, layers = { ext: TOWER };
const R = { A: TOWER, B: TOWER, mix: 0, pushA: 0, pushB: 0, focus: [.5, .5], focusB: [.5, .52], fade: 0, glow: 0, hot: 0, hotTo: 0, wipe: 1.2, life: 0, veil: 0, open: FREEZE === null && moving ? 1 : 0, mood: 0, moodTo: 0, moodRate: .25, auto: !Q.has('mood') && FREEZE === null };
const mouse = [0, 0], mouseTo = [0, 0], film = { to: 0, at: 0 };
const phone = matchMedia('(max-width:820px)').matches || matchMedia('(pointer:coarse)').matches;
const tier = { level: Q.has('q') ? +Q.get('q') : phone ? 1 : 2, scale: 1, still: false, n: 0, sum: 0, was: 0, kept: 1, cap: 0 };
const soon = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(r, ms, null))]);              // p's value, or null if it fails or takes longer than ms
const files = {};
const load = (key, file, depth) => files[key] ||= Promise.all([picture(file), depth ? picture(depth).catch(() => null) : null]).then(([t, d]) => ({ t: S.tex(t, 'colour', true), d: d ? S.tex(d, 'data') : T.none, useD: d ? 1 : 0, live: 1 }), e => { files[key] = null; throw e; });   // a picture that failed is asked for again next time
async function prepare(key) {
  if (!gl) return null;
  if (layers[key]) return layers[key];
  if (key === 'pool') {                                    // the pool is a living clip that loops, not a still
    const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; if (self.origin === 'null') v.crossOrigin = 'anonymous'; v.src = 'vid/poolnight.mp4'; v.load();
    return layers[key] = Object.assign(await load(key, 'pool.jpg'), { fx: .5, video: v, live: 0 });
  }
  const l = await load(key, key + '.jpg', key + '_d.jpg'); return layers[key] = Object.assign(l, { fx: VIEWS[key][1], live: key.endsWith('_day') || key === 'plan' ? 0 : 1 });      // without its depth picture a room is simply flat
}
const NEAR = { suite: [.56, .40, .60], sea: [.42, .52, .5], twin: [.42, .52, .5], ground: [.45, .62, .5], pool: [.42, .62, .5] };      // the point each close view moves toward, and what a phone keeps in view
async function close(name) { const k = 'arrive_' + name; if (!gl) return null; return layers[k] ||= Object.assign(await load(k, k + '.webp', k + '_d.png'), { fx: NEAR[name][2], piv: .45, near: NEAR[name], arrive: true }); }

function size() { const cap = tier.still ? 1.5 : phone ? 1.6 : 1.5, r = Math.min(devicePixelRatio || 1, cap) * tier.scale, w = Math.max(2, Math.round(canvas.clientWidth * r)), h = Math.max(2, Math.round(canvas.clientHeight * r));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); return true; } }
/* the scroll film: the tower comes closer, the terraces fill the frame, a cut through black, and you are in the suite */
function filmShot(s) {
  const at = marks().levels[10], c = layers.arrive_suite, room = layers.suite;
  if (!c || !room) return { A: TOWER, B: TOWER, mix: 0, pushA: 1.5 * ramp(0, .5, s) ** 2, focus: [at[0], at[1]], fade: ramp(.35, .6, s) * .8 };
  if (s < .26) return { A: TOWER, B: TOWER, mix: 0, pushA: 2.2 * (s / .26) ** 1.9, focus: [at[0], at[1]], fade: ease(ramp(.165, .26, s)) };
  if (s < .54) return { A: c, B: c, mix: 0, pushA: .02 + (plate === 'phone' ? .26 : .60) * ramp(.26, .54, s) ** 1.3, focus: c.near, fade: Math.max(1 - ease(ramp(.26, .335, s)), ease(ramp(.465, .54, s))) };
  if (innerWidth < innerHeight) { const l = { ...room, fx: .17 + .47 * ease(ramp(.56, .97, s)) }; return { A: l, B: l, mix: 0, pushA: .05, focus: [.5, .5], fade: 1 - ease(ramp(.54, .64, s)) }; }      // a tall screen holds a slice of the room, so it looks from the sea across to the bed
  return { A: room, B: room, mix: 0, pushA: .26 * (1 - ramp(.54, 1, s)) ** 1.6, focus: [.5, .5], fade: 1 - ease(ramp(.54, .64, s)) };
}
let last = 0, painted = false;
function draw(ms) {
  if (!gl) return; requestAnimationFrame(draw);
  const dt = Math.min(.05, (ms - last) / 1000 || 0), real = ms - last; last = ms;
  if (!seen || document.hidden || !T.ready(plate)) { tier.n = 0; return; }
  const t = CINE.now(), run = !tier.still && FREEZE === null;
  for (const i of [0, 1]) { const d = mouseTo[i] - mouse[i]; if (Math.abs(d) > .0005) { mouse[i] += FREEZE !== null ? d : d * Math.min(1, dt * 2.4); dirty = true; } }
  const go = (k, to, rate) => { const g = to - R[k]; if (Math.abs(g) > .002) { R[k] += FREEZE !== null ? g : g * Math.min(1, dt * rate); dirty = true; } else R[k] = to; };
  go('glow', 1, 3); go('hot', R.hotTo, 5); if (R.life < 1) { R.life = FREEZE !== null ? 1 : Math.min(1, R.life + dt * .5); dirty = true; }
  if (R.open > 0 && painted) { R.open = Math.max(0, R.open - dt / 7); dirty = true; }
  if (R.mood !== R.moodTo) { const d = R.moodTo - R.mood, m = dt * R.moodRate; R.mood = Math.abs(d) <= m || FREEZE !== null ? R.moodTo : R.mood + Math.sign(d) * m; dirty = true; }
  { const d = film.to - film.at; if (Math.abs(d) > .0002) { film.at += FREEZE !== null || Math.abs(d) > .5 ? d : d * Math.min(1, dt * 7); dirty = true; } else film.at = film.to; }
  if (R.A.video && !R.A.video.paused || R.B.video && !R.B.video.paused) dirty = true;      // keep drawing while a clip plays
  const inFilm = film.at > .0005 && !state.busy && !state.inside && !state.blue, shot = inFilm ? filmShot(film.at) : R;
  if (size()) dirty = true; if (!run && !dirty) return; dirty = false;
  const w = canvas.width, h = canvas.height, box = w / h, A = shot.A, B = shot.B, mix = shot.mix;
  const drift = phone ? [Math.sin(t * .23) * .85, Math.sin(t * .17 + 1) * .7] : [Math.sin(t * .19) * .22, Math.sin(t * .13 + 1) * .2], look = tier.still ? [...mouse] : [mouse[0] + drift[0], mouse[1] + drift[1]];
  for (const l of new Set([A, B])) if (l.video && l.video.readyState >= 2) { gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, l.t); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, l.video); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); } catch (e) {} }
  const o = R.open, rise = o * o * (3 - 2 * o), still_ = tier.still || R.A !== TOWER || inFilm ? 0 : 1;                                                       // the opening: the camera settles back and down over a few seconds
  eye.x = -look[0] * .0068; eye.y = -look[1] * .0034 - .011 * rise; eye.push = .062 * rise + (tier.still ? 0 : .011 * (.5 - .5 * Math.cos(t * .13)));
  if (still_ && !state.busy) { const [x, y] = toScreen([tick.at[2], tick.at[1]]); tickEl.style.translate = `${(x * stage.clientWidth - tick.x).toFixed(1)}px ${(y * stage.clientHeight - tick.y).toFixed(1)}px`; }
  const tower = (push, focus, fade) => { const f = seenFrame();
    T.draw(plate, { frame: f, focus, push, mouse: look, mood: ease(R.mood), sel: LEVELS[state.level].id, glow: R.glow, hot: R.hot, wipe: R.wipe, life: R.life, level: tier.level, fade, dpr: w / canvas.clientWidth }, w, h); };
  const lay = l => cover(box, 16 / 9, l.fx, .5, l.video ? 1 : 1.02), dim = l => l.arrive ? ease(R.mood) : 0, fade = Math.max(shot.fade || 0, R.veil);
  if (A.tower) tower(shot.pushA, shot.focus, fade);
  else S.drawRoom(A, B, { frameA: lay(A), frameB: lay(B), mixT: mix, pushA: shot.pushA, pushB: shot.pushB || 0, focusA: shot.focus.slice(0, 2), focusB: (shot.focusB || [.5, .52]).slice(0, 2), mouse: look, fade, nightA: dim(A), nightB: dim(B), pix: [w, h] });
  if (!painted) { painted = true; canvas.classList.add('on'); state.live = true; }
  // measured step-down: first a smaller canvas, then fewer samples in the water, and at last a picture that only redraws when something changes
  if (run && R.life >= 1 && !state.busy && !Q.has('q') && real > 0) { tier.n++; tier.sum += real; if (tier.n >= 50 || tier.sum > 2600) { const avg = tier.sum / tier.n; tier.n = tier.sum = 0;
    if (tier.was) { const gained = avg < tier.was * .86; if (!gained && tier.was < 45) { tier.cap = Math.max(avg, tier.was); tier.scale = tier.kept; } tier.was = 0; }      // a smaller picture did not come any quicker: the screen itself is held at this pace, so the size goes back
    else if (avg > 160) tier.still = true;
    else if (avg > Math.max(23, tier.cap * 1.3)) { if (tier.scale > .7) { tier.was = avg; tier.kept = tier.scale; tier.scale -= .17; } else if (tier.level > 0) tier.level--; else if (avg > 45) tier.still = true; } dirty = true; } }
}
// run fn(k) with k going 0..1 over ms milliseconds
const tween = (ms, fn) => new Promise(done => { const t0 = performance.now(), T = calm ? 1 : ms;
  const step = now => { const k = Math.min(1, Math.max(0, (now - t0) / T)); fn(k); dirty = true; k < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); });

/* ---------- choosing a floor ---------- */
let hotTimer = 0; const tickEl = $('#tick'), tick = { x: 0, y: 0, at: [.5, .5, .5] };
const warmUp = (ms = 1800) => { R.hotTo = 1; clearTimeout(hotTimer); if (ms) hotTimer = setTimeout(() => { R.hotTo = 0; }, ms); };
function setLevel(i) {
  i = Math.max(0, Math.min(LEVELS.length - 1, i)); if ((state.busy || state.inside) && i !== state.level) return;      // the floor cannot change during a flight or inside a room
  const L = LEVELS[i], p = PLACES[L.place];
  if (i !== state.level) { warmUp(); R.glow = Math.min(R.glow, .35); }
  state.level = i; state.place = L.place; $('#level').value = i;
  $('#num').textContent = L.n === 'P' ? 'Pool' : L.n === 'G' ? 'Ground' : L.n; $('#num').parentNode.classList.toggle('word', isNaN(L.n)); $('#whatName').textContent = p.label;
  const fact = p.facts[L.place === 3 ? 1 : 0];             // two short lines under the name: where it is, and its rate or its hours
  $('#what').innerHTML = '<i>' + p.where + '</i><br>' + (p.rate ? `From <span data-php="${p.rate}">${HOTEL.money(p.rate)}</span> a night` : fact[0] + ' ' + fact[1]);
  $('#level').setAttribute('aria-valuetext', $('#num').textContent + ', ' + p.label);                                    // read out the level shown, not the slider's own count
  const at = marks().levels[L.id]; if (at) { const [x, y] = toScreen([at[2], at[1]]), tx = x * stage.clientWidth + 8, ty = y * stage.clientHeight; tickEl.style.translate = ''; Object.assign(tick, { x: x * stage.clientWidth, y: ty, at }); tickEl.style.transform = `translate(${tx}px, ${ty - 14}px)`; $('#tickN').textContent = L.n;
    const dock = $('#hsearch'), under = dock.offsetWidth && ty + 14 > dock.offsetTop && tx + 76 > dock.offsetLeft && tx < dock.offsetLeft + dock.offsetWidth;
    $('#tick').style.visibility = tx + 76 > $('#picker').offsetLeft || under ? 'hidden' : ''; }      // not behind the floor panel or the search dock
  dirty = true; lightStill(); if (gl && state.live) { prepare(p.views[0][0]).catch(() => {}); close(p.clip).catch(() => {}); }
}
$('#level').oninput = e => { if (state.inside || state.busy) { e.target.value = state.level; return; } setLevel(+e.target.value); };
$('#level').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); enter(); } };      // or the same key press would also press Back when the room opens at once
const maskOf = {}; let maskData = null;        // the mask's pixels, to know which floor the pointer is over
function readMask() { const name = plate; (maskOf[name] ||= new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = MASKS[name]; }).then(im => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height); }))
  .then(d => { if (plate === name) { maskData = d; lightStill(); } }, () => { maskOf[name] = null; }); }
const idAt = (x, y) => x < 0 || x > 1 || y < 0 || y > 1 ? 0 : Math.round(maskData.data[(Math.min(maskData.height - 1, Math.floor(y * maskData.height)) * maskData.width + Math.min(maskData.width - 1, Math.floor(x * maskData.width))) * 4] / 16);
function levelAt(e) { if (!maskData || state.inside || state.busy || state.blue || stage.classList.contains('away') || e.target.closest('.picker,.bar,.hero,#hsearch,.mood')) return -1;
  const r = stage.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width, sy = (e.clientY - r.top) / r.height, [x, y] = toPicture(sx, sy);
  let id = idAt(x, y); if (!id) for (const d of [-20, -12, 12, 20]) if (idAt(...toPicture(sx, sy + d / r.height)) === 14) id = 14;      // the pool is seen almost edge on, so its target is made taller
  return LEVELS.findIndex(l => l.id === id); }
// the same floor light for the still picture: the chosen floor glows, the others step back, and the water under it answers
function lightStill() { if (!litBox) return; if (gl || !maskData) { litBox.hidden = true; return; } litBox.hidden = state.inside; const { width: w, height: h, data } = maskData, id = LEVELS[state.level].id * 16, s = SETS[plate], c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), put = (i, r, g, b, a) => { im.data[i] = r; im.data[i + 1] = g; im.data[i + 2] = b; im.data[i + 3] = a; };
  const turn = Math.round((2 * s.horizon + .051 / s.high) * h), shore = Math.round((s.horizon + .055) * h);                // a row y of the hotel is seen in the water at row turn - y
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const v = data[(y * w + q) * 4], i = (y * w + q) * 4;
    if (Math.abs(v - id) < 8) { put(i, 255, 208, 150, 118); const m = turn - y; if (m > shore && m < h && id < 14 * 16) put((m * w + q) * 4, 255, 206, 150, 64); } else if (v > 8 && v < 13.5 * 16) put(i, 0, 0, 0, 36); }
  x.putImageData(im, 0, 0); const o = litBox.getContext('2d'); litBox.width = w * .75; litBox.height = h * .75; o.imageSmoothingQuality = 'high'; o.drawImage(c, 0, 0, w * .75, h * .75); place(litBox, seenFrame()); }
let lastRing = 0, restTimer = 0;
stage.addEventListener('pointermove', e => {
  const r = stage.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width, sy = (e.clientY - r.top) / r.height;
  if (e.pointerType === 'mouse') { mouseTo[0] = sx * 2 - 1; mouseTo[1] = sy * 2 - 1; }
  const i = levelAt(e); stage.classList.toggle('pointing', i >= 0); if (i >= 0) { clearTimeout(hotTimer); if (i !== state.level) setLevel(i); warmUp(0); } else if (R.hotTo && !hotTimer) warmUp(500);
  if (i < 0) { clearTimeout(hotTimer); hotTimer = setTimeout(() => { R.hotTo = 0; }, 500); }
  clearTimeout(restTimer); restTimer = setTimeout(() => touchWater(e.target, sx, sy, .035), 90); });                    // one soft ring where the pointer comes to rest on the water
stage.addEventListener('pointerleave', () => { stage.classList.remove('pointing'); R.hotTo = 0; clearTimeout(restTimer); });
function touchWater(el, sx, sy, amp) { if (!T || state.inside || state.busy || state.blue || film.at > .01 || !el.closest || el.closest('.picker,.hero,#hsearch,.mood') || performance.now() - lastRing < 900) return; if (T.ring(plate, ...toPicture(sx, sy), amp)) { lastRing = performance.now(); dirty = true; } }
stage.addEventListener('click', e => { const i = levelAt(e); if (i >= 0) { setLevel(i); enter(); } else { const r = stage.getBoundingClientRect(); lastRing = 0; touchWater(e.target, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, .06); } });

/* ---------- dusk and night ---------- */
const moodBtns = [...document.querySelectorAll('[data-mood]')];
const press = night => { state.night = night; moodBtns.forEach(b => b.setAttribute('aria-pressed', (b.dataset.mood === '1') === night)); };
function mood(night, own) { if (own) R.auto = false; press(night);
  if (!gl) { if (!state.inside) { setStill(towerStill()); if (night) still.addEventListener('error', () => { if (state.night && !state.inside) { press(false); setStill(towerStill()); } }, { once: true }); } return; }
  const L = T.sets[plate], go = () => { if (state.night === night) { R.moodTo = night ? 1 : 0; R.moodRate = own ? .24 : .036; dirty = true; } };
  if (!night) return go(); L?.dark().then(() => { if (L.night) go(); else { R.auto = false; press(false); R.moodTo = 0; dirty = true; } }); }      // the night picture did not come: the button goes back to Dusk
$('.mood').addEventListener('click', e => { const b = e.target.closest('[data-mood]'); if (b) mood(b.dataset.mood === '1', true); });
let held = 0; setInterval(() => { if (!R.auto || !state.live || tier.still || !seen || document.hidden || state.busy || state.inside || state.blue) return; if (R.mood !== R.moodTo) { held = 0; return; } if (++held > (state.night ? 34 : 30)) { held = 0; mood(!state.night); } }, 1000);      // left alone, dusk slowly becomes night and comes back
setInterval(() => { if (!T || !state.live || tier.still || !seen || document.hidden || state.inside || state.busy || film.at > .01) return; T.ring(plate, plate === 'hero' ? .5 + Math.random() * .4 : .1 + Math.random() * .8, .77 + Math.random() * .12, .03); }, 17000);      // now and then a fish

/* ---------- going in, looking around, coming back ---------- */
const here = () => scrollY < stage.offsetHeight;          // the stage is on screen
const endTour = () => { state.touring = false; $('#tour').textContent = 'Take the tour'; };
let cut = 0;                                              // on a phone the card sits under the picture: its height
function fit() { cut = matchMedia('(max-width:820px)').matches ? $('.card').offsetHeight : 0; stage.style.setProperty('--card', cut + 'px'); }
function card(p, key) {
  $('#rWhere').textContent = p.where; $('#rName').textContent = p.label; $('#rText').textContent = key === 'plan' ? 'The suite with its roof off. Choose a dot to walk into that room.' : p.text;
  $('#rFacts').innerHTML = p.facts.concat(p.rate ? [['From', `<span data-php="${p.rate}">${HOTEL.money(p.rate)}</span> a night`]] : []).map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('');
  $('#rViews').innerHTML = p.views.length > 1 ? p.views.map(v => `<button data-v="${v[0]}" aria-pressed="${v[0] === base(key)}">${v[1]}</button>`).join('') : '';
  const b = base(key), day = key !== b;                 // bedrooms can be seen by morning or evening light
  $('#rTime').innerHTML = VIEWS[b + '_day'] ? `<button data-v="${b}" aria-pressed="${!day}">Evening</button><button data-v="${b}_day" aria-pressed="${day}">Morning</button>` : '';
  $('#rAsk').textContent = p.rate ? 'Reserve this' : 'Reserve a stay';
  still.alt = VIEWS[key][0]; fit(); placeDots(key);
}
function placeDots(key) { const box = $('#dots'); box.hidden = key !== 'plan'; if (key !== 'plan') return;
  box.innerHTML = [['suite', 'Bedroom'], ['bath', 'Bath'], ['detail', 'Bedside']].map(([k, name]) => { const [x, y] = toScreen(PLAN[k], cover(stage.clientWidth / (stage.clientHeight - cut), 16 / 9, .5, .5, 1.02));
    return `<button data-v="${k}" style="left:${x * 100}%;top:${y * 100}%">${name}</button>`; }).join(''); }
const controls = off => { for (const q of ['#hero', '#picker', '#hsearch', '.mood']) $(q).inert = off; };
function atTower() {                                      // the tower with its controls back, ready for the next choice
  $('#room').hidden = true; still.alt = VIEWS.ext[0]; stage.classList.remove('moving'); controls(false);
  Object.assign(state, { inside: false, view: 'ext', busy: false }); lightStill(); if (here()) $('#level').focus({ preventScroll: true });
}


async function enter() {
  if (state.busy || state.inside) return; state.busy = true;
  if (state.blue) await blueprint(false);
  const p = PLACES[state.place], key = p.views[0][0];
  $('#room').hidden = false; card(p, key); stage.classList.add('moving'); controls(true);
  if (!gl) { state.view = key; setStill(key + '.jpg'); if (litBox) litBox.hidden = true; }
  else {
    const [room, mid] = await Promise.all([soon(prepare(key), 8000), soon(close(p.clip), 4000)]);
    if (!room) return atTower();                                                    // the room's picture did not arrive: stay at the tower
    if (room.video) room.video.play().catch(() => {});
    const at = marks().levels[LEVELS[state.level].id] || [.5, .5]; R.hotTo = 1;
    Object.assign(R, { A: TOWER, B: TOWER, mix: 0, focus: [at[0], at[1]] });
    await tween(1450, k => { R.pushA = 2.4 * k * k * (1.6 - .6 * k); R.fade = Math.max(R.fade, ease(ramp(.60, .98, k))); });                                                     // toward the chosen floor, then through black
    if (mid && gl) { Object.assign(R, { A: mid, B: mid, focus: mid.near }); await tween(1650, k => { R.pushA = .02 + (plate === 'phone' ? .3 : .66) * k ** 1.25; R.fade = Math.max(1 - ease(ramp(0, .34, k)), ease(ramp(.66, 1, k))); }); }   // along the terrace, and through black again
    Object.assign(R, { A: room, B: room, mix: 0, pushA: .26, pushB: 0, focus: [.5, .5], focusB: [.5, .52], hotTo: 0 }); stage.classList.add('inside');
    await tween(1500, k => { R.pushA = .26 * (1 - k) ** 2.4; R.fade = 1 - ease(ramp(0, .62, k)); });
    R.pushA = R.fade = 0;
  }
  if (!gl) { state.view = key; setStill(key + '.jpg'); if (litBox) litBox.hidden = true; }                        // the live drawing may have stopped on the way
  stage.classList.remove('moving'); stage.classList.add('inside');
  Object.assign(state, { inside: true, view: key, busy: false }); if (film.to > .04) return aside(); if (here()) $('#back').focus({ preventScroll: true });
}
async function back() {
  if (state.busy || !state.inside) return; state.busy = true; stage.classList.add('moving');
  const p = PLACES[state.place];
  if (!gl) { state.view = 'ext'; stage.classList.remove('inside', 'day'); setStill(towerStill()); }
  else {
    const room = layers[state.view], mid = layers['arrive_' + p.clip], at = marks().levels[LEVELS[state.level].id] || [.5, .5];
    Object.assign(R, { A: room, B: room, mix: 0, pushA: 0, pushB: 0 });
    await tween(480, k => { R.fade = ease(k); R.pushA = -.02 * k; }); stage.classList.remove('inside', 'day'); if (room && room.video) room.video.pause();
    if (mid && gl) { Object.assign(R, { A: mid, B: mid, focus: mid.near, pushA: .5 }); await tween(1350, k => { const e = 1 - (1 - k) ** 2; R.pushA = lerp(.5, .04, e); R.fade = Math.max(1 - ease(ramp(0, .36, k)), ease(ramp(.68, 1, k))); }); }
    Object.assign(R, { A: TOWER, B: TOWER, focus: [at[0], at[1]] }); await tween(1500, k => { R.pushA = 1.6 * (1 - k) ** 2.2; R.fade = 1 - ease(ramp(0, .45, k)); });
    Object.assign(R, { A: TOWER, B: TOWER, mix: 0, pushA: 0, pushB: 0, fade: 0 });
  }
  atTower();
}
/* the page is scrolled on while a room or the drawing is open: a short black fade, and the scroll film takes over */
let stepping = false;
async function aside() {
  if (stepping || !gl || state.busy || !(state.inside || state.blue)) return; stepping = true; endTour(); state.busy = true;
  await tween(260, k => { R.veil = ease(k); }); const v = layers[state.view]?.video; if (v) v.pause();
  wipes++; state.blue = false; $('#bp').setAttribute('aria-pressed', false); $('#bp').textContent = 'See the blueprint';
  Object.assign(R, { A: TOWER, B: TOWER, mix: 0, pushA: 0, pushB: 0, fade: 0, wipe: 1.2, hotTo: 0 }); stage.classList.remove('inside', 'day', 'blue', 'moving');
  $('#room').hidden = true; $('#dots').hidden = true; still.alt = VIEWS.ext[0]; controls(false); Object.assign(state, { inside: false, view: 'ext', busy: false });
  await tween(380, k => { R.veil = 1 - ease(k); }); R.veil = 0; stepping = false;
}
async function lookAt(key, from) {             // room to room; from is the point to move toward (a dot on the plan)
  if (state.busy || !state.inside || key === state.view) return; state.busy = true;
  const was = document.activeElement, box = was && was.closest && was.closest('#rViews,#rTime,#dots');     // these buttons are redrawn below
  $('#dots').hidden = true;
  const day = () => stage.classList.toggle('day', key !== base(key));      // the morning pictures are shown a little brighter, as daylight
  if (!gl) { state.view = key; setStill(key + '.jpg'); day(); }
  else {
    const same = base(key) === base(state.view), a = layers[state.view], b = await soon(prepare(key), 8000), reach = from ? 1.5 : same ? 0 : .32;
    if (!b) { placeDots(state.view); state.busy = false; return; }                   // that picture did not arrive: stay with this one
    Object.assign(R, { A: a, B: b, mix: 0, fade: 0, focus: from || [.5, .52], focusB: [.5, .52] }); day();
    await tween(from ? 1900 : 1600, k => { const e = ease(k); R.pushA = e * reach; R.mix = ramp(.22, .82, k); R.pushB = same ? 0 : (1 - e) * .32; });
    Object.assign(R, { A: b, B: b, mix: 0, pushA: 0, pushB: 0, focus: [.5, .5] });
  }
  state.view = key; if (!gl) setStill(key + '.jpg'); card(PLACES[state.place], key); state.busy = false; if (film.to > .04) return aside();
  if (box && (document.activeElement === was || document.activeElement === document.body))                // put the keyboard back on the view just chosen
    ((box.id !== 'dots' && box.querySelector('[data-v="' + key + '"]')) || $('#rViews [aria-pressed=true]') || $('#back')).focus({ preventScroll: true });
}
$('#enter').onclick = enter; $('#back').onclick = () => { endTour(); back(); };
$('#rViews').onclick = $('#rTime').onclick = e => { const k = e.target.dataset?.v; if (k) lookAt(k); };
$('#dots').onclick = e => { const b = e.target.closest('[data-v]'); if (b) lookAt(b.dataset.v, PLAN[b.dataset.v]); };
addEventListener('keydown', e => { if (e.key !== 'Escape' || document.querySelector('dialog[open]') || !$('#mnav').hidden || !here()) return;   // Escape inside the picture viewer only closes the viewer, and further down the page it is left alone
  endTour(); if (state.inside) back(); });
addEventListener('resize', () => { dirty = true; const n = plateFor(); if (n !== plate) change(n); else setLevel(state.level); if (!gl && !state.inside) setStill(towerStill()); if (state.inside) { fit(); placeDots(state.view); } });

/* ---------- the blueprint ---------- */
let wipes = 0;                                 // only the newest wipe moves the line
const wipeTo = (to, ms) => { const me = ++wipes, from = Math.min(1.1, R.wipe); return tween(ms, k => { if (me === wipes) R.wipe = lerp(from, to, ease(k)); }).then(() => { if (me === wipes && to > 1) R.wipe = 1.2; }); };
async function blueprint(on) {
  state.blue = on; stage.classList.toggle('blue', on); $('#bp').setAttribute('aria-pressed', on); $('#bp').textContent = on ? 'See the hotel' : 'See the blueprint';
  if (on) await soon(T.sets[plate].line(), 6000); if (state.blue === on) await wipeTo(on ? -.1 : 1.1, 1700);
}
$('#bp').onclick = () => { if (!state.busy && gl) blueprint(!state.blue); };

/* ---------- the tour: every place in turn ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
let run = 0;                                   // each tour has a number, so stopping and starting quickly never leaves two running
async function tour() {
  if (state.touring) { endTour(); return; }
  const me = ++run, on = () => state.touring && me === run;
  state.touring = true; $('#tour').textContent = 'Stop the tour'; if (state.inside) await back();
  for (const lv of [12, 8, 3, 1, 0]) {
    if (!on()) break; setLevel(lv); await wait(1100); if (!on()) break;
    await enter(); if (on()) await wait(2600);
    for (const v of PLACES[state.place].views.slice(1, 3)) { if (!on()) break; await lookAt(v[0]); if (on()) await wait(2400); }
    await back(); await wait(500);
  }
  if (me === run) endTour();
}
$('#tour').onclick = tour;
$('#rAsk').onclick = () => { endTour(); HOTEL.ask(state.place, state.view); };
Object.assign(HOTEL, { setLevel, enter, back, lookAt, tour });

const askClip = $('#askClip');
if (askClip && !calm) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (!askClip.src) askClip.src = 'vid/poolnight.mp4'; askClip.play().catch(() => {}); } else askClip.pause(); })).observe(askClip);

/* ---------- start: the finished picture first, then the live one fades in over it ---------- */
async function change(name) {                                // a wide or a tall window: the other plate
  plate = name; maskData = null; readMask(); if (!state.inside) setStill(towerStill()); setLevel(state.level);
  if (gl) { try { await T.load(name); if (plate !== name) return; if (R.moodTo) await T.sets[name].dark(); setLevel(state.level); dirty = true; } catch (e) { flat(); } }
}
function flat(err) {                                         // no live drawing: the still pictures, with the floor picker still working
  if (err) console.info('Showing still pictures: ' + (err.message || err)); const was = state.inside; gl = null; canvas.hidden = true; canvas.classList.remove('on'); $('#bp').hidden = true; stage.classList.add('flat'); state.live = false;
  moving = false; state.blue = false; wipes++; R.wipe = 1.2; eye.x = eye.y = eye.push = 0; stage.classList.remove('blue'); $('#bp').textContent = 'See the blueprint'; tickEl.style.translate = '';
  setStill(was ? state.view + '.jpg' : towerStill()); setLevel(state.level); lightStill(); document.dispatchEvent(new Event('hotel:flat'));
}
const lift = () => document.body.classList.remove('loading');
plate = plateFor(); still.alt = VIEWS.ext[0]; state.night = Q.get('mood') === 'night'; if (state.night) { R.mood = R.moodTo = 1; moodBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.mood === '1')); setStill(towerStill()); }
eye.push = .062 * R.open; eye.y = -.011 * R.open; place(still, seenFrame());      // the finished picture waits exactly where the live one will begin
(still.complete ? Promise.resolve() : new Promise(r => { still.addEventListener('load', r, { once: true }); still.addEventListener('error', r, { once: true }); })).then(lift); setTimeout(lift, 6000);
readMask(); setLevel(state.level);
window.__hotel = { state, R, layers, tier, film, marks, toScreen, toPicture, enter, back, lookAt, setLevel, blueprint, mood, idAt: (x, y) => idAt(x, y), get plate() { return plate; }, get gl() { return gl; }, get T() { return T; } };
if (calm || Q.has('flat')) flat();
else try {
  S = CINE.surface(canvas); gl = S.gl; T = CINE.tower(S);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (gl) flat('the graphics context was lost'); });
  new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; dirty = true; }).observe(stage);
  const night = R.moodTo > 0;
  T.load(plate).then(async () => { if (night) await T.sets[plate].dark(); requestAnimationFrame(draw);
    const idle = window.requestIdleCallback || (f => setTimeout(f, 1200)); idle(async () => { S.warm(); await soon(T.sets[plate].dark(), 9000); for (const f of [() => close('suite'), () => prepare('suite'), () => T.sets[plate].line()]) await soon(f(), 9000); setLevel(state.level); dirty = true; });
  }).catch(flat);
} catch (err) { flat(err); }
Object.assign(HOTEL, { film: s => { film.to = s; if (s > .04 && (state.inside || state.blue)) aside(); stage.classList.toggle('away', s > .035); }, get flat() { return !gl; } });
}
