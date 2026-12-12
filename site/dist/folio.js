/* Shared interaction layer for the standalone and multi-file editions. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const top = document.createElement('button');
  top.className = 'folio-top';
  top.type = 'button';
  top.setAttribute('aria-label','回到顶部');
  top.title = '回到顶部';
  top.innerHTML = '<span class="folio-portrait" aria-hidden="true"></span>'
    + '<svg class="folio-ring" viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke="currentColor"><circle class="folio-track" cx="28" cy="28" r="26"/><circle class="folio-ink" cx="28" cy="28" r="26" pathLength="1" transform="rotate(-90 28 28)"/></svg>'
    + '<svg class="folio-up" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="currentColor" stroke="#fffbee" stroke-width="2"/><path d="M13 18.3V7.8m-4.8 4.8 4.8-4.8 4.8 4.8" fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3"/></svg>'
    + '<svg class="folio-spark" viewBox="0 0 22 26" aria-hidden="true"><path d="M9 0Q10 9 17 10Q10 11 9 20Q8 11 1 10Q8 9 9 0Z" fill="#f9c757" stroke="#904724"/><path d="M17 16Q18 20 21 21Q18 22 17 26Q16 22 13 21Q16 20 17 16Z" fill="#a64725"/></svg>';
  top.inert = true;
  document.body.append(top);
  const ring = top.querySelector('.folio-ink');
  const scroller = document.scrollingElement || document.documentElement;
  let queued = false;
  function paint() {
    queued = false;
    const y = Math.max(0, scroller.scrollTop);
    const max = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
    const visible = y > Math.min(185, scroller.clientHeight * .32, max * .48);
    if (top.inert === visible) {
      top.inert = !visible;
      top.classList.toggle('is-visible',visible);
    }
    if (visible) ring.style.strokeDashoffset = String(Math.max(0, 1 - y / max));
  }
  function requestPaint() {
    if (!queued) { queued = true; requestAnimationFrame(paint); }
  }
  window.addEventListener('scroll', requestPaint, {passive:true});
  window.addEventListener('pageshow', requestPaint);
  window.addEventListener('resize', requestPaint);
  if ('ResizeObserver' in window) new ResizeObserver(requestPaint).observe(document.body);
  paint();
  top.addEventListener('click', () => {
    const first = document.querySelector('.site-header .brand, .skip-link, main h1, h1');
    if (first) {
      if (first.tabIndex < 0) first.setAttribute('tabindex','-1');
      first.focus({preventScroll:true});
    }
    window.scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'});
  });

  // Ink blooms only for deliberate actions. Keep text links and image controls clean.
  const targets = '.filters button,.album-controls button,.cal-pager button,.cal-year button,.field-copy,.shelf-star,.cal-toggle,.cal-turn,.shelf-reset,.quiz-next,.choices button,.draw-button';
  document.addEventListener('click', e => {
    if (reduce.matches || !(e.target instanceof Element)) return;
    const btn=e.target.closest(targets);
    if (!btn || btn.disabled || !btn.getClientRects().length) return;
    const rect=btn.getBoundingClientRect();
    const drop=document.createElement('span');
    drop.setAttribute('aria-hidden','true');
    drop.className='folio-drop';
    const size = Math.max(rect.width,rect.height)*2;
    Object.assign(drop.style,{width:size+'px',height:size+'px',
      left:(e.detail?e.clientX-rect.left:rect.width/2)+'px',top:(e.detail?e.clientY-rect.top:rect.height/2)+'px'});
    btn.append(drop);
    drop.animate([{transform:'translate(-50%,-50%) scale(.04)',opacity:.21},
      {transform:'translate(-50%,-50%) scale(1)',opacity:0}],{duration:460,easing:'ease-out'}).finished.then(()=>drop.remove(),()=>drop.remove());
  });
  // Highlights live on the frame only, never on body copy.
  document.querySelectorAll('.art-frame,.field-index a,.shelf-card,.album-controls button').forEach(el=>{
    const isFrame=el.matches('.art-frame');
    const isControl=el.matches('.album-controls button');
    if (isFrame) {
      const gloss=document.createElement('span');
      gloss.className='folio-gloss';
      gloss.setAttribute('aria-hidden','true');
      el.append(gloss);
    }
    let raf=0;
    el.addEventListener('pointermove',event=>{
      if (!pointer.matches || reduce.matches || event.pointerType==='touch') return;
      cancelAnimationFrame(raf);
      raf=requestAnimationFrame(()=>{
        const r = el.getBoundingClientRect();
        const x=(event.clientX-r.left)/r.width-.5, y=(event.clientY-r.top)/r.height-.5;
        el.style.setProperty('--gloss-x',(50+100*x)+'%');
        el.style.setProperty('--gloss-y',(50+100*y)+'%');
        if (isFrame) {
          el.style.setProperty('--tilt-x',(-4.6*y)+'deg');
          el.style.setProperty('--tilt-y',(5.8*x)+'deg');
        } else if (isControl) {
          el.style.translate=(x*9)+'px '+(y*9)+'px';
        }
      });
    },{passive:true});
    el.addEventListener('pointerleave',()=>{
      cancelAnimationFrame(raf);
      ['--tilt-x','--tilt-y','translate','--gloss-x','--gloss-y'].forEach(key=>el.style.removeProperty(key));
    });
  });
  // Pair the short project title in the index with the same project's heading.
  function labelPair(){
    if (reduce.matches) return;
    const clean=s=>s.replace(/[^a-z0-9-]/gi,'');
    document.querySelectorAll('.work-card a').forEach(a=>{
      const key=a.getAttribute('href').match(/(?:work\/|work%2F)([\w-]+)\.html/i);
      const title=a.querySelector('h3');
      if (key&&title) title.style.viewTransitionName='jw-title-'+clean(key[1]);
    });
    const path=new URL(location.href).searchParams.get('p')||location.pathname;
    const active=path.match(/work\/([\w-]+)\.html/i);
    const heading=document.querySelector('main h1');
    if (active&&heading) heading.style.viewTransitionName='jw-title-'+clean(active[1]);
  }
  labelPair();
})();
