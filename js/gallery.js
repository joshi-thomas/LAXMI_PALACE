(function () {
  const cards = Array.prototype.slice.call(document.querySelectorAll(".gallery-card"));
  const filters = document.querySelectorAll(".filter-btn");
  const lightbox = document.querySelector(".lightbox");
  if (!cards.length || !lightbox) return;

  const image = lightbox.querySelector("img");
  const caption = lightbox.querySelector("figcaption");
  let current = 0;
  let visible = cards;

  filters.forEach(function (button) {
    button.addEventListener("click", function () {
      filters.forEach(function (item) { item.classList.remove("is-active"); });
      button.classList.add("is-active");
      const category = button.dataset.filter;
      cards.forEach(function (card) {
        const show = category === "all" || card.dataset.category === category;
        card.hidden = !show;
      });
      visible = cards.filter(function (card) { return !card.hidden; });
    });
  });

  function open(index) {
    current = index;
    const card = visible[current];
    image.src = card.dataset.full;
    image.alt = card.dataset.alt;
    caption.textContent = card.dataset.title;
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function close() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    image.src = "";
    document.body.style.overflow = "";
  }

  function step(delta) {
    if (!visible.length) return;
    open((current + delta + visible.length) % visible.length);
  }

  cards.forEach(function (card) {
    card.addEventListener("click", function () {
      visible = cards.filter(function (item) { return !item.hidden; });
      open(visible.indexOf(card));
    });
  });

  lightbox.querySelector(".lb-close").addEventListener("click", close);
  lightbox.querySelector(".lb-prev").addEventListener("click", function () { step(-1); });
  lightbox.querySelector(".lb-next").addEventListener("click", function () { step(1); });
  lightbox.addEventListener("click", function (event) {
    if (event.target === lightbox) close();
  });

  document.addEventListener("keydown", function (event) {
    if (!lightbox.classList.contains("is-open")) return;
    if (event.key === "Escape") close();
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
  });
})();
