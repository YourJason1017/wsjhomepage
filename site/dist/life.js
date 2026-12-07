(() => {
  const viewer = document.querySelector('.photo-dialog');
  if (!viewer || typeof viewer.showModal !== 'function') return;

  const image = viewer.querySelector('.viewer-picture');
  const heading = viewer.querySelector('#viewer-heading');
  const description = viewer.querySelector('.viewer-desc');
  const controls = viewer.querySelector('.viewer-nav');
  const indexLabel = viewer.querySelector('.viewer-index');
  const close = viewer.querySelector('.viewer-close');
  const anchors = Array.from(document.querySelectorAll('.life-image[data-gallery]'));
  let active = [];
  let position = 0;
  let opener;

  function showPhoto(index) {
    position = (index + active.length) % active.length;
    const link = active[position];
    const caption = link.closest('figure').querySelector('figcaption');
    image.alt = link.querySelector('img').alt;
    image.src = link.href;
    heading.textContent = caption.querySelector('strong').textContent;
    description.textContent = caption.querySelector('span').textContent;
    indexLabel.textContent = (position + 1) + ' / ' + active.length;
    controls.hidden = active.length === 1;
  }

  anchors.forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      active = anchors.filter((item) => item.dataset.gallery === link.dataset.gallery);
      showPhoto(active.indexOf(link));
      viewer.showModal();
      close.focus();
    });
  });
  controls.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-step]');
    if (button) showPhoto(position + Number(button.dataset.step));
  });
  viewer.addEventListener('keydown', (event) => {
    if (controls.hidden || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    showPhoto(position + (event.key === 'ArrowRight' ? 1 : -1));
  });
  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) viewer.close();
  });
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => {
    const returnLink = opener?.dataset.gallery === 'roll' ? active[position] : opener;
    if (!returnLink) return;
    if (returnLink.dataset.gallery === 'roll') {
      returnLink.dispatchEvent(new Event('life:reveal-photo', {bubbles: true}));
    }
    returnLink.focus({preventScroll: true});
  });
})();
