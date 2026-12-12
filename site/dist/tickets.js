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
  function findShow(entry,label) {
    const rows=archive.filter(p=>p.dateLabel.startsWith(entry.date));
    return {entry:{...entry},label,photo:rows.find(p=>p.alt===entry.photo)||rows[0]};
  }
  const shows=buttons.map(b=>{
    const d=b.dataset, show=findShow(d,b.textContent);
    if(d.altDate){
      show.other=findShow({key:d.key,date:d.altDate,stage:d.altStage,photo:d.altPhoto,line:d.altLine,city:d.altCity,
        swapCity:d.city,swapDate:d.date},b.textContent);
      show.entry.swapCity=d.altCity;
      show.entry.swapDate=d.altDate;
    }
    return show;
  });
  const variants=shows.flatMap(s=>s.other?[s,s.other]:[s]);
  const other=q('.stub-other');
  q('.stub-track i').textContent=' / '+String(shows.length).padStart(2,'0');
  let alternate=false;
  const selected=()=>alternate ? shows[active].other : shows[active];
  function caption(node,entry) {
    node.querySelector('span').textContent=entry.stage;
    const control=node.querySelector('.stub-other');
    control.hidden=!entry.swapCity;
    if(entry.swapCity){
      control.textContent='换到'+entry.swapCity;
      control.setAttribute('aria-label','切换到'+entry.swapDate+'的'+entry.swapCity+'场');
    }
  }
  let active=0, running=!reduce.matches, visible=false, hovered=false, timer=0, point=null;
  const glyphs={
    jay:'<path d="M21 83Q100 -2 181 67T40 128Q-10 106 57 51T174 28" stroke-dasharray="2 7"/><path d="M61 98Q72 43 112 40Q95 61 122 78Q78 82 61 98Z" fill="currentColor" opacity=".4"/><path d="M38 129Q78 71 126 47M126 46l-7 14m7-14-16-2"/>'+[ [38,72,9],[120,34,11],[149,113,9],[68,38,5],[48,134,8] ].map(([x,y,n])=>'<path transform="translate('+x+' '+y+') scale('+(n/10)+')" d="M0 -13Q1 -2 11 0Q1 2 0 13Q-1 2 -11 0Q-1 -2 0 -13Z" fill="currentColor"/>').join(''),
    jj:'<g transform="rotate(-14 94 94)"><path d="M19 79V39Q20 21 45 21Q77 21 95 50C111 72 145 44 162 63Q171 71 171 89V102H19Z" fill="currentColor" fill-opacity=".22"/><path d="M26 139v14m133-14v14M19 85H171M19 138V93H171V138Z"/>'+Array.from({length:10},(_,i)=>'<rect class="ivory" style="--k:'+([2,6,1,0,3,7,4,9,8,5][i])+ '" x="'+(20+i*15)+'" y="94" width="14" height="43" rx="1.5" fill="currentColor" fill-opacity=".17" stroke-width=".8"/>').join('')+[1,2,4,5,6,8,9].map(n=>'<rect x="'+(15.7+n*15)+'" y="94" width="8.6" height="26" rx="1.3" fill="currentColor" stroke="none"/>').join('')+'</g>',
    leehom:'<g transform="rotate(-36 95 87)"><path d="M14 87C14 62 38 43 59 53C79 64 72 52 98 56C125 65 124 109 98 118C72 122 79 110 59 121C38 131 14 112 14 87Z" fill="currentColor" fill-opacity=".15"/><circle cx="85" cy="87" r="19"/><circle cx="85" cy="87" r="15"/><path d="M42 73V101M107 78H155L161 74H182V100H161L155 96H107M120 78V96M132 78V96M144 78V96M165 70V74M175 70V74M165 100V104M175 100V104"/>'+[0,1,2,3,4,5].map(i=>'<path class="strings" style="--k:'+i+'" stroke-width="1.1" d="M42 '+(79.5+i*3)+'h132"/>').join('')+'</g>',
    ronghao:'<circle cx="112" cy="68" r="36" fill="currentColor" fill-opacity=".2"/><path d="M21 80Q59 85 85 69L83 81L75 90H38Z" fill="currentColor"/><path d="M51 77V24L76 66L51 72M45 34L25 70L45 68Z"/>'+[0,1,2,3,4].map(i=>'<path class="sea" stroke-width="'+(2.6-i*.31)+'" style="--k:'+i+'" d="M'+(17+i*7)+' '+(97+i*11)+'q'+(13-i)+' -8 '+(26-i*2)+' 0'+('t'+(26-i*2)+' 0').repeat(5)+'"/>').join(''),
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
    const slots=Math.min(buttons.length,Math.max(2,Math.floor((available+gap)/((w<600?70:74)+gap))));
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
      for(const {entry} of variants){
        if(node===credit){
          probe.dataset.venue=entry.city||'';
          caption(probe,entry);
        }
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
  function choose(n,manual=true,swap=false) {
    if(manual)running=false;
    const dir=n===active-1 || (active===0&&n===shows.length-1&&n>1) ? -1 : 1;
    const next=(n+shows.length)%shows.length;
    const changed=active!==next||swap||alternate;
    alternate=swap&&!alternate&&!!shows[next].other;
    active=next;
    const {entry,label,photo:p}=selected();
    ticket.dataset.artist=entry.key;
    singer.textContent=label;
    q('.stub-track b').textContent=String(next+1).padStart(2,'0');
    q('.stub-line').textContent=entry.line;
    q('.stub-open').setAttribute('aria-label','打开'+label+'这场的相册');
    const credit=q('.gig-photo figcaption');
    credit.dataset.venue=entry.city||'';
    caption(credit,entry);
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
  other.addEventListener('click',()=>choose(active,true,true));
  buttons.forEach((b,i)=>b.addEventListener('click',()=>choose(i)));
  holder.querySelectorAll('[data-step-ticket]').forEach(b=>b.addEventListener('click',()=>choose(active+Number(b.dataset.stepTicket))));
  q('.stub-open').addEventListener('click',e=>{
    running=false;refresh();
    document.querySelector('.live-calendar').dispatchEvent(new CustomEvent('gig:open',{detail:{date:selected().entry.date,photo:selected().photo,button:e.currentTarget}}));
  });
  auto.addEventListener('click',()=>{running=!running;hovered=false;refresh()});
  holder.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    if((e.key==='Home'||e.key==='End')&&!bar.contains(e.target))return;
    e.preventDefault();
    choose(e.key==='Home'?0:e.key==='End'?shows.length-1:active+(e.key==='ArrowRight'?1:-1));
    if(bar.contains(e.target)||e.target===other)buttons[active].focus({preventScroll:true});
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


/* The lights are drawn in the tickets' lower margin. The original photograph,
   text, perforations and native controls remain independent of the canvas. */
(() => {
  const pass=document.querySelector('.stub-holder .gig-head');
  if(!pass||!window.CanvasRenderingContext2D)return;
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const cue=document.createElement('button');
  cue.type='button';cue.className='crowd-cue';
  cue.textContent='点亮全场';
  cue.setAttribute('aria-pressed','false');
  cue.setAttribute('aria-label','点亮全场');
  canvas.className='crowd-floor';
  canvas.setAttribute('aria-hidden','true');
  pass.classList.add('has-hall');
  pass.append(canvas);
  pass.querySelector('.stub-open').after(cue);
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  const gels={
    jay:['#ff92ca','#ffb8da','#ff79b0','#ffd6ae'],
    jj:['#8296ff','#66ecff','#bb88ff','#ffc4fb'],
    leehom:['#ffb34b','#ff712e','#ffe2a8','#ffc08f'],
    ronghao:['#61ddff','#b4f8ea','#6db7fa','#aeeaf1'],
    yanzi:['#f89931','#ff6957','#ffe4a6','#ffca49'],
    may:['#8cceff','#858efa','#63f6ff','#e8faff'],
    david:['#ffc462','#ffa367','#ffedaf','#e8a25d'],
    tia:['#e89afe','#ac8dff','#91caff','#f8dfff'],
    gem:['#92f4d9','#26dfc3','#9fea8b','#dcffe9'],
    joker:['#ff6c72','#ff906d','#ffd09c','#fc6469'],
    waa:['#efaadc','#e3cffc','#fff2a6','#a3e7ff']
  };
  let active=false,seen=false,handle=0,started=0,dpr=1,last=0;
  let people=[],haze=[],glows=[],width=0,height=0,artist='',color=[];
  let seed=347;
  const noise=()=>((seed=seed*16807%2147483647)/2147483647);
  const halo=(c)=>{
    const source=document.createElement('canvas');source.width=source.height=52;
    const p=source.getContext('2d'), g=p.createRadialGradient(26,26,0,26,26,26);
    g.addColorStop(0,c+'f7');g.addColorStop(.21,c+'82');g.addColorStop(.55,c+'2a');g.addColorStop(1,c+'00');
    p.fillStyle=g;p.fillRect(0,0,52,52);return source;
  };
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    dpr=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    seed=8951;
    people=[];haze=[];
    for(let i=0;i<Math.max(65,width*.56);i++){
      const x=noise();
      haze.push({x:x*width,y:height*(.41+.26*noise()+.1*Math.sin(x*3.14)),radius:.52+noise()*.73,
        phase:noise()*6.28,col:i%4,light:noise()});
    }
    // Three seating rows with independently pivoted arms, the closest in silhouette.
    for(let row=0;row<3;row++){
      const count=Math.floor(width/(row===2?15:row===1?11:8));
      for(let j=0;j<count;j++){
        const frac=(j+.5+.57*(noise()-.5))/count;
        const size=(.8+noise()*.45)*(.58+row*.23)*Math.min(1.22,height/55);
        const rise=height*(.24-.086*row+.15*noise()+.085*Math.abs(frac*2-1));
        const arm=(4+8*noise())*size;
        people.push({row,col:j%4,x:width*frac,y:height-rise,frac,s:size,
          phase:noise()*6.28,hand:noise()>.5?1:-1,base:.9*(noise()-.5),
          rate:1.9+noise()*.82,arm,wave:noise(),lit:noise()>.42});
      }
    }
    request();
  }
  function gel(){
    if(artist===pass.dataset.artist)return;
    artist=pass.dataset.artist;color=gels[artist]||gels.jay;
    glows=color.map(halo);
    started=performance.now();
    request();
  }
  let touchX=-2, touchAt=-4000;
  function paint(now){
    handle=0;
    if(!seen||document.hidden||!width||!height||document.querySelector('dialog[open]'))return;
    const elapsed=now-started;
    const run=!calm.matches&&(active||elapsed<3150||now-touchAt<1380);
    if(run&&now-last<1000/30-1){handle=requestAnimationFrame(paint);return;}
    last=now;
    const seconds=calm.matches?0:elapsed/1000;
    const t=calm.matches?0:now/1000;
    const onset=calm.matches?1:Math.max(0,Math.min(1,elapsed/460));
    const live=active?onset:0;
    const wave=calm.matches?-1:(active?(seconds%3.8)*.54:seconds*.56)-.3;
    const hand=!calm.matches?Math.max(0,1-(now-touchAt)/1300):0;
    const glowAt=f=>{
      const u=(wave-f)*4.9;
      const v=(f-touchX)*6.8;
      return Math.min(1,1/(1+u*u*u*u)+hand/(1+v*v));
    };
    ctx.clearRect(0,0,width,height);
    const vignette=ctx.createLinearGradient(0,0,0,height);
    vignette.addColorStop(0,'#170e2400');vignette.addColorStop(.55,'#1f0d2f58');vignette.addColorStop(1,'#100e1ae8');
    ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation='lighter';
    for(const p of haze){
      const power=(.4+.17*Math.sin(t*2+p.phase)+.22*live+.29*glowAt(p.x/width))*(.3+.62*p.light);
      ctx.globalAlpha=Math.min(.99,power);
      ctx.fillStyle=color[p.col];
      ctx.fillRect(p.x,p.y,p.radius,p.radius*1.1);
    }
    ctx.lineCap='round';
    for(let i=0;i<people.length;i++){
      const p=people[i],s=p.s,col=p.col;
      const energy=glowAt(p.frac);
      const sway=(.32+.22*live)*Math.sin(t*p.rate+p.phase+.64*energy);
      const lift=Math.min(1,energy*.8+.4*live);
      const x=p.x+sway*.61, y=p.y-(1.3+p.wave*2.1)*lift*s;
      const body=p.row===2?'#120f1a':p.row===1?'#211a28':'#281930';
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.68+p.row*.14;
      ctx.fillStyle=body;
      ctx.beginPath();
      ctx.arc(x,y,4.15*s,0,Math.PI*2);
      ctx.moveTo(x-8*s,height+5);
      ctx.quadraticCurveTo(x-9*s,y+2*s,x,y+3*s);
      ctx.quadraticCurveTo(x+9*s,y+1.5*s,x+8*s,height+5);
      ctx.fill();
      if(!p.lit&&!active)continue;
      const theta=p.base+sway;
      const fromX=x+3*p.hand*s, fromY=y+7*s;
      const tipX=fromX+(p.hand*3+Math.sin(theta)*5)*s;
      const tipY=y+1.6*s-p.arm*(.44+.65*lift);
      ctx.strokeStyle=body;ctx.lineWidth=2.7*s;
      ctx.beginPath();ctx.moveTo(fromX,fromY);ctx.lineTo(tipX+.8*s*p.hand,fromY-2*s);ctx.lineTo(tipX,tipY);ctx.stroke();
      if(!p.lit&&live<.02)continue;
      const len=s*(5+p.wave*4+lift*3),tx=tipX+Math.sin(theta)*len,ty=tipY-Math.cos(theta)*len;
      const brightness=Math.min(.9,.35+live*.19+.33*energy+.12*Math.cos(t*2+p.phase))*(p.lit?1:live);
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=brightness*.55;
      const r=len*(.93+lift*.44);
      ctx.drawImage(glows[col],(tx+tipX)/2-r,(ty+tipY)/2-r,2*r,2*r);
      ctx.globalAlpha=brightness;
      ctx.strokeStyle=color[col];ctx.lineWidth=Math.max(1,s*2.06);
      ctx.beginPath();ctx.moveTo(tipX,tipY);ctx.lineTo(tx,ty);ctx.stroke();
      ctx.globalAlpha=brightness*(.34+.27*energy);
      ctx.lineWidth=Math.max(.6,s*.84);ctx.strokeStyle='#fffbee';ctx.stroke();
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    if(run)handle=requestAnimationFrame(paint);
  }
  function request(){
    if(!handle&&seen&&!document.hidden)handle=requestAnimationFrame(paint);
  }
  cue.addEventListener('click',()=>{
    active=!active;
    cue.setAttribute('aria-pressed',String(active));
    cue.textContent=active?'收起灯海':'点亮全场';
    cue.setAttribute('aria-label',cue.textContent);
    started=performance.now();
    request();
  });
  pass.addEventListener('pointermove',e=>{
    if(calm.matches||!seen||e.pointerType!=='mouse')return;
    const box=pass.getBoundingClientRect();
    touchX=(e.clientX-box.left)/box.width;touchAt=performance.now();request();
  },{passive:true});
  new IntersectionObserver(([e])=>{
    seen=e.isIntersecting;
    if(seen){started=performance.now();request()}
    else {cancelAnimationFrame(handle);handle=0}
  }).observe(pass);
  new MutationObserver(gel).observe(pass,{attributes:true,attributeFilter:['data-artist']});
  new MutationObserver(request).observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',request);
  calm.addEventListener('change',request);
  new ResizeObserver(resize).observe(canvas);
  gel();resize();
})();
