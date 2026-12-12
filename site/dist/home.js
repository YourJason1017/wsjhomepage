(() => {
  const byId = id => document.getElementById(id);
  const viewport = byId('album-viewport');
  const track = byId('album-track');
  const group = byId('album-sources');
  const slides = Array.from(group.children);
  const playButton = byId('album-play');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const status = byId('cover-status');
  const mod = (n, length) => ((n % length) + length) % length;
  let playing = !reducedMotion.matches;
  let visible = true;
  let position = 0;
  let cycle = 0;
  let centers = [];
  let current = -1;
  let slideMove = null;
  let drag = null;
  let previewing = false;
  let frame = 0;
  let lastTime = null;
  let restUntil = 0;
  const scrubber = document.querySelector('.album-scrubber');
  const labels = slides.map(el => el.querySelector('img').alt.replace(/^Q 版插画。/,''));
  const ticks = labels.map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', '第 ' + (index + 1) + ' 幅，' + label);
    button.setAttribute('aria-controls','album-viewport');
    button.addEventListener('click', () => {
      const half = cycle / 2;
      goTo(index, position + mod(centers[index] - position + half,cycle) - half);
    });
    scrubber.append(button);
    return button;
  });

  for (const side of ['before', 'after']) {
    const copy = group.cloneNode(true);
    copy.removeAttribute('id');
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    if (side === 'before') group.before(copy);
    else group.after(copy);
  }

  let coast=null, lean=0, bending=new Set(), halfWidths=[];

  // A temporary contact sheet, sharing the exact same photo sources and viewer.
  const spread = document.createElement('dialog');
  spread.className='contact-print';
  spread.setAttribute('aria-labelledby','contact-title');
  spread.innerHTML='<div class="contact-inner"><header><h2 id="contact-title">我的插画相册</h2><button type="button" autofocus>收起来</button></header><div class="contact-rows"></div></div>';
  byId('main').append(spread);
  const rack=spread.querySelector('.contact-rows');
  const unfold=byId('album-spread');
  const compact=matchMedia('(max-width: 650px)');
  const frames=Array.from(track.querySelectorAll('.album-frame'));
  const tint=byId('home-title').querySelector('em');
  const cards=slides.map((node,i)=>{
    const img=node.querySelector('img');
    const item=document.createElement('button');
    item.type='button';
    item.setAttribute('aria-label','查看第 '+(i+1)+' 幅，'+labels[i]);
    item.setAttribute('aria-haspopup','dialog');
    item.style.setProperty('--ratio',img.width&&img.height ? img.getAttribute('width')/img.getAttribute('height') : parseFloat(node.style.getPropertyValue('--frame-ratio')));
    const print=img.cloneNode(false);
    print.loading='eager';
    print.removeAttribute('fetchpriority');
    item.append(print);
    item.addEventListener('click',()=>previewSlide(print,item));
    item.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return;
      const dest={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:slides.length-1}[e.key];
      if(dest==null)return;
      e.preventDefault();
      cards[mod(dest,slides.length)].focus();
    });
    return item;
  });
  function arrange(){
    // Minimise the variation in row heights while keeping every image uncut.
    const n=cards.length;
    const lines=Math.min(compact.matches?6:3,n);
    const ratios=cards.map(x=>parseFloat(x.style.getPropertyValue('--ratio')));
    const total=ratios.reduce((a,b)=>a+b,0);
    const mean=total/lines;
    const bounds=Array.from({length:lines+1},()=>Array(n+1).fill(Infinity));
    const cut=bounds.map(()=>[]);
    bounds[0][0]=0;
    for(let r=1;r<=lines;r++){
      for(let last=r;last<=n;last++){
        let width=0;
        for(let k=last-1;k>=r-1;k--){
          width+=ratios[k];
          const cost=bounds[r-1][k]+Math.pow((mean-width)/width,2)+(last===k+1 && n>=2*lines ? 1:0);
          if(cost<bounds[r][last]){bounds[r][last]=cost;cut[r][last]=k;}
        }
      }
    }
    const focus=document.activeElement;
    const parts=document.createDocumentFragment();
    for(let r=lines,last=n;r>0;r--){
      const row=document.createElement('div');
      const start=cut[r][last];
      row.append(...cards.slice(start,last));
      parts.prepend(row);
      last=start;
    }
    rack.replaceChildren(parts);
    if(cards.includes(focus))focus.focus({preventScroll:true});
  }
  function markCard(index){
    cards.forEach((card,i)=>{if(i===index)card.setAttribute('aria-current','true');else card.removeAttribute('aria-current')});
  }
  // Match a visible wraparound copy to the corresponding thumbnail.
  function paperOrigins(){
    const origins=new Map();
    for(const frame of frames){
      const rect=frame.getBoundingClientRect();
      if(rect.right>0&&rect.left<innerWidth&&rect.bottom>0&&rect.top<innerHeight)
        origins.set(Number(frame.dataset.index),rect);
    }
    return origins;
  }
  function handOut(){
    if(reducedMotion.matches||!cards[0].animate)return;
    const origins=paperOrigins();
    const middle=origins.get(current);
    const anchorX=middle ? middle.x+middle.width/2 : innerWidth*.5;
    const anchorY=middle ? middle.y+middle.height/2 : innerHeight*.65;
    const boxes=cards.map(item=>item.getBoundingClientRect());
    cards.forEach((item,i)=>{
      const end=boxes[i];
      if(end.top>=innerHeight||end.bottom<=0)return;
      const start=origins.get(i);
      const x=(start ? start.left+start.width/2 : anchorX)-end.left-end.width/2;
      const y=(start ? start.top+start.height/2 : anchorY)-end.top-end.height/2;
      const tilt=(i%2?1:-1)*(4+i%5*1.8);
      const scale=start ? Math.min(1.48,start.width/end.width) : .35;
      const a=item.animate([
        {opacity:start ? .98 : 0,transform:'translate3d('+x+'px,'+y+'px,0) rotate('+tilt+'deg) scale('+scale+')'},
        {opacity:1,offset:.38},
        {transform:'translate3d(0,-2px,0) rotate('+(-tilt*.08)+'deg)',offset:.84},
        {opacity:1,transform:'none'}
      ],{duration:480+((i*13)%73),delay:Math.min(i,9)*21,fill:'backwards',easing:'cubic-bezier(.21,.68,.28,1)'});
      a.id='contact-arrival';
    });
  }
  function shutSheet(){
    if(!spread.open || previewing)return;
    spread.close();
  }
  compact.addEventListener('change',()=>{if(spread.open)arrange()});
  unfold.addEventListener('click',()=>{
    if(spread.open || previewing)return;
    coast=null;
    stopFrame();
    arrange();
    markCard(current);
    spread.showModal();
    spread.scrollTop=0;
    handOut();
  });
  spread.querySelector('header button').addEventListener('click',shutSheet);
  spread.addEventListener('click',e=>{if(e.target===spread)shutSheet()});
  spread.addEventListener('close',()=>{
    for(const item of cards)item.getAnimations().filter(a=>a.id==='contact-arrival').forEach(a=>a.cancel());
    restUntil=performance.now()+950;
    draw();schedule();
    unfold.focus({preventScroll:true});
  });

  // A small printed proof over the scrubber, with no labels on the pictures.
  const proof=document.createElement('div');
  proof.className='album-proof';
  proof.setAttribute('aria-hidden','true');
  const proofImage=new Image();
  proofImage.alt='';
  proof.append(proofImage);
  scrubber.append(proof);
  const fineHover=matchMedia('(hover:hover) and (pointer:fine)');
  function proofAt(i){
    if(spread.open||previewing||i<0)return;
    const l=ticks[i].getBoundingClientRect();
    const s=scrubber.getBoundingClientRect();
    const x=Math.max(79,Math.min(innerWidth-79,l.x+l.width/2));
    const img=slides[i].querySelector('img');
    proof.style.setProperty('--look-x',(x-s.left)+'px');
    proof.style.setProperty('--look-rotation',((i%3)-1)*3+'deg');
    proofImage.src=img.currentSrc||img.src;
    proof.classList.add('visible');
  }
  ticks.forEach((tick,i)=>{
    tick.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&fineHover.matches)proofAt(i)});
    tick.addEventListener('focus',()=>{if(tick.matches(':focus-visible'))proofAt(i)});
    tick.addEventListener('click',()=>proof.classList.remove('visible'));
  });
  scrubber.addEventListener('pointerleave',()=>proof.classList.remove('visible'));
  scrubber.addEventListener('focusout',()=>proof.classList.remove('visible'));
  scrubber.addEventListener('keydown',e=>{if(e.key==='Escape')proof.classList.remove('visible')});

  // Keep the ink as the primary heading. The picture only passes through its letters.
  function inkAt(i){
    if(!tint||reducedMotion.matches||!window.CSS.supports('background-clip','text'))return;
    const pic=slides[i].querySelector('img');
    const src=pic.currentSrc||pic.src;
    tint.style.setProperty('--watercolour','url('+JSON.stringify(src)+')');
    tint.classList.remove('developing');
    void tint.offsetWidth;
    tint.classList.add('developing');
  }
  function glide(within,w){
    const limit=w*.5;
    const touched=new Set();
    if(!reducedMotion.matches){
      // Bend the strip around its centre. Only the four or five visible prints move.
      for(let j=0;j<frames.length;j++){
        const i=j%slides.length;
        const x=centers[i]+(Math.floor(j/slides.length)-1)*cycle-within;
        if(Math.abs(x)>limit+halfWidths[i]+16)continue;
        const p=Math.max(-1.17,Math.min(1.17,x/Math.max(limit,380)));
        const lift=Math.min(.93,p*p);
        const angle=Math.max(-1.65,Math.min(1.65,1.19*p+lean));
        const frame=frames[j];
        frame.style.transform='translate3d(0,'+(lift*8-2).toFixed(2)+'px,0) rotate('+angle.toFixed(2)+'deg)';
        touched.add(frame);
      }
    }
    for(const f of bending)if(!touched.has(f))f.style.removeProperty('transform');
    bending=touched;
  }


  tint.dataset.ink=tint.textContent;
  tint.addEventListener('animationend',e=>{
    if(e.animationName==='wet-ink')tint.classList.remove('developing');
  });
  function draw() {
    if (!cycle) return;
    const within = mod(position, cycle);
    track.style.transform = 'translate3d(' + (viewport.clientWidth / 2 - cycle - within) + 'px,0,0)';
    glide(within,viewport.clientWidth);
    let nearest = 0;
    let distance = Infinity;
    centers.forEach((center, index) => {
      const offset = Math.abs(center - within);
      const acrossSeam = Math.min(offset, cycle - offset);
      if (acrossSeam < distance) {
        nearest = index;
        distance = acrossSeam;
      }
    });
    if (nearest !== current) {
      ticks[current]?.removeAttribute('aria-current');
      current = nearest;
      if (!drag && !spread.open && visible && !document.hidden) inkAt(current);
      ticks[current].setAttribute('aria-current','true');
    }
  }

  function measure() {
    const bounds = group.getBoundingClientRect();
    if (!bounds.width) return;
    const previousCycle = cycle;
    cycle = bounds.width;
    halfWidths=slides.map(slide=>slide.offsetWidth/2);
    centers = slides.map(slide => {
      const rect = slide.getBoundingClientRect();
      return rect.left - bounds.left + rect.width / 2;
    });
    position = previousCycle ? position * cycle / previousCycle : centers[0];
    slideMove = null;
    draw();
    schedule();
  }

  function schedule() {
    if (frame) return;
    if (cycle && visible && !document.hidden && !drag && !previewing && !spread.open && (playing || slideMove || coast || lean)) {
      frame = requestAnimationFrame(tick);
    } else {
      lastTime = null;
    }
  }

  function tick(time) {
    frame = 0;
    const delta = lastTime === null ? 0 : Math.min(time - lastTime, 50);
    lastTime = time;
    if(!drag) {
      lean*=Math.exp(-delta/88);
      if(Math.abs(lean)<.012)lean=0;
    }
    if (slideMove) {
      slideMove.elapsed = Math.min(slideMove.elapsed + delta, 360);
      const fraction = 1 - Math.pow(1 - slideMove.elapsed / 360, 3);
      position = slideMove.from + (slideMove.to - slideMove.from) * fraction;
      if (slideMove.elapsed >= 360) slideMove = null;
    } else if (coast) {
      // Integrate deceleration instead of applying a per-frame multiplier.
      const damping=Math.exp(-delta/205);
      position+=coast.speed*205*(1-damping);
      coast.speed*=damping;
      lean=clampLean(coast.speed);
      if(Math.abs(coast.speed)<.05){
        coast=null;
        restUntil=time+660;
      }
    } else if (playing && time >= restUntil) {
      position += delta * .023;
    }
    draw();
    schedule();
  }

  function stopFrame() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = null;
  }

  function updatePlayback() {
    playButton.classList.toggle('is-playing',playing);
    playButton.setAttribute('aria-label', playing ? '暂停自动播放' : '开始自动播放');
    stopFrame();
    schedule();
  }
  function togglePlay() {
    playing = !playing;
    coast=null;
    restUntil = 0;
    updatePlayback();
  }

  function step(direction) {
    if (!cycle) return;
    const anchor = slideMove ? slideMove.to : position;
    const next = mod((slideMove ? slideMove.index : current) + direction, slides.length);
    const distance = direction * mod(direction * (centers[next] - anchor), cycle);
    goTo(next,anchor + distance);
  }
  function goTo(next,target) {
    coast=null;
    restUntil = performance.now() + 1700;
    if (reducedMotion.matches || !visible) {
      slideMove = null;
      position = target;
      draw();
    } else {
      slideMove = {index: next, from: position, to: target, elapsed: 0};
    }
    status.textContent = '第 ' + (next + 1) + ' 幅，' + labels[next];
    schedule();
  }

  byId('prev-arrow').addEventListener('click', () => step(-1));
  byId('next-arrow').addEventListener('click', () => step(1));
  playButton.addEventListener('click', togglePlay);
  viewport.closest('.album-window').addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    } else if (event.target === viewport && event.key === 'Enter' && current >= 0) {
      event.preventDefault();
      previewSlide(slides[current].querySelector('img'));
    } else if (event.target === viewport && event.key === ' ') {
      event.preventDefault();
      togglePlay();
    }
  });

  const clampLean=v=>Math.max(-1.18,Math.min(1.18,-v*.64));
  viewport.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY,start:position,moved:false,
      lastX:event.clientX,speed:0,time:event.timeStamp};
    coast=null;
    slideMove = null;
    stopFrame();
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-dragging');
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 8) drag.moved = true;
    const dt=event.timeStamp-drag.time;
    if (dt>0) {
      const vx=(drag.lastX-event.clientX)/Math.max(dt,5);
      drag.speed=drag.speed*.38+vx*.62;
      drag.lastX=event.clientX;
      drag.time=event.timeStamp;
      if (!reducedMotion.matches)lean=clampLean(drag.speed);
    }
    position = drag.start + drag.x - event.clientX;
    draw();
  });
  function previewSlide(image,trigger=viewport) {
    if (!image || previewing) return;
    const onClose = index => {
      previewing = false;
      const next = slides[index];
      if (next) {position = centers[index]; slideMove = null; draw();}
      if (spread.open && cards[index]) {
        markCard(index);
        cards[index].focus({preventScroll:true});
        cards[index].scrollIntoView({block:'nearest',behavior:'instant'});
      }
      restUntil = performance.now() + 1250;
      schedule();
    };
    const preview = new CustomEvent('portfolio:album-photo', {bubbles: true, cancelable: true, detail: {image, onClose, images:slides.map(s=>s.querySelector('img'))}});
    if (!trigger.dispatchEvent(preview)) {
      previewing = true;
      stopFrame();
    }
  }

  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const tapped = event.type === 'pointerup' && !drag.moved;
    if(event.type==='pointerup' && drag.moved && !reducedMotion.matches && event.timeStamp-drag.time<86 && Math.abs(drag.speed)>.13) {
      const cap=Math.min(3.25,viewport.clientWidth/250);
      coast={speed:Math.max(-cap,Math.min(cap,drag.speed))};
    }
    const arrived=current;
    drag = null;
    if(!tapped && !coast && arrived>=0) inkAt(arrived);
    viewport.classList.remove('is-dragging');
    restUntil = performance.now() + 1100;
    if (tapped) {
      // The visible neighbours can be inert wraparound copies of the same photo.
      const photo = [...track.querySelectorAll('img')].find(image => {
        const rect = image.getBoundingClientRect();
        return event.clientX >= rect.left && event.clientX <= rect.right &&
          event.clientY >= rect.top && event.clientY <= rect.bottom;
      });
      previewSlide(photo);
    }
    schedule();
  }
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('lostpointercapture', endDrag);
  viewport.addEventListener('wheel', event => {
    if (event.ctrlKey || (!event.shiftKey && Math.abs(event.deltaY) >= Math.abs(event.deltaX))) return;
    event.preventDefault();
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientWidth : 1;
    const shift = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
    slideMove = null;
    coast=null;
    position += shift * scale;
    restUntil = performance.now() + 1100;
    draw();
  }, {passive: false});

  document.addEventListener('visibilitychange', () => {
    stopFrame();
    schedule();
  });
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    stopFrame();
    schedule();
  }).observe(viewport);
  reducedMotion.addEventListener('change', event => {
    playing = !event.matches;
    if(event.matches){coast=null;lean=0;tint.classList.remove('developing');draw();}
    if (event.matches && slideMove) {
      position = slideMove.to;
      slideMove = null;
      draw();
    }
    updatePlayback();
  });
  new ResizeObserver(measure).observe(viewport);
  measure();
  updatePlayback();

  const figures = Array.from(document.querySelectorAll('#outfit-sources img'));
  let outfit = 0;
  byId('outfit-button').addEventListener('click', () => {
    outfit = (outfit + 1) % figures.length;
    const chosen = figures[outfit];
    byId('doll-image').src = chosen.src;
    byId('doll-image').alt = chosen.alt;
    if (!reducedMotion.matches) byId('doll-image').animate([
      {transform:'translateY(5px) rotate(-6deg) scale(.92)',opacity:.2},
      {transform:'translateY(-7px) rotate(3deg) scale(1.04)',opacity:1,offset:.48},
      {transform:'none',opacity:1}
    ],{duration:450,easing:'cubic-bezier(.25,.8,.3,1)'});
    byId('outfit-preview').setAttribute('aria-label', '查看完整造型 · ' + chosen.alt);
    byId('outfit-name').textContent = chosen.alt;
    byId('outfit-count').textContent = (outfit + 1) + '/' + figures.length;
    byId('outfit-button').setAttribute('aria-label', '换造型，当前为' + chosen.alt + '，第 ' + (outfit + 1) + ' 款，共 ' + figures.length + ' 款');
    status.textContent = chosen.alt + '，' + (outfit + 1) + ' / ' + figures.length;
  });

  const stage = byId('screening-room').querySelector('.room-stage');
  stage.addEventListener('pointermove',e=>{
    if (reducedMotion.matches || e.pointerType !== 'mouse') return;
    const rect = stage.getBoundingClientRect();
    stage.style.setProperty('--lamp-x', (e.clientX-rect.left)+'px');
    stage.style.setProperty('--lamp-y', (e.clientY-rect.top)+'px');
  });

  // Let the three words follow the pointer without breaking letter spacing.
  const line = byId('home-title');
  const words = Array.from(line.children);
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  let last = -1;
  function wave(i) {
    if(reducedMotion.matches||!line.animate)return;
    words.forEach((word,k)=>{
      word.getAnimations().forEach(a=>a.cancel());
      const distance=Math.abs(k-i);
      const bob=distance===0?-5:-2.2;
      word.animate([
        {transform:'none'},
        {transform:'translateY('+bob+'%) rotate('+(k===2?1.15:-.68)+'deg)',offset:.36},
        {transform:'translateY(1%) rotate(-.1deg)',offset:.76},
        {transform:'none'}
      ],{duration:535,delay:distance*68,easing:'ease-out'});
    });
  }
  line.addEventListener('pointermove',e=>{
    if(!fine.matches || e.pointerType!=='mouse')return;
    const i=words.indexOf(e.target);
    if(i>=0 && i!==last){last=i;wave(i);}
  });
  line.addEventListener('pointerleave',()=>{last=-1;});
  line.addEventListener('pointerenter',()=>{if(current>=0)inkAt(current)});
  byId('outfit-button').addEventListener('click',()=>{wave(2);if(current>=0)inkAt(current)});
  const theatre = byId('screening-room');
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([entry])=>theatre.classList.toggle('projecting',entry.isIntersecting)).observe(theatre);
})();
