// ---------- Fill these in ----------
// Without a CV file the button reads "Ask for my CV" and opens the contact form.
// A social logo without a link says it is coming soon.
const LINKS = {
  cv: '',        // e.g. 'Pathum-Sankalpa-CV.pdf', uploaded next to index.html
  linkedin: '',
  instagram: '',
  facebook: '',
};

(() => {
  const $ = (id) => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const ease = (x) => (x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const root = document.documentElement;

  // ---------- Links ----------
  let toastTimer;
  document.querySelectorAll('[data-link]').forEach((a) => {
    const key = a.dataset.link, url = LINKS[key];
    if (url) {
      a.href = url;
      if (key === 'cv') a.setAttribute('download', ''); else { a.target = '_blank'; a.rel = 'noopener'; }
      return;
    }
    if (key === 'cv') {
      a.textContent = 'Ask for my CV'; a.href = '#contact';
      a.addEventListener('click', () => { const m = $('message'); if (!m.value.trim()) m.value = 'Hi Pathum, please could you send me your CV?'; });
      return;
    }
    a.href = '#';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      $('toast').textContent = `${a.getAttribute('aria-label')} link coming soon.`;
      $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 2600);
    });
  });

  // ---------- Light and dark ----------
  const themeButton = $('theme');
  const setTheme = (t) => { root.dataset.theme = t; themeButton.setAttribute('aria-pressed', t === 'dark'); document.querySelector('meta[name=theme-color]').content = t === 'dark' ? '#0A171D' : '#0D2B36'; };
  setTheme(root.dataset.theme);
  themeButton.addEventListener('click', () => {
    const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(t); try { localStorage.setItem('theme', t); } catch (e) { /* private browsing */ }
  });

  // ---------- Morph ----------
  // Stages 0-4 share one screen; the page scrolls underneath and the panels and
  // text change places. Stages 5 and 6 are ordinary sections.
  const stages = [...document.querySelectorAll('[data-stage]')], DECK = 5;
  const panels = [...document.querySelectorAll('[data-panel]')].map((el) => ({ el, slots: stages.map((s) => s.querySelector(`[data-slot="${el.dataset.panel}"]`)) }));
  const deck = $('deck'), anchors = [...document.querySelectorAll('.anchors i')], nav = $('nav'), mark = $('mark'), big = $('big');
  const navLinks = [...nav.querySelectorAll('li a')], NAV_STAGE = [1, 3, 4, 6];
  let vh = 1, HOLD = 1, MOVE = 1, rest = [], flat = false, markW = 1;

  function measure() {
    vh = innerHeight;
    flat = calm || vh < 540;
    root.classList.toggle('flat', flat);
    HOLD = vh * .55; MOVE = vh * .95;
    deck.style.height = flat ? '' : `${(DECK - 1) * (HOLD + MOVE) + HOLD + vh}px`;
    const max = root.scrollHeight - vh, top = (el) => el.getBoundingClientRect().top + scrollY;
    if (flat) rest = stages.map((s) => [top(s), top(s)]);
    else {
      rest = Array.from({ length: DECK }, (_, i) => [i * (HOLD + MOVE), i * (HOLD + MOVE) + HOLD]);
      const p = top(stages[5]), c = top(stages[6]);
      rest.push([p - vh * .12, Math.max(p - vh * .12, c - vh)], [Math.min(c, max), max + 1]);
    }
    anchors.forEach((a, i) => { a.style.top = `${flat ? rest[i + 1][0] : rest[i + 1][0] + HOLD * .3}px`; });
    mark.style.transform = 'none'; markW = mark.offsetWidth;
  }
  function position(y) { // stage number, fractional while morphing
    for (let i = 0; i < rest.length; i++) {
      if (y <= rest[i][1] || i === rest.length - 1) return y >= rest[i][0] || !i ? i : i - 1 + clamp((y - rest[i - 1][1]) / (rest[i][0] - rest[i - 1][1]));
    }
    return 0;
  }
  function box(slot) {
    const r = slot.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, r: slot.radius ??= parseFloat(getComputedStyle(slot).borderTopLeftRadius) || 0, o: 1 };
  }
  // A panel with no slot on a stage waits, small and clear, where it was last or will be next
  function boxAt(p, i, near) {
    if (p.slots[i]) return box(p.slots[i]);
    const b = p.slots[near] && box(p.slots[near]);
    return b && { x: b.x + b.w * .2, y: b.y + b.h * .2, w: b.w * .6, h: b.h * .6, r: b.r, o: 0 };
  }

  let drawn = '';
  function render(t) {
    const i = Math.min(stages.length - 2, Math.floor(t)), f = t - i;
    panels.forEach((p, n) => {
      const a = boxAt(p, i, i + 1), b = boxAt(p, i + 1, i), s = p.el.style;
      if (!a || !b) { s.visibility = 'hidden'; return; }
      const lag = n * .035, k = ease(clamp((f - lag) / (1 - .245)));
      const w = mix(a.w, b.w, k), h = mix(a.h, b.h, k), o = mix(a.o, b.o, a.o < b.o ? clamp(k * 1.6 - .3) : clamp(k * 1.6));
      s.visibility = o > .01 ? 'visible' : 'hidden';
      s.opacity = o; s.width = `${w}px`; s.height = `${h}px`; s.borderRadius = `${mix(a.r, b.r, k)}px`;
      s.transform = `translate3d(${mix(a.x, b.x, k)}px, ${mix(a.y, b.y, k)}px, 0)`;
    });
    // Text hands over in the middle of the morph
    for (let n = 0; n < DECK; n++) {
      const d = t - n, show = clamp(1 - Math.abs(d) * 3.2);
      stages[n].style.visibility = show > 0 ? 'visible' : 'hidden';
      stages[n].querySelectorAll('.t').forEach((el, j) => {
        const v = d < 0 ? clamp(show * 1.5 - j * .1) : show;
        el.style.opacity = v; el.style.transform = `translateY(${d < 0 ? (1 - v) * 40 : -(1 - v) * 28}px)`;
      });
    }
    stages[6].querySelector('.contact-in').style.opacity = clamp((t - 5.55) / .35);
    // The name in the opening line becomes the name in the menu
    const k = ease(clamp(t / .8)), m = nav.getBoundingClientRect(), pad = parseFloat(getComputedStyle(nav).paddingLeft), h1 = big.getBoundingClientRect();
    if (t < .81) {
      const range = document.createRange(); range.selectNodeContents(big);
      const line = range.getBoundingClientRect(), scale = mix(line.width / markW, 1, k);
      mark.style.transform = `translate(${mix(h1.left - pad, 0, k)}px, ${mix(h1.top + h1.height / 2 - (mark.offsetTop + mark.offsetHeight / 2) - m.top, 0, k)}px) scale(${scale})`;
    } else mark.style.transform = 'none';
    panels[0].el.style.setProperty('--shade', t < 1 ? 1 - ease(t) : clamp((t - 5) * 1.2));
    const dark = t < .42 || t > 5.62;
    nav.classList.toggle('dark', dark); nav.classList.toggle('solid', t > 4.2 && !dark); nav.classList.toggle('night', t > 5.62);
    const at = Math.round(t); navLinks.forEach((a, n) => (NAV_STAGE[n] === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }
  function still() { // reduced motion or very short screens: each section simply keeps its pictures
    stages.forEach((s) => s.querySelectorAll('[data-slot]').forEach((slot) => {
      if (!slot.firstChild) { const c = panels.find((p) => p.el.dataset.panel === slot.dataset.slot).el.cloneNode(true); c.removeAttribute('style'); c.removeAttribute('data-panel'); slot.append(c); }
    }));
    stages.forEach((s) => { s.style.visibility = ''; s.querySelectorAll('.t, .contact-in').forEach((el) => el.removeAttribute('style')); });
    nav.className = 'solid'; mark.style.transform = 'none';
  }

  let yNow = scrollY, last = 0, running = false;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    // Inside the shared screen the morph glides after the scroll; ordinary sections track it exactly
    const end = rest[DECK - 1][1], eased = scrollY < end + vh * .05 || yNow < end;
    yNow = eased ? yNow + (scrollY - yNow) * (1 - Math.exp(-dt * 9)) : scrollY;
    if (Math.abs(scrollY - yNow) < .4) yNow = scrollY;
    const key = `${yNow}|${scrollY}`;
    if (key !== drawn) { drawn = key; render(position(yNow)); }
    if (yNow !== scrollY) requestAnimationFrame(frame); else running = false;
  }
  const kick = () => { if (!flat && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  const reset = () => { measure(); drawn = ''; panels.forEach((p) => p.slots.forEach((s) => { if (s) s.radius = undefined; })); if (flat) still(); else kick(); };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', reset);
  new ResizeObserver(reset).observe($('plan'));
  document.fonts?.ready.then(reset);
  reset();
  // Keyboard focus inside a hidden stage brings that stage forward
  deck.addEventListener('focusin', (e) => {
    const n = stages.indexOf(e.target.closest('[data-stage]'));
    if (!flat && n >= 0 && Math.round(position(scrollY)) !== n) scrollTo({ top: rest[n][0] });
  });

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
