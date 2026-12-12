/* Music-specific motion. All decorations are silent and optional. */
(() => {
  const q=s=>document.querySelector(s);
  const cal=q('.live-calendar'), album=q('#gallery'), title=q('.gig-head h1');
  if(!cal||!album||!title)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const friends=[...q('#gig-friends').content.querySelectorAll('img')];
  const pal=q('.gig-pal'), follow=q('.cal-feature'), yearButton=q('.cal-year [aria-pressed=true]');
  const clip=q('.cal-modal'), desk=q('.cal-desk'), wave=q('.gig-wave');
  const spring='cubic-bezier(.2,1.29,.27,1)';
  function motion(el,frames,ms=370,delay=0,easing=spring){
    if(!el||reduced.matches||document.hidden)return;
    el.getAnimations().filter(a=>a.id==='concert-motion').forEach(a=>a.cancel());
    const a=el.animate(frames,{duration:ms,delay,fill:'backwards',easing});
    a.id='concert-motion';
  }
  function friend(year,withMotion=true) {
    const index=[0,1,2,4,3,5][2026-year]??0;
    const figure=friends[index].cloneNode(false);
    figure.draggable=false;
    pal.replaceChildren(figure);
    cal.dataset.yr=year;
    if(withMotion)motion(pal,[{opacity:0,transform:'translateY(8px) rotate(-11deg) scale(.76)'},{opacity:1,transform:'none'}],480);
  }
  friend(+(yearButton?.dataset.year||2026),false);
  const activeNodes=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      target.classList.toggle('in-stage',isIntersecting);
      if(isIntersecting&&!target.hasAttribute('data-stage-seen')){
        target.dataset.stageSeen='yes';
        if(target===cal){
          motion(pal,[{opacity:0,transform:'translateY(18px) rotate(-14deg) scale(.8)'},{opacity:1,transform:'none'}],580);
        }
        if(target.matches('.poster-card')){
          const i=[...target.parentElement.children].indexOf(target);
          motion(target.querySelector('.poster-enlarge'),[{opacity:.18,transform:'translateY(24px) rotate('+(i%2?-2:2)+'deg)'},{opacity:1,transform:'none'}],520,(i%3)*70);
        }
      }
    }
  },{threshold:.04});
  document.querySelectorAll('.gig-head,.poster-card,.live-calendar,#gallery,.taste-block').forEach(n=>activeNodes.observe(n));
  cal.addEventListener('gig:month',e=>{
    const {year,dir}=e.detail;
    if(+cal.dataset.yr!==year)friend(year);
    else motion(pal,[{transform:'none'},{transform:'translateY(-6px) rotate('+(dir*5)+'deg)',offset:.45},{transform:'none'}],380,0,'ease');
    motion(q('#cal-date'),[{opacity:0,transform:'perspective(380px) rotateX('+(dir*-67)+'deg)'},{opacity:1,transform:'none'}],340);
    motion(q('.cal-grid'),[{opacity:.4,transform:'perspective(900px) translateY(4px) rotateX('+(dir*9)+'deg)'},{opacity:1,transform:'none'}],380,0,'ease-out');
    cal.querySelectorAll('.cal-ticket').forEach((el,i)=>motion(el,[{opacity:0,transform:'scale(1.4) rotate(-8deg)'},{opacity:1,transform:'none'}],300,115+i*45));
    motion(q('.gig-disc i'),[{rotate:'0deg'},{rotate:(dir*260)+'deg'}],510,0,'ease-in-out');
  });
  function confetti() {
    if(reduced.matches)return;
    const box=q('.cal-modal-bar');
    box.querySelectorAll('.gig-spark').forEach(s=>s.remove());
    for(let i=0;i<9;i++){
      const d=document.createElement('i');
      d.className='gig-spark';d.setAttribute('aria-hidden','true');
      d.style.backgroundColor=['#f3b948','#c2a4d9','#ed8a73','#67ae9a'][i%4];
      d.style.left=(15+(i*7)%52)+'%';
      box.append(d);
      d.animate([{opacity:0,transform:'translateY(-10px)'},{opacity:.9,offset:.18},
        {opacity:0,transform:'translate('+((i-4)*16)+'px,'+(55+12*(i%4))+'px) rotate('+(i*64)+'deg)'}],
        {duration:720,delay:24*i,easing:'ease-out'}).finished.then(()=>d.remove(),()=>d.remove());
    }
  }
  new MutationObserver(()=>{ if(clip.open)confetti() }).observe(clip,{attributes:true,attributeFilter:['open']});
  if(follow)new MutationObserver(()=>{
    motion(follow,[{opacity:.8,transform:'translateY(6px) rotate(-1.5deg)'},{opacity:1,transform:'rotate(2.1deg)'}],380);
  }).observe(follow,{attributes:true,attributeFilter:['data-date']});
  function lights(){
    const running=q('#slide-play').getAttribute('aria-pressed')==='true'&&!q('.album-window').hidden;
    wave.classList.toggle('is-playing',running);
    album.classList.toggle('is-playing',running);
  }
  lights();
  new MutationObserver(lights).observe(q('#slide-play'),{attributes:true,attributeFilter:['aria-pressed']});
  album.addEventListener('gig:shot',()=>{
    if(album.classList.contains('in-stage')){
      motion(q('#current-gig'),[{opacity:.38,transform:'translateY(6px)'},{opacity:1,transform:'none'}],270,0,'ease-out');
      motion(q('#shot-counter'),[{transform:'translateY(-3px)'},{transform:'none'}],300);
    }
  });
  document.querySelectorAll('.year-switch a').forEach(a=>a.addEventListener('click',()=>{
    const report=document.getElementById(a.hash.slice(1));
    motion(report?.querySelector('.letter-copy'),[{opacity:.25,transform:'translateY(12px)'},{opacity:1,transform:'none'}],400);
    motion(report?.querySelector('.gig-letter figure'),[{opacity:.1,transform:'translateX(18px) rotate(2.5deg)'},{opacity:1,transform:'none'}],480,40);
  }));
  const playIntro=()=>{
    motion(title,[{opacity:.2,transform:'translateY(10px)'},{opacity:1,transform:'none'}],480);
    motion(q('.gig-photo'),[{opacity:.12,transform:'translateX(12px)'},{opacity:1,transform:'none'}],560,70);
    q('.gig-head nav').querySelectorAll('a').forEach((a,i)=>motion(a,[{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],360,190+i*58));
  };
  if(!location.hash&&scrollY<120)playIntro();
  const bar=q('.cal-year');
  const tabs=[...bar.querySelectorAll('button')];
  const mark=document.createElement('span');
  mark.className='cal-marker';
  mark.setAttribute('aria-hidden','true');
  bar.append(mark);
  function position(){
    const current=tabs.find(b=>b.getAttribute('aria-pressed')==='true');
    if(!current)return;
    mark.style.width=current.offsetWidth+'px';
    mark.style.transform='translateX('+current.offsetLeft+'px) rotate(-3deg)';
  }
  position();
  new ResizeObserver(position).observe(bar);
  cal.addEventListener('gig:month',position);
  document.fonts.ready.then(position);
})();
