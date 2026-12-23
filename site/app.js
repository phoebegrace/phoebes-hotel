// Phoebe's Hotel. The stage shows one rendered image at a time and moves between them
// with a camera push that uses each image's depth map, so near things move more than far things.
{
const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = $('#stage'), still = $('#still'), canvas = $('#gl');

// every picture: [file, alt text, horizontal point to keep in view on narrow screens]
const VIEWS = {
  ext:    ['ext',    "Phoebe's Hotel at dusk: a white tower with glowing windows beside the sea", FOCUS.x],
  suite:  ['suite',  'Suite bedroom with a king bed, timber wall and the sea at dusk', .62],
  bath:   ['bath',   'Marble bathroom with a freestanding tub', .5],
  detail: ['detail', 'Bedside table with a lit lamp', .5],
  sea:    ['sea',    'Sea view room with a king bed facing the water', .62],
  garden: ['garden', 'Room with two single beds', .6],
  dining: ['dining', 'Restaurant with round tables and arched alcoves', .5],
  table:  ['table',  'A table set for four by candlelight', .5],
  hall:   ['hall',   'Event hall set with round tables under pendant lamps', .5],
  pool:   ['pool',   'Pool court at dusk with loungers and palms', .5],
};

// the five places on the tower. id matches the colour of that floor in the mask image.
const PLACES = [
  { id: 1, floors: ['10', 'to 12'], label: 'Horizon suites', where: 'Floors 10 to 12',
    text: 'The top three floors. A corner of glass, a deep bath and the whole sunset to yourself.',
    facts: [['Size', '64 m²'], ['Bed', 'King'], ['Sleeps', '2 adults, 1 child'], ['From', '₱14,500 a night']],
    views: [['suite', 'Bedroom'], ['bath', 'Bath'], ['detail', 'Bedside']] },
  { id: 2, floors: ['5', 'to 9'], label: 'Sea view rooms', where: 'Floors 5 to 9',
    text: 'Wake up facing the water. A king bed, a balcony and nothing between you and the horizon.',
    facts: [['Size', '38 m²'], ['Bed', 'King'], ['Sleeps', '2 adults'], ['From', '₱8,900 a night']],
    views: [['sea', 'Bedroom'], ['bath', 'Bath']] },
  { id: 3, floors: ['1', 'to 4'], label: 'Twin rooms', where: 'Floors 1 to 4',
    text: 'Two beds for friends, family or colleagues, level with the palms.',
    facts: [['Size', '34 m²'], ['Bed', 'Two singles'], ['Sleeps', '2 adults'], ['From', '₱6,800 a night']],
    views: [['garden', 'Bedroom']] },
  { id: 4, floors: ['G', 'ground floor'], label: 'Dining room and hall', where: 'Ground floor',
    text: 'The Dining Room for breakfast and dinner, and the Hall for weddings and gatherings.',
    facts: [['Dining Room', '60 seats'], ['Dinner', '6:00 to 10:00 pm'], ['The Hall', '120 at round tables']],
    views: [['dining', 'Dining Room'], ['table', 'Your table'], ['hall', 'The Hall']] },
  { id: 5, floors: ['P', 'by the water'], label: 'Pool court', where: 'By the water',
    text: 'A quiet pool between the palms, lit from below once the sun goes down.',
    facts: [['Open', '6:00 am to 10:00 pm'], ['Towels and loungers', 'Included'], ['Pool bar', 'Until 9:00 pm']],
    views: [['pool', 'Pool']] },
];

const state = { place: 0, view: 'ext', inside: false, busy: false };

/* ---------- drawing ---------- */
const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D A, Ad, B, Bd, M;
uniform float t, zoom, sel, hasMask, aspect, fxA, fxB, glowT;
uniform vec2 focus, mouse;
const float IMG = 16./9.;
// fit the 16:9 picture over the screen, keeping the point fx in view
vec2 cover(vec2 uv, float fx){
  if (aspect > IMG) { float s = IMG/aspect; return vec2(uv.x, (uv.y-.5)*s+.5); }
  float s = aspect/IMG; float c = clamp(fx, s*.5, 1.-s*.5); return vec2((uv.x-.5)*s+c, uv.y);
}
vec3 look(sampler2D img, sampler2D dep, vec2 uv, vec2 f, float push){
  float d = texture2D(dep, uv).r;
  vec2 q = f + (uv-f) / (1. + push*(.8 + .35*d));     // near things grow faster: a camera push
  q += mouse * (d-.35) * .012;                          // and shift a little with the pointer
  return texture2D(img, clamp(q, .001, .999)).rgb;
}
float which(vec3 m){
  bool r = m.r>.5, g = m.g>.5, b = m.b>.5;
  if (r&&!g&&!b) return 1.; if (!r&&g&&!b) return 2.; if (!r&&!g&&b) return 3.; if (r&&g&&!b) return 4.; if (r&&!g&&b) return 5.; return 0.;
}
void main(){
  vec2 uv = vec2(v.x, 1.-v.y);
  float e = t*t*(3.-2.*t);
  vec2 ua = cover(uv, fxA), ub = cover(uv, fxB);
  vec3 a = look(A, Ad, ua, focus, e*e*zoom);
  if (hasMask > .5) {
    float d = texture2D(Ad, ua).r;
    vec2 q = focus + (ua-focus)/(1.+e*e*zoom*(.8+.35*d));
    float id = which(texture2D(M, q).rgb);
    float on = step(.5, id) * (1.-step(.5, abs(id-sel)));
    float other = step(.5, id) * (1.-on);
    a *= 1. - .2*other*glowT - .14*glowT*(1.-on);
    a += on * glowT * vec3(.34,.22,.08) * (a + .2);
  }
  vec3 b = look(B, Bd, ub, vec2(.5,.52), (1.-e)*.45);
  vec3 c = mix(a, b, smoothstep(.32, .66, t));
  c += vec3(1.,.82,.6) * pow(sin(3.14159*t), 3.) * .22;   // a breath of lamp light as we pass through the glass
  gl_FragColor = vec4(c, 1.);
}`;

let gl, U = {}, tex = {}, anim = { t: 0, zoom: 2.6, focus: [.5, .5], a: 'ext', b: 'ext', glow: 0, glowTo: 1 };
const mouse = [0, 0], mouseTo = [0, 0];

function initGL() {
  gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) throw new Error('no webgl');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['A','Ad','B','Bd','M','t','zoom','sel','hasMask','aspect','fxA','fxB','glowT','focus','mouse']) U[n] = gl.getUniformLocation(pr, n);
  ['A','Ad','B','Bd','M'].forEach((n, i) => gl.uniform1i(U[n], i));
}
function load(file) {           // returns a promise for a texture
  return tex[file] ||= new Promise((ok, no) => { const im = new Image();
    im.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
      ok(t); };
    im.onerror = no; im.src = 'img/' + file; });
}
const need = key => Promise.all([load(VIEWS[key][0] + '.jpg'), load(VIEWS[key][0] + '_d.jpg')]);
let ready = {};                  // resolved textures by view key
async function prepare(key) { if (!gl || ready[key]) return; const [c, d] = await need(key); ready[key] = [c, d]; }

function size() { const r = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); } }
let maskTex = null, last = 0, dirty = true;
function draw(now) {
  requestAnimationFrame(draw);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  for (const i of [0, 1]) { const d = mouseTo[i] - mouse[i]; if (Math.abs(d) > .0005) { mouse[i] += d * Math.min(1, dt * 4); dirty = true; } }
  const g = anim.glowTo - anim.glow; if (Math.abs(g) > .002) { anim.glow += g * Math.min(1, dt * 5); dirty = true; }
  if (!dirty || !ready[anim.a] || !ready[anim.b]) return;
  dirty = false; size();
  const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  bind(0, ready[anim.a][0]); bind(1, ready[anim.a][1]); bind(2, ready[anim.b][0]); bind(3, ready[anim.b][1]); if (maskTex) bind(4, maskTex);
  gl.uniform1f(U.t, anim.t); gl.uniform1f(U.zoom, anim.zoom); gl.uniform1f(U.sel, PLACES[state.place].id);
  gl.uniform1f(U.hasMask, anim.a === 'ext' && maskTex ? 1 : 0); gl.uniform1f(U.aspect, canvas.width / canvas.height);
  gl.uniform1f(U.fxA, VIEWS[anim.a][2]); gl.uniform1f(U.fxB, VIEWS[anim.b][2]); gl.uniform1f(U.glowT, anim.glow);
  gl.uniform2f(U.focus, ...anim.focus); gl.uniform2f(U.mouse, ...(calm ? [0, 0] : mouse));
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
// run the push from picture a to picture b (or backwards when reverse is true)
function travel(a, b, focus, zoom, reverse, seconds) {
  return new Promise(async done => {
    stage.classList.add('moving');
    if (!gl) { still.src = 'img/' + VIEWS[reverse ? a : b][0] + '.jpg'; setTimeout(() => { stage.classList.remove('moving'); done(); }, 300); return; }
    await Promise.all([prepare(a), prepare(b)]);
    Object.assign(anim, { a, b, focus, zoom }); const t0 = performance.now(), T = (calm ? .01 : seconds) * 1000;
    const step = now => { const k = Math.min(1, (now - t0) / T); anim.t = reverse ? 1 - k : k; dirty = true;
      if (k < 1) requestAnimationFrame(step);
      else { if (!reverse) Object.assign(anim, { a: b, b, t: 0 }); else anim.t = 0; dirty = true; stage.classList.remove('moving'); done(); } };
    requestAnimationFrame(step);
  });
}

/* ---------- the floor picker ---------- */
const list = $('#floors');
list.innerHTML = PLACES.map((p, i) => `<li role="option" tabindex="-1" data-i="${i}"><b>${p.label}</b><span>${p.where}</span></li>`).join('');
const items = [...list.children];
function choose(i, focusIt) {
  state.place = i; const p = PLACES[i];
  items.forEach((li, j) => { li.setAttribute('aria-selected', i === j); li.tabIndex = i === j ? 0 : -1; });
  $('#num').textContent = p.floors[0]; $('#numTo').textContent = p.floors[1]; $('#what').textContent = p.text;
  if (focusIt) items[i].focus();
  dirty = true; p.views.forEach(v => prepare(v[0]));       // fetch that floor's pictures early
}
items.forEach((li, i) => { li.onpointerenter = e => e.pointerType === 'mouse' && choose(i); li.onclick = () => choose(i); li.ondblclick = enter; });
list.onkeydown = e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); choose((state.place + d + PLACES.length) % PLACES.length, true); } if (e.key === 'Enter') enter(); };

/* ---------- going in, looking around, coming back ---------- */
function card(p, key) {
  $('#rWhere').textContent = p.where; $('#rName').textContent = p.label; $('#rText').textContent = p.text;
  $('#rFacts').innerHTML = p.facts.map(f => `<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('');
  $('#rViews').innerHTML = p.views.length > 1 ? p.views.map(v => `<button data-v="${v[0]}" aria-pressed="${v[0] === key}">${v[1]}</button>`).join('') : '';
  still.alt = VIEWS[key][1];
}
async function enter() {
  if (state.busy || state.inside) return; state.busy = true;
  const p = PLACES[state.place], key = p.views[0][0];
  card(p, key); $('#room').hidden = false;
  await travel('ext', key, FOCUS[p.id] || [.5, .5], 5.5, false, 2.6);
  Object.assign(state, { inside: true, view: key, busy: false }); stage.classList.add('inside'); $('#back').focus({ preventScroll: true });
}
async function back() {
  if (state.busy || !state.inside) return; state.busy = true; stage.classList.remove('inside');
  const p = PLACES[state.place];
  await travel('ext', state.view, FOCUS[p.id] || [.5, .5], 5.5, true, 2.2);
  Object.assign(anim, { a: 'ext', b: 'ext' }); $('#room').hidden = true; still.alt = VIEWS.ext[1];
  Object.assign(state, { inside: false, view: 'ext', busy: false }); items[state.place].focus({ preventScroll: true });
}
async function lookAt(key) {
  if (state.busy || key === state.view) return; state.busy = true;
  card(PLACES[state.place], key);
  await travel(state.view, key, [.5, .52], 1.1, false, 1.5);
  state.view = key; state.busy = false;
}
$('#enter').onclick = enter; $('#back').onclick = back;
$('#rViews').onclick = e => { const k = e.target.dataset?.v; if (k) lookAt(k); };
addEventListener('keydown', e => { if (e.key === 'Escape' && state.inside) back(); });
stage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = stage.getBoundingClientRect(); mouseTo[0] = (e.clientX - r.left) / r.width * 2 - 1; mouseTo[1] = (e.clientY - r.top) / r.height * 2 - 1; });
addEventListener('resize', () => dirty = true);

