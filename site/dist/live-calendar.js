(() => {
  'use strict';
  const root=document.querySelector('.live-calendar');
  const photos=window.concertArchive?.photos;
  if (!root || !photos?.length) return;
  const get=s=>root.querySelector(s), all=s=>Array.from(root.querySelectorAll(s));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const n2=n=>String(n).padStart(2,'0');
  function el(tag,name,text) {
    const node=document.createElement(tag);
    if (name) node.className=name;
    if (text!=null) node.textContent=text;
    return node;
  }
  function control(name,label,action) {
    const b=el('button',name);
    b.type='button';
    b.setAttribute('aria-label',label);
    b.addEventListener('click',action);
    return b;
  }
  function animate(node,from,duration=280,delay=0) {
    if(reduced.matches) return;
    node.getAnimations().filter(a=>a.id==='cal-in').forEach(a=>a.cancel());
    const a=node.animate([from,{opacity:1,transform:'none'}],{
      duration,delay,fill:'backwards',easing:'cubic-bezier(.19,.82,.22,1)'
    });
    a.id='cal-in';
  }
  const links=Array.from(document.querySelectorAll('a[data-gig]'));
  const catalog=[];
  // Reuse the artist ink on every appearance, even across touring years.
  const palette = new Map(Array.from(document.querySelectorAll('.stub-name'), button =>
    [button.textContent.trim(), button.style.getPropertyValue('--stub-dot')]));
  function tint(node, gig) {
    const ink = palette.get(gig.short);
    if (ink) node.style.setProperty('--show-ink', ink);
    else node.style.removeProperty('--show-ink');
    node.classList.toggle('artist-ink', Boolean(ink));
  }
  for(const p of get('#cal-letters').content.querySelectorAll('p')) {
    const link=links.find(a=>a.hash==='#show-'+p.dataset.key);
    if (!link) continue;
    const date=link.dataset.gig;
    const shots=photos.filter(s=>s.dateLabel.slice(0,10)===date && (!link.dataset.event || s.event===link.dataset.event));
    if(!shots.length)continue;
    const [year,month,day]=date.split('.').map(Number);
    catalog.push({year,month,day,date,hash:link.hash,shots,title:shots[0].event,
      short:p.dataset.short,words:p.textContent,bill:p.dataset.bill});
  }
  if(!catalog.length) return;
  const years=[...new Set(catalog.map(g=>g.year))];
  const start=years[0]*12+1,end=years.at(-1)*12+12;
  let year=years.at(-1), month=catalog.at(-1).month;
  const choices=all('.cal-year button');
  const modal=get('.cal-modal');
  const days=get('.cal-grid tbody');
  const monthBar=get('.cal-month');
  const summary=get('.cal-summary');
  const cards=get('.cal-list');
  const full=get('.cal-register');
  const drawer=get('.cal-all');
  let featured;
  const print = control('cal-feature','打开演出相册',()=>{ if (featured) openAlbum(featured,print) });
  print.setAttribute('aria-haspopup','dialog');
  const still=el('img'), printLabel=el('span');
  still.loading='lazy';
  print.append(still,printLabel);
  cards.after(print);
  function feature(g){
    if (!g || g===featured)return;
    featured=g;
    const p=g.shots.find(x=>x.w>x.h && /焰火|纸屑|手写/.test(x.alt))||g.shots.find(x=>x.w>x.h)||g.shots[0];
    still.src=p.src;
    still.alt=p.alt;
    printLabel.textContent=g.short+'　↗';
    print.setAttribute('aria-label','打开相册，'+g.title);
    animate(still,{opacity:.36,transform:'scale(.985)'},260);
    print.dataset.date=g.date;
  }
  function highlight(button,g){
    button.addEventListener('pointerenter',()=>feature(g));
    button.addEventListener('focus',()=>feature(g));
  }
  const back=get('[data-shift="-1"]'),forward=get('[data-shift="1"]');
  const showName=get('#cal-show'), hero=get('.cal-open img'),rail=get('.cal-strip');
  const toggleBox=get('.cal-toggle-wrap');
  let current,index=0, opener;
  const monthButtons=Array.from({length:12},(_,i)=>{
    const b=control('','',()=>setMonth(year,i+1));
    b.append(el('span','',String(i+1)));
    monthBar.append(b);
    return b;
  });
  const related=g=>catalog.filter(x=>x.date===g.date);
  function counter(node,count,unit) {
    const num=el('b','',count);
    node.replaceChildren(num,document.createTextNode(unit));
    if (reduced.matches)return;
    let start;
    function tick(now){
      if(!num.isConnected)return;
      start??=now;
      const p=Math.min(1,(now-start)/430);
      num.textContent=Math.round(count*(1-(1-p)**3));
      if(p<1)requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  function listing(g,bill) {
    const row=control('cal-row',g.date+' '+g.title+'，打开相册',()=>openAlbum(g,row));
    tint(row,g);
    row.setAttribute('aria-haspopup','dialog');
    const stamp=el('time','',g.date.slice(5));
    stamp.dateTime=g.date.replaceAll('.','-');
    const label=el('span','cal-row-text');
    label.append(el('span','',g.short));
    if(bill && g.bill)label.append(el('small','',g.bill));
    const arrow=el('span','cal-row-arrow','↗');arrow.setAttribute('aria-hidden','true');
    row.append(stamp,label,arrow);
    if(!bill)highlight(row,g);
    return row;
  }
  function setYear(y) {
    const wanted=catalog.filter(g=>g.year===y);
    if(!wanted.length)return;
    const tally=Array(13).fill(0);
    for(const g of wanted)tally[g.month]++;
    const peak=y===years.at(-1)?wanted.at(-1).month:tally.indexOf(Math.max(...tally));
    setMonth(y, peak);
  }
  function setMonth(y,m,init=false) {
    if(y*12+m<start || y*12+m>end) return;
    if (m===0) { m=12; y--; }
    if (m===13) { m=1; y++; }
    const dir=y*12+m>=year*12+month?1:-1;
    const yearChanged=init||y!==year;
    year=y; month=m;
    const inYear=catalog.filter(g=>g.year===year);
    const inMonth=inYear.filter(g=>g.month===month);
    choices.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.year===year)));
    back.disabled=year*12+month<=start;
    forward.disabled=year*12+month>=end;
    get('#cal-date').textContent=year+' 年 '+month+' 月';
    monthButtons.forEach((b,i)=>{
      const n=inYear.filter(g=>g.month===i+1).length;
      b.setAttribute('aria-label',(i+1)+' 月，'+(n?n+' 场演出':'没有演出记录'));
      b.classList.toggle('has-show',n>0);
      b.setAttribute('aria-pressed',String(i+1===month));
    });
    if(yearChanged){
      counter(get('[data-cal-total]'),inYear.length,' 场演出');
      counter(get('[data-cal-photos]'),inYear.reduce((t,g)=>t+g.shots.length,0),' 张影像');
      drawer.querySelector('summary').textContent=year+' 年全部场次';
      full.replaceChildren(...inYear.map(g=>listing(g,true)));
    }
    const offset=(new Date(year,month-1,1).getDay()+6)%7;
    const amount=new Date(year,month,0).getDate();
    const frag=document.createDocumentFragment();
    const rows=Math.ceil((amount+offset)/7);
    for(let w=0;w<rows;w++) {
      const tr=el('tr');frag.append(tr);
      for(let k=0;k<7;k++){
        const day=w*7+k-offset+1, td=el('td');tr.append(td);
        const entries=inMonth.filter(g=>g.day===day);
        if(day<1 || day>amount){td.className='cal-blank';continue;}
        if (!entries.length){td.append(el('span','cal-number',day));continue;}
        const g=entries[0];
        const b=control('cal-ticket',g.date+'，'+entries.map(x=>x.short).join('、')+'，打开相册',()=>openAlbum(g,b));
        b.setAttribute('aria-haspopup','dialog');
        tint(b,g);
        b.dataset.day=g.date;
        b.dataset.ink=(g.day+g.month)%4;
        highlight(b,g);
        const stub=g.short.replace(/^(北京|天津|阿那亚)/,'').replace(/音乐节$/,'').replace('Sasha Alex Sloan','Sasha').replace('康士坦的变化球','康士坦').replace('Chinese Football','国足');
        b.append(el('span','cal-day',day),el('span','cal-gig',entries.length>1?'两场同日':stub));
        td.append(b);
      }
    }
    days.replaceChildren(frag);
    summary.replaceChildren(el('h3','',month+' 月'+(inMonth.length?' · '+inMonth.length+' 场':'休刊')));
    cards.replaceChildren(...inMonth.map(g=>listing(g,false)));
    print.hidden=!inMonth.length;
    print.classList.toggle('cal-small-print',inMonth.length>=4);
    feature(inMonth[0]);
    if(!inMonth.length) {
      const near=catalog.find(g=>g.year*12+g.month>year*12+month);
      const next=near||catalog.at(-1);
      const jump=control('cal-near','跳至'+next.date,()=>setMonth(next.year,next.month));
      jump.textContent=(near?'下一场':'上一场')+'　'+next.date+'　'+next.short+' →';
      cards.append(el('p','cal-quiet','这个月没有留下现场照片。'),jump);
    }
    root.dispatchEvent(new CustomEvent('gig:month',{detail:{year,month,init,dir}}));
    if(!init){
      animate(get('.cal-grid'),{opacity:.35,transform:'translateX('+(dir*14)+'px)'});
      [...cards.children].forEach((n,i)=>animate(n,{opacity:0,transform:'translateY(8px)'},280,i*38));
    }
  }
  choices.forEach(b=>b.addEventListener('click',()=>setYear(+b.dataset.year)));
  [back,forward].forEach(b=>b.addEventListener('click',()=>setMonth(year,month+Number(b.dataset.shift))));
  document.querySelectorAll('[data-cal-jump]').forEach(a=>a.addEventListener('click',()=>setYear(Number(a.dataset.calJump))));
  // Clicking a day keeps the calendar in place. Only the optional wall link changes the URL.
  function choose(g,cover) {
    current=g;
    tint(modal,g);
    get('#cal-when').dateTime=g.date.replaceAll('.','-');
    get('#cal-when').textContent=g.date;
    showName.textContent=g.title;
    modal.dataset.year=g.year;
    get('.cal-bill').textContent=g.bill;
    get('.cal-bill').hidden=!g.bill;
    get('.cal-words').textContent=g.words;
    get('.cal-to-wall').setAttribute('href',g.hash);
    const same=related(g);
    toggleBox.hidden=same.length<2;
    Array.from(toggleBox.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(same[i]===g)));
    rail.replaceChildren(...g.shots.map((s,i)=>{
      const b=control('','第 '+(i+1)+' 张，'+s.alt,()=>turn(i));
      const img=el('img');img.src=s.thumb;img.alt='';
      b.append(img);
      return b;
    }));
    get('.cal-rail').hidden=g.shots.length<2;
    turn(Math.max(0,g.shots.indexOf(cover)),true);
    animate(get('.cal-letter'),{opacity:0,transform:'translateY(8px)'});
  }
  function turn(to,first=false) {
    const n=current.shots.length;
    const sign=to>=index?1:-1;
    index=(to+n)%n;
    const p=current.shots[index];
    hero.alt=p.alt;
    hero.src=p.src;
    get('.cal-order').textContent=n2(index+1)+' / '+n2(n)+(p.frame?'　视频截帧':'');
    [...rail.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    const active=rail.children[index];
    const x=active.offsetLeft-(rail.clientWidth-active.offsetWidth)/2;
    rail.scrollTo({left:x,behavior:reduced.matches||first?'instant':'smooth'});
    animate(hero,{opacity:.45,transform:'translateX('+(first?0:sign*16)+'px)'});
  }
  root.addEventListener('gig:open',e=>{
    const g=catalog.find(item=>item.date===e.detail.date);
    if(g)openAlbum(g,e.detail.button,e.detail.photo);
  });
  function openAlbum(g,button,cover) {
    opener=button;
    const same=related(g);
    toggleBox.replaceChildren(...same.map(entry=>{
      const b=control('cal-toggle',entry.title,()=>choose(entry));
      b.textContent=entry.short;
      return b;
    }));
    if(!modal.open)modal.showModal();
    choose(g,cover);
    modal.scrollTop=0;
    get('.cal-close').focus({preventScroll:true});
  }
  get('.cal-open').addEventListener('click',e=>{
    const btn=e.currentTarget;
    btn.dispatchEvent(new CustomEvent('portfolio:album-photo',{bubbles:true,cancelable:true,
      detail:{image:current.shots[index],images:current.shots,onClose:i=>{if(modal.open)turn(i,true)}}}));
  });
  get('.cal-to-wall').addEventListener('click',e=>{
    const row=links.find(x=>x.hash===current.hash);
    e.preventDefault();opener=null;modal.close();
    row?.click();
    document.querySelector('#gallery').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  });
  get('.cal-close').addEventListener('click',()=>modal.close());
  modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
  modal.addEventListener('close',()=>{
    hero.removeAttribute('src');
    rail.replaceChildren();
    if(opener?.isConnected)opener.focus({preventScroll:true});
  });
  all('[data-turn]').forEach(b=>b.addEventListener('click',()=>turn(index+Number(b.dataset.turn))));
  modal.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();turn(index+(e.key==='ArrowLeft'?-1:1));
    }
  });
  function swipe(node,onEnd) {
    let start=null;
    node.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
    node.addEventListener('touchcancel',()=>{start=null});
    node.addEventListener('touchend',e=>{
      if(!start || !e.changedTouches.length)return;
      const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
      start=null;
      if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.6)onEnd(dx>0?-1:1);
    },{passive:true});
  }
  swipe(get('.cal-view'),dir=>turn(index+dir));
  swipe(get('.cal-grid'),dir=>setMonth(year,month+dir));
  setMonth(year,month,true);
  function sync(){
    const g=catalog.find(item=>item.hash===location.hash);
    if(g)setMonth(g.year,g.month);
    else if(/^#year-20\d\d$/.test(location.hash))setYear(+location.hash.slice(6));
  }
  window.addEventListener('hashchange',sync);
  sync();
})();
