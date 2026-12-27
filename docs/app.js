// Phoebe's Hotel. One canvas shows the tower, the fly-in clips and every room, and blends between them.
{
const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = $('#stage'), still = $('#still'), canvas = $('#gl');
const IMG = 16 / 9;

// every still picture: [alt text, horizontal point to keep in view on narrow screens]
const VIEWS = {
  ext:    ["Phoebe's Hotel at dusk: a white terraced tower with glowing windows beside the sea", FOCUS.x],
  suite:  ['Suite bedroom with a king bed, timber wall and the sea at dusk', .62],
  bath:   ['Marble bathroom with a freestanding tub', .5],
  detail: ['Bedside table with a lit lamp', .5],
  sea:    ['Sea view room with a king bed facing the water', .62],
  garden: ['Room with two single beds', .6],
  dining: ['Restaurant with round tables and arched alcoves', .5],
  table:  ['A table set for four by candlelight', .5],
  hall:   ['Event hall set with round tables under pendant lamps', .5],
  pool:   ['The pool at night, with fire pits and the lit lobby behind', .5],
  plan:   ['Cutaway plan of the suite seen from above: bedroom, balcony and bathroom', .5],
  suite_day:  ['Suite bedroom in morning light, with the sea beyond the balcony', .62],
  sea_day:    ['Sea view room in morning light', .62],
  garden_day: ['Twin room in morning light', .6],
};

// the five places in the hotel, and the fly-in clip that leads to each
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
    text: 'A long pool between the palms, with fire pits along the edge and the lobby glowing behind.',
    facts: [['Open', '6:00 am to 10:00 pm'], ['Towels and loungers', 'Included'], ['Pool bar', 'Until 9:00 pm']],
    views: [['pool', 'Pool']] },
];
// the slider's stops, bottom to top. id is that level's value in the mask picture.
const LEVELS = [{ n: 'P', id: 14, place: 4 }, { n: 'G', id: 13, place: 3 },
  ...Array.from({ length: 12 }, (_, i) => ({ n: String(i + 1), id: i + 1, place: i < 4 ? 2 : i < 9 ? 1 : 0 }))];

const state = { level: 11, place: 0, view: 'ext', inside: false, busy: false, blue: false, touring: false };
const base = k => k.replace('_day', '');
const HOTEL = window.HOTEL = { PLACES, VIEWS, state, calm, money: n => '₱' + n.toLocaleString('en-PH'), ask() {} };
const ease = k => k * k * k * (k * (k * 6 - 15) + 10);          // very soft start and stop
const ramp = (a, b, k) => Math.min(1, Math.max(0, (k - a) / (b - a)));
const lerp = (a, b, k) => a + (b - a) * k;

