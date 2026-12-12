(() => {
  const groups = Array.from(document.querySelectorAll('[data-lumi-tabs]'), group => {
    const nav = group.querySelector('.lumi-tablist');
    const tabs = Array.from(nav.querySelectorAll('[data-tab]'));
    const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
    if (!tabs.length || panels.some(panel => !panel)) return null;

    const motion = matchMedia('(prefers-reduced-motion:no-preference)');
    function align(tab) {
      const left = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth)/2;
      nav.scrollTo({left,behavior:motion.matches?'smooth':'instant'});
    }
    function select(index, userAction = false) {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      const tab = tabs[index];
      align(tab);
      if (userAction) {
        history.replaceState(history.state, '', tab.hash);
        if (motion.matches) panels[index].animate([{opacity:.25,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:290,easing:'ease-out'});
      }
    }

    nav.setAttribute('role', 'tablist');
    tabs.forEach((tab, index) => {
      const panel = panels[index];
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;

      tab.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        select(index,true);
      });
      tab.addEventListener('keydown', event => {
        let next;
        switch (event.key) {
          case 'ArrowRight': next = (index + 1) % tabs.length; break;
          case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
          case 'Home': next = 0; break;
          case 'End': next = tabs.length - 1; break;
          default: return;
        }
        event.preventDefault();
        select(next,true);
        tabs[next].focus({preventScroll:true});
      });
    });
    select(0);
    new ResizeObserver(()=>align(tabs.find(item=>item.getAttribute('aria-selected')==='true'))).observe(nav);
    return { panels, select };
  }).filter(Boolean);

  function revealDestination() {
    const id = location.hash.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    for (const group of groups) {
      const index = group.panels.findIndex(panel => panel.contains(target));
      if (index >= 0) {
        group.select(index);
        requestAnimationFrame(() => target.scrollIntoView());
      }
    }
  }
  revealDestination();
  window.addEventListener('hashchange', revealDestination);
})();
