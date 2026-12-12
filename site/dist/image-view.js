(() => {
  'use strict';
  const main = document.querySelector('main');
  if (!main || typeof HTMLDialogElement === 'undefined') return;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const paths = {
    prev:'M20 12H4m7-7-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',close:'M5 5l14 14M5 19L19 5',
    plus:'M5 12h14M12 5v14',minus:'M5 12h14'
  };
  let viewer, canvas, picture, caption, counter, fit, close, prev, next, zoomIn, zoomOut;
  let photos = [], index = 0, opener, afterClose, start, dragging, width = 0;
  function createViewer() {
    viewer = document.createElement('dialog');
    viewer.className = 'image-view';
    viewer.setAttribute('aria-label','查看完整图片');
    viewer.innerHTML = '<div class="image-view-tools"><span></span></div><div class="image-view-canvas"><img draggable="false" alt=""></div><div class="image-view-foot"><p class="image-view-caption" aria-live="polite"></p></div>';
    document.body.append(viewer);
    canvas = viewer.querySelector('.image-view-canvas');
    picture = viewer.querySelector('img');
    caption = viewer.querySelector('p');
    counter = viewer.querySelector('span');
    const tools = viewer.querySelector('.image-view-tools'), footer = viewer.querySelector('.image-view-foot');
    function action(name, label, handler, parent = tools) {
      const btn = document.createElement('button');
      btn.type='button';
      btn.dataset[name]='';
      btn.setAttribute('aria-label',label);
      btn.title = label;
      btn.addEventListener('click',handler);
      if (paths[name]) btn.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+paths[name]+'"/></svg>';
      else btn.textContent = label;
      parent.append(btn);
      return btn;
    }
    zoomOut = action('minus','缩小',()=>zoom(.67));
    fit = action('size','原始尺寸',()=>setWidth(width ? 0 : picture.naturalWidth));
    zoomIn = action('plus','放大',()=>zoom(1.5));
    close = action('close','关闭大图',()=>viewer.close());
    prev = action('prev','上一张',()=>turn(-1),footer);
    footer.prepend(prev);
    next = action('next','下一张',()=>turn(1),footer);
    viewer.addEventListener('click',e=>{
      if (e.target === viewer || e.target === canvas && !width && !start) viewer.close();
    });
    picture.addEventListener('dblclick',e=>width ? setWidth(0) : zoom(2,e));
    viewer.addEventListener('keydown',e=>{
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
        if (photos.length < 2) return;
        e.preventDefault();
        turn(e.key==='ArrowLeft' ? -1:1);
      }
      if (e.key==='+' || e.key==='=') zoom(1.5);
      if (e.key==='-') zoom(.67);
      if (e.key==='0') setWidth(0);
    });
    canvas.addEventListener('touchstart',e=>{
      start = !width && e.touches.length===1 ? e.touches[0] : null;
    },{passive:true});
    canvas.addEventListener('touchcancel',()=>{start=null;});
    canvas.addEventListener('touchend',e=>{
      if (!start || !e.changedTouches.length) return;
      const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
      start=null;
      if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.4) turn(dx<0?1:-1);
    },{passive:true});
    canvas.addEventListener('pointerdown',e=>{
      if (!width || e.pointerType!=='mouse' || e.button!==0 || e.target!==picture) return;
      dragging={x:canvas.scrollLeft+e.clientX,y:canvas.scrollTop+e.clientY};
      picture.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      if (dragging) canvas.scrollTo(dragging.x-e.clientX,dragging.y-e.clientY);
    });
    picture.addEventListener('lostpointercapture',()=>{dragging=null;});
    viewer.addEventListener('close',()=>{
      picture.removeAttribute('src');
      const anchor=photos[index]?.closest?.('[data-gallery="roll"]');
      if (anchor) {
        anchor.dispatchEvent(new Event('life:reveal-photo',{bubbles:true}));
        opener=anchor;
      }
      if (opener?.isConnected) opener.focus({preventScroll:true});
      afterClose?.(index);
      afterClose=null; photos=[]; dragging=start=null;
    });
  }
  function setWidth(size, point) {
    const old = picture.getBoundingClientRect(), box = canvas.getBoundingClientRect();
    const x = point?.clientX ?? box.left+box.width/2, y=point?.clientY ?? box.top+box.height/2;
    const fx=(x-old.left)/old.width, fy=(y-old.top)/old.height;
    width=Math.round(size);
    viewer.classList.toggle('natural-size',!!width);
    picture.style.width=width?width+'px':'';
    const label=width?'适合窗口':'原始尺寸';
    fit.textContent=fit.title=label;
    fit.setAttribute('aria-label',label);
    fit.setAttribute('aria-pressed',String(!!width));
    zoomOut.disabled=!width;
    zoomIn.disabled=!!width && width>=Math.max(picture.naturalWidth*3,box.width*3);
    if (width && old.width && old.height) {
      const now=picture.getBoundingClientRect();
      canvas.scrollBy(now.left+fx*now.width-x,now.top+fy*now.height-y);
    } else canvas.scrollTo(0,0);
  }
  function zoom(factor,point) {
    if (!picture.naturalWidth) return;
    const base = Math.min(picture.naturalWidth,canvas.clientWidth,canvas.clientHeight*picture.naturalWidth/picture.naturalHeight);
    const target = Math.min((width || base)*factor,Math.max(picture.naturalWidth*3,canvas.clientWidth*3));
    setWidth(target>base+1 ? target : 0,point);
  }
  function render(direction) {
    const source=photos[index];
    picture.alt=source.alt || source.getAttribute?.('aria-label') || '';
    if (source instanceof SVGSVGElement) {
      const copy=source.cloneNode(true);
      copy.setAttribute('width',copy.viewBox.baseVal.width || 340);
      copy.setAttribute('height',copy.viewBox.baseVal.height || 340);
      picture.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy));
    } else picture.src=source.currentSrc || source.src;
    const figure=source.closest?.('figure');
    const legend=figure?.querySelector('figcaption');
    const poster=source.closest?.('[data-poster]');
    const life=source.closest?.('.life-image');
    let title=picture.alt;
    if (source.event) title=source.dateLabel+' · '+source.event;
    else if (poster) title=poster.dataset.poster+' 年现场海报';
    else if (life) title=[legend?.querySelector('strong')?.textContent,legend?.querySelector('span')?.textContent].filter(Boolean).join(' · ');
    else if (legend && figure?.matches('.life-prints figure')) title=legend.textContent;
    else if (legend?.querySelector('strong,h3')) title=legend.querySelector('strong,h3').textContent;
    const illustration=!!figure?.matches('.album-frame');
    caption.hidden=illustration;
    caption.textContent=illustration?'':(title || picture.alt);
    counter.hidden=illustration;
    counter.textContent=photos.length>1?(index+1)+' / '+photos.length:'';
    prev.hidden=next.hidden=photos.length<2;
    setWidth(0);
    if (motion.matches) {
      picture.getAnimations().forEach(a=>a.cancel());
      picture.animate([{opacity:.2,transform:'translateX('+(direction*22)+'px) scale(.985)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'});
    }
  }
  function turn(direction) {
    if (photos.length<2) return;
    index=(index+direction+photos.length)%photos.length;
    render(direction);
  }
  function show(image, trigger, group, onClose) {
    if (!viewer) createViewer();
    if (viewer.open || !image) return;
    photos=group?.length ? group : [image];
    index=photos.indexOf(image);
    if(index<0) index=Math.max(0,photos.findIndex(item=>item.src===image.src));
    opener=trigger;
    afterClose=onClose;
    viewer.showModal();
    render(0);
    close.focus({preventScroll:true});
  }

  // A direct concert link renders the wall before this script runs. Both album
  // views supply the full-resolution collection via portfolio:album-photo.
  const skip = '#gig-wall,.album-print,.portfolio-reader,dialog,#outfit-sources,template,.album-frame';
  const registered = new Set();
  for (const image of main.querySelectorAll('img,svg[role="img"]')) {
    if (image.closest(skip)) continue;
    const link = image.closest('a');
    const control = link || image.closest('button, [data-image-button]') || image;
    if (registered.has(control)) continue;
    registered.add(control);
    // Preserve the original href in markup for access without JavaScript.
    if (link) { link.removeAttribute('target'); link.removeAttribute('href'); }
    const open = () => {
      const relevant = control===image ? image : [...control.querySelectorAll('img')].find(el=>el.getClientRects().length) || image;
      const gallery = control.dataset.gallery;
      const section = image.closest('.work-grid,.life-grid,.life-prints,.grti-images,.rf-page,.desk-page,.vehicle-study,.case-main,.poster-gallery,.quiz-result-art');
      let group;
      if (gallery) group = [...main.querySelectorAll('.life-image[data-gallery]')].filter(el=>el.dataset.gallery===gallery).map(el=>el.querySelector('img'));
      else if (section) group = [...section.querySelectorAll('img')].filter(el=>!el.closest(skip) && el.getClientRects().length);
      show(relevant,control,group);
    };
    if (control.tagName !== 'BUTTON') {
      control.setAttribute('role','button');
      control.tabIndex=0;
      control.addEventListener('keydown',e=>{
        if (!['Enter',' '].includes(e.key)) return;
        e.preventDefault();open();
      });
    }
    control.classList.add('image-preview-trigger');
    control.setAttribute('aria-haspopup','dialog');
    if (!control.hasAttribute('aria-label')) control.setAttribute('aria-label','查看完整图片 · '+(image.alt || '照片'));
    control.addEventListener('click',e=>{e.preventDefault();open();});
  }
  main.addEventListener('portfolio:album-photo',e=>{
    e.preventDefault();
    const {image,images,onClose} = e.detail;
    show(image,e.target,images,onClose);
  });
})();
