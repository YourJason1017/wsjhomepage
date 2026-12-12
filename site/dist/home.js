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
  const caption = byId('frame-caption');
  const scrubber = document.querySelector('.album-scrubber');
  const labels = slides.map(el => el.querySelector('figcaption').textContent.trim());
  const ticks = labels.map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = label;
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

  function draw() {
    if (!cycle) return;
    const within = mod(position, cycle);
    track.style.transform = 'translate3d(' + (viewport.clientWidth / 2 - cycle - within) + 'px,0,0)';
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
      ticks[current].setAttribute('aria-current','true');
      byId('cover-counter').textContent = String(current + 1).padStart(2,'0') + ' / ' + slides.length;
      caption.textContent = labels[current];
      if (!reducedMotion.matches && !drag && (!slideMove || current === slideMove.index)) {
        caption.animate([{opacity:.1,transform:'translateY(5px)'},{opacity:1,transform:'none'}], {duration:270,easing:'ease-out'});
      }
    }
  }

  function measure() {
    const bounds = group.getBoundingClientRect();
    if (!bounds.width) return;
    const previousCycle = cycle;
    cycle = bounds.width;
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
    if (cycle && visible && !document.hidden && !drag && !previewing && (playing || slideMove)) {
      frame = requestAnimationFrame(tick);
    } else {
      lastTime = null;
    }
  }

  function tick(time) {
    frame = 0;
    const delta = lastTime === null ? 0 : Math.min(time - lastTime, 50);
    lastTime = time;
    if (slideMove) {
      slideMove.elapsed = Math.min(slideMove.elapsed + delta, 360);
      const fraction = 1 - Math.pow(1 - slideMove.elapsed / 360, 3);
      position = slideMove.from + (slideMove.to - slideMove.from) * fraction;
      if (slideMove.elapsed >= 360) slideMove = null;
    } else if (time >= restUntil) {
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
    restUntil = performance.now() + 1700;
    if (reducedMotion.matches || !visible) {
      slideMove = null;
      position = target;
      draw();
    } else {
      slideMove = {index: next, from: position, to: target, elapsed: 0};
    }
    status.textContent = '第 ' + (next + 1) + ' 幅，' + slides[next].querySelector('figcaption').textContent;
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

  viewport.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, start: position, moved: false};
    slideMove = null;
    stopFrame();
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-dragging');
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 8) drag.moved = true;
    position = drag.start + drag.x - event.clientX;
    draw();
  });
  function previewSlide(image) {
    if (!image || previewing) return;
    const onClose = index => {
      previewing = false;
      const next = slides[index];
      if (next) {position = centers[index]; slideMove = null; draw();}
      restUntil = performance.now() + 1250;
      schedule();
    };
    const preview = new CustomEvent('portfolio:album-photo', {bubbles: true, cancelable: true, detail: {image, onClose, images:slides.map(s=>s.querySelector('img'))}});
    if (!viewport.dispatchEvent(preview)) {
      previewing = true;
      stopFrame();
    }
  }

  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const tapped = event.type === 'pointerup' && !drag.moved;
    drag = null;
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

  const filters = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('.work-card')];
  for (const filter of filters) {
    filter.addEventListener('click',() => {
      if (filter.getAttribute('aria-pressed') === 'true') return;
      const start = new Map(cards.filter(card=>!card.hidden).map(card=>[card,card.getBoundingClientRect()]));
      filters.forEach(item=>item.setAttribute('aria-pressed',String(item===filter)));
      cards.forEach(card=>{card.hidden=filter.dataset.filter!=='全部' && filter.dataset.filter!==card.dataset.category;});
      if (!reducedMotion.matches) {
        const visible = cards.filter(card=>!card.hidden);
        for (const card of cards) card.getAnimations().forEach(a=>a.cancel());
        const end = visible.map(card=>card.getBoundingClientRect());
        visible.forEach((card,i)=>{
          const from = start.get(card);
          const translate = from ? 'translate('+(from.left-end[i].left)+'px,'+(from.top-end[i].top)+'px)' : 'translateY(14px) scale(.97)';
          card.animate([{transform:translate,opacity:from?1:0},{transform:'none',opacity:1}],
            {duration:410,easing:'cubic-bezier(.18,.8,.25,1)',delay:from?0:i*32,fill:'backwards'});
        });
      }
      byId('filter-status').textContent = filter.dataset.filter+'，显示 '+cards.filter(card=>!card.hidden).length+' 件作品。';
    });
  }
  const stage = byId('screening-room').querySelector('.room-stage');
  stage.addEventListener('pointermove',e=>{
    if (reducedMotion.matches || e.pointerType !== 'mouse') return;
    const rect = stage.getBoundingClientRect();
    stage.style.setProperty('--lamp-x', (e.clientX-rect.left)+'px');
    stage.style.setProperty('--lamp-y', (e.clientY-rect.top)+'px');
  });
})();
