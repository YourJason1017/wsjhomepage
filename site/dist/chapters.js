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
    const sections = [...document.querySelectorAll('[data-reader-section]')];
    const items = [...document.querySelectorAll('[data-question], [data-tool]')];
    const notes = document.getElementById('notes');
    const tools = document.getElementById('tool-drawer');
    const reset = form.querySelector('[type="reset"]');
    const count = document.getElementById('reader-results');
    const empty = document.querySelector('.reader-empty');
    const contents = document.querySelector('.reader-nav');
    const modes = document.createElement('div');
    modes.className = 'reader-modes';
    modes.setAttribute('role','group');
    modes.setAttribute('aria-label','限定搜索范围');
    count.before(modes);
    let scope = 'all';
    for (const [kind,label] of [['all','全部'],['question','笔记'],['tool','工具']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.dataset.scope = kind;
      button.addEventListener('click', () => {scope = kind; filter();});
      modes.append(button);
    }

    const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s\-·’'，。/\\_、]+/g,'');
    const entries = items.map(element => ({
      element, isTool:element.hasAttribute('data-tool'),
      content:normalize([element.textContent, element.dataset.keywords, element.closest('section').querySelector('h2').textContent].join(' '))
    }));
    function filter() {
      for (const btn of modes.children) btn.setAttribute('aria-pressed',String(btn.dataset.scope===scope));
      const tokens = search.value.split(/\s+/u).map(normalize).filter(Boolean);
      let toolCount = 0, noteCount = 0;
      for (const {element,content,isTool} of entries) {
        const match = (scope==='all' || element.hasAttribute('data-'+scope)) && tokens.every(word=>content.includes(word));
        element.hidden = !match;
        if (match) isTool ? toolCount++ : noteCount++;
      }
      for (const section of sections) {
        section.hidden = !section.querySelector('[data-tool]:not([hidden]), [data-question]:not([hidden])');
      }
      tools.hidden = !toolCount;
      notes.hidden = !noteCount;
      reset.hidden = !search.value && scope==='all';
      empty.hidden = toolCount + noteCount > 0;
      const totals = [noteCount && noteCount+' 篇笔记',toolCount && toolCount+' 个工具'].filter(Boolean);
      count.textContent = totals.length ? (tokens.length ? '找到 ' : '') + totals.join(' · ') : '没有匹配的条目';
    }

    function releaseFilters() {
      if (search.value || scope!=='all') {
        scope = 'all';
        search.value = '';
        filter();
      }
    }
    function openEntry(item) {
      if (!item) return;
      if (item.hidden || item.closest('[data-reader-section][hidden]')) releaseFilters();
      if (item.matches('details[data-question]')) item.open = true;
      const links = [...contents.querySelectorAll('a')];
      const current = links.find(link=>link.hash === '#'+item.id);
      if (current) {
        const own = current.closest('details');
        for (const section of contents.querySelectorAll('details')) section.open=own===section;
        contents.parentElement.scrollTop=0;
      }
      for (const link of links) {
        if (link === current) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }
    form.addEventListener('submit',event=>{
      event.preventDefault(); filter();
      const first = entries.find(({element})=>!element.hidden)?.element;
      if (!first) return;
      openEntry(first);
      (first.querySelector('summary,a'))?.focus({preventScroll:true});
      first.scrollIntoView({block:'start'});
    });
    form.addEventListener('reset',()=>{
      scope = 'all';
      requestAnimationFrame(()=>{filter();search.focus({preventScroll:true});});
    });
    search.addEventListener('input',filter);
    document.querySelectorAll('.reader-nav a,.box-actions a[href^="#"]').forEach(a=>{
      a.addEventListener('click',()=>{
        const id=a.hash.slice(1);
        releaseFilters();
        openEntry(document.getElementById(id));
      });
    });
    search.value = new URLSearchParams(location.search).get('q') || '';
    filter();
    function jump() {
      const target = document.getElementById(location.hash.slice(1));
      if (!target) return;
      openEntry(target);
      requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
    }
    jump();
    addEventListener('hashchange',jump);
    for (const box of document.querySelectorAll('.excerpt')) {
      const bar = box.querySelector('.clip-head');
      const source = box.querySelector('pre');
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'copy-text';
      copy.textContent = '复制';
      copy.setAttribute('aria-live','polite');
      let clear;
      copy.addEventListener('click', async()=>{
        let done=false;
        try {
          await navigator.clipboard.writeText(source.textContent);
          done=true;
        } catch {
          // Some local file viewers only support copying a direct selection.
          const range=document.createRange(), selection=getSelection();
          range.selectNodeContents(source);
          selection.removeAllRanges();
          selection.addRange(range);
          try {done=document.execCommand('copy');} catch {}
          if(done) selection.removeAllRanges();
        }
        clearTimeout(clear);
        copy.textContent=done?'已复制':'已选中';
        clear=setTimeout(()=>{copy.textContent='复制';},2100);
      });
      bar.append(copy);
    }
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
