/* Poster carousel arrows (PosterCarousel.astro). The track scrolls
   natively without this script; here we only show the arrow buttons,
   scroll by one "page" of slides and disable an arrow at either end. */

function init() {
  for (const track of document.querySelectorAll<HTMLElement>('[data-carousel]')) {
    if (track.dataset.carouselReady) continue;
    track.dataset.carouselReady = '1';

    const section = track.closest('section');
    const nav = section?.querySelector<HTMLElement>('[data-carousel-nav]');
    const prev = section?.querySelector<HTMLButtonElement>('[data-carousel-prev]');
    const next = section?.querySelector<HTMLButtonElement>('[data-carousel-next]');
    if (!nav || !prev || !next) continue;

    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      nav.hidden = max <= 1;
      prev.disabled = track.scrollLeft <= 1;
      next.disabled = track.scrollLeft >= max - 1;
    };

    // Target a slide index (not a pixel delta), so repeated clicks during
    // a smooth scroll still move by exactly one page and land on a snap point.
    let target = 0;
    const slides = () => Array.from(track.children) as HTMLElement[];
    let timer = 0;
    const current = () => {
      const all = slides();
      const i = all.findIndex((s) => s.offsetLeft - all[0].offsetLeft >= track.scrollLeft - 2);
      return i < 0 ? all.length - 1 : i;
    };
    const page = (dir: 1 | -1) => {
      const all = slides();
      if (!all.length) return;
      const step = all.length > 1 ? all[1].offsetLeft - all[0].offsetLeft : track.clientWidth;
      const gap = step - all[0].offsetWidth; // n slides fit in n·step − gap
      const perPage = Math.max(1, Math.floor((track.clientWidth + gap + 1) / step));
      const from = track.dataset.carouselMoving ? target : current();
      const last = Math.max(0, all.length - perPage); // first slide of the last page
      target = Math.min(last, Math.max(0, from + dir * perPage));
      track.dataset.carouselMoving = '1';
      clearTimeout(timer); // fallback where 'scrollend' is not supported
      timer = window.setTimeout(() => delete track.dataset.carouselMoving, 1000);
      track.scrollTo({ left: all[target].offsetLeft - all[0].offsetLeft });
    };
    track.addEventListener('scrollend', () => delete track.dataset.carouselMoving);

    prev.addEventListener('click', () => page(-1));
    next.addEventListener('click', () => page(1));
    track.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(track);
    update();
  }
}

// ClientRouter: fires on first load and after every client-side navigation.
document.addEventListener('astro:page-load', init);