/* ---------- the facts table and the inquiry ---------- */
$('#roomCards').innerHTML = PLACES.slice(0, 3).map((p, i) => `<button class="rc" data-go="${i}"><img src="img/${p.views[0][0]}.jpg" alt="${VIEWS[p.views[0][0]][1]}" loading="lazy"><div><h3>${p.label}</h3><p>${p.where}. ${p.facts[0][1]}, ${p.facts[1][1].toLowerCase()} bed, sleeps ${p.facts[2][1]}.</p><p class="from"><b>${p.facts[3][1].replace(' a night', '')}</b><span>Step inside</span></p></div></button>`).join('');
$('#roomCards').onclick = e => { const c = e.target.closest('[data-go]'); if (!c) return;      // go back up to the tower and walk into that floor
  const start = () => { choose(+c.dataset.go); enter(); };
  scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); if (state.inside) back().then(start); else setTimeout(start, calm ? 0 : 700); };
const f = id => $('#f-' + id), WHAT = ['Horizon suite', 'Sea view room', 'Twin room', 'Dinner in the Dining Room', 'An event in the Hall'];
f('what').innerHTML = WHAT.map(w => `<option>${w}</option>`).join('');
const nice = s => new Date(s + 'T12:00').toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric' });
function message() {
  const w = f('what').value, n = f('name').value.trim(), g = f('guests').value || '2', a = f('from').value, b = f('to').value;
  const who = n ? ` This is ${n}.` : '', people = `${g} ${g === '1' ? 'guest' : 'guests'}`;
  if (!a) return 'Choose your dates and we will write the message for you.';
  if (f('what').selectedIndex > 2) return `Hello Phoebe's Hotel.${who} I would like to ask about ${w.toLowerCase()} on ${nice(a)} for ${people}.`;
  if (!b || b <= a) return 'Choose a leaving date after the day you arrive.';
  return `Hello Phoebe's Hotel.${who} Do you have a ${w.toLowerCase()} from ${nice(a)} to ${nice(b)} for ${people}?`;
}
const update = () => $('#msg').textContent = message();
$('#form').addEventListener('input', update); $('#form').addEventListener('change', update); update();
$('#rAsk').onclick = () => { f('what').selectedIndex = [0, 1, 2, 3, 3][state.place] + (state.view === 'hall' ? 1 : 0); update(); };
$('#copy').onclick = async () => { const b = $('#copy'); try { await navigator.clipboard.writeText(message()); b.textContent = 'Copied'; } catch { b.textContent = 'Select the text above to copy it'; } setTimeout(() => b.textContent = 'Copy this message', 2200); };

/* ---------- start ---------- */
still.src = 'img/ext.jpg'; still.alt = VIEWS.ext[1];
choose(0);
try {
  initGL();
  prepare('ext').then(() => { dirty = true; requestAnimationFrame(draw); });
  load('ext_m.png').then(t => { maskTex = t; dirty = true; });
  window.__hotel = { state, anim, ready, enter, back, lookAt, choose };
} catch (err) { console.warn('Showing still pictures because 3D drawing is not available.', err); gl = null; canvas.hidden = true; }
}
