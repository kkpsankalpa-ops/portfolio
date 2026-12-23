// The whole page is one day at one venue. Scrolling moves the clock:
// the painted world changes light, and the event assembles, fills and glows.
(() => {
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ramp = (v, a, b) => clamp((v - a) / (b - a));
  const smooth = (x) => x * x * (3 - 2 * x);
  const out = (x) => 1 - (1 - x) ** 3;
  const mix = (a, b, k) => a + (b - a) * k;
  const root = document.documentElement;
  if (calm) root.classList.add('still');

  // ---------- The set: cel-drawn pieces that glide into place ----------
  const GX = 1200, GY = 1668; // centre and floor of the pavilion
  const piece = (at, from, body, x = 0, y = 0, cls = '') =>
    `<g transform="translate(${x} ${y})"><g class="piece ${cls}" data-at="${at}" data-from="${from}">${body}</g></g>`;

  function lantern(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-34V-20" stroke="var(--dark)" stroke-width="2"/><circle class="halo" r="78" fill="url(#halo)"/>
      <rect x="-9" y="-22" width="18" height="6" rx="2" fill="var(--dark)"/><path d="M-13-17H13C23-8 23 10 13 19H-13C-23 10-23-8-13-17Z" fill="var(--lamp)"/>
      <path d="M-19-7H19M-20 2H20M-18 11H18" stroke="var(--rib)" stroke-width="1.6" opacity=".5"/><path d="M2-17H13C23-8 23 10 13 19H4C12 8 12-8 2-17Z" fill="var(--rib)" opacity=".28"/><rect x="-8" y="18" width="16" height="5" rx="2" fill="var(--dark)"/><path d="M0 23v13" stroke="var(--red)" stroke-width="3"/></g>`;
  }
  function pavilion() {
    const post = (x) => `<path d="M${x - 9}-14h18V-214h-18z" fill="var(--wood)"/><path d="M${x + 2}-14h7V-214h-7z" fill="var(--dark)" opacity=".55"/><path d="M${x - 15}-14h30v-12h-30z" fill="var(--stone)"/>`;
    let tiles = '';
    for (let i = -11; i <= 11; i++) tiles += `<path d="M${i * 12}-342Q${i * 17}-262 ${i * 29}-${212 - Math.abs(i) ** 2 * .06}" stroke="var(--tile)" stroke-width="3" fill="none" opacity=".55"/>`;
    return piece('.92,1.18', '0,150,0', `<path d="M-330 34H330L306-14H-306Z" fill="var(--stone)"/><path d="M-330 34H330V22H-324Z" fill="var(--dark)" opacity=".35"/><path d="M-306-14H306V-20H-306Z" fill="var(--wood)"/><path d="M-70 52H70L58 12H-58Z" fill="var(--stone)"/><path d="M-64 32H64M-60 20H60" stroke="var(--dark)" opacity=".3" stroke-width="3"/>`)
      + piece('1.06,1.34', '0,240,0', `<path d="M-250-20H250V-206H-250Z" fill="var(--inside)"/><ellipse class="halo" cy="-90" rx="300" ry="130" fill="url(#halo)"/>
        <path d="M-250-206H250V-184H-250Z" fill="var(--dark)"/>${post(-262)}${post(-120)}${post(120)}${post(262)}
        <path d="M-253-206Q-206-150-244-60Q-226-40-250-20H-253ZM253-206Q206-150 244-60Q226-40 250-20H253Z" fill="var(--cloth)"/><path d="M-129-206Q-160-150-126-70ZM129-206Q160-150 126-70ZM-111-206Q-80-150-114-70ZM111-206Q80-150 114-70Z" fill="var(--cloth)" opacity=".92"/>
        <path d="M-74-20V-62Q0-76 74-62V-20Z" fill="var(--cloth)"/><path d="M-74-20V-62Q-66-40-60-20ZM74-20V-62Q66-40 60-20Z" fill="var(--rib)" opacity=".3"/>
        ${[-52, -26, 0, 26, 52].map((x, i) => `<circle cx="${x}" cy="${-72 - (i % 2) * 6}" r="13" fill="var(--${i % 2 ? 'cloth' : 'rose'})"/><circle cx="${x + 9}" cy="-66" r="7" fill="var(--leaf)"/>`).join('')}`, 0, 0, 'clip')
      + piece('1.2,1.5', '0,-560,-4', `<path d="M-366-214Q-248-232-150-344H150Q248-232 366-214Q338-190 292-194H-292Q-338-190-366-214Z" fill="var(--roof)"/>${tiles}
        <path d="M-366-214Q-248-232-150-344H-96Q-190-226-300-200Q-342-196-366-214Z" fill="var(--rooflit)" opacity=".55"/><path d="M-292-194H292L280-182H-280Z" fill="var(--dark)"/>
        <path d="M-168-344H168Q160-362 178-372Q150-366 140-358H-140Q-150-366-178-372Q-160-362-168-344Z" fill="var(--dark)"/><path d="M-140-358H140V-353H-140Z" fill="var(--rooflit)"/><path d="M-366-214Q-338-198-292-201H292Q338-198 366-214" stroke="var(--rooflit)" stroke-width="3" fill="none" opacity=".8"/>`)
      + [-300, -190, -62, 62, 190, 300].map((x, i) => piece(`${1.42 + i * .03},${1.62 + i * .03}`, '0,-190,0', lantern(x, -148, .95), 0, 0, 'fade')).join('');
  }
  function table(x, y, s, at, dir) {
    const chair = (cx, f) => `<path d="M${cx}-4v-44q${f * 7}-22 ${f * 14} 0v44M${cx}-24h${f * 14}" stroke="var(--wood)" stroke-width="5" fill="none"/>`;
    return piece(at, `${dir * 900},60,${dir * 8}`, `<g transform="scale(${s})"><ellipse cy="4" rx="92" ry="13" fill="var(--dark)" opacity=".28"/>${chair(-66, -1)}${chair(66, 1)}
      <path d="M-58-50Q-62-20-68 2Q-50 9-34 2Q-16 10 0 3Q18 10 34 2Q50 9 68 2Q62-20 58-50Z" fill="var(--cloth)"/><path d="M10-50Q18-20 16 6Q26 8 34 2Q50 9 68 2Q62-20 58-50Z" fill="var(--rib)" opacity=".3"/><ellipse cy="-50" rx="58" ry="11" fill="var(--cloth)"/>
      <path d="M-5-52h10l3-16H-8z" fill="var(--stone)"/><circle cx="-9" cy="-76" r="10" fill="var(--rose)"/><circle cx="8" cy="-79" r="11" fill="var(--cloth)"/><circle cx="1" cy="-88" r="9" fill="var(--rose)"/><circle cx="16" cy="-70" r="6" fill="var(--leaf)"/><circle class="halo" cy="-70" r="70" fill="url(#halo)"/></g>`, x, y);
  }
  // Guests, seen mostly from behind; origin at the feet, about 100 units tall
  const SKIN = ['#C98E68', '#8D5A3F', '#E0AC83', '#74462F'], HAIR = ['#2A1C24', '#3A2520', '#1E1A2A', '#5A3826'];
  function person(i, kind, colour, face = 0) {
    const skin = SKIN[i % 4], hair = HAIR[(i * 3) % 4];
    const head = `<path d="M-3-84h6v9h-6z" fill="${skin}"/><ellipse cx="${face * 1.5}" cy="-91" rx="7.5" ry="8.6" fill="${skin}"/>`;
    if (kind === 'dress') return `<ellipse cy="1" rx="22" ry="4" fill="#0B1030" opacity=".3"/><path d="M-4-12v12M4-12v12" stroke="${skin}" stroke-width="4"/><path d="M-9-76Q0-71 9-76L8-54Q18-30 21-9Q0-3-21-9Q-18-30-8-54Z" fill="${colour}"/><path d="M2-74Q6-76 9-76L8-54Q18-30 21-9Q14-6 7-6Q9-36 2-54Z" fill="#1A1448" opacity=".22"/><path d="M-9-74Q-15-60-12-46M9-74Q15-60 12-46" stroke="${skin}" stroke-width="4.4" fill="none" stroke-linecap="round"/>${head}<path d="M-8.500-90Q-9-102 0-102Q9-102 8.500-90Q10-74 5-68Q0-65-5-68Q-10-74-8.500-90Z" fill="${hair}"/>`;
    if (kind === 'child') return `<g transform="scale(.66)">${person(i, 'dress', colour, face)}</g>`;
    return `<ellipse cy="1" rx="19" ry="4" fill="#0B1030" opacity=".3"/><path d="M-9-44H9L8 0H1L0-34-1 0H-8Z" fill="#2B3158"/><path d="M-11-76Q0-80 11-76L12-40H-12Z" fill="${colour}"/><path d="M2-78Q7-78 11-76L12-40H3Z" fill="#1A1448" opacity=".24"/><path d="M-11-73Q-17-58-14-42M11-73Q17-58 14-42" stroke="${colour}" stroke-width="6" fill="none" stroke-linecap="round"/>${head}<path d="M-8.500-90Q-9-102 0-102Q9-102 8.500-90Q8-83 0-82Q-8-83-8.500-90Z" fill="${hair}"/>`;
  }
  const GUESTS = [ // x, y, size, kind, colour, side they arrive from, arrival
    [1010, 1742, 1.06, 'dress', '#F4A6B8', -1, 0], [1052, 1750, 1.08, 'suit', '#46598F', -1, .02], [1395, 1748, 1.06, 'suit', '#7A8FC4', 1, .06], [1352, 1754, 1.08, 'dress', '#FFE0A3', 1, .08],
    [880, 1760, 1.12, 'dress', '#9CCFE8', -1, .16], [836, 1766, 1.12, 'child', '#FFB65C', -1, .18], [1560, 1762, 1.12, 'dress', '#C9A5E8', 1, .22], [1604, 1768, 1.14, 'suit', '#355B6E', 1, .24],
    [1168, 1716, .98, 'suit', '#6A4A7C', -1, .34], [1236, 1716, .98, 'dress', '#F7C9A0', 1, .38], [700, 1776, 1.18, 'suit', '#8A5470', -1, .46], [744, 1782, 1.18, 'dress', '#B6E0C4', -1, .48],
    [1720, 1780, 1.2, 'dress', '#F28C8C', 1, .54], [1764, 1786, 1.2, 'suit', '#46598F', 1, .56], [1120, 1790, 1.2, 'dress', '#A9B8F2', -1, .64], [1290, 1794, 1.2, 'suit', '#54708F', 1, .7],
  ];
  const POLES = [[620, 1650, 330], [1780, 1650, 330]];
  function strings() {
    let s = '';
    POLES.forEach(([x, y, h], i) => { s += piece('1.5,1.7', '0,380,0', `<path d="M-6 0h12V${-h}h-12z" fill="var(--wood)"/><path d="M1 0h5V${-h}h-5z" fill="var(--dark)" opacity=".5"/><circle cy="${-h}" r="9" fill="var(--dark)"/>`, x, y); });
    let bulbs = '';
    for (const [x1, y1, x2, y2] of [[620, 1322, 862, 1446], [862, 1446, 1052, 1322], [1348, 1322, 1538, 1446], [1538, 1446, 1780, 1322]]) {
      const cx = (x1 + x2) / 2, cy = Math.max(y1, y2) + 34, n = 7;
      bulbs += `<path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" stroke="var(--dark)" stroke-width="2.500" fill="none"/>`;
      for (let i = 1; i < n; i++) { const t = i / n, u = 1 - t, x = u * u * x1 + 2 * u * t * cx + t * t * x2, y = u * u * y1 + 2 * u * t * cy + t * t * y2 + 7; bulbs += `<circle class="halo" cx="${x}" cy="${y}" r="40" fill="url(#halo)"/><circle cx="${x}" cy="${y}" r="6" fill="var(--lamp)"/>`; }
    }
    return s + piece('1.66,1.84', '0,-60,0', bulbs, 0, 0, 'fade');
  }
  const set = $('set');
  set.innerHTML = `<defs><radialGradient id="halo"><stop stop-color="#FFD48A" stop-opacity=".85"/><stop offset=".35" stop-color="#FFAA4D" stop-opacity=".32"/><stop offset="1" stop-color="#FF8A2B" stop-opacity="0"/></radialGradient></defs>
    <g id="dreamer" transform="translate(1290 1562)">${person(0, 'suit', '#F6F1E4')}</g>
    ${pavilionAt()}${strings()}
    ${table(905, 1728, 1, '1.4,1.72', -1)}${table(1495, 1728, 1, '1.46,1.78', 1)}${table(690, 1768, 1.16, '1.54,1.86', -1)}${table(1710, 1768, 1.16, '1.6,1.92', 1)}
    <g id="guests">${GUESTS.map(([x, y, s, kind, col], i) => `<g class="guest"><g transform="scale(${s})">${person(i, kind, col, i % 2 ? 1 : -1)}</g></g>`).join('')}</g>
    <ellipse class="halo" cx="${GX}" cy="${GY + 40}" rx="620" ry="120" fill="url(#halo)"/>`;
  function pavilionAt() { return `<g transform="translate(${GX} ${GY})">${pavilion()}</g>`; }

  const pieces = [...set.querySelectorAll('.piece')].map((el) => ({ el, at: el.dataset.at.split(',').map(Number), from: el.dataset.from.split(',').map(Number), last: -1 }));
  const guests = [...set.querySelectorAll('.guest')];
  const dreamer = $('dreamer');

  // Paint for the set, by time of day
  const PAINT = {
    wood: ['#A8694A', '#8C4A48', '#37325F'], dark: ['#4C2C33', '#3A1F3C', '#141536'], stone: ['#E6DCCB', '#D99E86', '#4C5C92'], roof: ['#3E6480', '#553A66', '#1C2756'], rooflit: ['#A9D4DE', '#FF9F74', '#5C7FC4'], tile: ['#2A4862', '#3B2650', '#111A40'],
    cloth: ['#FFFBF0', '#FFD0AE', '#C7B8D6'], inside: ['#8E6A5C', '#A85A50', '#D98A4A'], lamp: ['#FFF3DA', '#FFD08A', '#FFE9B0'], rib: ['#C9A98F', '#C4705A', '#E58A3C'], red: ['#D9534A', '#C23F4C', '#A03A54'], rose: ['#F49BB2', '#F0838A', '#B8709A'], leaf: ['#5FA65A', '#8A6A4E', '#34567A'],
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const paint = Object.entries(PAINT).map(([k, v]) => [`--${k}`, v.map(hex)]);

  // ---------- Scroll position to story time ----------
  // t: 0 opening, 1 about, 2 focus, 3 plan, 4 contact
  const chapters = [...document.querySelectorAll('[data-chapter]')];
  let tops = [], maxY = 1, vw = 1, vh = 1, unit = 1;
  const world = $('world'), layers = ['sky', 'far', 'mid', 'near'].map($);
  const pics = { sunset: [...document.querySelectorAll('.sunset')], night: [...document.querySelectorAll('.night')], day: [...document.querySelectorAll('.day')] };
  const air = $('air'), g = air.getContext('2d');
  let dpr = 1;
  function measure() {
    const stage = air.parentElement;
    vw = stage.clientWidth; vh = stage.clientHeight;
    unit = Math.max(vh / 1250, vw / 2360);
    tops = chapters.map((c) => c.getBoundingClientRect().top + scrollY);
    maxY = root.scrollHeight - innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    air.width = vw * dpr; air.height = vh * dpr;
  }
  function story(y) {
    let i = 0;
    while (i < tops.length - 1 && y >= tops[i + 1]) i++;
    const end = i < tops.length - 1 ? tops[i + 1] : Math.max(maxY, tops[i] + 1);
    return i + clamp((y - tops[i]) / (end - tops[i]));
  }

  const MOMENTS = [[0, 'A clear morning'], [.9, 'Setup begins'], [1.45, 'Tables and lights in place'], [2, 'Doors open'], [2.35, 'Guests settle in'], [2.75, 'The sun goes down'], [3.05, 'Lanterns lit'], [3.9, 'The main moment']];
  const HOURS = [[0, 9], [1, 13], [2, 17], [2.7, 18.75], [3, 19.75], [4, 21.5], [5, 23]];
  const clockEl = $('clock'), clockB = clockEl.querySelector('b'), clockS = clockEl.querySelector('span');
  const focusItems = [...$('focus-list').children], dots = $('dots');
  dots.innerHTML = focusItems.map((li) => `<button type="button" aria-label="${li.querySelector('h3').textContent}"></button>`).join('');
  const dotEls = [...dots.children], links = [...document.querySelectorAll('nav li a')];
  const aboutCopy = document.querySelector('.rise');
  let night = 0, cam = { x: 0, y: 0, s: 1 };

  const fade = (els, o) => els.forEach((el) => { el.style.opacity = o; el.style.visibility = o > .003 ? 'visible' : 'hidden'; });
  let lastPaint = '';
  function render(t) {
    const wide = vw > 820;
    const dusk = smooth(ramp(t, 1.55, 2.1));
    night = smooth(ramp(t, 2.62, 3.02));
    fade(pics.sunset, night >= 1 ? 0 : dusk); fade(pics.night, night); fade(pics.day, dusk >= 1 ? 0 : 1);
    const lit = ramp(t, 2.3, 2.95);

    const key = `${dusk.toFixed(2)}${night.toFixed(2)}`;
    if (key !== lastPaint) {
      lastPaint = key;
      for (const [k, [a, b, c]] of paint) set.style.setProperty(k, `rgb(${a.map((v, i) => Math.round(mix(mix(v, b[i], dusk), c[i], night))).join(' ')})`);
    }
    set.style.setProperty('--lit', lit);

    // Camera: starts in the clouds, comes down to the lawn, drifts, then closes in
    const p = calm ? 1 : smooth(ramp(t, 0, 1.05));
    const push = calm ? 0 : smooth(ramp(t, 1.9, 2.9)) * .07 - smooth(ramp(t, 3, 4)) * .07;
    const s = unit * (1 + push), viewH = vh / s, viewW = vw / s;
    const endY = 1900 - viewH, startY = Math.min(endY, 1900 - viewH - 250);
    const side = wide ? Math.min(230, (2400 - viewW) / 2) * smooth(ramp(t, .7, 1.2)) * (1 - smooth(ramp(t, 2.9, 3.2)) - smooth(ramp(t, 3.55, 4))) : 0;
    const y = Math.max(0, mix(startY, endY, p) - smooth(ramp(t, 3.2, 4.2)) * (calm ? 0 : 150));
    cam = { x: 1200 - side - viewW / 2, y, s };
    world.style.transform = `scale(${s}) translate(${-cam.x}px, ${-y}px)`;
    world.style.left = 0;
    const q = 1 - p, d = side * .0012;
    [[120, 60], [10, 34], [16, 12], [92, 0]].forEach(([dy, dx], i) => { layers[i].style.transform = `translate3d(${-dx * d * 3.4}px, ${dy * q}px, 0)`; });

    for (const o of pieces) {
      const k = calm ? 1 : out(ramp(t, o.at[0], o.at[1]));
      if (k === o.last) continue;
      o.last = k;
      const r = 1 - k;
      o.el.style.visibility = k > 0 ? 'visible' : 'hidden';
      o.el.style.opacity = o.el.classList.contains('fade') ? k : Math.min(1, k * 3);
      o.el.setAttribute('transform', `translate(${o.from[0] * r} ${o.from[1] * r}) rotate(${o.from[2] * r})`);
    }
    GUESTS.forEach(([x, yy, , , , dir, late], i) => {
      const k = ramp(t, 1.92 + late * .75, 2.18 + late * .75), e = calm ? +(t > 1.8) : out(k), far = (1 - e) * 900 * dir;
      guests[i].style.visibility = e > 0 ? 'visible' : 'hidden';
      guests[i].setAttribute('transform', `translate(${x + far} ${yy - Math.abs(Math.sin(far / 26)) * 5 * (1 - e > .01)})`);
    });
    dreamer.style.opacity = 1 - ramp(t, .85, .98);

    $('scrim').style.opacity = ramp(t, .8, 1.02) * (1 - ramp(t, 2.92, 3.1));
    $('morning').style.opacity = 1 - ramp(t, .5, .95);
    if (!calm && innerHeight > 560) {
      const a = out(ramp(t, .86, 1.14)), z = ramp(t, 1.52, 1.64);
      aboutCopy.style.opacity = a * (1 - z);
      aboutCopy.style.transform = `translateY(${(1 - a) * 70 - z * 50}px)`;
      // Focus items hand over to each other, then hold still long enough to read
      const f = ramp(t, 2.0, 2.82) * focusItems.length;
      const at = Math.min(focusItems.length - 1, Math.floor(f));
      focusItems.forEach((li, i) => {
        const inn = i ? out(ramp(f, i - .02, i + .26)) : 1, bye = i < focusItems.length - 1 ? ramp(f, i + .82, i + .99) : 0;
        li.style.opacity = inn * (1 - bye);
        li.style.visibility = inn * (1 - bye) > .01 ? 'visible' : 'hidden';
        li.style.transform = `translateY(${(1 - inn) * 60 - bye * 46}px)`;
      });
      dotEls.forEach((b, i) => (i === at ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    }
    $('focus').querySelector('.copy').style.opacity = calm ? 1 : ramp(t, 1.82, 1.98) * (1 - ramp(t, 2.8, 2.9));
    document.querySelector('nav').classList.toggle('solid', t > 2.9 || calm || innerHeight <= 560);
    links.forEach((a, i) => (Math.floor(t + .02) === i + 1 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));

    let i = HOURS.findIndex((h) => h[0] >= t); i = Math.max(1, i);
    const m = Math.round(mix(HOURS[i - 1][1], HOURS[i][1], ramp(t, HOURS[i - 1][0], HOURS[i][0])) * 12) * 5;
    clockB.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    clockS.textContent = MOMENTS.filter((c) => c[0] <= t).pop()[1];
    clockEl.style.opacity = !wide && t > 2.95 ? 0 : 1 - ramp(t, 3.02, 3.12) * (vw < 1500);
  }

  // ---------- The air: petals by day, fireflies and lanterns by night, fireworks on request ----------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const motes = Array.from({ length: calm ? 0 : 34 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(.6, 1.5), p: rnd(0, 7), v: rnd(.6, 1.3) }));
  const lamps = Array.from({ length: calm ? 9 : 22 }, () => ({ x: rnd(.02, .98), y: rnd(0, 1.2), s: rnd(.35, 1.15), p: rnd(0, 7) }));
  let sparks = [], rockets = [];
  const BURST = ['255,196,107', '255,140,160', '150,200,255', '255,240,205', '190,160,255'];
  function sprite(r, stops) {
    const c = document.createElement('canvas'); c.width = c.height = r * 2;
    const x = c.getContext('2d'), q = x.createRadialGradient(r, r, 0, r, r, r);
    stops.forEach(([o, col]) => q.addColorStop(o, col)); x.fillStyle = q; x.fillRect(0, 0, r * 2, r * 2); return c;
  }
  const glow = sprite(64, [[0, 'rgba(255,214,140,.95)'], [.25, 'rgba(255,170,80,.42)'], [1, 'rgba(255,140,50,0)']]);
  function burst(x, y) {
    const c = BURST[Math.floor(Math.random() * BURST.length)], c2 = BURST[Math.floor(Math.random() * BURST.length)], R = Math.min(vw, vh) * rnd(.2, .32);
    for (let i = 0; i < 110; i++) {
      const a = rnd(0, 6.283), v = i < 66 ? rnd(.9, 1) : rnd(.2, .6);
      sparks.push({ x, y, vx: Math.cos(a) * v * R * 2.1, vy: Math.sin(a) * v * R * 2.1, life: rnd(1.3, 2.1), t: 0, c: i < 66 ? c : c2 });
    }
    if (sparks.length > 900) sparks.splice(0, sparks.length - 900);
  }
  function celebrate(x = rnd(.2, .8) * vw, y = rnd(.14, .4) * vh) {
    if (calm) { burst(x, y); return kick(); }
    rockets.push({ x: x + rnd(-40, 40), tx: x, y: vh * .8, ty: y, sy: vh * .8, t: 0 });
    kick();
  }
  const petals = [];
  function draw(dt, now) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, vw, vh);
    const day = 1 - night, k = Math.max(.7, Math.min(1.2, vw / 1300));
    for (const m of motes) {
      if (!calm) { m.x += dt * .02 * m.v; m.y += dt * .035 * m.v; m.p += dt * m.v; }
      if (m.y > 1.05) { m.y = -.05; m.x = Math.random() * 1.1 - .15; }
      const x = (m.x % 1.1) * vw + Math.sin(m.p) * 26, y = m.y * vh;
      if (day > .02) {
        g.save(); g.globalAlpha = day * .85; g.translate(x, y); g.rotate(m.p * .8); g.scale(1, .45 + .4 * Math.sin(m.p * 1.7));
        g.fillStyle = '#FFD3DF'; g.beginPath(); g.ellipse(0, 0, 6.5 * m.s * k, 4.4 * m.s * k, 0, 0, 7); g.fill(); g.restore();
      }
      if (night > .02) {
        const fy = vh * (.66 + .32 * ((m.y * 1.7) % 1)), r = 11 * m.s; g.globalAlpha = night * (.35 + .6 * Math.max(0, Math.sin(m.p * 1.4)));
        g.drawImage(glow, x - r, fy - r, r * 2, r * 2);
      }
    }
    // Paper lanterns rise behind the plan and contact chapters
    const up = ramp(tNow, 2.85, 3.25);
    if (up > 0) for (const l of lamps) {
      if (!calm) { l.y -= dt * .018 * (.5 + l.s); l.p += dt * .5; }
      if (l.y < -.12) { l.y = 1.05; l.x = Math.random(); }
      const x = l.x * vw + Math.sin(l.p) * 16, y = l.y * vh, w = 17 * l.s * k, h = 23 * l.s * k;
      g.globalAlpha = up * ramp(l.y, 1.02, .8) * (.55 + .45 * l.s);
      g.drawImage(glow, x - w * 4, y - w * 4, w * 8, w * 8);
      g.fillStyle = '#FFB45E'; g.beginPath(); g.moveTo(x - w * .7, y + h); g.quadraticCurveTo(x - w * 1.25, y - h, x, y - h); g.quadraticCurveTo(x + w * 1.25, y - h, x + w * .7, y + h); g.fill();
      g.fillStyle = '#FFE9B8'; g.beginPath(); g.ellipse(x, y + h * .55, w * .52, h * .42, 0, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'lighter';
    rockets = rockets.filter((r) => {
      r.t += dt / .75; const e = out(Math.min(1, r.t)); r.y = mix(r.sy, r.ty, e); const x = mix(r.x, r.tx, e);
      g.globalAlpha = 1; g.drawImage(glow, x - 9, r.y - 9, 18, 18); g.globalAlpha = .35; g.drawImage(glow, x - 4, r.y, 8, 46);
      if (r.t >= 1) burst(x, r.y);
      return r.t < 1;
    });
    g.lineCap = 'round';
    sparks = sparks.filter((s) => {
      s.t += dt; const drag = Math.exp(-dt * 2.6); s.vx *= drag; s.vy = s.vy * drag + 46 * dt;
      const px = s.x, py = s.y; s.x += s.vx * dt; s.y += s.vy * dt;
      const a = 1 - s.t / s.life; if (a <= 0) return false;
      g.globalAlpha = Math.min(1, a * 1.5); g.strokeStyle = `rgb(${s.c})`; g.lineWidth = 1.2 + a * 1.8;
      g.beginPath(); g.moveTo(px - s.vx * .035, py - s.vy * .035); g.lineTo(s.x, s.y); g.stroke();
      return true;
    });
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  // ---------- Loop: the world eases towards the scroll position ----------
  let yNow = scrollY, tNow = 0, tDrawn = -1, last = 0, running = false;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    const target = scrollY;
    yNow = calm ? target : yNow + (target - yNow) * (1 - Math.exp(-dt * 7));
    if (Math.abs(target - yNow) < .3) yNow = target;
    tNow = story(yNow);
    if (Math.abs(tNow - tDrawn) > .00005) { render(tNow); tDrawn = tNow; }
    draw(dt, now);
    if (!document.hidden && (!calm || sparks.length || yNow !== scrollY)) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { measure(); tDrawn = -1; kick(); });
  document.addEventListener('visibilitychange', kick);
  new ResizeObserver(() => { measure(); tDrawn = -1; kick(); }).observe(document.body);
  measure(); yNow = scrollY; kick();

  // The first view needs only the daytime paintings; fetch the rest straight after
  const rest = () => document.querySelectorAll('[data-srcset],[data-src]').forEach((el) => { if (el.dataset.srcset) el.srcset = el.dataset.srcset; else el.src = el.dataset.src; });
  if (document.readyState === 'complete') rest(); else addEventListener('load', rest);

  // ---------- Things to touch ----------
  dotEls.forEach((b, i) => b.addEventListener('click', () => {
    const a = tops[2], z = tops[3];
    scrollTo({ top: a + (z - a) * .82 * ((i + .45) / focusItems.length) });
  }));
  document.addEventListener('click', (e) => {
    if (e.target.closest('a,button,input,textarea,label,form,.sheet,.copy') || String(getSelection())) return;
    if (night > .5) celebrate(e.clientX, Math.min(e.clientY, vh * .6));
    else for (let i = 0; i < 12; i++) { const m = motes[Math.floor(Math.random() * motes.length)]; if (m) { m.x = e.clientX / vw + rnd(-.03, .03); m.y = e.clientY / vh + rnd(-.04, .04); } }
  });
  $('celebrate').addEventListener('click', () => { for (let i = 0; i < 3; i++) setTimeout(celebrate, calm ? 0 : i * 260); });
  let greeted = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !greeted && !calm) { greeted = true; for (let i = 0; i < 4; i++) setTimeout(celebrate, 300 + i * 420); }
  }, { threshold: .35 }).observe($('contact'));

  // Planner: choices in, run sheet out
  const PLANS = {
    wedding: ['Wedding', [['10:00', 'Venue dressed, suppliers checked in'], ['15:30', 'Guests arrive to a welcome drink'], ['16:30', 'Ceremony'], ['18:30', 'Dinner and speeches'], ['20:30', 'First dance'], ['23:00', 'Last guests leave']]],
    conference: ['Conference', [['07:00', 'Stage, sound and badges tested'], ['08:30', 'Registration and coffee'], ['09:30', 'Opening talk'], ['12:30', 'Lunch and introductions'], ['14:00', 'Breakout sessions'], ['17:00', 'Closing and networking']]],
    festival: ['Festival', [['08:00', 'Site walk and safety check'], ['14:00', 'Gates open'], ['15:00', 'First act and food stalls'], ['18:30', 'Sunset set'], ['21:00', 'Headline act'], ['23:00', 'Site clear']]],
    launch: ['Product launch', [['13:00', 'Set build and full rehearsal'], ['17:30', 'Guests and press arrive'], ['18:30', 'The reveal'], ['19:00', 'Hands-on time with the product'], ['20:00', 'Food, drinks and conversations'], ['21:30', 'Guests leave with something to share']]],
    tour: ['Day tour', [['07:30', 'Pick-up and a short welcome'], ['09:00', 'First stop, before the crowds'], ['12:30', 'Lunch somewhere local'], ['14:30', 'Second stop, at an easy pace'], ['17:00', 'Sunset viewpoint'], ['19:00', 'Drop-off']]],
  };
  // [index of the entry it adds to, note]
  const MOODS = {
    relaxed: [3, 'with plenty of free time around it'],
    lively: [4, 'with music to lift the energy'],
    formal: [1, 'with hosts greeting people by name'],
  };
  const form = $('planner'), size = $('size'), message = $('message');
  let lastPlan = '';

  function plan() {
    const n = +size.value;
    const [name, base] = PLANS[form.elements.type.value];
    const [at, note] = MOODS[form.elements.mood.value];
    const rows = base.map(([t, what], i) => [t, i === at ? `${what}, ${note}` : what]);
    if (n >= 300) rows[1][1] += '. Staggered arrival times keep queues short';
    else if (n >= 150) rows[1][1] += '. A second check-in point keeps queues short';
    return { title: `${name} for ${n}`, mood: form.elements.mood.value, rows };
  }
  function drawPlan(animate) {
    const p = plan();
    $('size-out').textContent = size.value;
    $('sheet-title').textContent = p.title;
    $('sheet').innerHTML = p.rows.map(([t, what]) => `<li><time>${t}</time><span>${what}</span></li>`).join('');
    if (animate && !calm) [...$('sheet').children].forEach((li, i) => li.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: i * 50, easing: 'ease-out', fill: 'backwards' }));
  }
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('change', (e) => { if (e.target !== size) drawPlan(true); });
  size.addEventListener('input', () => drawPlan(false));
  $('use-plan').addEventListener('click', () => {
    const p = plan();
    const text = `Hi Pathum, I'd like to talk about this plan.\n\n${p.title}, ${p.mood}\n${p.rows.map((r) => r.join('  ')).join('\n')}\n`;
    // Keep anything the visitor typed; only swap out a plan added earlier
    if (lastPlan && message.value.includes(lastPlan)) message.value = message.value.replace(lastPlan, () => text);
    else message.value = message.value.trim() ? `${message.value.trim()}\n\n${text}` : text;
    lastPlan = text;
    $('contact').scrollIntoView();
    $('email').focus({ preventScroll: true });
  });
  drawPlan(false);
})();
