// The live picture. The tower is a path-traced plate; this file adds what moves: depth, water, sky, wind, windows, mist and the change from dusk to night.
// CINE.tower draws the tower, CINE.room draws the close views and rooms, CINE.living brings the room pictures further down the page to life.
{
const Q = new URLSearchParams(location.search);
const FREEZE = Q.has('t') ? +Q.get('t') || 0 : null;           // ?t=12 stops the clock at 12 seconds, for screenshots
const now = () => FREEZE ?? performance.now() / 1000;

/* the two plates: a wide one and a tall one for phones. Numbers come from the cameras in render/exterior_cine.py */
const SETS = {
  hero:  { file: 'hero', aspect: 16 / 9, px: 2560, fy: .5, horizon: .6991, reach: 4.815, wide: 1.2, high: .675, quay: [.165, .9], focus: () => FOCUS,
    palms: [.047, .285, .088, 0, .128, .425, .062, 1.7, .155, .50, .05, 3.1, .186, .548, .042, 4.4, .055, .515, .046, 2.2, .355, .512, .028, 5.2],
    glow: [.028, .715, .055, .735, .09, .72, .193, .752, .207, .772, .234, .797, .31, .885, .43, .70], shaft: [.57, .665] },
  phone: { file: 'phone', aspect: 1080 / 2340, px: 1080, fy: .52, horizon: .6, reach: 1.941, wide: .7727, high: 1.674, quay: [-1, 0], focus: () => FOCUS_PHONE,
    palms: [.02, .52, .05, 0, .075, .522, .045, 1.7, .186, .523, .045, 3.1, .768, .532, .035, 4.4, .91, .54, .05, 2.2, .97, .54, .04, 5.2],
    glow: [.3, .59, .42, .60, .55, .59, .7, .60, .84, .603, .9, .607, .6, .6, .2, .6], shaft: [.53, .575] },
};

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int;
in vec2 v; out vec4 o;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 encode(vec3 c){ c = max(c, 0.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4))-.055, step(.0031308, c)); }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
`;

/* ---------- the tower ---------- */
const TOWER = HEAD + `
uniform sampler2D DUSK, NIGHT, SKYD, SKYN, LEAFD, LEAFN, K, Z, ID, RIP, LINE;
uniform vec4 frame;                       // which part of the plate is on screen: centre, size
uniform vec2 focus, mouse, geoH, geoF, shaft, quay, pix; // geoH: horizon, metres per row. geoF: field of view, across and up
uniform float push, mood, sel, glow, hot, wipe, life, t, lod, aspect, fade;
uniform int level;
uniform vec4 palms[6], rings[5];

vec3 plate(vec2 p, float l){ vec3 a = mood < .999 ? textureLod(DUSK, p, l).rgb : vec3(0.), b = mood > .001 ? textureLod(NIGHT, p, l).rgb : vec3(0.); return mix(a, b, mood); }
vec3 sky(vec2 p){ p = (p-.5)/1.2+.5; vec3 a = mood < .999 ? textureLod(SKYD, p, 0.).rgb : vec3(0.), b = mood > .001 ? textureLod(SKYN, p, 0.).rgb : vec3(0.); return mix(a, b, mood); }
float soft(vec2 p){ return textureLod(RIP, p, 0.).b; }

// what the hotel itself does: rooms go on and off now and then, the chosen floor is lit, light moves over the timber wall downstairs
// share of this spot that belongs to the chosen floor (x) and to any floor (y), blended between the mask's pixels so edges stay smooth
vec2 share(vec2 p){ vec2 n = vec2(textureSize(ID, 0)), q = p*n-.5, f = fract(q), r = vec2(0.); ivec2 a = ivec2(floor(q));
  for (int i = 0; i < 4; i++) { ivec2 e = ivec2(i&1, i>>1); float b = floor(texelFetch(ID, a+e, 0).r*15.9375+.5), w = (e.x == 1 ? f.x : 1.-f.x)*(e.y == 1 ? f.y : 1.-f.y);
    r += w*vec2(1.-step(.5, abs(b-sel)), step(.5, b)*step(b, 13.5)); }
  return r; }
