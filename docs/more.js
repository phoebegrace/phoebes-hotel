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
function rooms() {
  $('#roomCards').innerHTML = stay.map((p, i) => `<button class="rc" data-go="${i}"><img src="img/${p.views[0][0]}.jpg" alt="${H.VIEWS[p.views[0][0]][0]}" loading="lazy"><div><h3>${p.label}</h3><p>${p.where}. ${p.facts[0][1]}, ${p.facts[1][1] === 'King' ? 'king bed' : 'two single beds'}, sleeps ${p.facts[2][1]}.</p><p class="from"><b>${money(p.rate)} a night</b><span>Step inside</span></p></div></button>`).join('');
  document.querySelectorAll('[data-php]').forEach(e => e.textContent = money(+e.dataset.php));
}
let asked = 0;                                   // each press of a room card has a number, so only the card pressed last counts
$('#roomCards').onclick = e => { const c = e.target.closest('[data-go]'); if (!c) return;          // back up to the tower, then fly into that floor
  if (H.state.touring) H.tour();                                                                      // choosing a room yourself ends the tour
  const me = ++asked, start = async () => { if (me !== asked) return;
    if (H.state.busy) { setTimeout(start, 200); return; }                                            // a flight is under way: let it land first
    if (H.state.inside) { await H.back(); if (me !== asked || H.state.busy || H.state.inside) return; }
    H.setLevel([12, 8, 3][+c.dataset.go]); H.enter(); };
  scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); setTimeout(start, calm || H.state.inside ? 0 : 800); };
document.querySelector('.seg').onclick = e => { const b = e.target.closest('[data-cur]'); if (!b) return; cur = b.dataset.cur;
  document.querySelectorAll('[data-cur]').forEach(x => x.setAttribute('aria-pressed', x === b)); rooms(); offers(); spa(); bill(); };

