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

(() => {
  const box=document.getElementById('personality');
  if(!box)return;
  const tabs=Array.from(box.querySelectorAll('[role=tab]'));
  const panels=tabs.map(t=>document.getElementById(t.getAttribute('aria-controls')));
  const slides=box.querySelector('.who-stories');
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  let current=0;
  function read(i,focus=false,first=false) {
    const next=(i+tabs.length)%tabs.length, dir=Math.sign(i-current);
    tabs.forEach((tab,n)=>{
      tab.tabIndex=next===n?0:-1;
      tab.setAttribute('aria-selected', String(n===next));
      panels[n].setAttribute('aria-hidden',String(n!==next));
      panels[n].inert=n!==next;
      panels[n].tabIndex=next===n?0:-1;
    });
    if(focus)tabs[next].focus({preventScroll:true});
    if(!first && next!==current && !calm.matches && panels[next].animate) {
      panels[next].getAnimations().forEach(a=>a.cancel());
      panels[next].animate([{opacity:0,transform:'translateX('+dir*18+'px)'},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.21,.74,.35,1)'});
    }
    current=next;
  }
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>read(i));
    tab.addEventListener('keydown',e=>{
      const n=({Home:0,End:tabs.length-1,ArrowRight:i+1,ArrowLeft:i-1})[e.key];
      if(n==null)return;
      e.preventDefault();
      read(n,true);
    });
  });
  let start;
  slides.addEventListener('pointerdown',e=>{
    if (e.isPrimary && e.pointerType!=='mouse')start=[e.clientX,e.clientY];
  });
  slides.addEventListener('pointercancel',()=>{start=null});
  slides.addEventListener('pointerup',e=>{
    if (!start || !e.isPrimary)return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];
    start=null;
    if(Math.abs(dx)>50&&Math.abs(dx)>2*Math.abs(dy))read(current-Math.sign(dx));
  });
  box.classList.add('is-ready');
  read(0,false,true);
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([s])=>box.classList.toggle('is-here',s.isIntersecting)).observe(box);
})();


/* Match the view box to each third of the existing 1536 × 1024 print. */
(() => {
  const prints=document.querySelectorAll('#personality .who-print');
  const props=[
    '<g class="cups" fill="none" stroke-linecap="round" stroke="#fffaf0" stroke-width="8">'+
      '<path d="M335 395C359 372 312 357 339 333S347 305 342 298"/>'+
      '<path d="M406 394C386 372 432 354 408 333S396 303 403 298"/>'+
      '<path d="M351 396C326 373 370 357 353 335S340 313 353 291"/>'+
      '<path d="M420 396C441 367 398 359 417 331S437 306 429 295"/>'+
    '</g>',
    '<path class="date-leaf" d="M347 418Q362 387 395 376L408 385Q369 398 347 418Z" fill="#ffebc9" stroke="#775640" stroke-width="3"/>',
    '<defs><linearGradient id="gloss" x2="100%" y2="40%"><stop stop-color="white" stop-opacity="0"/><stop offset=".55" stop-color="#fffadd" stop-opacity=".96"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>'+
      '<clipPath id="dusk-pair"><path d="M83 288L151 271L168 329L96 346ZM342 274L410 283L401 343L330 332Z"/></clipPath></defs>'+
      '<g clip-path="url(#dusk-pair)"><path class="dusk-reflection" d="M28 260H94L23 356H-43Z" fill="url(#gloss)"/></g>'
  ];
  prints.forEach((box,k)=>{
    if(!props[k])return;
    box.innerHTML='<svg class="portrait-detail" viewBox="0 0 512 1024" focusable="false" aria-hidden="true">'+props[k]+'</svg>';
    const button=box.closest('button');
    button.addEventListener('click',()=>{
      if(button.getAttribute('aria-selected')==='true'&&box.getAnimations)
        box.getAnimations({subtree:true}).filter(a=>a.animationName?.startsWith('portrait-')).forEach(a=>a.currentTime=0);
    });
  });
})();