vec3 hotel(vec3 c, vec2 p, float clear){            // clear: how much of this spot is open sky, which neither lights up nor dims. Below zero: seen in the water, where one look at the mask is enough
  if (p.x < .1 || p.x > .9 || p.y < .1 || p.y > .75) return c;
  vec3 id = textureLod(ID, p, 0.).rgb * 255.; float band = floor(id.r/16.+.5), room = floor(id.b/16.+.5);
  float mine = 1.-step(.5, abs(band-sel)), any = step(.5, band)*step(band, 13.5);
  if (clear >= 0.) { vec2 sh = share(p); mine = sh.x; any = max(sh.y, sh.x); } clear = max(clear, 0.);
  if (any < .004 && mine < .004) return c;
  if (room > .5 && (room < 11.5 || p.x > .60)) {
    vec2 who = vec2(room, floor(id.g/8.+.5)); float h = hash(who), T = 90. + 170.*h, ph = t/T + h*9., n = floor(ph);
    float was = step(.17, hash(who+n*7.-7.)), is = step(.17, hash(who+n*7.)), on = mix(was, is, smoothstep(0., .4+1.8*h, fract(ph)*T));
    c *= mix(vec3(1.), mix(vec3(.24,.25,.30), vec3(1.04,1.01,.98), on), life*(1.-glow*step(abs(band-sel), .5))*textureLod(Z, p, 0.).b);
  }
  if (band > 12.5 && band < 13.5) c *= 1. + life*.16*(soft(vec2(p.x*2.1+t*.004, .31+t*.0021))-.5)*2.;
  c *= 1. - glow*max(any-mine, 0.)*(.10+.34*hot)*(1.-clear);
  c = mix(c, c*vec3(2.7,2.25,1.72) + vec3(.045,.024,.008)*step(band, 12.5), glow*mine*(.62+.38*hot)*(1.-clear));
  return c;
}
// slope of the water at a place, in metres
vec2 slope(vec2 w, float dist, out float ruffle){
  ruffle = smoothstep(.34, .72, soft(w*vec2(.011,.0055) + vec2(t*.0016, t*.0007)));
  float near = smoothstep(90., 14., dist);
  vec2 a = texture(RIP, w/vec2(96.,61.) + vec2(.0021,-.0042)*t, .6).rg - .5, b = texture(RIP, w.yx/vec2(23.,37.) + vec2(-.0085,.0052)*t, 1.3).gr - .5, c = texture(RIP, w/vec2(11.,7.5) + vec2(.013,-.021)*t, 1.5).rg - .5;         // ripples too small to see at that distance become softness, not sparkle
  vec2 big = texture(RIP, w/vec2(310.,170.) + vec2(-.0009,-.0016)*t).rg - .5;                       // the long slow swell under the ripples
  vec2 s = big*.020 + a*.020 + b*.017*mix(.3,1.2,ruffle)*smoothstep(150., 40., dist) + c*.019*mix(.1,1.,ruffle)*near;
  for (int i = 0; i < 5; i++) { vec4 r = rings[i]; if (r.w <= 0.) continue;
    vec2 d = w - r.xy; float l = length(d) + 1e-3, f = l - r.z*.95, e = exp(-f*f*1.6) * smoothstep(0., .5, r.z) * exp(-r.z*.42) / (1.+l*.16);
    s += d/l * sin(f*5.2) * e * r.w; }
  return s;
}
vec3 water(vec2 p, float edge){
  float dist = geoH.y / max(p.y-geoH.x, .004); vec2 w = vec2((p.x-.5)*geoF.x*dist, dist);
  float ruffle; float open_ = smoothstep(.03, .19, p.y-geoH.x); vec2 s = slope(w, dist, ruffle) * (.25+.75*life) * mix(.55, 1., open_);
  float graze = 3.25/dist;
  vec2 off = vec2(2.*s.x*graze/geoF.x*.9, 2.*s.y/geoF.y) ;
  float spread = (.0050 + .0085*open_ + (.0040+.0075*open_)*ruffle) / geoF.y * .675 * (.3+.7*life);
  int N = level > 1 ? 7 : 3; float half_ = float(N-1)*.5; vec3 sum = vec3(0.), top = vec3(0.); float ws = 0.;
  for (int i = 0; i < N; i++) {
    float j = float(i)-half_, wt = exp(-j*j*(level > 1 ? .20 : .35)); vec2 q = p + off + vec2(0., spread*(j + .35*abs(j)));
    if (textureLod(K, clamp(q, .001, .999), 0.).r < .6) q = vec2(p.x + off.x*.2, p.y + abs(off.y)*.5 + abs(j)*spread*.5);        // never mirror the shore into the sea
    vec3 c; float d = textureLod(Z, min(q, vec2(.999)), 0.).g;
    vec2 up = vec2(q.x, 2.*geoH.x - q.y + 2.*3.25*(d*d/8.)/geoF.y);              // the thing itself, for its live light
    if (q.y > .992) { up.y = 2.*geoH.x - q.y + 2.*3.25*(.0664/8.)/geoF.y; c = plate(up, lod+.5); } else c = plate(q, lod+.6);
    c = hotel(c, up, -1.); float hi = dot(c, vec3(.2126,.7152,.0722)); hi *= hi; float pure = q.y > .992 ? 1. : smoothstep(.93, 1., textureLod(K, q, lod+3.).r); c *= 1. + 6.*hi*hi*pure; if (pure < .5) { wt *= .05 + pure*.9; c = min(c, vec3(.05 + pure)); } sum += c*wt;     // a lamp is far brighter than the picture can hold: give it that back before the water spreads it
    top = max(top, c*wt); ws += wt; }
  vec3 c = mix(sum/ws, top, .12);                                               // small bright lamps keep their strength when the water stretches them
  float ct = clamp(graze + s.y*1.15, 0., 1.), F = .02 + .98*pow(1.-ct, 5.);
  vec3 body = mix(vec3(.0022,.0066,.0105), vec3(.0006,.0018,.0032), mood);
  c *= mix(.74, 1.06, smoothstep(.0, .16, p.y-geoH.x));                          // the lobby is seen in the water a little dimmer than it is
  return mix(c, c*F + body*(1.-F), edge);
}
// wind: crowns lean and their fronds flutter. Only the plate moves; the sky behind is put back from its own layer
vec2 wind(vec2 p){ vec2 d = vec2(0.);
  for (int i = 0; i < 6; i++) { vec4 a = palms[i]; vec2 r = (p-a.xy)*vec2(aspect,1.); float l = length(r)/a.z; if (l > 1.5) continue;
    float w = smoothstep(1.5, .55, l), g = .6+.4*sin(t*.21+a.w); 
    d += w*g*a.z*vec2(.030*sin(t*.63+a.w)+.015*sin(t*1.13+a.w*2.), 0.);
    d += w*g*a.z*.026*min(l,1.)*vec2(-r.y, r.x)/(l*a.z+1e-4)*sin(t*1.9 + a.w + l*3. + atan(r.y, r.x)*2.); }
  return d*vec2(1./aspect,1.)*life; }
