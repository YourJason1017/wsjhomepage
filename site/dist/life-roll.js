(() => {
  const book = document.querySelector('.life-roll');
  if (!book) return;
  const strip = book.querySelector('.roll-strip');
  const frames = [...strip.querySelectorAll('.roll-frame')];
  if (!frames.length) return;
  const label = book.querySelector('[data-roll-count]');
  const toggle = book.querySelector('[data-roll-toggle]');
  const mobile = matchMedia('(max-width: 640px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let first = 0;
  let playing = !reduced.matches;
  let inView = false;
  let timer;
  let swipe;
  let ignoreClickUntil = 0;
  const size = () => mobile.matches ? 1 : 2;
  const pad = value => String(value).padStart(2, '0');

  function schedule() {
    clearTimeout(timer);
    toggle.textContent = playing ? '暂停翻页' : '自动翻页';
    label.setAttribute('aria-live', playing ? 'off' : 'polite');
    if (playing && inView && !document.hidden) timer = setTimeout(() => turn(1), 6500);
  }

  function openAt(index, direction = 0) {
    const width = size();
    first = Math.floor(index / width) * width;
    const end = Math.min(first + width, frames.length);
    frames.forEach((frame, i) => {
      frame.getAnimations().forEach(animation => animation.cancel());
      const visible = i >= first && i < end;
      if (!visible && frame.contains(document.activeElement)) strip.focus({preventScroll: true});
      frame.hidden = !visible;
      if (!visible) return;
      frame.dataset.leaf = i === first ? 'first' : 'second';
      if (direction && !reduced.matches && frame.animate) {
        const angle = direction * (width === 1 ? 29 : (i === first ? -32 : 32));
        frame.animate([
          {opacity: .35, transform: 'perspective(1100px) rotateY(' + angle + 'deg)'},
          {opacity: 1, transform: 'perspective(1100px) rotateY(0deg)'}
        ], {duration: 630, easing: 'cubic-bezier(.2,.75,.24,1)'});
      }
    });
    label.textContent = pad(first + 1) + (end > first + 1 ? '–' + pad(end) : '') + ' / ' + pad(frames.length);
    schedule();
  }
  function turn(direction, manual = false) {
    if (manual) playing = false;
    const width = size();
    const spreads = Math.ceil(frames.length / width);
    const page = (Math.floor(first / width) + direction + spreads) % spreads;
    openAt(page * width, direction);
  }
  book.querySelector('[data-roll-prev]').addEventListener('click', () => turn(-1, true));
  book.querySelector('[data-roll-next]').addEventListener('click', () => turn(1, true));
  toggle.addEventListener('click', () => { playing = !playing; schedule(); });
  strip.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    turn(event.key === 'ArrowRight' ? 1 : -1, true);
  });
  strip.addEventListener('focusin', () => { playing = false; schedule(); });
  strip.addEventListener('click', event => {
    if (Date.now() < ignoreClickUntil) {
      event.preventDefault();
      event.stopPropagation();
    } else if (event.target.closest('.life-image')) {
      playing = false;
      schedule();
    }
  }, true);
  strip.addEventListener('touchstart', event => {
    swipe = event.touches.length === 1 ? [event.touches[0].clientX, event.touches[0].clientY] : null;
  }, {passive: true});
  strip.addEventListener('touchcancel', () => { swipe = null; });
  strip.addEventListener('touchend', event => {
    if (!swipe || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - swipe[0];
    const dy = event.changedTouches[0].clientY - swipe[1];
    swipe = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    ignoreClickUntil = Date.now() + 400;
    turn(dx < 0 ? 1 : -1, true);
  }, {passive: true});
  book.addEventListener('life:reveal-photo', event => {
    const index = frames.indexOf(event.target.closest('.roll-frame'));
    if (index < 0) return;
    playing = false;
    openAt(index);
  });
  mobile.addEventListener('change', () => openAt(first));
  reduced.addEventListener('change', () => { if (reduced.matches) playing = false; openAt(first); });
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; schedule(); }).observe(strip);
  book.classList.add('book-ready');
  openAt(0);
})();

;(() => {
  const years = [...document.querySelectorAll('.letter-spine a')];
  const posts = years.map(link=>document.getElementById(link.hash.slice(1)));
  let frame;
  const update=()=>{
    frame=0;
    let current=0;
    posts.forEach((p,i)=>{ if(p.getBoundingClientRect().top<=innerHeight*.39)current=i; });
    years.forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
  };
  addEventListener('scroll',()=>{ if(!frame)frame=requestAnimationFrame(update) },{passive:true});
  update();
})();
