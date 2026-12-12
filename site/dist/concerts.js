(() => {
  "use strict";
  const archive = window.concertArchive;
  if (!archive?.photos.length) return;
  const gallery = document.getElementById("gallery");
  const viewport = gallery.querySelector(".album-window");
  const track = gallery.querySelector(".album-track");
  const year = document.getElementById("photo-year");
  const show = document.getElementById("photo-event");
  const count = document.getElementById("shot-counter");
  const play = document.getElementById("slide-play");
  const open = document.getElementById("expand-photo");
  let previewing = false;
  const reports = [...document.querySelectorAll(".year-report")];
  const tabs = [...document.querySelectorAll(".year-switch a")];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const ticket = document.querySelector('.gig-head');
  function respondToPointer(el, draw) {
    el.addEventListener('pointermove',event=>{
      if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
      const r=el.getBoundingClientRect();
      draw((event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height);
    });
  }
  respondToPointer(ticket,(x,y)=>{
    ticket.style.setProperty('--light-x',100*x+'%');
    ticket.style.setProperty('--light-y',100*y+'%');
  });
  for (const poster of document.querySelectorAll('.poster-enlarge')) {
    respondToPointer(poster,(x,y)=>{
      poster.style.setProperty('--rx',(0.5-y)*8+'deg');
      poster.style.setProperty('--ry',(x-0.5)*9+'deg');
    });
  }
  let selected = archive.photos;
  let index = 0;
  let leadingCopies = 0;
  let centers = [];
  let width = 0;
  let visible = false;
  let playing = !reducedMotion.matches;
  let direction = 1;
  let frame = 0;
  let previousTime = 0;
  let position = 0;
  let pendingIndex = null;

  const wall = document.getElementById('gig-wall');
  const pages = document.getElementById('wall-pages');
  const controls = gallery.querySelector('.album-controls');
  const modes = [...gallery.querySelectorAll('[data-album-view]')];
  const gigs = [...document.querySelectorAll('[data-gig]')];
  const capacity = 24;
  let isWall = false;
  let startAt = 0;
  let arrangedWidth = 0;

  // Group neighbouring photographs into even rows, without cropping them or changing their order.
  function rowsFor(items, available, gap) {
    const ideal = Math.min(265, available < 525 ? available * .46 : available * .26);
    const costs = Array(items.length + 1).fill(Infinity), cuts = [];
    costs[items.length] = 0;
    for (let i = items.length - 1; i >= 0; i--) {
      let ratios = 0;
      for (let j = i; j < Math.min(items.length,i+7); j++) {
        ratios += items[j].w / items[j].h;
        const height = (available - (j-i)*gap) / ratios;
        const cost = Math.log(height/ideal) ** 2 + costs[j+1];
        if (cost < costs[i]) {
          costs[i] = cost;
          cuts[i] = {end:j+1, height};
        }
      }
    }
    return cuts;
  }
  function renderWall(moveFocus = false) {
    const available = wall.clientWidth;
    if (!isWall || !available) return;
    arrangedWidth = available;
    const collection = selected.slice(startAt,startAt+capacity);
    const gap = parseFloat(getComputedStyle(wall).rowGap);
    const rows = rowsFor(collection,available,gap);
    const active = wall.contains(document.activeElement) ? document.activeElement.dataset.shot : null;
    const sheet = document.createDocumentFragment();
    for (let i = 0; i < collection.length;) {
      const {height,end} = rows[i];
      const line = document.createElement('div');
      line.className = 'contact-line';
      line.style.setProperty('--row',String(sheet.childElementCount%6));
      const renderedHeight = Math.min(height,window.innerHeight*.7,480);
      line.style.height = renderedHeight+'px';
      for (let j = i; j < end; j++) {
        const shot = collection[j], btn = document.createElement('button');
        btn.type = 'button'; btn.dataset.shot = startAt+j;
        btn.style.flexBasis = renderedHeight*shot.w/shot.h+'px';
        btn.setAttribute('aria-label',shot.dateLabel+' · '+shot.event+'，'+shot.alt);
        btn.setAttribute('aria-haspopup','dialog');
        const img = new Image(shot.w,shot.h);
        img.alt = shot.alt;
        img.loading = 'lazy';
        img.decoding = 'async';
        const density = window.devicePixelRatio || 1;
        const pixels = Math.max(1,shot.w/shot.h)*renderedHeight*density;
        img.src = pixels <= 365 ? shot.thumb : shot.src;
        const name = document.createElement('span');
        name.textContent = shot.dateLabel.slice(0,10)+' · '+shot.event;
        btn.append(img,name);
        line.append(btn);
      }
      sheet.append(line);
      i=end;
    }
    wall.replaceChildren(sheet);
    pages.hidden = selected.length <= capacity;
    pages.querySelector('output').textContent = (startAt+1)+' – '+(startAt+collection.length)+' / '+selected.length;
    pages.querySelector('[data-back]').disabled = !startAt;
    pages.querySelector('[data-forward]').disabled = startAt+capacity >= selected.length;
    if (active != null) wall.querySelector('[data-shot="'+active+'"]')?.focus({preventScroll:true});
    if (moveFocus) {
      wall.querySelector('button')?.focus({preventScroll:true});
      gallery.scrollIntoView({block:'start'});
    }
  }
  function chooseView(useWall) {
    if (useWall === isWall) return;
    stop();
    isWall = useWall;
    for (const mode of modes) mode.setAttribute('aria-pressed',String((mode.dataset.albumView==='wall')===isWall));
    controls.hidden = viewport.hidden = isWall;
    wall.hidden = !isWall;
    pages.hidden = true;
    if (isWall) {
      startAt = Math.floor(index/capacity)*capacity;
      renderWall();
    } else layout(index);
  }
  for (const mode of modes) mode.addEventListener('click',()=>chooseView(mode.dataset.albumView==='wall'));
  pages.querySelector('[data-back]').addEventListener('click',()=>{startAt-=capacity; index=startAt; renderWall(true);});
  pages.querySelector('[data-forward]').addEventListener('click',()=>{startAt+=capacity; index=startAt; renderWall(true);});
  wall.addEventListener('click',event=>{
    const tile=event.target.closest('[data-shot]');
    if(tile) openPhoto(Number(tile.dataset.shot),tile);
  });
  function selectDate(gig) {
    const first=archive.photos.find(s=>s.dateLabel.startsWith(gig.dataset.gig) && (!gig.dataset.event || s.event===gig.dataset.event));
    if (!first) return;
    stop();
    year.value=first.year;
    applyFilters(true,first.event,!isWall);
    if (!isWall) chooseView(true);
    pickReport('year-'+first.year);
  }
  const dateFromURL = () => gigs.find(gig=>gig.hash===location.hash);
  for (const gig of gigs) {
    gig.addEventListener('click',()=>{
      if (gig.hash===location.hash) selectDate(gig);
      gallery.querySelector('[data-album-view="wall"]').focus({preventScroll:true});
    });
  }
  function updateAddress() {
    const current=gigs.find(g=>g.hasAttribute('aria-current'));
    if (!current && !dateFromURL()) return;
    history.replaceState(history.state,'',current?.hash || '#gallery');
  }
  year.addEventListener('change',()=>requestAnimationFrame(updateAddress));
  show.addEventListener('change',()=>requestAnimationFrame(updateAddress));
  new ResizeObserver(()=>{
    if (isWall && wall.clientWidth !== arrangedWidth) renderWall();
  }).observe(wall);


  // Keep the filmstrip geometry stable and decode only the nearby prints.
  const nearStrip = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting || !track.contains(target)) continue;
      const shot = selected[Number(target.dataset.index)];
      const image = new Image(shot.w, shot.h);
      image.alt = shot.alt;
      image.loading = "lazy";
      image.decoding = "async";
      image.src = shot.src;
      target.firstElementChild.replaceChildren(image);
      nearStrip.unobserve(target);
    }
  }, {root:viewport, rootMargin:"0px 120%"});

  function makePrint(shot, at, copy) {
    const print = document.createElement("figure");
    print.className = "album-print";
    print.dataset.index = at;
    print.style.setProperty("--ratio", shot.w / shot.h);
    if (copy) print.setAttribute("aria-hidden", "true");
    const button = document.createElement("button");
    button.type = "button";
    button.tabIndex = -1;
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", "放大照片，" + shot.event + "，" + shot.dateLabel);
    print.append(button);
    nearStrip.observe(print);
    return print;
  }

  function renderCaption(at) {
    const changed = at !== index;
    index = at;
    const shot = selected[at];
    if(changed) gallery.dispatchEvent(new CustomEvent('gig:shot',{detail:{index:at}}));
    document.getElementById('current-gig').textContent = shot.dateLabel.slice(0,10) + ' · ' + shot.event;
    count.value = (at + 1) + " / " + selected.length;
    open.setAttribute("aria-label", "放大当前照片，" + shot.event);

  }

  // scrollLeft for each print is measured once per layout, in document order.
  function nearestCenter(offset) {
    let low = 0;
    let high = centers.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (centers[mid] < offset) low = mid + 1;
      else high = mid;
    }
    if (low && offset - centers[low - 1] < centers[low] - offset) return low - 1;
    return low;
  }
  function centeredIndex() {
    const at = nearestCenter(viewport.scrollLeft);
    return Number(track.children[at].dataset.index);
  }

  function layout(at) {
    nearStrip.disconnect();
    width = viewport.clientWidth;
    const widest = Math.max(...selected.map(shot => shot.w / shot.h));
    track.style.setProperty("--widest", widest);
    const prints = selected.map((shot,i) => makePrint(shot, i, false));
    track.style.removeProperty("--start-space");
    track.style.removeProperty("--end-space");
    track.replaceChildren(...prints);
    leadingCopies = selected.length >= 4 && track.offsetWidth > 1.5 * width ? Math.min(8, selected.length) : 0;
    if (leadingCopies) {
      const before = selected.slice(-leadingCopies).map((shot, i) => makePrint(shot, selected.length - leadingCopies + i, true));
      const after = selected.slice(0, leadingCopies).map((shot, i) => makePrint(shot, i, true));
      track.prepend(...before);
      track.append(...after);
    } else {
      track.style.setProperty("--start-space", Math.max(0,(width - prints[0].getBoundingClientRect().width) / 2) + "px");
      track.style.setProperty("--end-space", Math.max(0,(width - prints.at(-1).getBoundingClientRect().width) / 2) + "px");
    }
    const origin = track.getBoundingClientRect().left;
    centers = Array.from(track.children, print => {
      const rect = print.getBoundingClientRect();
      return rect.left - origin + (rect.width - width) / 2;
    });
    pendingIndex = null;
    viewport.scrollLeft = centers[leadingCopies + at];
    position = viewport.scrollLeft;
    direction = 1;
    renderCaption(at);
    refreshPlayback();
  }

  function animate(now) {
    const elapsed = previousTime ? Math.min(64, now - previousTime) : 0;
    previousTime = now;
    position += direction * elapsed * .037;
    const first = centers[leadingCopies];
    if (leadingCopies) {
      const last = centers[leadingCopies + selected.length];
      if (position >= last) position -= last - first;
      if (position < first) position += last - first;
    } else {
      const last = centers.at(-1);
      if (position >= last) { position = last; direction = -1; }
      if (position <= first) { position = first; direction = 1; }
    }
    viewport.scrollLeft = position;
    frame = requestAnimationFrame(animate);
  }
  function refreshPlayback() {
    cancelAnimationFrame(frame);
    previousTime = 0;
    position = viewport.scrollLeft;
    const multiple = selected.length > 1;
    play.disabled = !multiple;
    play.textContent = multiple ? (playing ? "暂停播放" : "自动播放") : "仅此一张";
    play.setAttribute("aria-pressed", String(multiple && playing));
    document.querySelectorAll("[data-step]").forEach(button => { button.disabled = !multiple; });
    if (multiple && playing && visible && !isWall && !document.hidden && !previewing && !document.querySelector(".cal-modal[open]")) frame = requestAnimationFrame(animate);
  }
  function stop() {
    if (playing) { playing = false; refreshPlayback(); }
  }
  function applyFilters(resetEvents,requestedEvent = "",deferRender = false) {
    const byYear = archive.photos.filter(shot => !year.value || shot.year === year.value);
    if (resetEvents) {
      show.replaceChildren(new Option("全部演出", ""));
      const events = [...new Set(byYear.map(shot => shot.event))].sort((a,b) => a.localeCompare(b, "zh"));
      for (const event of events) show.add(new Option(event, event));
      if (requestedEvent && events.includes(requestedEvent)) show.value = requestedEvent;
    }
    selected = byYear.filter(shot => !show.value || shot.event === show.value);
    index = startAt = 0;
    for (const gig of gigs) {
      if (show.value && year.value && selected[0]?.dateLabel.startsWith(gig.dataset.gig) && (!gig.dataset.event || gig.dataset.event===show.value)) gig.setAttribute('aria-current','true');
      else gig.removeAttribute('aria-current');
    }
    if (deferRender) return;
    if (isWall) renderWall();
    else layout(0);
  }

  function go(step) {
    if (selected.length <= 1) return;
    stop();
    const base = pendingIndex ?? index;
    const at = (base + step + selected.length) % selected.length;
    let target = centers[leadingCopies + at];
    if (leadingCopies && base + step !== at) {
      target = centers[leadingCopies + base + step];
    }
    const canSlide = !reducedMotion.matches && !previewing && Math.abs(viewport.scrollLeft - target) < width * 1.5;
    pendingIndex = at;
    renderCaption(at);
    viewport.scrollTo({left: target, behavior: canSlide ? "smooth" : "instant"});
    if (!canSlide) pendingIndex = null;
  }
  function openPhoto(at, source) {
    stop();
    pendingIndex = null;
    if (!isWall) viewport.scrollLeft = centers[leadingCopies + at];
    renderCaption(at);
    const onClose = chosen => {
      previewing = false;
      renderCaption(chosen);
      if (isWall) {
        const previousPage = startAt;
        startAt = Math.floor(chosen/capacity)*capacity;
        if (previousPage !== startAt) renderWall();
        const current = wall.querySelector('[data-shot="'+chosen+'"]');
        current?.focus({preventScroll:true});
        current?.scrollIntoView({block:'nearest',behavior:'instant'});
      } else viewport.scrollLeft = centers[leadingCopies + chosen];
    };
    const request = new CustomEvent("portfolio:album-photo", {
      bubbles:true, cancelable:true, detail:{image:selected[at], images:selected, onClose}
    });
    previewing = !source.dispatchEvent(request);
  }

  viewport.addEventListener("scroll", () => {
    if (!isWall && centers.length && pendingIndex === null && !previewing) {
      const at = centeredIndex();
      if (at !== index) renderCaption(at);
    }
  }, {passive: true});
  viewport.addEventListener("scrollend", () => {
    pendingIndex = null;
    if (isWall || !centers.length || previewing) return;
    const at = centeredIndex();
    renderCaption(at);
    if (leadingCopies && !playing) {
      const cycle = centers[leadingCopies + selected.length] - centers[leadingCopies];
      const near = nearestCenter(viewport.scrollLeft);
      if (near < leadingCopies) viewport.scrollLeft += cycle;
      if (near >= leadingCopies + selected.length) viewport.scrollLeft -= cycle;
    }
  });
  viewport.addEventListener("pointerdown", () => { stop(); pendingIndex = null; }, {passive:true});
  viewport.addEventListener("wheel", e => { if (e.deltaX || e.shiftKey) { stop(); pendingIndex = null; } }, {passive: true});
  track.addEventListener("click", e => {
    const print = e.target.closest(".album-print button");
    if (print) openPhoto(Number(print.parentElement.dataset.index), viewport);
  });
  open.addEventListener("click", () => openPhoto(index, open));
  function keys(e) {
    if (e.target.closest("select,input,textarea,.album-modes")) return;
    if (isWall) {
      if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && e.target.closest('[data-shot]')) {
        e.preventDefault();
        const next = Number(e.target.closest('[data-shot]').dataset.shot) + (e.key === 'ArrowLeft' ? -1 : 1);
        if (next < 0 || next >= selected.length) return;
        if (next < startAt || next >= startAt+capacity) {
          startAt = Math.floor(next/capacity)*capacity;
          renderWall();
        }
        wall.querySelector('[data-shot="'+next+'"]')?.focus();
      }
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault(); go(e.key === "ArrowLeft" ? -1 : 1);
    } else if (e.target === viewport && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault(); openPhoto(index, viewport);
    }
  }
  gallery.addEventListener("keydown", keys);
  year.addEventListener("change", () => applyFilters(true));
  show.addEventListener("change", () => applyFilters(false));
  document.querySelectorAll("[data-step]").forEach(button => button.addEventListener("click", () => go(Number(button.dataset.step))));
  play.addEventListener("click", () => { playing = !playing; refreshPlayback(); });
  document.addEventListener("visibilitychange", refreshPlayback);
  new MutationObserver(refreshPlayback).observe(document.querySelector(".cal-modal"),{attributes:true,attributeFilter:["open"]});
  reducedMotion.addEventListener("change", e => { if (e.matches) stop(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refreshPlayback(); }).observe(viewport);
  new ResizeObserver(() => { if (!isWall && width !== viewport.clientWidth) layout(index); }).observe(viewport);
  function pickReport(id) {
    const target = reports.find(p => p.id === id);
    if(!target) return;
    reports.forEach(p => {p.hidden = p !== target;});
    tabs.forEach(t => {if(t.hash === "#" + id)t.setAttribute("aria-current","true"); else t.removeAttribute("aria-current");});
  }
  tabs.forEach(t => t.addEventListener("click", e => {
    e.preventDefault(); pickReport(t.hash.slice(1)); history.replaceState(null,"",t.hash);
  }));
  for (const link of document.querySelectorAll("[data-album-year]")) {
    const y = link.dataset.albumYear;
    const total = archive.photos.filter(shot=>shot.year===y).length;
    link.textContent = '翻看 ' + y + ' 年的 ' + total + ' 张现场照片';
    link.addEventListener("click", () => {
      stop();
      year.value = link.dataset.albumYear;
      applyFilters(true);
      year.focus({preventScroll:true});
    });
  }
  const readHash = () => pickReport(location.hash.startsWith("#year-") ? location.hash.slice(1) : tabs[0]?.hash.slice(1));
  readHash();
  window.addEventListener("hashchange", () => {
    if (location.hash.startsWith("#year-")) readHash();
    const gig=dateFromURL();
    if (gig) selectDate(gig);
  });
  const date=dateFromURL();
  if (date) selectDate(date);
  else applyFilters(true);
})();
