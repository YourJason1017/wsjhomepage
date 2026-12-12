(() => {
  'use strict';
  const holder=document.querySelector('.stub-holder');
  if(!holder)return;
  const q=s=>holder.querySelector(s);
  const buttons=[...holder.querySelectorAll('.stub-name')];
  const bar=q('.stub-menu'), auto=q('.stub-auto'), ticket=q('.gig-head');
  const singer=q('.stub-singer'), photo=q('.gig-photo img'), date=q('.gig-photo time');
  const pattern=q('.stub-pattern');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const archive=window.concertArchive.photos;
  // The data URL of a photo differs in the one-file edition, so match the
  // actual catalog entry by its date and public description.
  const shows=buttons.map(b=>{
    const rows=archive.filter(p=>p.dateLabel.startsWith(b.dataset.date));
    return {entry:b.dataset,label:b.textContent,photo:rows.find(p=>p.alt===b.dataset.photo)||rows[0]};
  });
  let active=0, running=!reduce.matches, visible=false, hovered=false, timer=0, point=null;
  const glyphs={
    jay:'<path d="M21 83Q100 -2 181 67T40 128Q-10 106 57 51T174 28" stroke-dasharray="2 7"/><path d="M61 98Q72 43 112 40Q95 61 122 78Q78 82 61 98Z" fill="currentColor" opacity=".4"/><path d="M38 129Q78 71 126 47M126 46l-7 14m7-14-16-2"/>'+[ [38,72,9],[120,34,11],[149,113,9],[68,38,5],[48,134,8] ].map(([x,y,n])=>'<path transform="translate('+x+' '+y+') scale('+(n/10)+')" d="M0 -13Q1 -2 11 0Q1 2 0 13Q-1 2 -11 0Q-1 -2 0 -13Z" fill="currentColor"/>').join(''),
    yanzi:'<path d="M31 100A65 65 0 0 1 161 100" fill="currentColor" opacity=".36"/><circle cx="96" cy="96" r="65" stroke-dasharray="209 220" transform="rotate(180 96 96)"/>'+Array.from({length:7},(_,i)=>'<path d="M'+(23+i*7)+' '+(100+i*7)+'h'+(146-i*14)+'"/>').join('')+'<path d="M22 51q14-6 22 6 2-12 16-11m65 24q9-4 16 1 1-8 12-12"/>',
    may:Array.from({length:5},(_,i)=>'<ellipse cx="98" cy="84" rx="85" ry="'+(16+i*2)+'" transform="rotate('+(i*36+11)+' 98 84)"/>').join('')+'<circle cx="98" cy="84" r="7" fill="currentColor"/><circle cx="42" cy="121" r="5" fill="currentColor"/>',
    david:Array.from({length:7},(_,i)=>'<circle cx="95" cy="90" r="'+(34+i*7)+'" opacity="'+(.25+.1*i)+'"/>').join('')+'<circle cx="95" cy="90" r="27" fill="currentColor" opacity=".5"/><circle cx="95" cy="90" r="5"/><path stroke-width="4" d="M175 25v59l-23 32m-4-3 9 6-9 10-10-6Z"/>',
    tia:'<path d="M123 18A71 71 0 1 0 164 124A60 60 0 0 1 123 18Z" fill="currentColor" opacity=".43"/><circle cx="97" cy="87" r="73" stroke-dasharray="2 6"/><path d="M10 119l37-36 36 31 30-24 32 22 37-26M125 27l7 16 17 7-17 5-7 19-5-19-19-5 18-7Z"/>',
    gem:'<path d="M23 65L57 27H139L170 65 97 151ZM23 65H170M57 27l18 38 22 86 23-86 19-38M75 65l22-38 23 38M23 65l48-1 26 87M169 65l-48-1-24 87"/><path d="M32 17v24m-12-12h24m105 86v26m-13-13h26"/>',
    joker:'<path d="M19 68l30 55h97l25-55-39 13-36-46-34 46Z" fill="currentColor" opacity=".32"/><path d="M19 68l30 55h97l25-55-39 13-36-46-34 46ZM50 134h95M96 56l14 21-14 22-14-22Z"/><circle cx="96" cy="22" r="6"/><circle cx="15" cy="56" r="6"/><circle cx="176" cy="56" r="6"/>',
    waa:'<circle cx="98" cy="92" r="36" fill="currentColor" opacity=".38"/><circle cx="98" cy="92" r="36"/><path d="M79 89q3-15 18-16M20 115Q93 193 173 115M24 125Q93 205 169 125"/>'+[[37,46,21],[146,41,13],[160,90,22],[83,22,9],[42,90,9]].map(([x,y,r])=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>').join('')
  };
  function draw(mark){
    pattern.innerHTML='<svg width="190" height="174" viewBox="0 0 190 174" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">'+glyphs[mark]+'</svg>';
  }
  // Reserve the tallest note and venue line. Switching a pass won't move the controls.
  let measured=-1;
  function measure(force=false) {
    const w=holder.clientWidth;
    if(!w || (!force && measured===w))return;
    measured=w;
    const gap=parseFloat(getComputedStyle(bar).columnGap);
    const available=bar.clientWidth-6;
    const slots=Math.min(buttons.length,Math.max(2,Math.floor((available+gap)/((w<600?70:91)+gap))));
    const size=(available-gap*(slots-1))/slots;
    bar.style.setProperty('--artist-width',size+'px');
    const note=q('.stub-line'),credit=q('.gig-photo figcaption');
    for(const node of [note,credit]){
      const probe=node.cloneNode(true);
      const width=node.getBoundingClientRect().width;
      Object.assign(probe.style,{position:'absolute',pointerEvents:'none',visibility:'hidden',width:width+'px',minHeight:'0px',height:'auto'});
      probe.setAttribute('aria-hidden','true');
      node.after(probe);
      let height=0;
      for(const {entry} of shows){
        if(node===credit)probe.querySelector('span').textContent=entry.stage;
        else probe.textContent=entry.line;
        height=Math.max(height,probe.getBoundingClientRect().height);
      }
      probe.remove();
      node.style.minHeight=Math.ceil(height)+'px';
    }
    bar.scrollLeft=Math.max(0,Math.min(buttons.length-slots,active-Math.floor(slots/2)))*(size+gap);
  }
  function move(node,dir,i){
    if(reduce.matches||!node)return;
    node.getAnimations().filter(a=>a.id==='stub-swap').forEach(a=>a.cancel());
    const a=node.animate([{opacity:.12,transform:'perspective(850px) translateX('+(i===1?18*dir:dir*10)+'px) rotateY('+(-dir*5)+'deg)'},{opacity:1,transform:'none'}],
    {duration:420,delay:i*42,easing:'cubic-bezier(.15,.77,.22,1)',fill:'backwards'});
    a.id='stub-swap';
  }
  function refresh(){
    clearTimeout(timer);
    const focus=holder.contains(document.activeElement)&&document.activeElement!==auto;
    const ready=visible&&running&&!hovered&&!document.hidden&&!focus&&!document.querySelector('dialog[open]');
    auto.setAttribute('aria-pressed',String(running));
    auto.setAttribute('aria-label',running?'暂停自动换票':'自动换票');
    auto.title=auto.getAttribute('aria-label');
    if(ready) timer=setTimeout(()=>choose(active+1,false),9500);
  }
  function choose(n,manual=true) {
    if(manual)running=false;
    const dir=n===active-1 || (active===0&&n===shows.length-1&&n>1) ? -1 : 1;
    const next=(n+shows.length)%shows.length;
    const changed=active!==next;
    active=next;
    const {entry,label,photo:p}=shows[next];
    ticket.dataset.artist=entry.key;
    singer.textContent=label;
    q('.stub-track b').textContent=String(next+1).padStart(2,'0');
    q('.stub-line').textContent=entry.line;
    q('.stub-open').setAttribute('aria-label','打开'+label+'这场的相册');
    q('.gig-photo figcaption span').textContent=entry.stage;
    date.textContent=entry.date;
    date.dateTime=entry.date.replaceAll('.','-');
    photo.alt=p.alt;
    photo.src=p.src;
    photo.setAttribute('aria-label','放大'+label+'现场照片');
    photo.width=p.w; photo.height=p.h;
    draw(entry.key);
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===next)));
    const button=buttons[next];
    const step=(buttons[1].offsetLeft-buttons[0].offsetLeft);
    const visibleCount=Math.round((bar.clientWidth-6)/step);
    const first=Math.max(0,Math.min(buttons.length-visibleCount,next-Math.floor(visibleCount/2)));
    bar.scrollTo({left:step*first,behavior:reduce.matches?'instant':'smooth'});
    if(changed){
      [singer,photo,pattern,q('.stub-line')].forEach((el,i)=>move(el,dir,i));
      if(manual)q('.stub-announce').textContent=label+'，'+entry.date+'，'+entry.stage;
    }
    refresh();
  }
  buttons.forEach((b,i)=>b.addEventListener('click',()=>choose(i)));
  holder.querySelectorAll('[data-step-ticket]').forEach(b=>b.addEventListener('click',()=>choose(active+Number(b.dataset.stepTicket))));
  q('.stub-open').addEventListener('click',e=>{
    running=false;refresh();
    document.querySelector('.live-calendar').dispatchEvent(new CustomEvent('gig:open',{detail:{date:shows[active].entry.date,photo:shows[active].photo,button:e.currentTarget}}));
  });
  auto.addEventListener('click',()=>{running=!running;hovered=false;refresh()});
  holder.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    if((e.key==='Home'||e.key==='End')&&!bar.contains(e.target))return;
    e.preventDefault();
    choose(e.key==='Home'?0:e.key==='End'?shows.length-1:active+(e.key==='ArrowRight'?1:-1));
    if(bar.contains(e.target))buttons[active].focus({preventScroll:true});
  });
  ticket.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovered=true;refresh()}});
  ticket.addEventListener('pointerleave',()=>{hovered=false;refresh()});
  holder.addEventListener('focusin',refresh);
  holder.addEventListener('focusout',()=>requestAnimationFrame(refresh));
  ticket.addEventListener('touchstart',e=>{point=e.touches.length===1?e.touches[0]:null;},{passive:true});
  ticket.addEventListener('touchcancel',()=>{point=null});
  ticket.addEventListener('touchend',e=>{
    if(!point||!e.changedTouches.length)return;
    const x=e.changedTouches[0].clientX-point.clientX,y=e.changedTouches[0].clientY-point.clientY;
    point=null;
    if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.45) choose(active+(x>0?-1:1));
  },{passive:true});
  new IntersectionObserver(([e])=>{visible=e.isIntersecting&&e.intersectionRatio>=.28;refresh()},{threshold:[0,.28]}).observe(ticket);
  const modalChange=new MutationObserver(refresh);
  modalChange.observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',refresh);
  reduce.addEventListener('change',()=>{if(reduce.matches){running=false;refresh()}});
  measure(true);
  new ResizeObserver(()=>measure()).observe(holder);
  document.fonts.ready.then(()=>measure(true));
  choose(0,false);
})();
