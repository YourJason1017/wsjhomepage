(() => {
  const enrolled = document.querySelector('#bjfu-study time[datetime]');
  if (enrolled) {
    const firstYear = Number(enrolled.dateTime.slice(0, 4));
    for (const cell of document.querySelectorAll('.award-year[data-grade]')) {
      const year = firstYear + Number(cell.dataset.grade) - 1;
      cell.append(' · ' + year + '–' + (year + 1));
    }
  }
  const search = document.getElementById('question-search');
  if (search) {
    const form = search.closest('form');
    const sections = Array.from(document.querySelectorAll('[data-reader-section]'));
    const items = Array.from(document.querySelectorAll('[data-question], [data-tool]'));
    const reset = form.querySelector('button[type="reset"]');
    const status = document.getElementById('reader-results');
    const empty = document.querySelector('.reader-empty');
    const normalize = (text) => text.normalize('NFKC').toLocaleLowerCase().trim();
    const entries = items.map((element) => ({
      element,
      content: normalize(element.textContent + ' ' + element.closest('section').querySelector('h2').textContent)
    }));
    const toolsHeading = document.getElementById('tool-drawer');
    const notesHeading = document.getElementById('notes');
    function filterQuestions() {
      const tokens = normalize(search.value).split(/\s+/u).filter(Boolean);
      let tools = 0;
      let notes = 0;
      entries.forEach(({element, content}) => {
        const match = tokens.every((token) => content.includes(token));
        element.hidden = !match;
        if (match) {
          if (element.hasAttribute('data-tool')) tools++;
          else notes++;
        }
      });
      sections.forEach((section) => {
        section.hidden = !section.querySelector('[data-tool]:not([hidden]), [data-question]:not([hidden])');
      });
      toolsHeading.hidden = tools === 0;
      notesHeading.hidden = notes === 0;
      reset.hidden = !search.value;
      empty.hidden = tools + notes > 0;
      const totals = [tools && tools + ' 个工具条目', notes && notes + ' 篇问题笔记'].filter(Boolean);
      status.textContent = totals.length ? (tokens.length ? '找到 ' : '') + totals.join(' · ') : '没有匹配的条目';
    }
    form.addEventListener('submit', (event) => {event.preventDefault(); filterQuestions();});
    form.addEventListener('reset', () => {requestAnimationFrame(() => {filterQuestions(); search.focus();});});
    search.addEventListener('input', filterQuestions);
    document.querySelectorAll('.reader-nav a, .box-actions a[href^="#"]').forEach((a) => a.addEventListener('click', () => {if (search.value) {search.value = '';filterQuestions();}}));
    search.value = new URLSearchParams(location.search).get('q') || '';
    filterQuestions();
    function openCurrent() {
      const id = location.hash.slice(1);
      const target = id && document.getElementById(id);
      if (!target) return;
      if (target.hidden || target.closest('[data-reader-section][hidden]')) { search.value = ''; filterQuestions(); }
      const anchor = document.querySelector('.reader-nav a[href="#'+target.id+'"]');
      if (anchor) anchor.closest('details').open = true;
    }
    openCurrent();
    addEventListener('hashchange', openCurrent);
  }
  const board = document.querySelector('[data-board]');
  if (board) {
    const controls = Array.from(document.querySelectorAll('[data-method]'));
    const descriptions = document.querySelectorAll('[data-desc]');
    function show(index) {
      board.dataset.step = index;
      controls.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.method === index)));
      descriptions.forEach((section) => {section.hidden = section.dataset.desc !== index;});
    }
    controls.forEach((button) => button.addEventListener('click', () => show(button.dataset.method)));
    show('1');
  }
})();
