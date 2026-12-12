(() => {
  function attachReader(reader) {
    const sheet = reader.querySelector('.portfolio-sheet');
    const stack = reader.querySelector('.portfolio-paper-stack');
    const jump = reader.querySelector('.portfolio-jump');
    const zoom = reader.querySelector('.portfolio-size');
    const title = reader.querySelector('.portfolio-subtitle');
    const source = reader.querySelector('.portfolio-pages');
    const pages = Array.from(source.content.children, original => {
      const page = original.cloneNode(true);
      page.classList.add('portfolio-folio');
      if (page instanceof HTMLImageElement) {
        page.loading = 'lazy';
        page.decoding = 'async';
      }
      page.draggable = false;
      return page;
    });
    if (!pages.length) return;

    pages.forEach((page, i) => {
      const option = new Option(String(i + 1), String(i + 1));
      option.label = String(i + 1);
      option.title = page.dataset.pageTitle || page.alt;
      jump.add(option);
    });
    stack.append(...pages);

    const controls = reader.querySelector('.portfolio-controls');
    const expand = document.createElement('button');
    expand.type = 'button';
    expand.className = 'portfolio-expand';
    expand.setAttribute('aria-haspopup','dialog');
    expand.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg><span>专注阅读</span>';
    expand.setAttribute('aria-label','专注阅读');
    expand.title='专注阅读';
    controls.append(expand);
    const dialog = document.createElement('dialog');
    dialog.className='portfolio-focus';
    dialog.setAttribute('aria-label',reader.dataset.documentTitle || '专注阅读');
    reader.after(dialog);
    const spacer = document.createElement('div');
    spacer.setAttribute('aria-hidden','true');
    spacer.className = 'portfolio-slot';
    let original;

    const calm=matchMedia('(prefers-reduced-motion:reduce)');
    let settling;
    let selected = -1;
    let frame = 0;
    // A reading line near the top keeps the page indicator stable at each seam.
    const readingLine = () => sheet.getBoundingClientRect().top + sheet.clientTop + sheet.clientHeight * 0.3;
    function pageAt(line) {
      let low = 0;
      let high = pages.length - 1;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (pages[mid].getBoundingClientRect().bottom <= line) low = mid + 1;
        else high = mid;
      }
      return low;
    }
    function syncPage() {
      frame = 0;
      const atEnd = sheet.scrollTop > 0 && sheet.scrollTop + sheet.clientHeight >= sheet.scrollHeight - 2;
      const current = atEnd ? pages.length - 1 : pageAt(readingLine());
      if (current === selected) return;
      const step=selected<0 ? 0 : Math.sign(current-selected);
      selected = current;
      settling?.cancel();
      if (step && !calm.matches && title.animate) {
        settling=title.animate([
          {translate:'0 '+(step*6)+'px',opacity:.48},
          {translate:'0 0',opacity:1}
        ], {duration:240,easing:'ease-out'});
      }
      jump.value = String(current + 1);
      reader.style.setProperty('--read-through',(current+1)/pages.length);
      title.textContent = pages[current].dataset.pageTitle || pages[current].alt;
    }
    function scheduleSync() {
      if (!frame) frame = requestAnimationFrame(syncPage);
    }
    sheet.addEventListener('scroll', scheduleSync, {passive: true});
    new ResizeObserver(scheduleSync).observe(sheet);
    jump.addEventListener('change', () => {
      const page = pages[Number(jump.value) - 1];
      const distance = page.getBoundingClientRect().top - sheet.getBoundingClientRect().top - sheet.clientTop;
      sheet.scrollBy({top: distance, behavior: 'instant'});
      scheduleSync();
    });
    function preservePosition(change) {
      const line = readingLine();
      const page = pages[pageAt(line)];
      const oldRect = page.getBoundingClientRect();
      const fraction = Math.max(0, Math.min(1, (line - oldRect.top) / oldRect.height));
      const left = sheet.scrollLeft;
      change(page);
      const newRect = page.getBoundingClientRect();
      sheet.scrollBy({top:newRect.top+newRect.height*fraction-readingLine(),behavior:'instant'});
      sheet.scrollLeft = left;
      scheduleSync();
    }
    zoom.addEventListener('change', () => preservePosition(page=>{
      if (page instanceof HTMLImageElement) {
        const width = zoom.value === 'native' ? page.getAttribute('width') + 'px' : Number(zoom.value) * 100 + '%';
        stack.style.setProperty('--portfolio-width', width);
      }
      stack.style.setProperty('--portfolio-text-zoom', zoom.value === 'native' ? '1' : zoom.value);
    }));
    expand.addEventListener('click', () => {
      if (dialog.open) { leave(); return; }
      original = {width:reader.offsetWidth, top:reader.getBoundingClientRect().top};
      spacer.style.height=reader.offsetHeight+'px';
      preservePosition(()=>{
        reader.replaceWith(spacer);
        dialog.append(reader);
        expand.setAttribute('aria-label','退出专注阅读');
        expand.title='退出专注阅读';
        expand.querySelector('span').textContent='退出';
        dialog.showModal();
        sheet.focus({preventScroll:true});
      });
    });
    // Capture the current page while the dialog still participates in layout.
    function leave() {
      if (!dialog.open) return;
      preservePosition(()=>{
        spacer.replaceWith(reader);
        expand.setAttribute('aria-label','专注阅读');
        expand.title='专注阅读';
        expand.querySelector('span').textContent='专注阅读';
        dialog.close();
      });
      if (original.width === reader.offsetWidth) window.scrollBy({top:reader.getBoundingClientRect().top-original.top,behavior:'instant'});
      expand.focus({preventScroll:true});
    }
    dialog.addEventListener('cancel',e=>{e.preventDefault();leave();});
    sheet.addEventListener('keydown',e=>{
      if (e.target!==sheet || e.altKey || e.metaKey || e.ctrlKey || !['ArrowRight','ArrowLeft'].includes(e.key)) return;
      e.preventDefault();
      const page = Math.max(1, Math.min(pages.length, Number(jump.value) + (e.key==='ArrowRight'?1:-1)));
      jump.value = String(page);
      jump.dispatchEvent(new Event('change'));
    });

    sheet.addEventListener('contextmenu', event => event.preventDefault());
    sheet.addEventListener('dragstart', event => event.preventDefault());
    // Leave browser shortcuts alone everywhere outside the document reader.
    document.addEventListener('keydown', event => {
      if (!(event.ctrlKey || event.metaKey) || !['p', 's'].includes(event.key.toLowerCase())) return;
      if (reader.contains(document.activeElement) || reader.matches(':hover')) event.preventDefault();
    });
    syncPage();
  }
  document.querySelectorAll('.portfolio-reader').forEach(attachReader);
})();
