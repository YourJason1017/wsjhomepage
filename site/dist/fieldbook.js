/* Hash-addressable chapters and a local, fully offline reading list. */
(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hash = () => location.hash.slice(1);
  const status = document.createElement('div');
  status.className = 'field-toast';
  status.setAttribute('role', 'status');
  status.hidden = true;
  document.body.append(status);
  let timer;
  function say(message, undo) {
    clearTimeout(timer);
    status.textContent = message;
    if (undo) {
      const back = document.createElement('button');
      back.type = 'button';
      back.textContent = '撤销';
      back.onclick = () => { status.hidden = true; undo(); };
      status.append(back);
    }
    status.hidden = false;
    timer = setTimeout(() => { status.hidden = true; }, undo ? 4800 : 2400);
  }
  async function copy(source) {
    const text = source.textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Local files and embedded browsers sometimes lack clipboard permission.
      const old = document.activeElement;
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.append(temp);
      temp.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      temp.remove();
      old?.focus({ preventScroll: true });
      if (!ok) {
        const range = document.createRange();
        range.selectNodeContents(source);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
      return ok;
    }
  }
  document.addEventListener('click', async event => {
    const btn = event.target.closest('.field-copy');
    if (!btn) return;
    const ok = await copy(btn.closest('.field-quote').querySelector('[data-copy-text]'));
    if (ok) {
      btn.textContent = '已复制';
      clearTimeout(btn.replyTimer);
      btn.replyTimer = setTimeout(() => { btn.textContent = '复制'; }, 1800);
    }
    say(ok ? '已复制到剪贴板' : '已选中文字，请手动复制');
  });
  if (one('.field-notes')) {
    const legacy = {
      computer: 'network q01 q02 q03 addr-change remote-screen desktop keep-session move-files tools-network',
      tools: 'tool-drawer chatgpt-jp mobile-billing q04 q05 tool-accounts tool-extensions',
      website: 'publish icp dns-https site-update tool-web',
      keywords: 'reading trace-paper tool-research use-litmaps',
      papers: 'q06 q07 zotero-note zotero-sync use-zotero',
      figures: 'drawing figure-plan figure-prompt q10 latex-pic tool-diagrams',
      code: 'q09', experiments: 'research-notes q08 q13',
      writing: 'q11 q12', prompt: 'q14 ai-check brief agent-rules',
      team: 'second-read', assistants: 'tool-ai',
      office: 'wechat-layout tool-writing use-xiumi', start: 'notes reader-results question-search'
    };
    const panels = new Map(all('[data-field]').map(p => [p.dataset.field,p]));
    const alias = new Map();
    Object.entries(legacy).forEach(([key, values]) => values.split(' ').forEach(value => alias.set(value,key)));
    const compact = matchMedia('(max-width: 880px)');
    let current;
    function fit() {
      const details = current?.querySelector('.field-aside');
      if (details) details.open = !compact.matches;
    }
    function show(initial = false) {
      const key = hash();
      if (key === 'main' && current) return;
      const next = panels.get(alias.get(key) || key) || panels.get('start');
      if (next === current) return;
      if (current) current.hidden = true;
      current = next;
      current.hidden = false;
      fit();
      const heading = current.querySelector('h1');
      document.title = current.dataset.field === 'start' ? '杰因斯坦的百宝箱 · Jason Wu’s Channel' : heading.textContent + ' · 杰因斯坦的百宝箱';
      if (!initial) {
        window.scrollTo({top:0, behavior:'instant'});
        heading.focus({preventScroll:true});
      }
      if (!reduced.matches && !initial && current.animate) {
        current.animate([{opacity:.4,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
          {duration:285,easing:'cubic-bezier(.2,.7,.2,1)'});
      }
    }
    compact.addEventListener('change',fit);
    window.addEventListener('hashchange',() => show());
    // Keep the skip link inside the active chapter.
    one('.chapter-skip').addEventListener('click', e => {
      e.preventDefault();
      current.querySelector('h1').focus();
    });
    document.addEventListener('click', e => {
      const a = e.target.closest('a');
      if (!a || !a.hash || a.hash !== location.hash || a.pathname !== location.pathname ||
          a.search !== location.search || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      fit();
      window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
      current.querySelector('h1').focus({preventScroll:true});
    });
    show(true);
  }

  if (!one('.field-shelf')) return;
  const storageKey = 'jason.fieldbook.saved.v1';
  const storageNotice = one('.shelf-storage');
  const fold = text => text.normalize('NFKC').toLowerCase().replace(/[\s‐‑–—·,，。-]+/g,'');
  const items = all('.shelf-card').map(el => ({
    el, key:el.id, star:el.querySelector('.shelf-star'), title:el.querySelector('h2').textContent,
    credits:JSON.parse(el.dataset.credits), search:fold(el.textContent+' '+el.dataset.tags)
  }));
  const input = one('#shelf-query'), author = one('#shelf-writer'), team = one('#shelf-team');
  const savedButton = one('.shelf-saved'), count = one('.shelf-status span');
  const topics = all('[data-pick]');
  let topic = 'all', mine = false;
  function loadSaved() {
    try {
      const ids = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return new Set(items.filter(item => ids.includes(item.key)).map(item => item.key));
    } catch {
      storageNotice.hidden = false;
      return new Set();
    }
  }
  let saved = loadSaved();
  function paint() {
    const terms = input.value.trim().split(/\s+/).map(fold);
    let matches = 0;
    for (const entry of items) {
      const {el,star,key,credits,search,title} = entry;
      const on = saved.has(key);
      star.setAttribute('aria-pressed', String(on));
      star.setAttribute('aria-label', (on?'取消收藏':'收藏这篇')+'「'+title+'」');
      star.title = on ? '取消收藏' : '收藏到这台设备';
      const keep = (topic==='all' || el.dataset.topic===topic) && (!mine || on)
        && credits.some(([a,b]) => (!author.value || author.value===a) && (!team.value || team.value===b))
        && terms.every(t => search.includes(t));
      el.hidden = !keep;
      if (keep) matches++;
    }
    topics.forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.pick===topic)));
    savedButton.setAttribute('aria-pressed', String(mine));
    savedButton.querySelector('span').textContent = saved.size;
    count.textContent = '共 '+matches+' 篇';
    one('.shelf-empty').hidden = matches!==0;
    one('.shelf-empty h2').textContent = mine && !saved.size ? '点文章右上角的星星，留到下次读。' : '没找到匹配的笔记';
    one('.shelf-status .shelf-reset').disabled = topic==='all' && !mine && !author.value && !team.value && !input.value;
  }
  function apply(scroll = false) {
    if (hash() && hash()!=='main') history.replaceState(history.state,'',location.href.split('#')[0]);
    paint();
    if (scroll) {
      const layout = one('.shelf-layout');
      if (layout.getBoundingClientRect().top < 60)
        layout.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    }
  }
  function reset() {
    topic='all'; mine=false; author.value=''; team.value=''; input.value='';
  }
  function jump() {
    const item=items.find(entry => entry.key===hash());
    if (!item) return;
    if (item.el.hidden) { reset(); paint(); }
    requestAnimationFrame(() => {
      item.el.scrollIntoView({block:'start',behavior:'instant'});
      item.el.focus({preventScroll:true});
    });
  }
  function save(entry, active, notify) {
    if (active) saved.add(entry.key); else saved.delete(entry.key);
    try { localStorage.setItem(storageKey, JSON.stringify([...saved])); }
    catch { storageNotice.hidden = false; }
    paint();
    if (active && !reduced.matches && entry.star.animate)
      entry.star.animate([{transform:'scale(1)'},{transform:'scale(1.19) rotate(-11deg)'},{transform:'none'}],{duration:300});
    if (notify) say(active ? (storageNotice.hidden?'已在此浏览器收藏':'已临时收藏'):'已取消收藏', () => save(entry,!active,false));
  }
  topics.forEach(btn => btn.addEventListener('click', () => {topic=btn.dataset.pick;apply(true);}));
  savedButton.addEventListener('click', () => {mine=!mine; apply(true);});
  all('.shelf-reset').forEach(btn=>btn.addEventListener('click',()=>{reset();apply(true);input.focus({preventScroll:true});}));
  input.addEventListener('input', e=>{if (!e.isComposing) apply(true);});
  input.addEventListener('compositionend',()=>apply(true));
  [author,team].forEach(select => select.addEventListener('change',()=>apply(true)));
  items.forEach(entry=>entry.star.addEventListener('click',()=>save(entry,!saved.has(entry.key),true)));
  window.addEventListener('hashchange',jump);
  window.addEventListener('storage',e=>{ if(e.key===storageKey){saved=loadSaved();paint();} });
  paint();
  jump();
})();
