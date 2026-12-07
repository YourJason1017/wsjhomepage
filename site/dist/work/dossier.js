document.querySelectorAll('[data-dossier-tabs]').forEach(group => {
  const buttons = [...group.querySelectorAll('button[data-panel]')];
  const panels = [...group.querySelectorAll('[data-panel-body]')];
  function select(key) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.panel === key)));
    panels.forEach(panel => {panel.hidden = panel.dataset.panelBody !== key;});
  }
  group.addEventListener('click', e => {const button=e.target.closest('button[data-panel]'); if(button)select(button.dataset.panel);});
  if(buttons.length)select(buttons[0].dataset.panel);
});
const bank = document.querySelector('[data-bank-category]');
if(bank) bank.addEventListener('change', () => {
  document.querySelectorAll('[data-bank-group]').forEach(group => {group.hidden = bank.value !== 'all' && group.dataset.bankGroup !== bank.value;});
});
