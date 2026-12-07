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
      selected = current;
      jump.value = String(current + 1);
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
    zoom.addEventListener('change', () => {
      const line = readingLine();
      const page = pages[pageAt(line)];
      const oldRect = page.getBoundingClientRect();
      const fraction = Math.max(0, Math.min(1, (line - oldRect.top) / oldRect.height));
      if (page instanceof HTMLImageElement) {
        const width = zoom.value === 'native' ? page.getAttribute('width') + 'px' : Number(zoom.value) * 100 + '%';
        stack.style.setProperty('--portfolio-width', width);
      }
      stack.style.setProperty('--portfolio-text-zoom', zoom.value === 'native' ? '1' : zoom.value);
      const newRect = page.getBoundingClientRect();
      sheet.scrollBy({top: newRect.top + newRect.height * fraction - line, behavior: 'instant'});
      scheduleSync();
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
