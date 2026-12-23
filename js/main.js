(function () {
  const header = document.getElementById("siteHeader");
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("siteNav");

  function onScroll() {
    if (!header) return;
    if (header.dataset.header === "overlay") {
      header.classList.toggle("is-scrolled", window.scrollY > 40);
    }
    const top = document.querySelector(".to-top");
    if (top) top.classList.toggle("is-on", window.scrollY > 500);
  }

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (toggle && nav && header) {
    const headerBar = toggle.parentElement;

    function placeToggle() {
      const inMenu = header.classList.contains("is-open") && window.matchMedia("(max-width: 499px)").matches;
      if (inMenu) {
        if (toggle.parentElement !== nav) nav.insertBefore(toggle, nav.firstElementChild);
      } else if (toggle.parentElement !== headerBar) {
        headerBar.insertBefore(toggle, nav);
      }
    }

    function syncToggleHeight() {
      const book = document.querySelector(".header-book");
      if (!book || getComputedStyle(toggle).display === "none") {
        toggle.style.removeProperty("height");
        return;
      }
      toggle.style.height = book.getBoundingClientRect().height + "px";
    }

    toggle.addEventListener("click", function () {
      const open = header.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.style.overflow = open ? "hidden" : "";
      placeToggle();
      syncToggleHeight();
    });
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        header.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
        document.body.style.overflow = "";
        placeToggle();
        syncToggleHeight();
      });
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 980) {
        header.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      }
      placeToggle();
      syncToggleHeight();
    });
    window.addEventListener("scroll", syncToggleHeight, { passive: true });
    window.addEventListener("load", syncToggleHeight);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncToggleHeight);
    syncToggleHeight();
  }

  if (nav) {
    const navLinks = Array.prototype.slice.call(nav.querySelectorAll("a"));
    const fileOf = function (path) { return path.split("/").pop() || "index.html"; };
    const setCurrent = function (active) {
      navLinks.forEach(function (link) {
        if (link === active) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    };
    const page = fileOf(window.location.pathname);
    setCurrent(navLinks.find(function (link) { return fileOf(link.pathname) === page; }) || null);
    navLinks.forEach(function (link) {
      link.addEventListener("click", function () { setCurrent(link); });
    });
  }

  document.querySelectorAll("a[href='#']").forEach(function (link) {
    link.addEventListener("click", function (event) { event.preventDefault(); });
  });

  const slides = Array.prototype.slice.call(document.querySelectorAll(".hero-slide"));
  const heroDots = document.querySelector(".hero-dots");
  if (slides.length && heroDots) {
    let index = 0;
    slides.forEach(function (_, i) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", "Show slide " + (i + 1));
      if (i === 0) dot.classList.add("is-active");
      dot.addEventListener("click", function () { show(i); });
      heroDots.appendChild(dot);
    });
    function show(next) {
      slides[index].classList.remove("is-active");
      heroDots.children[index].classList.remove("is-active");
      index = (next + slides.length) % slides.length;
      slides[index].classList.add("is-active");
      heroDots.children[index].classList.add("is-active");
    }
    setInterval(function () { show(index + 1); }, 6500);
  }

  const tSlider = document.querySelector("[data-t-slider]");
  if (tSlider) {
    const quotes = Array.prototype.slice.call(tSlider.querySelectorAll(".testimonial"));
    const people = Array.prototype.slice.call(tSlider.querySelectorAll(".t-person"));
    const stage = tSlider.querySelector(".t-stage");
    const peopleBox = tSlider.querySelector(".t-people");
    const total = people.length;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const recycleTimers = [];
    let index = 0;
    let timer = null;
    let hovered = false;
    let keyboardFocus = false;

    function slotOf(i, active) {
      return (i - active + total) % total;
    }

    function cssPx(name) {
      return parseFloat(getComputedStyle(peopleBox).getPropertyValue(name)) || 0;
    }

    function positions() {
      const pad = cssPx("--t-pad");
      const gap = cssPx("--t-gap");
      const small = cssPx("--t-img") + pad * 2;
      const activeWidth = small + people[index].querySelector(".t-person-text").scrollWidth;
      let step = small + gap;
      if (total > 2) {
        const room = peopleBox.clientWidth - activeWidth - gap - small;
        step = Math.max(small * 0.55, Math.min(step, room / (total - 2)));
      }
      return people.map(function (_, i) {
        const slot = slotOf(i, index);
        return slot === 0 ? 0 : activeWidth + gap + (slot - 1) * step;
      });
    }

    function setX(person, i, x) {
      const slot = slotOf(i, index);
      person.style.setProperty("--x", x + "px");
      person.style.zIndex = slot === 0 ? "10" : String(total - slot);
    }

    function placeAll(animate) {
      const xs = positions();
      people.forEach(function (person, i) {
        if (!animate) person.classList.add("no-move");
        setX(person, i, xs[i]);
      });
      if (!animate) {
        void peopleBox.offsetWidth;
        people.forEach(function (person) { person.classList.remove("no-move"); });
      }
    }

    function recycle(person, i) {
      clearTimeout(recycleTimers[i]);
      person.classList.add("is-recycling");
      person.style.zIndex = "0";
      recycleTimers[i] = setTimeout(function () {
        person.classList.add("no-move");
        setX(person, i, positions()[i]);
        void person.offsetWidth;
        person.classList.remove("no-move");
        person.classList.remove("is-recycling");
      }, 300);
    }

    function show(next) {
      next = (next + total) % total;
      if (next === index) return;
      const previous = index;
      const leaving = quotes[index];
      leaving.classList.remove("is-active");
      leaving.classList.add("is-leaving");
      setTimeout(function () { leaving.classList.remove("is-leaving"); }, 600);
      people[index].classList.remove("is-active");
      people[index].setAttribute("aria-selected", "false");
      people[index].tabIndex = -1;
      index = next;
      quotes[index].classList.add("is-active");
      people[index].classList.add("is-active");
      people[index].setAttribute("aria-selected", "true");
      people[index].tabIndex = 0;

      const forward = slotOf(index, previous) <= total / 2;
      const xs = positions();
      people.forEach(function (person, i) {
        const before = slotOf(i, previous);
        const after = slotOf(i, index);
        const wraps = forward ? after > before : after < before;
        if (wraps) {
          recycle(person, i);
        } else if (!person.classList.contains("is-recycling")) {
          setX(person, i, xs[i]);
        }
      });
    }

    placeAll(false);
    window.addEventListener("resize", function () { placeAll(false); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { placeAll(false); });
    }

    function restart() {
      clearInterval(timer);
      if (reduceMotion || hovered || keyboardFocus) return;
      timer = setInterval(function () { show(index + 1); }, 7000);
    }

    people.forEach(function (person, i) {
      person.addEventListener("click", function () { show(i); restart(); });
      person.addEventListener("keydown", function (event) {
        let target = null;
        if (event.key === "ArrowRight") target = index + 1;
        if (event.key === "ArrowLeft") target = index - 1;
        if (event.key === "Home") target = 0;
        if (event.key === "End") target = people.length - 1;
        if (target === null) return;
        event.preventDefault();
        show(target);
        people[index].focus();
        restart();
      });
    });

    let startX = null;
    stage.addEventListener("touchstart", function (event) {
      startX = event.touches[0].clientX;
    }, { passive: true });
    stage.addEventListener("touchend", function (event) {
      if (startX === null) return;
      const dx = event.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) < 40) return;
      show(dx < 0 ? index + 1 : index - 1);
      restart();
    });

    tSlider.addEventListener("mouseenter", function () { hovered = true; restart(); });
    tSlider.addEventListener("mouseleave", function () { hovered = false; restart(); });
    tSlider.addEventListener("focusin", function (event) {
      keyboardFocus = event.target.matches(":focus-visible");
      restart();
    });
    tSlider.addEventListener("focusout", function (event) {
      if (tSlider.contains(event.relatedTarget)) return;
      keyboardFocus = false;
      restart();
    });

    restart();
  }

  document.querySelectorAll(".faq-item").forEach(function (item) {
    const button = item.querySelector("button");
    button.addEventListener("click", function () {
      const open = item.classList.contains("is-open");
      document.querySelectorAll(".faq-item.is-open").forEach(function (other) {
        other.classList.remove("is-open");
        other.querySelector("button").setAttribute("aria-expanded", "false");
        const icon = other.querySelector("i");
        if (icon) icon.className = "fa-solid fa-plus";
      });
      if (!open) {
        item.classList.add("is-open");
        button.setAttribute("aria-expanded", "true");
        button.querySelector("i").className = "fa-solid fa-minus";
      }
    });
  });

  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16 });
    reveals.forEach(function (el) { observer.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  const toTop = document.querySelector(".to-top");
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  initWhatsAppChat();

  function initWhatsAppChat() {
    if (document.querySelector(".wa-widget")) return;

    const phone = "918200000000";
    const widget = document.createElement("div");
    widget.className = "wa-widget";
    widget.innerHTML =
      '<section class="wa-chat" id="waChat" role="dialog" aria-modal="false" aria-labelledby="waChatTitle" aria-hidden="true">' +
        '<header class="wa-chat-head">' +
          '<img src="assets/images/logo4.png" alt="" />' +
          "<div>" +
            '<strong id="waChatTitle">LAXMI PALACE</strong>' +
            '<span class="wa-status">Replies on WhatsApp</span>' +
          "</div>" +
          '<button class="wa-close" type="button" aria-label="Close chat"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>' +
        "</header>" +
        '<div class="wa-chat-body">' +
          '<p class="wa-day">Today</p>' +
          '<div class="wa-bubble">' +
            "<p>Namaste. Welcome to LAXMI PALACE Residency. Ask about rooms, dates, or directions, and we will reply on WhatsApp.</p>" +
            "<time>Just now</time>" +
          "</div>" +
          '<div class="wa-chips">' +
            '<button type="button" data-wa-chip="I would like to check room availability for my stay.">Availability</button>' +
            '<button type="button" data-wa-chip="Please share the current room options and rates.">Rooms and rates</button>' +
            '<button type="button" data-wa-chip="Please send directions to LAXMI PALACE near Kollur Mookambika Temple.">Directions</button>' +
          "</div>" +
        "</div>" +
        '<form class="wa-chat-foot">' +
          '<div class="wa-compose">' +
            '<textarea name="message" rows="1" maxlength="500" placeholder="Write your message" aria-label="WhatsApp message"></textarea>' +
            '<button class="wa-send" type="submit" aria-label="Send on WhatsApp"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i></button>' +
          "</div>" +
          '<p class="wa-hint">Your message opens in WhatsApp.</p>' +
        "</form>" +
      "</section>" +
      '<button class="wa-launch" type="button" aria-label="Open WhatsApp chat" aria-expanded="false" aria-controls="waChat">' +
        '<i class="fa-brands fa-whatsapp" aria-hidden="true"></i>' +
        '<i class="fa-solid fa-xmark" aria-hidden="true"></i>' +
        '<span class="wa-launch-dot" aria-hidden="true"></span>' +
      "</button>";

    document.body.appendChild(widget);

    const launch = widget.querySelector(".wa-launch");
    const chat = widget.querySelector(".wa-chat");
    const closeBtn = widget.querySelector(".wa-close");
    const form = widget.querySelector(".wa-chat-foot");
    const input = widget.querySelector("textarea");
    const hint = widget.querySelector(".wa-hint");
    const defaultHint = hint.textContent;
    const navToggle = document.querySelector(".nav-toggle");
    chat.inert = true;

    function resizeInput() {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 96) + "px";
    }

    function setOpen(open) {
      widget.classList.toggle("is-open", open);
      chat.inert = !open;
      chat.setAttribute("aria-hidden", open ? "false" : "true");
      launch.setAttribute("aria-expanded", open ? "true" : "false");
      launch.setAttribute("aria-label", open ? "Close WhatsApp chat" : "Open WhatsApp chat");
      hint.textContent = defaultHint;
      hint.classList.remove("is-alert");
      if (open) {
        window.setTimeout(function () {
          if (widget.classList.contains("is-open")) input.focus();
        }, 180);
      } else if (document.activeElement && chat.contains(document.activeElement)) {
        launch.focus();
      }
    }

    launch.addEventListener("click", function () {
      setOpen(!widget.classList.contains("is-open"));
    });

    closeBtn.addEventListener("click", function () {
      setOpen(false);
      launch.focus();
    });

    widget.querySelectorAll("[data-wa-chip]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        input.value = chip.getAttribute("data-wa-chip");
        resizeInput();
        hint.textContent = defaultHint;
        hint.classList.remove("is-alert");
        input.focus();
      });
    });

    input.addEventListener("input", resizeInput);
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        form.requestSubmit();
      }
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const message = input.value.trim();
      if (!message) {
        hint.textContent = "Please write a short message before sending.";
        hint.classList.add("is-alert");
        input.focus();
        return;
      }
      window.open(
        "https://wa.me/" + phone + "?text=" + encodeURIComponent(message),
        "_blank",
        "noopener,noreferrer"
      );
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && widget.classList.contains("is-open")) {
        setOpen(false);
        launch.focus();
      }
    });

    document.addEventListener("click", function (event) {
      if (!widget.classList.contains("is-open")) return;
      if (widget.contains(event.target)) return;
      setOpen(false);
    });

    if (navToggle) {
      navToggle.addEventListener("click", function () {
        if (widget.classList.contains("is-open")) setOpen(false);
      });
    }
  }
})();
