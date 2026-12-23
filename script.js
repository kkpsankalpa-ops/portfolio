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
    $('launch').textContent = h >= 19.5 ? 'Set off a firework' : 'Release a balloon';
    slider.setAttribute('aria-valuetext', `${time}. ${cue[1]} ${cue[2]}`);
  }

  // The day can play itself: once on load, and again from the button.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const playBtn = $('play');
  let run = 0;
  const set = (h) => { slider.value = h; render(h); };
  const stop = () => { run++; playBtn.textContent = 'Play the day'; };
  function play(from, to, ms, ease = (p) => p) {
    const id = ++run;
    let t0;
    set(from);
    requestAnimationFrame(function frame(now) {
      if (id !== run) return;
      t0 ??= now;
      const p = Math.min(1, (now - t0) / ms);
      set(from + (to - from) * ease(p));
      if (p < 1) requestAnimationFrame(frame); else stop();
    });
  }
  slider.addEventListener('pointerdown', stop);
  slider.addEventListener('input', () => { stop(); render(+slider.value); });
  playBtn.addEventListener('click', () => {
    if (playBtn.textContent === 'Pause') return stop();
    const from = +slider.value >= 22.9 || +slider.value === 18.5 ? 6 : +slider.value;
    play(from, 23, (23 - from) * (calm ? 1200 : 800));
    playBtn.textContent = 'Pause';
  });

  // Tap the sky: balloons by day, fireworks after dark.
  const scene = document.querySelector('.scene');
  const sparks = $('sparks');
  const COLOURS = ['#FFB31A', '#F0437A', '#8FD0FF', '#FFFFFF'];
  const isDark = () => +slider.value >= 19.5;
  const make = (tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    sparks.append(el);
    return el;
  };
  const go = (el, frames, ms, easing) => { el.animate(frames, { duration: ms, easing, fill: 'forwards' }).onfinish = () => el.remove(); };

  function launch(x, y) {
    if (sparks.childElementCount > 160) return;
    const colour = COLOURS[Math.floor(Math.random() * 3)];
    if (isDark()) {
      for (let i = 0; i < 42; i++) {
        const a = (i / 14) * Math.PI * 2 + Math.floor(i / 14) * 0.2, r = [105, 70, 36][Math.floor(i / 14)];
        const dot = make('circle', { cx: x, cy: y, r: 5, fill: i < 14 ? colour : i < 28 ? '#FFE7A8' : '#FFFFFF' });
        const at = (k, drop) => `translate(${Math.cos(a) * r * k}px, ${Math.sin(a) * r * k + drop}px)`;
        go(dot, calm ? [{ transform: at(1, 0), opacity: 1 }, { transform: at(1, 0), opacity: 0 }]
          : [{ transform: 'none', opacity: 1, easing: 'cubic-bezier(.1,.7,.3,1)' }, { transform: at(1, 0), opacity: 1, offset: 0.55 }, { transform: at(1.08, 26), opacity: 0 }], 1500, 'linear');
      }
    } else {
      const g = make('g', {});
      g.innerHTML = `<path d="M${x} ${y + 26}q-8 20 0 42" fill="none" stroke="#3B2350" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="20" ry="25" fill="${colour === '#8FD0FF' ? '#FFFFFF' : colour}"/><path d="M${x} ${y + 23}l-5 8h10z" fill="#3B2350"/>`;
      go(g, calm ? [{ opacity: 1 }, { opacity: 0 }]
        : [{ transform: 'none', opacity: 1 }, { transform: 'translate(24px, -260px)', opacity: 1, offset: 0.8 }, { transform: 'translate(10px, -330px)', opacity: 0 }], calm ? 1500 : 4200, 'ease-in');
    }
    // The crowd notices
    if (!calm) guests.forEach((g, i) => g.animate([{ transform: 'none' }, { transform: 'translateY(-12px)' }, { transform: 'none' }], { duration: 380, delay: 150 + i * 35, easing: 'ease-out' }));
  }
  scene.addEventListener('click', (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(scene.getScreenCTM().inverse());
    launch(p.x, p.y);
  });
  $('launch').addEventListener('click', () => {
    const half = Math.min(620, (scene.clientWidth / scene.getScreenCTM().a) / 2 - 60);
    launch(720 + (Math.random() * 2 - 1) * half, 50 + Math.random() * 90);
  });

  if (calm) render(+slider.value);
  else play(9, 18.5, 3200, (p) => 1 - (1 - p) ** 3);

  // Focus list: the same work, seen by the planner or by a guest
  document.querySelectorAll('[name=view]').forEach((r) => r.addEventListener('change', () => {
    $('focus-list').classList.toggle('guest', r.value === 'guest');
  }));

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
