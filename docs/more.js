// Everything below the stage: rooms, the day, the menu, the spa, the gallery, offers, questions and the reservation.
{
const $ = s => document.querySelector(s), H = window.HOTEL, calm = H.calm;
let cur = 'PHP';
const USD = 58;                                  // sample rate: pesos to one US dollar
const conv = n => cur === 'PHP' ? Math.round(n) : Math.round(n / USD);                       // a peso amount in the chosen currency, whole units
const fmt = v => cur === 'PHP' ? '₱' + v.toLocaleString('en-PH') : '$' + v.toLocaleString('en-US');
const money = n => fmt(conv(n));
H.money = n => money(n);

/* ---------- rooms ---------- */
const stay = H.PLACES.slice(0, 3);
const CROP = [.66, .24, .62];                    // which part of each room the tall card shows: the bed, the sea, the two beds
function rooms() {
  if (!$('#roomCards').children.length) $('#roomCards').innerHTML = stay.map((p, i) => `<button class="rc" data-go="${i}"><span class="pic"><img src="img/${p.views[0][0]}.jpg" alt="${H.VIEWS[p.views[0][0]][0]}" loading="lazy" style="object-position:${CROP[i] * 100}% 50%"><span class="cap"><h3>${p.label}</h3><p>${p.where}. ${p.facts[0][1]}, ${p.facts[1][1] === 'King' ? 'king bed' : 'two single beds'}, sleeps ${p.facts[2][1]}.</p></span></span><span class="from"><b><span data-php="${p.rate}">${money(p.rate)}</span> a night</b><span>Step inside</span></span></button>`).join('');
  document.querySelectorAll('[data-php]').forEach(e => e.textContent = money(+e.dataset.php));
}
let asked = 0;                                   // each request to see a room has a number, so only the one pressed last counts
function fly(i) {                                // back up to the tower, then fly into that room's floor
  if (H.state.touring) H.tour();                                                                      // choosing a room yourself ends the tour
  const me = ++asked, start = async () => { if (me !== asked) return;
    if (H.state.busy) { setTimeout(start, 200); return; }                                            // a flight is under way: let it land first
    if (H.state.inside) { await H.back(); if (me !== asked || H.state.busy || H.state.inside) return; }
    H.setLevel([12, 8, 3][i]); H.enter(); };
  scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  const t0 = performance.now(), arrive = () => { if (me !== asked) return; if (scrollY > 4 && performance.now() - t0 < 2600) return void setTimeout(arrive, 60); if (scrollY > 4) scrollTo({ top: 0, behavior: 'instant' }); H.film(0); start(); };      // wait for the page to be back at the tower
  setTimeout(arrive, calm || H.state.inside ? 0 : 120);
}
$('#roomCards').onclick = e => { const c = e.target.closest('[data-go]'); if (c) fly(+c.dataset.go); };
document.querySelectorAll('.seg').forEach(seg => seg.onclick = e => { const b = e.target.closest('[data-cur]'); if (!b) return; cur = b.dataset.cur;
  document.querySelectorAll('[data-cur]').forEach(x => x.setAttribute('aria-pressed', x.dataset.cur === cur)); rooms(); offers(); spa(); bill(); list(); });

/* ---------- one day ---------- */
$('#dayRail').innerHTML = [
  ['6:30 am', 'suite_day', 'Wake to the sea', 'Open the curtains. The water is already silver.'],
  ['8:00 am', 'sea_day', 'Breakfast with the doors open', 'In the Dining Room, or on your balcony in a robe.'],
  ['11:00 am', 'bath_day', 'An hour in the spa', 'Hilot massage with warm coconut oil, then a long soak.'],
  ['5:45 pm', 'ext', 'The tower lights up', 'Come up to the sky pool on level twelve to watch it happen.'],
  ['7:30 pm', 'table', 'Dinner by candlelight', 'Five courses that follow the coast, and a table that is yours all evening.'],
  ['9:30 pm', 'pool', 'One last swim', 'The fires are lit and the water is still warm.'],
].map(d => `<article><img src="img/${d[1]}.jpg" alt="" loading="lazy"${d[1] === 'bath_day' ? ' style="object-position:44% 50%"' : d[1] === 'ext' ? ' style="object-position:64% 50%"' : ''}><time>${d[0]}</time><div><h3>${d[2]}</h3><p>${d[3]}</p></div></article>`).join('');
// the two round buttons beside the heading move the rail one picture at a time
{ const rail = $('#dayRail'), prev = $('#dayPrev'), next = $('#dayNext'); let going = null, aim = 0;
  const ends = () => { const max = rail.scrollWidth - rail.clientWidth; prev.setAttribute('aria-disabled', rail.scrollLeft < 8); next.setAttribute('aria-disabled', rail.scrollLeft > max - 8); };
  const move = dir => { const a = rail.children[0], b = rail.children[1], step = b.offsetLeft - a.offsetLeft, max = rail.scrollWidth - rail.clientWidth;
    const from = going && going.isActive() ? aim : rail.scrollLeft, to = aim = Math.max(0, Math.min(max, (Math.round(from / step) + dir) * step)), G = window.gsap;      // presses in a row add up
    if (G && !calm) { going?.kill(); rail.style.scrollSnapType = 'none';      // the snap would pull against the glide, so it rests until the rail arrives
      going = G.to(rail, { scrollLeft: to, duration: .5, ease: 'power3.out', onComplete: () => { rail.style.scrollSnapType = ''; ends(); } }); }
    else rail.scrollBy({ left: to - rail.scrollLeft, behavior: calm ? 'auto' : 'smooth' }); };
  prev.onclick = () => move(-1); next.onclick = () => move(1);
  rail.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends(); }

/* ---------- menu, spa, around ---------- */
$('#courses').innerHTML = [
  ['Kinilaw of the morning catch', 'Tuba vinegar, green mango, coconut cream'],
  ['Native chicken binakol', 'Young coconut, lemongrass, served in bamboo'],
  ['Charcoal prawns', 'Burnt calamansi butter, sea grapes'],
  ['Slow beef in muscovado', 'Laua-an muscovado, pickled papaya, heirloom rice'],
  ['Butong-butong and coffee', 'Pulled muscovado candy, carabao milk ice cream'],
].map(c => `<li><div><b>${c[0]}</b><span>${c[1]}</span></div></li>`).join('');
const spa = () => $('#spaList').innerHTML = [
  ['Hilot massage', 'Warm coconut oil and banana leaf', 60, 2400], ['Sea salt scrub', 'Salt, calamansi and coconut milk', 45, 1900],
  ['Warm stone ritual', 'River stones along the back and legs', 75, 3200], ['Bath for two', 'A private soak with flowers and tea', 40, 2800],
].map(t => `<li><b>${t[0]}<small>${t[1]}</small></b><span>${t[2]} minutes, ${money(t[3])}</span></li>`).join('');
$('#aroundList').innerHTML = [
  ['Kawa hot baths, Tibiao', 'Soak in a giant iron pot over a wood fire, beside the river.', 'Half a day'],
  ['Mararison Island, Culasi', 'A sandbar, green hills and clear water a short boat ride out.', 'A full day'],
  ['Patadyong weavers, Bugasong', 'Watch the checked cloth of Antique made on wooden looms.', 'A morning'],
  ['Malumpati Cold Spring, Pandan', 'A blue river in the forest, cold even at noon.', 'A full day'],
  ['Muscovado mills, Laua-an', 'See sugarcane boiled down, and taste it warm.', 'An afternoon'],
].map(a => `<li><b>${a[0]}<small>${a[1]}</small></b><span>${a[2]}</span></li>`).join('');

/* ---------- gallery with a viewer ---------- */
const pics = [['ext', 'The tower at dusk'], ['suite', 'Horizon suite, evening'], ['suite_day', 'Horizon suite, morning'], ['bath', 'The bath'], ['plan', 'The suite from above'], ['dining', 'The Dining Room'],
  ['table', 'Your table'], ['hall', 'The Hall'], ['sea', 'Sea view room'], ['pool', 'The pool at night'], ['garden', 'Twin room'], ['detail', 'Bedside']];
$('#galleryGrid').innerHTML = pics.map((p, i) => `<button data-i="${i}" aria-label="Open picture: ${p[1]}"><img src="img/${p[0]}.jpg" alt="${p[1]}" loading="lazy"></button>`).join('');
const light = $('#light'); let at = 0;
const show = i => { at = (i + pics.length) % pics.length; $('#lImg').src = `img/${pics[at][0]}.jpg`; $('#lImg').alt = pics[at][1]; $('#lCap').textContent = pics[at][1]; };
$('#galleryGrid').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { show(+b.dataset.i); light.showModal(); } };
$('#lPrev').onclick = () => show(at - 1); $('#lNext').onclick = () => show(at + 1); $('#lClose').onclick = () => light.close();
light.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
light.addEventListener('click', e => { if (e.target === light) light.close(); });

