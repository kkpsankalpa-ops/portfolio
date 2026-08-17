  import { animate, stagger, onScroll } from 'https://cdn.jsdelivr.net/npm/animejs/+esm';

  // Boarding pass settles into place on load — the one "arrival" moment.
  animate('.pass', {
    opacity: [0, 1],
    translateY: [24, 0],
    rotate: [0, 2],
    duration: 900,
    ease: 'outExpo',
  });

  // The itinerary's route line draws itself in as you scroll to it.
  animate('.itinerary-line', {
    scaleY: [0, 1],
    duration: 700,
    ease: 'inOutQuad',
    autoplay: onScroll({ target: '.itinerary', enter: 'bottom top', sync: true }),
  });

  // Each stop fades up in sequence, like stamps landing on the timeline.
  animate('.stop', {
    opacity: [0, 1],
    translateY: [16, 0],
    delay: stagger(120),
    duration: 600,
    ease: 'outQuad',
    autoplay: onScroll({ target: '.itinerary', enter: 'bottom top' }),
  });

  // Skill cards fade up together, staggered from the first card.
  animate('.skill-card', {
    opacity: [0, 1],
    translateY: [16, 0],
    delay: stagger(70),
    duration: 600,
    ease: 'outQuad',
    autoplay: onScroll({ target: '.skills-grid', enter: 'bottom top' }),
  });
