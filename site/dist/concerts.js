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
  const lightbox = document.getElementById("shot-dialog");
  const enlarged = lightbox.querySelector("img");
  const lightCaption = lightbox.querySelector("figcaption");
  const reports = [...document.querySelectorAll(".year-report")];
  const tabs = [...document.querySelectorAll(".year-switch a")];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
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
  let restoreFocus = viewport;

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
    const image = new Image(shot.w, shot.h);
    image.alt = shot.alt;
    image.loading = "lazy";
    image.decoding = "async";
    image.src = shot.src;
    button.append(image);
    const caption = document.createElement("figcaption");
    const date = document.createElement("time");
    date.dateTime = shot.dateLabel.slice(0,10).replaceAll(".", "-");
    date.textContent = shot.dateLabel;
    const event = document.createElement("strong");
    event.textContent = shot.event;
    caption.append(date, event);
    print.append(button, caption);
    return print;
  }

  function renderCaption(at) {
    index = at;
    const shot = selected[at];
    count.value = (at + 1) + " / " + selected.length;
    open.setAttribute("aria-label", "放大当前照片，" + shot.event);
    if (lightbox.open) {
      enlarged.src = shot.src;
      enlarged.alt = shot.alt;
      lightCaption.textContent = shot.dateLabel + " · " + shot.event + " · " + count.value;
    }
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
    if (multiple && playing && visible && !document.hidden && !lightbox.open) frame = requestAnimationFrame(animate);
  }
  function stop() {
    if (playing) { playing = false; refreshPlayback(); }
  }
  function applyFilters(resetEvents) {
    const byYear = archive.photos.filter(shot => !year.value || shot.year === year.value);
    if (resetEvents) {
      show.replaceChildren(new Option("全部演出", ""));
      const events = [...new Set(byYear.map(shot => shot.event))].sort((a,b) => a.localeCompare(b, "zh"));
      for (const event of events) show.add(new Option(event, event));
    }
    selected = byYear.filter(shot => !show.value || shot.event === show.value);
    layout(0);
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
    const canSlide = !reducedMotion.matches && !lightbox.open && Math.abs(viewport.scrollLeft - target) < width * 1.5;
    pendingIndex = at;
    renderCaption(at);
    viewport.scrollTo({left: target, behavior: canSlide ? "smooth" : "instant"});
    if (!canSlide) pendingIndex = null;
  }
  function openPhoto(at, source) {
    stop();
    pendingIndex = null;
    viewport.scrollLeft = centers[leadingCopies + at];
    restoreFocus = source;
    lightbox.showModal();
    renderCaption(at);
    lightbox.querySelector(".close-shot").focus();
  }

  viewport.addEventListener("scroll", () => {
    if (centers.length && pendingIndex === null && !lightbox.open) {
      const at = centeredIndex();
      if (at !== index) renderCaption(at);
    }
  }, {passive: true});
  viewport.addEventListener("scrollend", () => {
    pendingIndex = null;
    if (!centers.length || lightbox.open) return;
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
  lightbox.querySelector(".close-shot").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", e => { if (e.target === lightbox) lightbox.close(); });
  lightbox.addEventListener("close", () => restoreFocus.focus({preventScroll:true}));
  function keys(e) {
    if (e.target.closest("select,input,textarea")) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault(); go(e.key === "ArrowLeft" ? -1 : 1);
    } else if (e.target === viewport && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault(); openPhoto(index, viewport);
    }
  }
  gallery.addEventListener("keydown", keys);
  lightbox.addEventListener("keydown", keys);
  let touchStart;
  enlarged.addEventListener("touchstart", e => { touchStart = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
  enlarged.addEventListener("touchend", e => {
    if (!touchStart || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchStart.clientX;
    const dy = e.changedTouches[0].clientY - touchStart.clientY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
    touchStart = null;
  }, {passive:true});
  year.addEventListener("change", () => applyFilters(true));
  show.addEventListener("change", () => applyFilters(false));
  document.querySelectorAll("[data-step]").forEach(button => button.addEventListener("click", () => go(Number(button.dataset.step))));
  play.addEventListener("click", () => { playing = !playing; refreshPlayback(); });
  document.addEventListener("visibilitychange", refreshPlayback);
  reducedMotion.addEventListener("change", e => { if (e.matches) stop(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refreshPlayback(); }).observe(viewport);
  new ResizeObserver(() => { if (width !== viewport.clientWidth) layout(index); }).observe(viewport);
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
    link.addEventListener("click", () => {
      year.value = link.dataset.albumYear;
      applyFilters(true);
      year.focus({preventScroll:true});
    });
  }
  const readHash = () => pickReport(location.hash.startsWith("#year-") ? location.hash.slice(1) : tabs[0]?.hash.slice(1));
  readHash(); window.addEventListener("hashchange", () => { if (location.hash.startsWith("#year-")) readHash(); });
  const posterDialog = document.querySelector(".poster-modal");
  const posterImage = posterDialog.querySelector("img");
  const posterClose = posterDialog.querySelector(".poster-close");
  const posterZoom = posterDialog.querySelector(".poster-zoom");
  const posterCanvas = posterDialog.querySelector(".poster-canvas");
  let activePoster;
  function setPosterZoom(isFullSize) {
    posterDialog.classList.toggle("full-size", isFullSize);
    posterZoom.setAttribute("aria-pressed", String(isFullSize));
    posterZoom.textContent = isFullSize ? "适合窗口" : "原始尺寸";
    posterCanvas.scrollTo(0, 0);
  }
  document.querySelector(".poster-gallery").addEventListener("click", event => {
    const button = event.target.closest("[data-poster]");
    if (!button) return;
    activePoster = button;
    const img = button.querySelector("img");
    posterDialog.querySelector("strong").textContent = button.dataset.poster + " 音乐现场海报";
    posterImage.src = img.currentSrc || img.src;
    posterImage.alt = img.alt;
    setPosterZoom(false);
    posterDialog.showModal();
    posterClose.focus();
  });
  posterZoom.addEventListener("click", () => setPosterZoom(!posterDialog.classList.contains("full-size")));
  posterClose.addEventListener("click", () => posterDialog.close());
  posterDialog.addEventListener("click", e => {
    if (e.target === posterDialog) {
      const r = posterDialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) posterDialog.close();
    }
  });
  posterDialog.addEventListener("close", () => activePoster?.focus({preventScroll:true}));
  applyFilters(true);
})();
