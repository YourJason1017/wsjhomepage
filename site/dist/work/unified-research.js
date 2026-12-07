(() => {
  const dialog = document.querySelector(".rf-dialog");
  if (!dialog) return;

  const viewport = dialog.querySelector(".rf-dialog-scroll");
  const sizeButton = dialog.querySelector(".rf-size");
  const closeButton = dialog.querySelector(".rf-close");
  let opener;

  function setOriginal(original) {
    dialog.classList.toggle("rf-original", original);
    sizeButton.setAttribute("aria-pressed", String(original));
    sizeButton.textContent = original ? "适应窗口" : "查看原始尺寸";
    viewport.scrollTo(0, 0);
  }

  document.querySelectorAll(".rf-enlarge").forEach(button => {
    button.addEventListener("click", () => {
      opener = button;
      const source = [...button.querySelectorAll("img")].find(image => image.getClientRects().length);
      const image = new Image();
      image.src = source.currentSrc || source.src;
      image.alt = source.alt;
      viewport.replaceChildren(image);
      setOriginal(false);
      dialog.showModal();
      closeButton.focus();
    });
  });
  sizeButton.addEventListener("click", () => setOriginal(!dialog.classList.contains("rf-original")));
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => {
    viewport.replaceChildren();
    opener?.focus({ preventScroll: true });
  });
})();