/* ---------- one day ---------- */
$('#dayRail').innerHTML = [
  ['6:30 am', 'suite_day', 'Wake to the sea', 'Open the curtains. The water is already silver.'],
  ['8:00 am', 'sea_day', 'Breakfast with the doors open', 'In the Dining Room, or on your balcony in a robe.'],
  ['11:00 am', 'bath', 'An hour in the spa', 'Hilot massage with warm coconut oil, then a long soak.'],
  ['5:45 pm', 'ext', 'The tower lights up', 'Come up to the sky pool on level twelve to watch it happen.'],
  ['7:30 pm', 'table', 'Dinner by candlelight', 'Five courses that follow the coast, and a table that is yours all evening.'],
  ['9:30 pm', 'pool', 'One last swim', 'The fire pits are lit and the water is still warm.'],
].map(d => `<article><img src="img/${d[1]}.jpg" alt="" loading="lazy"><time>${d[0]}</time><div><h3>${d[2]}</h3><p>${d[3]}</p></div></article>`).join('');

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
// each offer: name, line, what is in it, price, room, nights, guests
const OFFERS = [
  ['Three nights by the sea', 'A slow long weekend in a Sea view room.', ['Breakfast every morning', 'One dinner for two', 'A hilot massage each'], 31500, 1, 3, 2],
  ['The honeymoon', 'Four nights at the top of the tower.', ['Horizon suite with a bath for two', 'The tasting menu on your first night', 'A private boat to Mararison'], 68000, 0, 4, 2],
  ['Friends in Antique', 'Two nights, two rooms, four friends.', ['Two Twin rooms side by side', 'A day at the kawa baths in Tibiao', 'Late check out at 3:00 pm'], 33000, 2, 2, 4],
];
let offer = null;                                // the offer being reserved, until the guest changes the room or the leaving date by hand
const offers = () => $('#offerRow').innerHTML = OFFERS.map((o, i) => `<article class="reveal in"><h3>${o[0]}</h3><p>${o[1]}</p><ul>${o[2].map(x => `<li>${x}</li>`).join('')}</ul><p class="price">${money(o[3])}</p><a class="ghost" href="#reserve" data-offer="${i}">Reserve this stay</a></article>`).join('');
$('#offerRow').onclick = e => { const a = e.target.closest('[data-offer]'); if (!a) return;
  offer = OFFERS[+a.dataset.offer]; f('what').selectedIndex = offer[4]; f('guests').value = offer[6]; stretch(); bill(); };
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
const party = () => Math.min(6, Math.max(1, Math.floor(+f('guests').value) || 2));      // whole guests, one to six
function bill() {
  const p = stay[f('what').selectedIndex], a = f('from').value, b = f('to').value, g = party(), n = f('name').value.trim();
  const past = !!a && a < iso(today), nights = a && b && !past ? Math.round((new Date(b) - new Date(a)) / 864e5) : 0, rows = [];
  if (!a) $('#msg').textContent = offer ? `Choose the day you arrive for “${offer[0]}”.` : 'Choose your dates and we will work out the stay.';
  else if (past) $('#msg').textContent = 'Choose an arrival date from today onwards.';
  else if (nights < 1) $('#msg').textContent = 'Choose a leaving date after the day you arrive.';
  ready = nights > 0;
  if (ready) {
    let total = 0;                               // each line is worked out in the chosen currency, so the lines always add up to the total
    const add = (label, unit, qty = 1) => { const v = conv(unit) * qty; total += v; rows.push([label, fmt(v)]); };
    const room = p.label.replace(/s$/, '');
    if (offer) add(offer[0], offer[3]); else add(`${room}, ${nights} ${nights === 1 ? 'night' : 'nights'}`, p.rate, nights);
    if (f('transfer').checked) add('Airport transfer from Iloilo', 4500);
    if (f('dinner').checked) add(`Tasting menu for ${g}`, 3800, g);
    rows.push(['Estimated total', fmt(total), 'total']);
    $('#msg').textContent = `Hello Phoebe's Hotel.${n ? ' This is ' + n + '.' : ''} I would like ${offer ? `the offer “${offer[0]}”` : 'a ' + room.toLowerCase()} from ${nice(a)} to ${nice(b)} for ${g} ${g === 1 ? 'guest' : 'guests'}${f('transfer').checked ? ', with an airport transfer' : ''}${f('dinner').checked ? ', and the tasting menu on the first night' : ''}.`;
  }
  $('#bill').innerHTML = rows.map(r => `<div class="${r[2] || ''}"><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('');
}
for (const ev of ['input', 'change']) for (const id of ['what', 'to']) f(id).addEventListener(ev, () => { offer = null; });   // the guest's own room or leaving date replaces the offer
f('guests').addEventListener('change', () => { if (f('guests').value !== '') f('guests').value = party(); });
$('#form').addEventListener('input', bill); $('#form').addEventListener('change', bill);
f('from').addEventListener('change', () => { if (f('from').value) { f('to').min = later(f('from').value, 1); stretch(); } });
H.ask = place => { if (place < 3) { f('what').selectedIndex = place; offer = null; } bill(); };      // the dining room and the pool keep the room already chosen
$('#copy').onclick = async () => { const b = $('#copy');
  if (!ready) { b.textContent = 'Choose your dates first'; setTimeout(() => b.textContent = 'Copy this request', 2200); return; }
  try { await navigator.clipboard.writeText($('#msg').textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Select the text above to copy it'; } setTimeout(() => b.textContent = 'Copy this request', 2200); };

/* ---------- small things: the bar, and clips that play only on screen ---------- */
const bar = $('#sticky'), stage = $('#stage');
addEventListener('scroll', () => bar.classList.toggle('on', scrollY > stage.offsetHeight - 80), { passive: true });
const poolClip = $('#poolClip');
if (!calm) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (!poolClip.src) poolClip.src = 'vid/poolnight.mp4'; poolClip.play().catch(() => {}); } else poolClip.pause(); })).observe(poolClip);

rooms(); spa(); offers(); bill();

/* ---------- motion: GSAP and ScrollTrigger. Without them, or with reduced motion, everything is simply there. ---------- */
const G = window.gsap, ST = window.ScrollTrigger;
if (G && ST && !calm) {
  G.registerPlugin(ST);
  // things rise into place as they enter the screen, a beat apart
  const rise = (targets, vars) => ST.batch(targets, { start: 'top 97%', once: true,
    onEnter: els => G.from(els, { opacity: 0, y: 40, duration: 1, ease: 'power3.out', stagger: .09, clearProps: 'opacity,transform', ...vars }) });
  rise('main h2, main .lede, .seg, .menu .price, .over > p, .cols > div, footer .logo, footer .fine');
  rise('.stats > div', { y: 26, stagger: .12 });
  rise('.rc', { y: 70, duration: 1.2, stagger: .14 });
  rise('.rail article', { x: 110, y: 0, duration: 1.2, stagger: .1 });
  rise('.trio > div', { y: 24, stagger: .12, delay: .15 });
  rise('.courses li, .list li, #faqList details', { y: 22, duration: .8, stagger: .07 });
  rise('.split > img', { y: 0, scale: 1.07, duration: 1.5 });
  rise('.grid button', { y: 46, scale: .96, stagger: .07 });
  rise('.offer-row article', { y: 46, stagger: .14 });
  rise('#form, .note, #copy', { y: 30 });
  // the opening sentence lights up word by word as it crosses the screen
  const lead = $('.lead'); lead.innerHTML = lead.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
  G.fromTo(lead.children, { opacity: .16 }, { opacity: 1, ease: 'none', stagger: .1, scrollTrigger: { trigger: lead, start: 'top 85%', end: 'top 35%', scrub: .5 } });
  // the four numbers count up
  document.querySelectorAll('.stats dd').forEach(dd => { const end = +dd.textContent, o = { v: 0 };
    ST.create({ trigger: dd, start: 'top 97%', once: true, onEnter: () => G.to(o, { v: end, duration: 1.8, ease: 'power2.out', onUpdate: () => dd.textContent = Math.round(o.v) }) }); });
  // the big pictures drift a little slower than the page
  document.querySelectorAll('.wide-shot').forEach(sec => { const pic = sec.querySelector(':scope > img, :scope > video'); if (!pic) return;
    G.set(pic, { scale: 1.16 }); G.fromTo(pic, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } }); });
  addEventListener('load', () => ST.refresh()); document.fonts?.ready.then(() => ST.refresh());
}
}
