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


/* In the two prints above the diary, each effect is registered to its own photo. */
(() => {
  const pair=document.querySelector('.life-intro .life-prints');
  if (!pair || !Element.prototype.animate) return;
  const [branch,camera]=pair.querySelectorAll('figure');
  if(!branch||!camera)return;
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const petals=document.createElement('div'),lens=document.createElement('div');
  petals.className='spring-shower';
  lens.className='camera-glint';
  [petals,lens].forEach(n=>n.setAttribute('aria-hidden','true'));
  branch.append(petals);
  camera.append(lens);
  const clean=()=>{
    petals.replaceChildren();
    lens.getAnimations().forEach(a=>a.cancel());
    for(const f of [camera,branch])f.style.removeProperty('translate');
  };
  let visible=false,last=-Infinity,lastLight=-Infinity;
  function breeze() {
    const now=performance.now();
    if(!visible||document.hidden||calm.matches||now-last<1550||document.querySelector('dialog[open]'))return;
    last=now;
    const width=branch.offsetWidth;
    const gust=width*.45;
    const count=width<210?7:11;
    for(let i=0;i<count;i++) {
      const petal=document.createElement('i');
      petal.style.left=(8+Math.random()*70)+'%';
      petal.style.top=(8+Math.random()*41)+'%';
      petal.style.width=Math.min(15,Math.max(7,width*.045))*(.65+Math.random()*.65)+'px';
      petals.append(petal);
      const wind=gust*(.54+Math.random()*.58);
      const fall=branch.offsetHeight*(.65+Math.random()*.43);
      const tilt=Math.random()*180, turn=(i%2?-1:1)*(145+Math.random()*195);
      const frames=Array.from({length:17},(_,j)=>{
        const t=j/16;
        const arc=Math.sin(Math.PI*t);
        const wobble=Math.sin(2.6*Math.PI*t+i*1.4);
        const x=wind*(t+.28*wobble*arc);
        const y=fall*(t*(.83+.17*t)+.043*Math.cos(i+t*8)*arc);
        return {opacity:Math.min(t*7,1,(1-t)*5)*.96,
          transform:'translate3d('+x+'px,'+y+'px,0) rotate('+(tilt+turn*t)+'deg) rotateY('+(wobble*81)+'deg)'};
      });
      const a=petal.animate(frames,{delay:Math.random()*470,duration:1770+Math.random()*1350,fill:'both',easing:'linear'});
      a.onfinish=a.oncancel=()=>petal.remove();
    }
  }
  function glint() {
    const now=performance.now();
    if(!visible||document.hidden||calm.matches||now-lastLight<1530||document.querySelector('dialog[open]'))return;
    lastLight=now;
    const img=camera.querySelector('img');
    // Locate the lens on the handheld camera in the Tangshan print.
    lens.style.left=(img.offsetLeft+img.offsetWidth*.425)+'px';
    lens.style.top=(img.offsetTop+img.offsetHeight*.213)+'px';
    lens.animate([{opacity:0,scale:'.2'},{opacity:.89,scale:'1.05',offset:.3},{opacity:.36,scale:'.71',offset:.53},{opacity:0,scale:'1.38'}],
      {duration:1150,easing:'ease-in-out'});
  }
  const sight=new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;
    if(visible){breeze();glint()}else clean();
  });
  sight.observe(pair);
  for(const [f,play] of [[branch,breeze],[camera,glint]]) {
    f.addEventListener('pointerenter',play);
    f.addEventListener('focusin',play);
  }
  pair.addEventListener('pointermove',e=>{
    if(!visible||calm.matches||e.pointerType!=='mouse')return;
    const r=pair.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
    branch.style.translate=(13*x)+'px '+(10*y)+'px';
    camera.style.translate=(-10*x)+'px '+(-7*y)+'px';
  },{passive:true});
  pair.addEventListener('pointerleave',()=>{for(const f of [branch,camera])f.style.removeProperty('translate')});
  calm.addEventListener('change',clean);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clean()});
})();
