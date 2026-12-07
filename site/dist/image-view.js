(() => {
  const main = document.querySelector('main');
  if (!main || typeof HTMLDialogElement === 'undefined') return;
  const ownViewer = '.rf-enlarge, .desk-zoom, .life-image[data-gallery], .poster-enlarge, .album-print, .portfolio-reader, dialog, #outfit-sources, template';
  let viewer, picture, caption, sizeButton, closeButton, opener, afterClose;

  function createViewer() {
    viewer = document.createElement('dialog');
    viewer.className = 'image-view';
    viewer.setAttribute('aria-label', '查看完整图片');
    viewer.innerHTML = '<div class="image-view-tools"><button type="button" data-size aria-pressed="false">原始尺寸</button><button type="button" data-close>关闭</button></div><div class="image-view-canvas"><img alt=""></div><p class="image-view-caption"></p>';
    document.body.append(viewer);
    picture = viewer.querySelector('img');
    caption = viewer.querySelector('p');
    sizeButton = viewer.querySelector('[data-size]');
    closeButton = viewer.querySelector('[data-close]');
    sizeButton.addEventListener('click', () => {
      const native = viewer.classList.toggle('natural-size');
      sizeButton.setAttribute('aria-pressed', String(native));
      sizeButton.textContent = native ? '适合窗口' : '原始尺寸';
    });
    closeButton.addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', event => {
      if (event.target !== viewer) return;
      const r = viewer.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) viewer.close();
    });
    viewer.addEventListener('close', () => {
      picture.removeAttribute('src');
      if (opener?.isConnected) opener.focus({preventScroll: true});
      if (afterClose) afterClose();
      afterClose = null;
    });
  }

  function show(image, trigger) {
    if (!viewer) createViewer();
    if (viewer.open) return;
    opener = trigger;
    viewer.classList.remove('natural-size');
    sizeButton.setAttribute('aria-pressed', 'false');
    sizeButton.textContent = '原始尺寸';
    const description = image.alt || image.getAttribute('aria-label') || '';
    picture.alt = description;
    if (image instanceof SVGSVGElement) {
      const graphic = image.cloneNode(true);
      graphic.setAttribute('width', graphic.viewBox.baseVal.width || 340);
      graphic.setAttribute('height', graphic.viewBox.baseVal.height || 340);
      picture.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(graphic));
    } else {
      picture.src = image.currentSrc || image.src;
    }
    caption.textContent = image.closest('figure')?.querySelector('figcaption strong,figcaption h3')?.textContent || description;
    viewer.showModal();
    closeButton.focus({preventScroll: true});
  }

  for (const image of main.querySelectorAll('img, svg[role="img"]')) {
    if (image.closest(ownViewer) || image.closest('.album-frame')) continue;
    const link = image.closest('a');
    // Image links and QR codes use the same in-page viewer as unlinked pictures.
    // Navigation links with a caption are split in the page markup.
    const control = link || image.closest('[data-image-button]') || image;
    if (link) { link.removeAttribute('target'); link.removeAttribute('href'); }
    if (control.tagName !== 'BUTTON') {
      control.setAttribute('role', 'button');
      control.tabIndex = 0;
      control.addEventListener('keydown', event => {
        if (!['Enter', ' '].includes(event.key)) return;
        event.preventDefault();
        show(image, control);
      });
    }
    control.classList.add('image-preview-trigger');
    control.setAttribute('aria-haspopup', 'dialog');
    if (!control.hasAttribute('aria-label')) control.setAttribute('aria-label', '查看完整图片 · ' + (image.alt || '照片'));
    control.addEventListener('click', event => { event.preventDefault(); show(image, control); });
  }

  // The moving homepage filmstrip resolves its own taps and ignores drag gestures.
  main.addEventListener('portfolio:album-photo', event => {
    event.preventDefault();
    afterClose = event.detail.onClose;
    show(event.detail.image, event.target);
  });
})();