/* ---------- offers and questions ---------- */
// each offer: name, line, what is in it, price, room, nights, guests, rooms
const OFFERS = [
  ['Three nights by the sea', 'A slow long weekend in a Sea view room.', ['Breakfast every morning', 'One dinner for two', 'A hilot massage each'], 31500, 1, 3, 2, 1],
  ['The honeymoon', 'Four nights at the top of the tower.', ['Horizon suite with a bath for two', 'The tasting menu on your first night', 'A private boat to Mararison'], 68000, 0, 4, 2, 1],
  ['Friends in Antique', 'Two nights, two rooms, four friends.', ['Two Twin rooms side by side', 'A day at the kawa baths in Tibiao', 'Late check out at 3:00 pm'], 33000, 2, 2, 4, 2],
];
let offer = null;                                // the offer being reserved, until the guest changes the room or the leaving date by hand
const offers = () => $('#offerRow').innerHTML = OFFERS.map((o, i) => `<article class="reveal in"><h3>${o[0]}</h3><p>${o[1]}</p><ul>${o[2].map(x => `<li>${x}</li>`).join('')}</ul><p class="price">${money(o[3])}</p><a class="ghost" href="#reserve" data-offer="${i}">Reserve this stay</a></article>`).join('');
$('#offerRow').onclick = e => { const a = e.target.closest('[data-offer]'); if (!a) return;
  offer = OFFERS[+a.dataset.offer]; f('what').selectedIndex = offer[4]; f('guests').value = offer[6]; f('rooms').value = offer[7]; stretch(); bill(); };