vec4 leaves(vec2 p){
  vec2 q = (p-.5)/1.2+.5, a; float turn;
  if (p.y < .6) { a = vec2(1.02,-.08); turn = .010*sin(t*.47)+.004*sin(t*1.21+1.); } else { a = vec2(1.06,1.06); turn = .009*sin(t*.41+2.)+.004*sin(t*1.07); }
  vec2 r = (q-a)*vec2(aspect,1.); float l = length(r); turn = (turn*(.3+l*1.5) + .0016*sin(t*2.3+l*24.)*l)*life; r = r + turn*vec2(-r.y, r.x);
  q = a + r*vec2(1./aspect,1.) - mouse*vec2(.011,.007);
  if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return vec4(0.);
  return mix(mood < .999 ? textureLod(LEAFD, q, 0.) : vec4(0.), mood > .001 ? textureLod(LEAFN, q, 0.) : vec4(0.), mood); }

void main(){
  vec2 uv = vec2(v.x, 1.-v.y), at = frame.xy + (uv-.5)*frame.zw, p = at;
  vec2 f = focus;
  for (int i = 0; i < 3; i++) { float d = textureLod(Z, clamp(p,.001,.999), 0.).r, D = d*d - .068;             // D: nearer than the tower is above zero
    p = f + (at-f)/(1.+push*(1.+.34*clamp(D,-.05,1.))) - mouse*vec2(.0050,.0030)*(D < 0. ? D*4. : D); }
  p = clamp(p, .0005, .9995);
  vec2 ps = level > 0 ? p - wind(p) : p;
  vec3 k = textureLod(K, ps, 0.).rgb;
  vec3 c;
  if (k.r > .02) c = water(ps, smoothstep(.02,.9,k.r));
  else c = hotel(plate(ps, lod), ps, k.g);
  if (p.x < .34 && k.b > .05) c *= 1. + life*k.b*.05*(sin(t*1.7+p.y*40.)*.4+sin(t*.53+p.y*90.)*.6);              // the lamps on the walk are never quite still

  if (k.g > .004) {
    float a1 = fract(t/110.+.5), a2 = fract(t/110.); vec2 dr = vec2(.078,.009);                                   // clouds move on without end: two passes hand over to each other
    vec3 s = mix(sky(p+(a2-.5)*dr), sky(p+(a1-.5)*dr), 1.-abs(a1*2.-1.)); vec3 base = sky(ps);
    c = mix(c, c + s - base, k.g*mix(1.,1.,life));
    if (mood > .3) {                                                                                             // stars, only in the clear dark parts
      float open2 = smoothstep(.052,.012,lum(s))*smoothstep(.3,.95,mood)*smoothstep(geoH.x-.24, geoH.x-.52, p.y)*k.g*life;
      for (int i = 0; i < 2; i++) { vec2 g = p*vec2(aspect,1.)*(i == 0 ? 210. : 62.) + float(i)*17.3, ce = floor(g); float h = hash(ce); if (h < (i == 0 ? .74 : .90)) continue;     // many faint ones, a few bright
        vec2 st = ce+.15+.7*vec2(hash(ce+3.), hash(ce+9.)); float r = length(g-st)/(i == 0 ? 210. : 62.)*pix.y, m = hash(ce+21.); m = i == 0 ? .05+.30*m*m*m : .16+1.3*m*m*m*m;
        c += mix(vec3(.72,.84,1.), vec3(1.,.90,.76), hash(ce+31.))*exp(-r*r*(i == 0 ? 1.5 : .95))*m*open2*(.8+.2*sin(t*(.5+h)+h*90.)); } }
    if (mood < .9 && quay.x > 0.) { vec2 r = p-vec2(.07,.59); float an = atan(-r.y, r.x*aspect), ray = soft(vec2(an*.42, t*.0012))*soft(vec2(an*1.1+.4, .5-t*.0017));
      c += vec3(.20,.17,.15)*ray*ray*smoothstep(.62,.08,length(r))*(1.-mood)*k.g*life*.55; }                       // the last of the sun, from behind the hills on the left
  }

  // mist lying on the far water, warmed where the ground floor shines through it
  float far = smoothstep(.46,.30,textureLod(Z, p, 0.).r); if (level > 0 && far > 0.) {
    float y = p.y-geoH.x, bank = exp(-pow((y-.026)/.026, 2.)); vec2 q = vec2(p.x*1.25, y*6.5);
    float m = soft(q*.34+vec2(t*.0024,0.))*.6 + soft(q*.93+vec2(-t*.0041,t*.0008))*.4; m = smoothstep(.40,.74,m)*bank*far*life;
    float warm = exp(-pow((p.x-shaft.x)/.17, 2.));
    c = mix(c, mix(vec3(.052,.070,.105), vec3(.0075,.011,.020), mood) + vec3(.20,.105,.045)*warm, m*.20);
    if (level > 1 && y > .03 && y < .17) {                                                                        // shafts: light falling between the columns, seen in that mist
      float g = 0.; vec2 d = (shaft-p)*vec2(.55,1.); for (int i = 1; i < 7; i++) g += textureLod(K, p + d*float(i)/6., 3.).b;
      c += vec3(.95,.52,.22)*pow(g/6.,1.5)*smoothstep(.17,.04,y)*(.45+.55*soft(vec2(p.x*1.6-t*.003, y*2.)))*.055*life; }
  }
  if (push < 1.2) { vec4 l = leaves(at*1. + (at-f)*push*-.35 ); c = mix(c, l.rgb, l.a*smoothstep(1.1,.35,push)); }

  c *= 1. - .16*pow(length((uv-.5)*vec2(1.,.9))*1.35, 3.);
  if (wipe < 1.1) {                                                                                               // the drawing
    float e = 1.-uv.y, bp = smoothstep(wipe-.04, wipe+.04, e); vec2 g = abs(fract((uv-.5)*pix/48.)-.5);
    vec3 paper = vec3(.0052,.0085,.0145) + .0042*step(.489, max(g.x,g.y)), ink = paper + pow(textureLod(LINE, p, 0.).r, 1.4)*vec3(.50,.58,.66);
    c = mix(c, ink, bp) + vec3(.55,.62,.7)*exp(-pow((e-wipe)*150., 2.))*.35*step(-.04, wipe)*step(wipe, 1.04); }
  c *= 1.-fade;
  c = encode(c); float n = hash(gl_FragCoord.xy + fract(t)*61.) + hash(gl_FragCoord.xy + 17. + fract(t)*37.) - 1.;
  o = vec4(c + n*(.0085 + .006*(1.-lum(c))), 1.);
}`;

/* a few insects and motes in the lamplight */
const MOTE_V = `#version 300 es
uniform vec4 frame; uniform vec2 focus, spots[8]; uniform float push, t, dpr; out float a;
float h(float n){ return fract(sin(n*91.17)*4758.5); }
void main(){ float i = float(gl_VertexID), r = h(i), q = h(i+40.), s = t*(.05+.06*r); vec2 c = spots[gl_VertexID % 8];
  vec2 p = c + vec2(sin(s*2.1+i)*.022 + sin(s*5.3+i*2.)*.007, -.012 + cos(s*1.7+i*3.)*.026 + sin(s*6.1+i)*.005)*(.5+q);
  p = focus + (p-focus)*(1.+push); vec2 u = (p-frame.xy)/frame.zw; gl_Position = vec4(u.x*2., -u.y*2., 0., 1.); gl_PointSize = (1.6+2.*q)*dpr;
  a = pow(.5+.5*sin(t*(.35+r*.5)+i*5.), 3.); }`;
const MOTE_F = `#version 300 es
precision mediump float; in float a; out vec4 o; uniform float amt; void main(){ float d = length(gl_PointCoord-.5)*2.; o = vec4(vec3(1.,.78,.5)*a*amt*pow(max(0.,1.-d),1.5), 0.); }`;

/* a few birds going home, far off: seen for half a minute, then the sky is empty again */
const BIRD_V = `#version 300 es
uniform vec4 frame; uniform vec2 focus; uniform float push, t, dpr, aspect; out float flap, a;
float h(float n){ return fract(sin(n*91.17)*4758.5); }
void main(){ float i = float(gl_VertexID), T = 58., n = floor(t/T), k = fract(t/T)*1.9; float r = h(i+1.), q = h(i+40.);
  vec2 v = vec2(-.012*i + .006*r, (mod(i, 2.) < .5 ? 1. : -1.)*.0052*i + .006*q);                                       // a loose line astern of the first
  vec2 p = vec2(-.08 + k*1.2 + v.x + .004*sin(t*.3+i), .40 - .20*k + .05*h(n) + v.y + .004*sin(t*.41+i*2.));
  p = focus + (p-focus)*(1.+push); vec2 u = (p-frame.xy)/frame.zw; gl_Position = vec4(u.x*2., -u.y*2., 0., 1.); gl_PointSize = (7.+3.*q)*dpr;
  float beat = t*(7.+1.5*r) + i*1.7, glide = smoothstep(.1,.6,sin(t*.5+i*1.3)); flap = mix(sin(beat), .25, glide); a = step(k, 1.)*smoothstep(0.,.08,k)*smoothstep(1.,.9,k); }`;
const BIRD_F = `#version 300 es
precision mediump float; in float flap, a; out vec4 o; uniform float amt; void main(){ vec2 q = gl_PointCoord*2.-1.; float x = abs(q.x), y = -q.y - flap*(x*1.1-x*x*.75)*.75 + .10*flap;
  float w = mix(.17, .03, x), s = smoothstep(w+.10, w, abs(y))*smoothstep(1., .85, x); s = max(s, smoothstep(.26,.14,length(vec2(q.x*1.6, q.y+.10*flap)))); o = vec4(vec3(.020,.026,.042)*s*a*amt, s*a*amt*.86); }`;

/* ---------- close views and rooms: two pictures, a dissolve, a depth push, lamps that breathe ---------- */
const ROOM = HEAD + `
uniform sampler2D A, Ad, B, Bd; uniform vec4 frameA, frameB; uniform vec2 focusA, focusB, mouse, pix;
uniform float mixT, pushA, pushB, depthA, depthB, pivA, pivB, liveA, liveB, nightA, nightB, fade, t;
vec3 look(sampler2D im, sampler2D dep, vec4 fr, vec2 f, float push, float dep_, float piv, float live, float night, vec2 uv){
  vec2 at = fr.xy + (uv-.5)*fr.zw, p = at;
  for (int i = 0; i < 2; i++) { float D = (textureLod(dep, p, 0.).r - piv)*dep_; p = f + (at-f)/(1.+push*(1.+.13*D)) - mouse*vec2(.013,.008)*D; p = clamp(p, .001, .999); }
  vec3 c = texture(im, p).rgb;
  float l = lum(c), warm = smoothstep(.0,.10, c.r-c.b*1.12), lamp = smoothstep(.22,.75,l)*warm;
  c *= 1. + live*lamp*(.045*sin(t*.7+floor(p.x*4.)*2.1)+.03*sin(t*1.63+floor(p.x*3.)));                        // lamplight, breathing
  c *= 1. + live*(1.-warm)*.05*sin(t*.19+p.x*3.+p.y);                                                           // cloud shadow over the evening outside
  c *= mix(vec3(1.), mix(vec3(.17,.20,.30), vec3(.86), warm), night);
  return c; }
