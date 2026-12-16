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
    + '<svg class="folio-up" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="currentColor" stroke="#fffbee" stroke-width="2"/><path d="M13 18.3V7.8m-4.8 4.8 4.8-4.8 4.8 4.8" fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3"/></svg>';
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
  const targets = '.album-controls button,.cal-pager button,.cal-year button,.field-copy,.shelf-star,.cal-toggle,.cal-turn,.shelf-reset,.quiz-next,.choices button,.draw-button';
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
    const projectPath=/(?:^|[/?=])work(?:\/|%2F)([\w-]+)(?:\.html)?(?=[?#]|$)/i;
    document.querySelectorAll('.work-card a').forEach(a=>{
      const key=a.getAttribute('href').match(projectPath);
      const title=a.querySelector('h3');
      if (key&&title) title.style.viewTransitionName='jw-title-'+clean(key[1]);
    });
    const path=new URL(location.href).searchParams.get('p')||location.pathname;
    const active=path.match(projectPath);
    const heading=document.querySelector('main h1');
    if (active&&heading) heading.style.viewTransitionName='jw-title-'+clean(active[1]);
  }
  labelPair();
  // Keep the hit area still. The portrait peeks up at the last page.
  if (Element.prototype.animate) {
    const chip=top.querySelector('.folio-portrait');
    let atEnd=false, lift;
    const bounce=(leave=false)=>{
      if(reduce.matches||top.inert||document.hidden)return;
      lift?.cancel();
      lift=chip.animate(leave?[
        {translate:'0 0',scale:'1'},{translate:'0 3px',scale:'1.05 .9',offset:.13},
        {translate:'0 -12px',scale:'.96 1.06',offset:.41},{translate:'0 0',scale:'1'}
      ]:[
        {translate:'0 0',rotate:'0deg'},{translate:'-3px -4px',rotate:'-11deg',offset:.29},
        {translate:'0 -2px',rotate:'7deg',offset:.63},{translate:'0 0',rotate:'0deg'}
      ],{duration:leave?470:625,easing:'ease-in-out'});
    };
    top.addEventListener('click',()=>bounce(true));
    window.addEventListener('scrollend',()=>{
      const rest=scroller.scrollHeight-scroller.scrollTop-scroller.clientHeight;
      if(rest<3&&!atEnd){atEnd=true;bounce()}
      if(rest>scroller.clientHeight*.7)atEnd=false;
    });
    reduce.addEventListener('change',()=>lift?.cancel());
  }

})();


/* A brief pulse follows the existing arrow paths in each project diagram.
   Geometry is in the original SVG viewBox. It stays out of the zoom viewer. */