$('#faqList').innerHTML = [
  ['When can we check in and out?', 'Check in is from 2:00 pm and check out is at 12:00 noon. If your room is ready earlier it is yours, and we will hold your bags either way.'],
  ['How do we get here?', 'Most guests fly to Iloilo and drive the coast road. We can send a car to meet you at the airport. Add it when you reserve.'],
  ['Are children welcome?', "Yes. Children under six stay free in their parents' room, and the Dining Room has a menu for them."],
  ['Can we bring a pet?', 'We are sorry, pets cannot stay at the hotel.'],
  ['Is breakfast included?', 'Breakfast for two is included with every room, served from 6:00 to 10:00 am.'],
  ['Can we hold a wedding here?', 'Yes. The Hall seats 120 at round tables, and one planner looks after you from the first call.'],
].map(q => `<details><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join('');

/* ---------- the reservation ---------- */
const f = id => $('#f-' + id);
f('what').innerHTML = stay.map(p => `<option>${p.label.replace(/s$/, '')}</option>`).join('');
const today = new Date(), iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
f('from').min = f('to').min = iso(today);
const nice = s => new Date(s + 'T12:00').toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric' });
const later = (s, days) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + days); return iso(d); };
const stretch = () => { if (offer && f('from').value) f('to').value = later(f('from').value, offer[5]); };      // an offer runs for a set number of nights
let ready = false;                               // there is a request to copy
const party = () => Math.min(10, Math.max(1, Math.floor(+f('guests').value) || 2));      // whole guests, one to ten
const keys = () => Math.min(3, Math.max(1, Math.floor(+f('rooms').value) || 1));         // whole rooms, one to three
function bill() {
  const p = stay[f('what').selectedIndex], a = f('from').value, b = f('to').value, g = party(), k = keys(), n = f('name').value.trim();
  const past = !!a && a < iso(today), nights = a && b && !past ? Math.round((new Date(b) - new Date(a)) / 864e5) : 0, rows = [];
  if (!a) $('#msg').textContent = offer ? `Choose the day you arrive for “${offer[0]}”.` : 'Choose your dates and we will work out the stay.';
  else if (past) $('#msg').textContent = 'Choose an arrival date from today onwards.';
  else if (nights < 1) $('#msg').textContent = 'Choose a leaving date after the day you arrive.';
  ready = nights > 0;
  if (ready) {
    let total = 0;                               // each line is worked out in the chosen currency, so the lines always add up to the total
    const add = (label, unit, qty = 1) => { const v = conv(unit) * qty; total += v; rows.push([label, fmt(v)]); };
    const room = p.label.replace(/s$/, ''), want = k > 1 ? `${k} ${p.label.toLowerCase()}` : 'a ' + room.toLowerCase();
    if (offer) add(offer[0], offer[3]); else add(`${k > 1 ? k + ' ' + p.label : room}, ${nights} ${nights === 1 ? 'night' : 'nights'}`, p.rate, nights * k);
    if (f('transfer').checked) add('Airport transfer from Iloilo', 4500);
    if (f('dinner').checked) add(`Tasting menu for ${g}`, 3800, g);
    rows.push(['Estimated total', fmt(total), 'total']);
    $('#msg').textContent = `Hello Phoebe's Hotel.${n ? ' This is ' + n + '.' : ''} I would like ${offer ? `the offer “${offer[0]}”` : want} from ${nice(a)} to ${nice(b)} for ${g} ${g === 1 ? 'guest' : 'guests'}${f('transfer').checked ? ', with an airport transfer' : ''}${f('dinner').checked ? ', and the tasting menu on the first night' : ''}.`;
  }
  if (!ready) {                                  // before the dates are in: the room and its rate, any extras ticked, and a total still to come
    const room = p.label.replace(/s$/, '');
    rows.push(offer ? [offer[0], money(offer[3])] : [k > 1 ? k + ' ' + p.label : room, money(p.rate) + ' a night']);
    if (f('transfer').checked) rows.push(['Airport transfer from Iloilo', money(4500)]);
    if (f('dinner').checked) rows.push([`Tasting menu for ${g}`, fmt(conv(3800) * g)]);
    rows.push(['Estimated total', 'Add your dates', 'total wait']);
  }
  $('#bill').innerHTML = rows.map(r => `<div class="${r[2] || ''}"><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('');
}
for (const ev of ['input', 'change']) for (const id of ['what', 'to', 'rooms']) f(id).addEventListener(ev, () => { offer = null; });   // the guest's own room or leaving date replaces the offer
f('guests').addEventListener('change', () => { if (f('guests').value !== '') f('guests').value = party(); });
f('rooms').addEventListener('change', () => { if (f('rooms').value !== '') f('rooms').value = keys(); });
$('#form').addEventListener('input', bill); $('#form').addEventListener('change', bill);
$('#form').addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (!b) return;      // the round buttons beside guests and rooms
  const box = $('#' + b.dataset.for), was = box.value.trim() === '' || isNaN(box.value) ? +box.defaultValue : Math.floor(+box.value);
  box.value = Math.min(+box.max, Math.max(+box.min, was + +b.dataset.step)); for (const ev of ['input', 'change']) box.dispatchEvent(new Event(ev, { bubbles: true })); });
f('from').addEventListener('change', () => { if (f('from').value) { f('to').min = later(f('from').value, 1); stretch(); } });
H.ask = place => { if (place < 3) { f('what').selectedIndex = place; offer = null; } bill(); };      // the dining room and the pool keep the room already chosen
$('#copy').onclick = async () => { const b = $('#copy');
  if (!ready) { b.textContent = 'Choose your dates first'; setTimeout(() => b.textContent = 'Copy this request', 2200); return; }
  try { await navigator.clipboard.writeText($('#msg').textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Select the request to copy it'; } setTimeout(() => b.textContent = 'Copy this request', 2200); };

const bar = $('#sticky'), stage = $('#stage');

/* ---------- the stay search: dates and party in, the rooms that suit them out ---------- */
// what each room sleeps comes from the facts already on its card; the tower has seven rooms to a floor
const SLEEPS = stay.map(p => { const s = p.facts[2][1], fl = p.where.match(/\d+/g).map(Number);
  return { adults: +s.match(/(\d+) adult/)[1], kids: +(s.match(/(\d+) child/) || [0, 0])[1], bed: p.facts[1][1] === 'King' ? 'king' : 'twin', count: (fl[1] - fl[0] + 1) * 7 }; });
const SETTING = ['the top of the tower, with a wall of glass and a deep bath', 'facing the water from your own balcony', 'level with the palms, with a balcony of your own'];
const BED = { king: 'a king bed', twin: 'two single beds' };
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const count = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;
const cap = s => s[0].toUpperCase() + s.slice(1);
// sample availability: the same room and night always give the same answer
const mix = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
const leftOn = (i, night) => { const h = mix(i + '|' + night); return i === 1 ? 2 + (h >>> 5) % 9 : h % (i ? 17 : 13) ? 1 + (h >>> 5) % (i ? 8 : 6) : 0; };
const Q = id => $('#q-' + id), Hs = id => $('#h-' + id);
const LIMIT = { adults: [0, 6, 2], children: [0, 4, 0], rooms: [1, 3, 1] };
const whole = id => { const [lo, hi, def] = LIMIT[id], v = Q(id).value.trim(); return v === '' || isNaN(v) ? def : Math.min(hi, Math.max(lo, Math.floor(+v))); };
const short = (s, year) => new Date(s + 'T12:00').toLocaleDateString('en-PH', { weekday: 'long', day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}) });
// "Tue 12 Jan"; a day most of a year away names its year instead of its weekday
const worded = s => { const d = new Date(s + 'T12:00'), far = Math.abs(d - today) > 300 * 864e5;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(far ? { year: 'numeric' } : { weekday: 'short' }) }).replace(',', ''); };
let found = null;                                // the last search that passed, so the list can be redrawn in the other currency

// the two forms (the slim one on the stage and the full one below it) always show the same stay
const shared = ['from', 'to', 'adults', 'children'];
function mirror(from, to) { for (const id of shared) if (to(id).value !== from(id).value) to(id).value = from(id).value; tidy(); }
function tidy() { for (const g of [Q, Hs]) { for (const id of ['from', 'to']) { const v = g(id).value, c = g(id).parentNode; g(id).classList.toggle('empty', !v);
    if (v) c.dataset.said = worded(v); else delete c.dataset.said; }      // the chosen day in words, shown over the field while it is not being typed in
  const first = iso(today), next = g('from').value > first ? later(g('from').value, 1) : first;      // a field being typed in starts again if its limits are rewritten, so only write a limit that changed
  if (g('from').min !== first) g('from').min = first; if (g('to').min !== next) g('to').min = next; } }
function wrong(id, text) {                       // say what to change, and mark the field in both forms
  for (const g of [Q, Hs]) for (const k of [...shared, 'rooms']) g(k)?.removeAttribute('aria-invalid');
  if (id) for (const g of [Q, Hs]) g(id)?.setAttribute('aria-invalid', 'true');
  $('#q-msg').textContent = text || ''; $('#q-msg').classList.toggle('bad', !!id);
}
function seek() {
  for (const id in LIMIT) if (Q(id).value !== String(whole(id))) Q(id).value = whole(id);
  mirror(Q, Hs);
  const a = Q('from').value, b = Q('to').value, adults = whole('adults'), kids = whole('children'), rooms = whole('rooms');
  const nights = a && b ? Math.round((new Date(b) - new Date(a)) / 864e5) : 0;
  const no = !a ? ['from', 'Choose the day you arrive.'] : a < iso(today) ? ['from', 'Choose an arrival date from today onwards.']
    : !b ? ['to', 'Choose the day you leave.'] : nights < 1 ? ['to', 'Choose a leaving date after the day you arrive.']
    : nights > 30 ? ['to', 'For a stay of more than 30 nights, write to us and we will arrange it for you.']
    : adults < 1 ? ['adults', kids ? 'Children need at least one adult travelling with them.' : 'Tell us who is coming: at least one adult.']
    : rooms > adults ? ['rooms', 'Each room needs at least one adult. Choose fewer rooms, or add an adult.'] : null;
  if (no) { found = null; $('#found').hidden = true; wrong(...no);
    if (!bar.contains(document.activeElement) && scrollY < stage.offsetHeight - 80) Q(no[0]).scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    Q(no[0]).focus({ preventScroll: scrollY < stage.offsetHeight - 80 }); return; }
  found = { a, b, nights, adults, kids, rooms, bed: Q('bed').value }; wrong(); list();
  $('#q-msg').textContent = $('#foundSum').dataset.said;
  const h = $('#foundH'); h.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); h.focus({ preventScroll: true });
}
function list() {
  if (!found) return;
  const { a, b, nights, adults, kids, rooms, bed } = found;
  const party = count(adults, 'adult') + (kids ? ' and ' + count(kids, 'child', 'children') : '');
  const out = stay.map((p, i) => { const s = SLEEPS[i], name = p.label.replace(/s$/, ''), sleeps = p.facts[2][1].replace(',', ' and');
    const least = Math.max(Math.ceil(adults / s.adults), Math.ceil((adults + kids) / (s.adults + s.kids))), use = Math.max(least, rooms);      // a child may take an adult's place
    let free = s.count, tight = a; for (let n = 0; n < nights; n++) { const d = later(a, n), l = leftOn(i, d); if (l < free) { free = l; tight = d; } }
    const r = { i, p, name, use, split: use > rooms, why: [], total: conv(p.rate) * nights * use };
    if (least > adults) { r.state = 'no'; r.tag = 'Not suitable for this party'; r.why.push(`Each room sleeps ${sleeps} and needs an adult of its own, so it is too small for ${party}.`); }
    else if (use > 3) { r.state = 'no'; r.tag = 'Not suitable for this party'; r.why.push(`Each room sleeps ${sleeps}. ${cap(party)} would need ${words[use]} of them, and we hold up to three rooms for one stay.`); }
    else if (free < use) { r.state = 'full'; r.tag = 'Not available for these dates';
      r.why.push(free ? `Only ${count(free, 'room')} left on the night of ${short(tight)}, and your party needs ${words[use]}.` : `Fully reserved on the night of ${short(tight)}.`); }
    else { r.state = 'ok'; r.score = 100 - 40 * (use - rooms) + (bed ? (bed === s.bed ? 30 : -30) : 0);      // fewer rooms first, then the bed asked for; the price settles a tie
      r.why.push(use === 1 ? adults + kids === 1 ? `Sleeps ${sleeps}: the room is yours alone.` : `Sleeps ${sleeps}, so your party of ${party} shares one room.` : r.split ? `One room sleeps ${sleeps}, so ${party} take ${words[use]} rooms side by side.` : `${cap(words[use])} rooms, as you asked, with space for ${party}.`,
        cap(BED[s.bed]) + (use > 1 ? ' in each room' : '') + (bed ? bed === s.bed ? ', as you asked.' : `, not the ${BED[bed].replace(/^a /, '')} you asked for.` : '.'),
        `${p.where}: ${SETTING[i]}. ${p.facts[0][1]}.`,
        free <= 3 ? `Only ${count(free, 'room')} left for ${nights === 1 ? 'this night' : 'these nights'}.` : `Free on ${nights === 1 ? 'your night' : nights === 2 ? 'both nights' : 'all ' + nights + ' nights'}.`); }
    return r; });
  const rank = { ok: 0, full: 1, no: 2 };
  out.sort((x, y) => rank[x.state] - rank[y.state] || (y.score || 0) - (x.score || 0) || x.total - y.total || x.i - y.i);
  const good = out.filter(r => r.state === 'ok'); good.forEach((r, n) => r.tag = (n ? r.split ? `Suggested as ${words[r.use]} rooms` : 'Also suits you' : r.split ? `Best match, as ${words[r.use]} rooms` : 'Best match'));
  out.forEach(r => { if (r.state === 'full') r.why.push(good.length ? 'Try other dates, or one of the rooms above.' : 'Try other dates.'); });
  const stayed = `${short(a)} to ${short(b, true)}`, facts = [count(nights, 'night'), party, count(rooms, 'room')];
  $('#foundSum').innerHTML = `<span>${stayed}</span>` + facts.map(x => `<span>${x}</span>`).join('');
  $('#foundSum').dataset.said = (good.length ? `${cap(words[good.length])} ${good.length === 1 ? 'kind of room suits' : 'kinds of room suit'} this stay. The best match is the ${good[0].name}${good[0].use > 1 ? ', as ' + words[good[0].use] + ' rooms' : ''}.` : 'No room suits this stay as it stands. The reasons are below.');

  $('#resList').innerHTML = out.map((r, n) => { const k = r.p.views[0][0], ok = r.state === 'ok';
    return `<li class="res-${r.state}${ok && !n ? ' best' : ''}"><img src="img/${k}.jpg" alt="${H.VIEWS[k][0]}" loading="lazy">
      <div class="res-what"><p class="tag">${r.tag}</p><h4>${r.use > 1 && r.state !== 'no' ? cap(words[r.use]) + ' ' + r.p.label : r.name}</h4><ul>${r.why.map(w => `<li>${w}</li>`).join('')}</ul></div>
      <div class="res-do"><p class="rate"><b>${money(r.p.rate)}</b> a night${ok && r.use > 1 ? ' for each room' : ''}</p>
        ${ok ? `<p class="sum"><b>${fmt(r.total)}</b><span>for ${count(nights, 'night')}${r.use > 1 ? ', ' + words[r.use] + ' rooms' : ''}</span></p><a class="go" href="#reserve" data-reserve="${r.i}" data-rooms="${r.use}" aria-label="Reserve this: ${r.name}">Reserve this</a>` : ''}
        <button type="button" class="ghost" data-see="${r.i}" aria-label="See the room: ${r.name}">See the room</button></div></li>`; }).join('');
  $('#found').hidden = false;
}
for (const [form, g, other] of [[$('#qsearch'), Q, Hs], [$('#hsearch'), Hs, Q]]) {
  form.addEventListener('submit', e => { e.preventDefault(); mirror(g, other); seek(); });
  for (const ev of ['input', 'change']) form.addEventListener(ev, e => { const id = e.target.id.slice(2);
    if (id === 'from' && ev === 'change' && g('from').value && (!g('to').value || g('to').value <= g('from').value)) g('to').value = later(g('from').value, 1);      // a first guess at the leaving day: the next morning
    mirror(g, other); if (e.target.getAttribute('aria-invalid')) wrong(); });
  form.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (!b) return;
    const box = $('#' + b.dataset.for), [lo, hi, def] = LIMIT[box.id.slice(2)], was = box.value.trim() === '' || isNaN(box.value) ? def : Math.floor(+box.value);
    box.value = Math.min(hi, Math.max(lo, was + +b.dataset.step)); box.dispatchEvent(new Event('input', { bubbles: true })); });
}
$('#resList').onclick = e => { const see = e.target.closest('[data-see]'), res = e.target.closest('[data-reserve]');
  if (see) fly(+see.dataset.see);
  if (res && found) { offer = null; f('what').selectedIndex = +res.dataset.reserve; f('from').value = found.a; f('to').min = later(found.a, 1); f('to').value = found.b;
    f('guests').value = found.adults + found.kids; f('rooms').value = res.dataset.rooms; bill(); } };
tidy();

/* ---------- the menu on a phone: every section, one tap away ---------- */
{ const m = $('#mnav'), links = [...m.querySelectorAll('a')], G = window.gsap; let from = null;
  const shut = (go) => { if (m.hidden) return; m.classList.remove('on'); document.documentElement.classList.remove('menu');
    const done = () => { m.hidden = true; }; if (calm) done(); else setTimeout(done, 380);
    if (!go && from) from.focus({ preventScroll: true }); };
  const open = b => { from = b; m.hidden = false; document.documentElement.classList.add('menu'); void m.offsetWidth; m.classList.add('on');
    if (G && !calm) G.from(links, { opacity: 0, y: 18, duration: .6, ease: 'power3.out', stagger: .045, delay: .08, clearProps: 'opacity,transform' });
    $('#mclose').focus({ preventScroll: true }); };
  document.querySelectorAll('.burger').forEach(b => b.onclick = () => open(b));
  $('#mclose').onclick = () => shut();
  m.addEventListener('click', e => { if (e.target.closest('a')) shut(true); });
  m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); shut(); }
    if (e.key === 'Tab') { const all = [$('#mclose'), ...links], i = all.indexOf(document.activeElement);      // the way round stays inside the menu
      if (e.shiftKey && i <= 0) { e.preventDefault(); all[all.length - 1].focus(); } else if (!e.shiftKey && i === all.length - 1) { e.preventDefault(); all[0].focus(); } } });
  matchMedia('(min-width:821px)').addEventListener('change', e => { if (e.matches) shut(true); }); }

/* ---------- small things: the bar, and clips that play only on screen ---------- */
const film = $('#film'), rolled = () => film.classList.contains('rolling') ? film.offsetHeight - stage.offsetHeight * .92 : stage.offsetHeight - 80;
addEventListener('scroll', () => bar.classList.toggle('on', scrollY > rolled()), { passive: true });
document.querySelectorAll('a[href="#stage"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); }));      // the stage stays in place while the film runs, so its link means the top of the page
stage.addEventListener('focusin', e => { if (stage.classList.contains('away') && e.target.closest('#hero,#picker,#hsearch,.mood,#room')) scrollTo({ top: 0, behavior: 'auto' }); });
const poolClip = $('#poolClip');
if (!calm) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (!poolClip.src) poolClip.src = 'vid/poolnight.mp4'; poolClip.play().catch(() => {}); } else poolClip.pause(); })).observe(poolClip);

rooms(); spa(); offers(); bill();

/* ---------- motion: GSAP and ScrollTrigger. Without them, or with reduced motion, everything is simply there. ---------- */
const G = window.gsap, ST = window.ScrollTrigger;
if (G && ST && !calm) {
  G.registerPlugin(ST);
  // the stage arrives in three beats once the veil lifts: the headline line by line, its sentence and buttons, then the floor panel and the search dock
  const lines = '.hero h1 span', rest = '.hero p, .hero-btns', panels = '#picker, #hsearch, .mood';
  stage.classList.add('intro');
  const tl = G.timeline({ paused: true, delay: .35, onComplete: () => stage.classList.remove('intro') })
    .from(lines, { opacity: 0, y: 24, duration: .9, ease: 'power3.out', stagger: .12, clearProps: 'opacity,transform' })
    .from(rest, { opacity: 0, y: 16, duration: .8, ease: 'power3.out', stagger: .1, clearProps: 'opacity,transform' }, '-=.55')
    .from(panels, { opacity: 0, y: 16, duration: .8, ease: 'power3.out', clearProps: 'opacity,transform' }, '-=.5');
  const lift = () => { if (!document.body.classList.contains('loading')) { tl.play(); return true; } };
  if (!lift()) { const mo = new MutationObserver(() => { if (lift()) mo.disconnect(); }); mo.observe(document.body, { attributes: true, attributeFilter: ['class'] }); }
  // a flight into a room, or the blueprint, never waits for the opening: it finishes at once and hands the stage over
  new MutationObserver(() => { if (tl.progress() < 1 && /moving|inside|blue/.test(stage.className)) tl.progress(1); }).observe(stage, { attributes: true, attributeFilter: ['class'] });

  // the scroll film: from the tower, along the terraces, into the suite. Only with the live picture; still pictures simply scroll
  const roll = () => { film.classList.add('rolling'); const st = ST.create({ trigger: film, start: 0, end: () => film.offsetHeight - stage.offsetHeight, invalidateOnRefresh: true, onUpdate: s => H.film(s.progress), onRefresh: s => H.film(s.progress) });
    document.addEventListener('hotel:flat', () => { st.kill(); film.classList.remove('rolling'); H.film(0); stage.classList.remove('away'); ST.refresh(); }, { once: true }); };
  if (!H.flat) roll();

  // below the stage each thing rises into place once, a beat apart, as it enters the screen
  ST.batch(['.lead', '.stats > div', '.find-head > *', '#qsearch', '.find-note', '#rooms .head', '#rooms > .lede', '.rc', '.offers > h2', '.offer-row article',
    '.day h2', '.arrows', '.rail article', '.over > *', '.menu > div > *', '.courses li', '.shot', '.split > div > h2', '.split .lede', '.list li', '.around > div > *',
    '#gallery h2', '.grid button', '.ask-in h2', '#bill', '.note', '#copy', '#form', '.faq > h2', '#faqList details', 'footer .logo', '.cols > div', 'footer .fine'].join(','),
    { start: 'top 94%', once: true, onEnter: els => { const seen = els.filter(e => e.getBoundingClientRect().bottom > 0);      // after a jump down the page, what was passed on the way is simply there
      if (seen.length) G.from(seen, { opacity: 0, y: 28, duration: .9, ease: 'power3.out', stagger: Math.min(.08, .7 / seen.length), clearProps: 'opacity,transform' }); } });
  // the four numbers count up
  document.querySelectorAll('.stats dd').forEach(dd => { const end = +dd.textContent, o = { v: 0 };
    ST.create({ trigger: dd, start: 'top 94%', once: true, onEnter: () => G.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => dd.textContent = Math.round(o.v) }) }); });
  // the pool and the hall drift a little slower than the page
  document.querySelectorAll('.wide-shot.tall').forEach(sec => { const pic = sec.querySelector(':scope > img, :scope > video'); if (!pic) return;
    G.set(pic, { scale: 1.12 }); G.fromTo(pic, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } }); });
  addEventListener('load', () => ST.refresh()); document.fonts?.ready.then(() => ST.refresh());
}

/* ---------- living pictures: the rooms, the restaurant, the bath and the hall get depth and moving lamplight ---------- */
if (!calm && !H.flat) {
  const el = s => document.querySelector(s), list = [];
  document.querySelectorAll('#roomCards img').forEach((img, i) => list.push({ img, key: stay[i].views[0][0], fx: .225 + .55 * CROP[i] }));
  for (const [s, key] of [['#dining > img', 'dining'], ['#events > img', 'hall'], ['.split .shot img', 'bath'], ['.menu .shot img', 'table'], ['.coast img', 'coast']]) { const img = el(s); if (img) list.push({ img, key, zoom: 1.06 }); }
  const start = () => { H.living = CINE.living(list, { phone: matchMedia('(max-width:820px)').matches }); };
  document.readyState === 'complete' ? setTimeout(start, 600) : addEventListener('load', () => setTimeout(start, 600), { once: true });
}
}
