(() => {
  const dialog = document.querySelector(".desk-dialog");
  if (!dialog) return;
  const viewport = dialog.querySelector(".desk-screen");
  const size = dialog.querySelector(".desk-size");
  const enlarge = dialog.querySelector(".desk-more");
  const close = dialog.querySelector(".desk-close");
  let opener;
  function setWidth(width) {
    const image = viewport.querySelector("img");
    const scaled = width > 0;
    dialog.classList.toggle("original", scaled);
    image.style.width = scaled ? Math.round(width) + "px" : "";
    size.setAttribute("aria-pressed", String(scaled));
    size.textContent = scaled ? "适应窗口" : "查看原始尺寸";
    enlarge.disabled = scaled && width >= image.naturalWidth * 3;
    enlarge.textContent = enlarge.disabled ? "已放至 300%" : "放大一级";
    viewport.scrollTo(0, 0);
  }
  document.querySelectorAll(".desk-zoom").forEach(button => {
    button.addEventListener("click", () => {
      const source = button.querySelector("img");
      const image = new Image();
      image.src = source.currentSrc || source.src;
      image.alt = source.alt;
      opener = button;
      viewport.replaceChildren(image);
      setWidth(0);
      dialog.showModal();
      close.focus();
    });
  });
  size.addEventListener("click", () => {
    const image = viewport.querySelector("img");
    setWidth(dialog.classList.contains("original") ? 0 : image.naturalWidth);
  });
  enlarge.addEventListener("click", () => {
    const image = viewport.querySelector("img");
    if (image.naturalWidth) setWidth(Math.min(image.getBoundingClientRect().width * 1.6, image.naturalWidth * 3));
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    viewport.replaceChildren();
    opener?.focus({ preventScroll: true });
  });
})();