(() => {
  const images=[...document.querySelectorAll('img[data-ink-steps]')];
  if(!images.length||!window.IntersectionObserver||!Element.prototype.animate)return;
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const ns='http://www.w3.org/2000/svg';
  const active=new Map(), last=new WeakMap(), visible=new Set();
  function clear(img) {
    const sheet=active.get(img);
    if(!sheet)return;
    active.delete(img);
    sheet.remove();
  }
  function reset(){images.forEach(clear)}
  function follow(img,again=false) {
    if(quiet.matches||active.has(img)||!visible.has(img)||document.hidden||!img.naturalWidth||
      document.querySelector('dialog[open]')||img.clientWidth<1)return;
    const elapsed=performance.now()-(last.get(img)??-Infinity);
    if(elapsed<(again?5200:28000))return;
    last.set(img,performance.now());
    const host=img.parentElement;
    const [box,...groups]=img.dataset.inkSteps.split('|');
    if(getComputedStyle(host).position==='static')host.classList.add('ink-origin');
    const css=getComputedStyle(img), n=k=>parseFloat(css[k])||0;
    const x=img.offsetLeft+img.clientLeft+n('paddingLeft'), y=img.offsetTop+img.clientTop+n('paddingTop');
    const width=img.clientWidth-n('paddingLeft')-n('paddingRight');
    const height=img.clientHeight-n('paddingTop')-n('paddingBottom');
    const sheet=document.createElementNS(ns,'svg');
    sheet.setAttribute('aria-hidden','true');
    sheet.setAttribute('focusable','false');
    sheet.setAttribute('viewBox',box);
    sheet.setAttribute('class','ink-flow');
    Object.assign(sheet.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
    active.set(img,sheet);
    host.append(sheet);
    const interval=Math.min(425,Math.max(220,3050/groups.length));
    let end, finish=0;
    for(const [i,group] of groups.entries()) {
      for(const arc of group.match(/M[^M]+/g)||[]){
        const path=document.createElementNS(ns,'path');
        path.setAttribute('d',arc);
        path.setAttribute('pathLength','100');

        sheet.append(path);
        const length=path.getTotalLength();
        const trail=Math.max(5,Math.min(43,6800/Math.max(1,length)));
        path.setAttribute('stroke-dasharray',trail+' 130');
        const delay=i*interval+110, duration=Math.max(interval*1.62,Math.min(length*1.2,1000));
        const ink=path.animate([
          {strokeDashoffset:String(trail+1),opacity:0},
          {strokeDashoffset:String(trail*.85-15),opacity:.95,offset:.15},
          {strokeDashoffset:String(trail*.2-80),opacity:.95,offset:.8},
          {strokeDashoffset:'-101',opacity:0}
        ],{delay,duration,fill:'both',easing:'linear'});
        if(delay+duration>=finish){finish=delay+duration;end=ink}
      }
    }
    if(end)end.onfinish=()=>{if(active.get(img)===sheet)clear(img)};
    else clear(img);
  }
  const watch=new IntersectionObserver(entries=>{
    for(const e of entries){
      const img=e.target;
      if (e.isIntersecting&&e.intersectionRatio>=.32){
        visible.add(img); follow(img);
      }else{
        visible.delete(img);
        if(!e.isIntersecting)clear(img);
      }
    }
  },{threshold:[0,.32]});
  images.forEach(img=>{
    watch.observe(img);
    img.addEventListener('load',()=>follow(img));
    img.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')follow(img,true)});
    img.parentElement.addEventListener('focusin',()=>follow(img,true));
  });
  window.addEventListener('resize',reset,{passive:true});
  quiet.addEventListener('change',reset);
  document.addEventListener('visibilitychange',reset);
  document.addEventListener('toggle',e=>{if(e.target.matches('dialog[open]'))reset()},true);
})();


/* The neighbouring prints react to the selected portrait without moving
   any clickable bounds or changing the order of the sixteen results. */
(() => {
  const rack=document.querySelector('.grti-images');
  if(!rack||!Element.prototype.animate)return;
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  const tones=[...rack.querySelectorAll('figure img')];
  const waves=new Map();
  function ripple(img) {
    if(calm.matches||!img.offsetWidth||document.hidden||document.querySelector('dialog[open]'))return;
    const rect=img.parentElement.getBoundingClientRect();
    for(const peer of tones){
      const box=peer.parentElement.getBoundingClientRect();
      const x=(box.x-rect.x)/rect.width,y=(box.y-rect.y)/rect.height;
      const d=Math.hypot(x,y);
      if(!d||d>1.8||waves.has(peer)) continue;
      const size=rect.width<175?3:5;
      const motion=peer.animate([
        {translate:'0 0',rotate:'0deg'},
        {translate:x*size/d+'px '+y*size/d+'px',rotate:(x-y)*.72+'deg',offset:.31},
        {translate:'0 0',rotate:'0deg'}
      ],{duration:545,delay:(d-1)*160,easing:'ease-in-out'});
      waves.set(peer,motion);
      motion.onfinish=motion.oncancel=()=>waves.delete(peer);
    }
  }
  for(const img of tones){
    img.parentElement.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')ripple(img)});
    img.parentElement.addEventListener('focusin',()=>ripple(img));
  }
  calm.addEventListener('change',()=>waves.forEach(a=>a.cancel()));
})();