/* ---------- drawing ---------- */
const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D A, Ad, B, Bd, M, L;
uniform float mixT, pushA, pushB, depthA, depthB, sel, hasMask, glowT, wipe, aspect, fxA, fxB, time;
uniform vec2 focus, mouse;
const float IMG = 16./9.;
vec2 cover(vec2 uv, float fx){                      // fit the 16:9 picture over the screen, keeping fx in view
  if (aspect > IMG) { float s = IMG/aspect; return vec2(uv.x, (uv.y-.5)*s+.5); }
  float s = aspect/IMG; float c = clamp(fx, s*.5, 1.-s*.5); return vec2((uv.x-.5)*s+c, uv.y);
}
vec2 warp(sampler2D dep, vec2 uv, vec2 f, float push, float useD){
  float d = texture2D(dep, uv).r;
  vec2 q = f + (uv-f) / (1. + push*(1. + .3*(d-.4)*useD));   // a camera push: near things grow a little faster
  return clamp(q + mouse*(d-.35)*.012*useD, .001, .999);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 uv = vec2(v.x, 1.-v.y);
  vec2 qa = warp(Ad, cover(uv, fxA), focus, pushA, depthA);
  vec3 a = texture2D(A, qa).rgb;
  if (hasMask > .5) {
    float id = floor(texture2D(M, qa).r * 255./16. + .5);
    float lit = step(.5, id) * step(id, 14.5), on = lit * (1.-step(.5, abs(id-sel)));
    a *= 1. - glowT * .12*lit*(1.-on);           // the other floors dim
    a += on * glowT * vec3(.5,.36,.14) * (a + .25);              // the chosen floor glows
    float edge = 1.-uv.y, bp = smoothstep(wipe-.05, wipe+.05, edge);   // above the wipe line: the drawing
    vec2 g = abs(fract(gl_FragCoord.xy/44.)-.5);
    vec3 paper = mix(vec3(.05,.20,.62), vec3(.03,.11,.42), uv.y) + .05*step(.47, max(g.x,g.y));
    vec3 ink = paper + texture2D(L, qa).r * vec3(.82,.92,1.);
    a = mix(a, ink, bp) + vec3(.55,.8,1.) * exp(-pow((edge-wipe)*34., 2.)) * .5 * step(-.04, wipe) * step(wipe, 1.04);
  }
  vec3 b = texture2D(B, warp(Bd, cover(uv, fxB), vec2(.5,.52), pushB, depthB)).rgb;
  vec3 c = mix(a, b, mixT);
  c *= 1. - .2*pow(length(uv-.5)*1.3, 3.);                         // a soft vignette
  c += (hash(gl_FragCoord.xy + time) - .5) * .016;                 // a little film grain hides banding
  gl_FragColor = vec4(c, 1.);
}`;

let gl, U = {}, tex = {}, dirty = true, flatTex, vidTex, maskTex, lineTex;
const R = { A: null, B: null, mix: 0, pushA: 0, pushB: 0, focus: [.5, .5], glow: 0, glowTo: 1, wipe: calm ? 1.1 : -.1 };
const mouse = [0, 0], mouseTo = [0, 0];

function makeTex(src, nearest) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([110, 110, 110]));
  const f = nearest ? gl.NEAREST : gl.LINEAR;
  for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
  return t;
}
function initGL() {
  gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) throw new Error('no webgl');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['A','Ad','B','Bd','M','L','mixT','pushA','pushB','depthA','depthB','sel','hasMask','glowT','wipe','aspect','fxA','fxB','time','focus','mouse']) U[n] = gl.getUniformLocation(pr, n);
  ['A','Ad','B','Bd','M','L'].forEach((n, i) => gl.uniform1i(U[n], i));
  flatTex = makeTex(null); vidTex = makeTex(null);
}
const picture = file => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = 'img/' + file; });
const load = (file, nearest) => tex[file] ||= picture(file).then(im => makeTex(im, nearest), e => { tex[file] = null; throw e; });   // a picture that failed is asked for again next time
const soon = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(r, ms, null))]);              // p's value, or null if it fails or takes longer than ms
const layers = {};                 // view key -> {t, d, fx, useD}
async function prepare(key) {
  if (!gl) return null;
  if (!layers[key] && key === 'pool') {                    // the pool is a living clip that loops, not a still
    const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.src = 'vid/poolnight.mp4'; v.load();
    layers[key] = { t: makeTex(await picture('pool.jpg')), d: flatTex, fx: .5, useD: 0, video: v };
  }
  if (!layers[key]) { const [t, d] = await Promise.all([load(key + '.jpg'), load(key + '_d.jpg').catch(() => null)]); layers[key] = { t, d: d || flatTex, fx: VIEWS[key][1], useD: d ? 1 : 0 }; }   // without its depth picture a room is simply flat
  return layers[key];
}
function size() { const r = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); } }
let last = 0;
function draw(now) {
  requestAnimationFrame(draw);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (Math.round(canvas.clientHeight * Math.min(devicePixelRatio || 1, 1.5)) !== canvas.height) dirty = true;      // the picture's box is changing size
  for (const i of [0, 1]) { const d = mouseTo[i] - mouse[i]; if (Math.abs(d) > .0005) { mouse[i] += d * Math.min(1, dt * 4); dirty = true; } }
  const g = R.glowTo - R.glow; if (Math.abs(g) > .002) { R.glow += g * Math.min(1, dt * 5); dirty = true; }
  if (R.A && R.B && [R.A, R.B].some(l => l.video && !l.video.paused)) dirty = true;      // keep drawing while a clip plays
  if (!dirty || !R.A || !R.B) return;
  dirty = false; size();
  const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  for (const l of new Set([R.A, R.B])) if (l.video && l.video.readyState >= 2) { bind(0, l.t); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, l.video); } catch (e) {} }
  bind(0, R.A.t); bind(1, R.A.d); bind(2, R.B.t); bind(3, R.B.d); if (maskTex) bind(4, maskTex); if (lineTex) bind(5, lineTex);
  const isTower = R.A === layers.ext && maskTex && lineTex;
  gl.uniform1f(U.mixT, R.mix); gl.uniform1f(U.pushA, R.pushA); gl.uniform1f(U.pushB, R.pushB); gl.uniform1f(U.depthA, R.A.useD); gl.uniform1f(U.depthB, R.B.useD);
  gl.uniform1f(U.sel, LEVELS[state.level].id); gl.uniform1f(U.hasMask, isTower ? 1 : 0); gl.uniform1f(U.glowT, R.glow); gl.uniform1f(U.wipe, R.wipe);
  gl.uniform1f(U.aspect, canvas.width / canvas.height); gl.uniform1f(U.fxA, R.A.fx); gl.uniform1f(U.fxB, R.B.fx); gl.uniform1f(U.time, (now % 1000) / 1000);
  gl.uniform2f(U.focus, ...R.focus); gl.uniform2f(U.mouse, ...(calm ? [0, 0] : mouse));
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
// run fn(k) with k going 0..1 over ms milliseconds
const tween = (ms, fn) => new Promise(done => { const t0 = performance.now(), T = calm ? 1 : ms;
  const step = now => { const k = Math.min(1, (now - t0) / T); fn(k); dirty = true; k < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); });

/* ---------- where things are on screen ---------- */
function toScreen([x, y], fx, h = stage.clientHeight) { const a = stage.clientWidth / h;
  if (a > IMG) { const s = IMG / a; return [x, (y - .5) / s + .5]; }
  const s = a / IMG, c = Math.min(1 - s / 2, Math.max(s / 2, fx)); return [(x - c) / s + .5, y]; }
function toPicture(sx, sy, fx) { const a = stage.clientWidth / stage.clientHeight;
  if (a > IMG) { const s = IMG / a; return [sx, (sy - .5) * s + .5]; }
  const s = a / IMG, c = Math.min(1 - s / 2, Math.max(s / 2, fx)); return [(sx - .5) * s + c, sy]; }

/* ---------- choosing a floor ---------- */
const clips = {};
function clip(name) { if (clips[name]) return clips[name];
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = 'vid/' + name + '.mp4'; v.load(); return clips[name] = v; }
function setLevel(i) {
  i = Math.max(0, Math.min(LEVELS.length - 1, i)); if ((state.busy || state.inside) && i !== state.level) return;      // the floor cannot change during a flight or inside a room
  const L = LEVELS[i], p = PLACES[L.place];
  state.level = i; state.place = L.place; $('#level').value = i;
  $('#num').textContent = L.n === 'P' ? 'Pool' : L.n === 'G' ? 'Ground' : L.n; $('#num').parentNode.classList.toggle('word', isNaN(L.n)); $('#whatName').textContent = p.label;
  const fact = p.facts[L.place === 3 ? 1 : 0];             // two short lines under the name: where it is, and its rate or its hours
  $('#what').innerHTML = '<i>' + p.where + '</i><br>' + (p.rate ? `From <span data-php="${p.rate}">${HOTEL.money(p.rate)}</span> a night` : fact[0] + ' ' + fact[1]);
  $('#level').setAttribute('aria-valuetext', $('#num').textContent + ', ' + p.label);                                    // read out the level shown, not the slider's own count
  const at = FOCUS.levels[L.id]; if (at) { const [x, y] = toScreen([at[2], at[1]], FOCUS.x); $('#tick').style.transform = `translate(${x * stage.clientWidth + 10}px, ${y * stage.clientHeight - 12}px)`; $('#tickN').textContent = L.n;
    const tx = x * stage.clientWidth, ty = y * stage.clientHeight, dock = $('#hsearch'), under = dock.offsetWidth && ty + 14 > dock.offsetTop && tx + 74 > dock.offsetLeft && tx < dock.offsetLeft + dock.offsetWidth;
    $('#tick').style.visibility = tx + 74 > $('#picker').offsetLeft || under ? 'hidden' : ''; }      // not behind the floor panel or the search dock
  dirty = true; prepare(p.views[0][0]).catch(() => {}); if (gl && !calm) clip(p.clip);                                  // with reduced motion there is no fly-in, so no clip
}
$('#level').oninput = e => { if (state.inside || state.busy) { e.target.value = state.level; return; } setLevel(+e.target.value); };
$('#level').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); enter(); } };      // or the same key press would also press Back when the room opens at once
let maskData = null;               // the mask's pixels, to know which floor the pointer is over
function levelAt(e) { if (!maskData || state.inside || state.busy || state.blue || e.target.closest('.picker,.bar,.hero,#hsearch')) return -1;
  const r = stage.getBoundingClientRect(), [x, y] = toPicture((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, FOCUS.x);
  if (x < 0 || x > 1 || y < 0 || y > 1) return -1;
  const id = Math.round(maskData.data[(Math.floor(y * maskData.height) * maskData.width + Math.floor(x * maskData.width)) * 4] / 16);
  return LEVELS.findIndex(l => l.id === id); }
stage.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { const r = stage.getBoundingClientRect(); mouseTo[0] = (e.clientX - r.left) / r.width * 2 - 1; mouseTo[1] = (e.clientY - r.top) / r.height * 2 - 1; }
  const i = levelAt(e); stage.classList.toggle('pointing', i >= 0); if (i >= 0 && i !== state.level) setLevel(i); });
stage.addEventListener('click', e => { const i = levelAt(e); if (i >= 0) { setLevel(i); enter(); } });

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
  box.innerHTML = [['suite', 'Bedroom'], ['bath', 'Bath'], ['detail', 'Bedside']].map(([k, name]) => { const [x, y] = toScreen(PLAN[k], .5, stage.clientHeight - cut);
    return `<button data-v="${k}" style="left:${x * 100}%;top:${y * 100}%">${name}</button>`; }).join(''); }
const usable = v => v && v.readyState >= 3 && v.duration > 0;
function atTower() {                                      // the tower with its controls back, ready for the next choice
  $('#room').hidden = true; still.alt = VIEWS.ext[0]; stage.classList.remove('moving'); $('#hero').inert = $('#picker').inert = $('#hsearch').inert = false;
  Object.assign(state, { inside: false, view: 'ext', busy: false }); if (here()) $('#level').focus({ preventScroll: true });
}

async function enter() {
  if (state.busy || state.inside) return; state.busy = true;
  if (state.blue) await blueprint(false);
  const p = PLACES[state.place], key = p.views[0][0], v = gl && clips[p.clip];
  $('#room').hidden = false; card(p, key); stage.classList.add('moving'); $('#hero').inert = $('#picker').inert = $('#hsearch').inert = true;
  if (!gl) { still.src = 'img/' + key + '.jpg'; }
  else {
    const room = await soon(prepare(key), 8000), ext = layers.ext;
    if (!room) return atTower();                                                    // the room's picture did not arrive: stay at the tower
    if (room.video) room.video.play().catch(() => {});
    let flew = false;
    if (usable(v)) { try { v.currentTime = 0; flew = !!(await soon(v.play().then(() => true), 2000)); if (!flew) v.pause(); } catch (e) {} }
    if (flew) {
      const film = { t: vidTex, d: flatTex, fx: FOCUS.x, useD: 0, video: v };
      Object.assign(R, { A: ext, B: film, mix: 0, pushA: 0, pushB: 0 });
      await tween(380, k => { R.mix = k; });                                        // still picture hands over to the clip
      Object.assign(R, { A: film, B: room, mix: 0, focus: [.5, .5] });
      const whole = await new Promise(res => { let seen = -1, since = 0;              // the clip plays; if it stops arriving part-way, go on without the rest
        const tick = () => { dirty = true; film.fx = lerp(FOCUS.x, .5, v.currentTime / v.duration);
          const now = performance.now(); if (v.currentTime !== seen) { seen = v.currentTime; since = now; }
          v.ended || v.duration - v.currentTime < .55 ? res(true) : now - since > 1500 ? res(false) : requestAnimationFrame(tick); }; tick(); });
      await tween(1300, k => { const e = ease(k); R.mix = ramp(.08, .9, k) ** 1.2; R.pushA = e * .9; R.pushB = (1 - e) * .28; });   // through the glass
      v.pause(); state.film = whole ? film : null;
    } else {                                                                         // no clip yet: push into the still picture
      const at = FOCUS.levels[LEVELS[state.level].id] || [.5, .5];
      Object.assign(R, { A: ext, B: room, mix: 0, focus: [at[0], at[1]] });
      await tween(2400, k => { const e = ease(k); R.pushA = e * e * 4.5; R.mix = ramp(.38, .8, k); R.pushB = (1 - e) * .35; });
      state.film = null;
    }
    Object.assign(R, { A: room, B: room, mix: 0, pushA: 0, pushB: 0, focus: [.5, .5] });
  }
  stage.classList.remove('moving'); stage.classList.add('inside');
  Object.assign(state, { inside: true, view: key, busy: false }); if (here()) $('#back').focus({ preventScroll: true });
}
async function back() {
  if (state.busy || !state.inside) return; state.busy = true; stage.classList.remove('inside', 'day'); stage.classList.add('moving');
  const p = PLACES[state.place], v = clips[p.clip];
  if (!gl) still.src = 'img/ext.jpg';
  else {
    const room = layers[state.view], ext = layers.ext, film = state.film;
    if (film && usable(v)) {
      Object.assign(R, { A: film, B: room, mix: 1, focus: [.5, .5] });
      await tween(1000, k => { const e = ease(k); R.mix = 1 - ramp(.1, .92, k); R.pushA = (1 - e) * .9; R.pushB = e * .28; });
      R.pushA = 0;
      await tween(2100, k => { const t = v.duration * (1 - ease(k)); if (!v.seeking) v.currentTime = Math.max(0, Math.min(v.duration - .01, t)); film.fx = lerp(FOCUS.x, .5, t / v.duration); });   // the same clip, backwards
      Object.assign(R, { A: ext, B: film, mix: 1 });
      await tween(380, k => { R.mix = 1 - k; });
    } else {
      const at = FOCUS.levels[LEVELS[state.level].id] || [.5, .5];
      Object.assign(R, { A: ext, B: room, mix: 1, focus: [at[0], at[1]] });
      await tween(2200, k => { const e = ease(1 - k); R.pushA = e * e * 4.5; R.mix = ramp(.38, .8, 1 - k); R.pushB = (1 - e) * .35; });
    }
    Object.assign(R, { A: ext, B: ext, mix: 0, pushA: 0, pushB: 0 }); if (room && room.video) room.video.pause();
  }
  atTower();
}
async function lookAt(key, from) {             // room to room; from is the point to move toward (a dot on the plan)
  if (state.busy || !state.inside || key === state.view) return; state.busy = true;
  const was = document.activeElement, box = was && was.closest && was.closest('#rViews,#rTime,#dots');     // these buttons are redrawn below
  $('#dots').hidden = true;
  const day = () => stage.classList.toggle('day', key !== base(key));      // the morning pictures are shown a little brighter, as daylight
  if (!gl) { still.src = 'img/' + key + '.jpg'; day(); }
  else {
    const same = base(key) === base(state.view), a = layers[state.view], b = await soon(prepare(key), 8000), reach = from ? 1.5 : same ? 0 : .32;
    if (!b) { placeDots(state.view); state.busy = false; return; }                   // that picture did not arrive: stay with this one
    Object.assign(R, { A: a, B: b, mix: 0, focus: from || [.5, .52] }); day();
    await tween(from ? 1900 : 1600, k => { const e = ease(k); R.pushA = e * reach; R.mix = ramp(.22, .82, k); R.pushB = same ? 0 : (1 - e) * .32; });
    Object.assign(R, { A: b, B: b, mix: 0, pushA: 0, pushB: 0, focus: [.5, .5] });
  }
  state.view = key; card(PLACES[state.place], key); state.busy = false;
  if (box && (document.activeElement === was || document.activeElement === document.body))                // put the keyboard back on the view just chosen
    ((box.id !== 'dots' && box.querySelector('[data-v="' + key + '"]')) || $('#rViews [aria-pressed=true]') || $('#back')).focus({ preventScroll: true });
}
$('#enter').onclick = enter; $('#back').onclick = () => { endTour(); back(); };
$('#rViews').onclick = $('#rTime').onclick = e => { const k = e.target.dataset?.v; if (k) lookAt(k); };
$('#dots').onclick = e => { const b = e.target.closest('[data-v]'); if (b) lookAt(b.dataset.v, PLAN[b.dataset.v]); };
addEventListener('keydown', e => { if (e.key !== 'Escape' || document.querySelector('dialog[open]') || !$('#mnav').hidden || !here()) return;   // Escape inside the picture viewer only closes the viewer, and further down the page it is left alone
  endTour(); if (state.inside) back(); });
addEventListener('resize', () => { dirty = true; setLevel(state.level); if (state.inside) { fit(); placeDots(state.view); } });

/* ---------- the blueprint ---------- */
let wipes = 0;                                 // only the newest wipe moves the line, so the opening wipe cannot undo a press of the button
const wipeTo = (to, ms) => { const me = ++wipes, from = R.wipe; return tween(ms, k => { if (me === wipes) R.wipe = lerp(from, to, ease(k)); }); };
async function blueprint(on) {
  state.blue = on; stage.classList.toggle('blue', on); $('#bp').setAttribute('aria-pressed', on); $('#bp').textContent = on ? 'See the hotel' : 'See the blueprint';
  await wipeTo(on ? -.1 : 1.1, 1700);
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

/* ---------- start ---------- */
still.src = 'img/ext.jpg'; still.alt = VIEWS.ext[0];
try {
  initGL();
  Promise.all([prepare('ext'), load('ext_m.png', true), load('ext_l.jpg')]).then(async ([ext, m, l]) => {
    maskTex = m; lineTex = l; Object.assign(R, { A: ext, B: ext }); dirty = true; requestAnimationFrame(draw); setLevel(state.level); document.body.classList.remove('loading');
    window.__hotel = { state, R, layers, clips, enter, back, lookAt, setLevel, blueprint };
    if (!calm) { await new Promise(r => setTimeout(r, 900)); if (!state.busy && !state.inside && !state.blue) wipeTo(1.1, 2600); }   // the drawing becomes the building
  }).catch(() => { gl = null; canvas.hidden = true; $('#bp').hidden = true; document.body.classList.remove('loading'); });   // the tower's own pictures did not arrive: show still pictures
  picture('ext_m.png').then(im => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); maskData = x.getImageData(0, 0, c.width, c.height); }, () => {});
} catch (err) { console.warn('Showing still pictures because 3D drawing is not available.', err); gl = null; canvas.hidden = true; $('#bp').hidden = true; }
setTimeout(() => document.body.classList.remove('loading'), gl ? 7000 : 0);
setLevel(state.level);
}
