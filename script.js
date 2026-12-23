// The hero is one event day. The slider sets the hour; everything else follows.
(() => {
  const $ = (id) => document.getElementById(id);
  const slider = $('hour');
  const root = document.documentElement.style;
  const INK = [18, 10, 38], WHITE = [255, 255, 255];

  // hour, sky colour, horizon colour
  const SKY = [
    [6, '#FFC9B8', '#FFE7B0'],
    [9, '#A9DBFF', '#E6F6FF'],
    [15, '#8FD0FF', '#DDF3FF'],
    [18, '#FFB37F', '#FFE394'],
    [18.75, '#FFA678', '#FFD98A'],
    [19.75, '#5B3596', '#FF8A6B'],
    [21, '#2A1A55', '#5A379C'],
    [23, '#1D1238', '#3A2470'],
  ].map(([h, a, b]) => [h, rgb(a), rgb(b)]);

  const CUES = [
    [6, 'Setup.', 'What has to be finished before anyone else arrives?'],
    [9, 'Vendors on site.', 'Who needs power, who needs space, and who needs it first?'],
    [12, 'Walk the route.', 'Where would a first-time guest get stuck?'],
    [15, 'Final checks.', 'What is the plan if it rains?'],
    [17.5, 'Doors open.', 'Can guests find the way in without asking?'],
    [19.5, 'The main moment.', 'Can everyone see it, hear it and feel part of it?'],
    [21.5, 'Winding down.', 'What will people talk about on the way home?'],
    [22.75, 'Last guest out.', 'What would make them come back?'],
  ];

  function rgb(hex) { return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); }
  function full(hex) { return hex.length === 4 ? '#' + [...hex.slice(1)].map((c) => c + c).join('') : hex; }
  const css = (c) => `rgb(${c.map(Math.round).join(' ')})`;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const ramp = (h, from, to) => Math.min(1, Math.max(0, (h - from) / (to - from)));
  const lum = (c) => {
    const [r, g, b] = c.map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  // Two swags of bulbs, pole to tent top to pole
  let bulbs = '';
  for (const [x1, y1, x2, y2] of [[420, 202, 720, 164], [720, 164, 1020, 202]]) {
    const cx = (x1 + x2) / 2, cy = 268;
    bulbs += `<path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" fill="none" stroke="#3B2350" stroke-width="2"/>`;
    for (let i = 1; i < 10; i++) {
      const t = i / 10, u = 1 - t;
      const x = u * u * x1 + 2 * u * t * cx + t * t * x2;
      const y = u * u * y1 + 2 * u * t * cy + t * t * y2 + 5;
      bulbs += `<circle class="halo" cx="${x}" cy="${y}" r="20" fill="url(#glow)"/><circle cx="${x}" cy="${y}" r="5" fill="#FFF1B8"/>`;
    }
  }
  $('string').innerHTML = bulbs;
  const halos = document.querySelectorAll('.halo');
  // Everything on the ground darkens towards ink as night falls
  const land = [...document.querySelectorAll('.land [fill]')].map((el) => [el, rgb(full(el.getAttribute('fill')))]);
  const guests = [...$('guests').children];

  function render(h) {
    let i = SKY.findIndex((s) => s[0] >= h);
    i = Math.max(1, i);
    const [a, b] = [SKY[i - 1], SKY[i]];
    const t = ramp(h, a[0], b[0]);
    const sky = mix(a[1], b[1], t);
    root.setProperty('--sky', css(sky));
    root.setProperty('--horizon', css(mix(a[2], b[2], t)));
    root.setProperty('--on-sky', css(contrast(sky, INK) > contrast(sky, WHITE) ? INK : WHITE));

    const day = (h - 6) / 14.5;
    $('sun').setAttribute('cx', 260 + day * 860);
    $('sun').setAttribute('cy', 270 - Math.sin(Math.min(1.15, day) * Math.PI) * 190);

    const night = ramp(h, 18.5, 20.5);
    $('stars').style.opacity = ramp(h, 19.5, 21);
    land.forEach(([el, c]) => el.setAttribute('fill', css(mix(c, INK, night * 0.5))));
    const on = ramp(h, 17.25, 18.25);
    $('lights').style.opacity = on;
    halos.forEach((el) => { el.style.opacity = on; });

    const crowd = h < 21.5 ? ramp(h, 17, 19.5) : 1 - ramp(h, 21.5, 23);
    guests.forEach((g, n) => { g.style.opacity = ramp(crowd * guests.length, n, n + 1); });

    const m = Math.round(h * 4) * 15;
    const time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    const cue = CUES.filter((c) => c[0] <= h).pop();
    $('time').textContent = time;
    if ($('cue').dataset.at !== String(cue[0])) {
      $('cue').dataset.at = cue[0];
      $('cue').innerHTML = `<strong>${cue[1]}</strong> ${cue[2]}`;
    }
    slider.setAttribute('aria-valuetext', `${time}. ${cue[1]} ${cue[2]}`);
  }

  // On load, run from morning to doors open once, unless the visitor takes over.
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stop = () => { playing = false; };
  slider.addEventListener('pointerdown', stop);
  slider.addEventListener('keydown', stop);
  slider.addEventListener('input', () => { stop(); render(+slider.value); });

  const END = 18.5, START = 9, MS = 3200;
  let t0;
  function frame(now) {
    if (!playing) return;
    t0 ??= now;
    const p = Math.min(1, (now - t0) / MS);
    const h = START + (END - START) * (1 - (1 - p) ** 3);
    slider.value = h;
    render(h);
    if (p < 1) requestAnimationFrame(frame);
  }
  if (playing) { render(START); requestAnimationFrame(frame); } else render(+slider.value);
})();