void main(){ vec2 uv = vec2(v.x, 1.-v.y); vec3 c = vec3(0.);
  if (mixT < .999) c = look(A, Ad, frameA, focusA, pushA, depthA, pivA, liveA, nightA, uv);
  if (mixT > .001) c = mix(c, look(B, Bd, frameB, focusB, pushB, depthB, pivB, liveB, nightB, uv), mixT);
  c *= (1. - .22*pow(length(uv-.5)*1.3, 3.))*(1.-fade);
  c = encode(c); float n = hash(gl_FragCoord.xy + fract(t)*61.) + hash(gl_FragCoord.xy + 17. + fract(t)*37.) - 1.;
  o = vec4(c + n*(.008 + .006*(1.-lum(c))), 1.); }`;

function program(gl, vs, fs) {
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram(), a = make(gl.VERTEX_SHADER, vs), b = make(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(pr, a); gl.attachShader(pr, b); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('shader: ' + (gl.getShaderInfoLog(a) || '') + (gl.getShaderInfoLog(b) || '') + gl.getProgramInfoLog(pr));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(pr, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(pr, name); }
  return { pr, u };
}
const picture = (file, tries = 1) => new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; if (self.origin === 'null') im.crossOrigin = 'anonymous'; im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => ok(im)); im.onerror = () => tries ? picture(file, tries - 1).then(ok, no) : no(new Error('picture ' + file)); im.src = 'img/' + file; });

/* everything one drawing surface needs */
function surface(canvas, opts) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', ...opts }); if (!gl) throw new Error('no webgl2');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  // kind: colour (light, filtered as light), data (numbers), exact (numbers never blended), tile (repeating)
  const tex = (src, kind = 'colour', mip) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t);
    const inner = kind === 'colour' ? gl.SRGB8_ALPHA8 : gl.RGBA8;
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, inner, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, inner, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([110, 110, 110, 255]));
    const f = kind === 'exact' ? gl.NEAREST : gl.LINEAR, w = kind === 'tile' ? gl.REPEAT : gl.CLAMP_TO_EDGE; mip = mip || kind === 'tile';
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, kind === 'tile' ? 8 : 2); }
    return t; };
  const bind = (u, list) => list.forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name], i); });
  const set = (u, o) => { for (const k in o) { const x = o[k], l = u[k]; if (l == null) continue; typeof x === 'boolean' ? gl.uniform1i(l, +x) : typeof x === 'number' ? gl.uniform1f(l, x) : gl['uniform' + x.length + 'f'](l, ...x); } };
  let room;                                                            // compiled when first needed
  const drawRoom = (a, b, o) => { room ||= program(gl, VERT, ROOM); gl.useProgram(room.pr); gl.disable(gl.BLEND);
    bind(room.u, [['A', a.t], ['Ad', a.d], ['B', b.t], ['Bd', b.d]]); set(room.u, { t: now(), nightA: 0, nightB: 0, fade: 0, mixT: 0, pushA: 0, pushB: 0, focusA: [.5, .5], focusB: [.5, .5], mouse: [0, 0],
      depthA: a.useD, depthB: b.useD, pivA: a.piv ?? .4, pivB: b.piv ?? .4, liveA: a.live ?? 0, liveB: b.live ?? 0, ...o }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  return { gl, tex, bind, set, drawRoom, warm: () => { room ||= program(gl, VERT, ROOM); } };
}
/* which part of a picture fills a box of this shape: [centre x, centre y, width, height] of the picture */
const cover = (box, pic, fx = .5, fy = .5, zoom = 1) => { let w = 1, h = 1; box > pic ? h = pic / box : w = box / pic; w /= zoom; h /= zoom;
  return [Math.min(1 - w / 2, Math.max(w / 2, fx)), Math.min(1 - h / 2, Math.max(h / 2, fy)), w, h]; };

function tower(S) {
  const { gl, tex, bind, set } = S, main = program(gl, VERT, TOWER), motes = program(gl, MOTE_V, MOTE_F), birds = program(gl, BIRD_V, BIRD_F), sets = {}; let rip;
  gl.useProgram(main.pr);
  const rings = Array.from({ length: 5 }, () => [0, 0, 0, 0]); let turn = 0;
  const none = tex(null, 'data');
  async function load(name) {                                          // the dusk plate and its maps first; night, sky and leaves follow
    if (sets[name]) return sets[name].first;
    const s = SETS[name], T = {}, L = sets[name] = { s, T, night: false }, get = (part, kind, mip) => picture(s.file + '_' + part).then(im => { T[part.split('.')[0]] = tex(im, kind, mip); });
    L.first = Promise.all([get('dusk.webp', 'colour', true), get('k.webp', 'data', true), get('z.png', 'data'), get('id.png', 'exact'), get('dusk_sky.webp'), get('dusk_leaves.webp'), rip ||= picture('ripple.webp').then(im => { rip = tex(im, 'tile'); })]);
    L.first.catch(() => { delete sets[name]; });
    L.dark = () => L.dark_ ||= Promise.all([get('night.webp', 'colour', true), get('night_sky.webp'), get('night_leaves.webp')]).then(() => { L.night = true; }).catch(() => { L.dark_ = null; });
    L.line = () => L.line_ ||= get('l.webp', 'data').catch(() => { L.line_ = null; });
    return L.first;
  }
  const ready = name => sets[name] && sets[name].T.dusk && sets[name].T.k && sets[name].T.z && sets[name].T.id && sets[name].T.dusk_sky && sets[name].T.dusk_leaves;
  function draw(name, o, w, h) {
    const L = sets[name], { s, T } = L;
    const time = now(), mood = L.night ? o.mood : 0;
    gl.disable(gl.BLEND); gl.useProgram(main.pr);
    bind(main.u, [['DUSK', T.dusk], ['NIGHT', T.night || none], ['SKYD', T.dusk_sky], ['SKYN', T.night_sky || none], ['LEAFD', T.dusk_leaves], ['LEAFN', T.night_leaves || none], ['K', T.k], ['Z', T.z], ['ID', T.id], ['RIP', rip], ['LINE', T.l || none]]);
    const live = rings.flatMap(r => [r[0], r[1], time - r[2], r[3] && time - r[2] < 11 ? r[3] * (1 - (time - r[2]) / 11) : 0]);
    set(main.u, { frame: o.frame, focus: o.focus, mouse: o.mouse, geoH: [s.horizon, s.reach], geoF: [s.wide, s.high], shaft: s.shaft, quay: s.quay, pix: [w / o.frame[2], h / o.frame[3]], push: o.push, mood, sel: o.sel, glow: o.glow, hot: o.hot, wipe: T.l ? o.wipe : 1.2, life: o.life,
      t: time, lod: Math.max(0, Math.log2(s.px * o.frame[2] / w / (1 + o.push)) - .35), aspect: s.aspect, fade: o.fade || 0 });
    gl.uniform1i(main.u.level, o.level); gl.uniform4fv(main.u.palms, s.palms); gl.uniform4fv(main.u.rings, live); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const amt = o.life * (1 - Math.min(1, o.push * 2)) * (o.wipe >= 1.1 || !T.l ? 1 : 0);
    if (o.level > 0 && amt > .01) { gl.useProgram(motes.pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); set(motes.u, { frame: o.frame, focus: o.focus, push: o.push, t: time, dpr: o.dpr, amt: amt * .5 }); gl.uniform2fv(motes.u.spots, s.glow); gl.drawArrays(gl.POINTS, 0, o.level > 1 ? 40 : 16); gl.disable(gl.BLEND); }
    if (o.level > 0 && amt > .01 && mood < .95 && s.aspect > 1) { gl.useProgram(birds.pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); set(birds.u, { frame: o.frame, focus: o.focus, push: o.push, t: time, dpr: o.dpr, aspect: s.aspect, amt: amt * (1 - mood) }); gl.drawArrays(gl.POINTS, 0, 9); gl.disable(gl.BLEND); }
  }
  // a ring on the water at a point of the picture; says no if that point is not water
  const ring = (name, x, y, amp = .05, ago = 0) => { const s = SETS[name]; if (y < s.horizon + .055 || y > .99 || x < s.quay[0] + (y - .715) * s.quay[1] + .02) return false; const d = s.reach / (y - s.horizon); rings[turn++ % 5] = [(x - .5) * s.wide * d, d, now() - ago, amp]; return true; };
  return { load, ready, draw, ring, sets, none };
}

/* ---------- room pictures further down the page ---------- */
/* One small WebGL surface paints whichever pictures are on screen and copies them into place, so the page never holds more than two. */
function living(list, { phone }) {
  let S, cv; const items = [], still = FREEZE !== null; let on = 0, raf = 0, last = 0, slow = 0, count = 0;
  try { cv = document.createElement('canvas'); S = surface(cv); } catch (e) { return null; }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); items.forEach(i => i.box.remove()); list.length = items.length = 0; });
  const add = ({ img, key, fx = .5, fy = .5, zoom = 1.05 }) => { const box = document.createElement('canvas'); box.className = 'live'; box.setAttribute('aria-hidden', 'true'); img.after(box); const it = { img, box, key, fx, fy, zoom, seen: false, m: [0, 0], to: [0, 0], ctx: box.getContext('2d', { alpha: false }) }; items.push(it);
    const area = img.parentElement; area.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = area.getBoundingClientRect(); it.to = [(e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1]; }); area.addEventListener('pointerleave', () => { it.to = [0, 0]; });
    io.observe(box); };
  const fetch_ = async it => { if (it.asked) return; it.asked = true; try { const [t, d] = await Promise.all([picture(it.key + '.jpg'), picture(it.key + '_d.jpg')]); it.pic = { t: S.tex(t, 'colour', true), d: S.tex(d, 'data'), useD: 1, live: 1 }; go(); } catch (e) {} };
  const io = new IntersectionObserver(es => { es.forEach(e => { const it = items.find(i => i.box === e.target); if (!it) return; it.seen = e.isIntersecting; if (it.seen) fetch_(it); }); go(); }, { rootMargin: '10% 0px' });
  const go = () => { on = items.some(i => i.seen && i.pic) && !document.hidden; if (on && !raf) raf = requestAnimationFrame(step); };
  document.addEventListener('visibilitychange', go);
  function step(ms) { raf = 0; if (!on) return; raf = requestAnimationFrame(step); if (ms - last < 30) return;                    // thirty pictures a second is plenty for light this slow
    const t0 = performance.now(), dt = Math.min(.1, (ms - last) / 1000); last = ms; const t = now(), max = phone ? 640 : 1280, scale = slow > 1 ? .6 : 1;
    const show = items.filter(i => i.seen && i.pic).slice(0, phone ? 2 : 4); if (!show.length) { cancelAnimationFrame(raf); raf = 0; return; }
    for (const it of show) { const cw = it.box.clientWidth, ch = it.box.clientHeight; if (!cw) continue; const k = Math.min(Math.min(devicePixelRatio || 1, 1.5), max / Math.max(cw, ch)) * scale, w = Math.round(cw * k), h = Math.round(ch * k);
      if (it.box.width !== w || it.box.height !== h) { it.box.width = w; it.box.height = h; } if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
      const r = it.box.getBoundingClientRect(), pass = (r.top + r.height / 2) / innerHeight - .5;                                     // the room turns a little as it goes by
      for (const a of [0, 1]) it.m[a] += (it.to[a] - it.m[a]) * Math.min(1, dt * 3);
      const mouse = [it.m[0] * .8 + Math.sin(t * .17) * .55, it.m[1] * .6 + pass * 1.3];
      S.gl.viewport(0, cv.height - h, w, h);
      S.drawRoom(it.pic, it.pic, { frameA: cover(w / h, 16 / 9, it.fx, it.fy, it.zoom), frameB: [.5, .5, 1, 1], mouse, pushA: .02 + .02 * Math.sin(t * .11), pix: [w, h] });
      it.ctx.drawImage(cv, 0, 0, w, h, 0, 0, w, h); if (!it.ready) { it.ready = true; it.box.classList.add('on'); } }
    if (++count > 6) { const cost = performance.now() - t0; it_cost = it_cost * .9 + cost * .1; if (count % 40 === 0 && it_cost > 14) { slow++; it_cost = 0; if (slow > 2) { on = 0; io.disconnect(); cancelAnimationFrame(raf); raf = 0; } } }
    if (still) { cancelAnimationFrame(raf); raf = 0; } }
  let it_cost = 0; list.forEach(add); if (still) addEventListener('scroll', go, { passive: true });
  return { items, get slow() { return slow; } };
}
window.CINE = { SETS, surface, tower, living, cover, picture, now, FREEZE, Q };
}
