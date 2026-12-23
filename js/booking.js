/* Online booking for the LAXMI PALACE demonstration.
   Rooms and guest details stay in the browser; no payment is taken. */

(function () {
  const roomsForm = document.querySelector("[data-booking-rooms]");
  const template = document.getElementById("bookingRoomTemplate");
  const guestForm = document.querySelector("[data-booking-guest]");
  if (!roomsForm || !template || !guestForm) return;

  const list = roomsForm.querySelector("[data-room-list]");
  const status = document.querySelector("[data-booking-status]");
  const summary = guestForm.querySelector("[data-summary]");
  const total = guestForm.querySelector("[data-total]");
  const guestTitle = guestForm.querySelector("#guestTitle");
  const success = guestForm.querySelector(".form-success");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fields = {
    name: guestForm.querySelector("#guestName"),
    email: guestForm.querySelector("#guestEmail"),
    phone: guestForm.querySelector("#guestPhone")
  };
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DOW = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const today = startOfDay(new Date());
  const horizon = addDays(today, 370);
  let uid = 0;
  let openCal = null;

  function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return startOfDay(d);
  }

  function iso(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }

  function parseISO(value) {
    const parts = value.split("-").map(Number);
    return startOfDay(new Date(parts[0], parts[1] - 1, parts[2]));
  }

  function formatLong(date) {
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  function formatINR(amount) {
    return "₹" + amount.toLocaleString("en-IN");
  }

  function plural(count, word) {
    return count + " " + word + (count === 1 ? "" : (word === "child" ? "ren" : "s"));
  }

  function rooms() {
    return Array.prototype.slice.call(list.querySelectorAll("[data-room]"));
  }

  function announce(message) {
    status.textContent = "";
    window.setTimeout(function () { status.textContent = message; }, 50);
  }

  function readRoom(room) {
    const select = room.querySelector("[data-field='type']");
    const option = select.options[select.selectedIndex];
    return {
      type: select.value,
      name: select.value ? option.textContent.split("·")[0].trim() : "",
      price: Number(option.dataset.price || 0),
      quantity: Number(room.querySelector("[data-field='rooms']").value),
      adults: Number(room.querySelector("[data-field='adults']").value),
      children: Number(room.querySelector("[data-field='children']").value)
    };
  }

  function syncStepper(counter) {
    const input = counter.querySelector("input");
    const min = Number(input.min);
    const max = Number(input.max);
    let value = parseInt(input.value, 10);
    if (Number.isNaN(value)) value = min;
    value = Math.min(max, Math.max(min, value));
    input.value = value;
    counter.querySelector("[data-step='-1']").disabled = value <= min;
    counter.querySelector("[data-step='1']").disabled = value >= max;
  }

  function renumber() {
    const all = rooms();
    all.forEach(function (room, i) {
      const n = i + 1;
      room.querySelector("[data-room-title]").textContent = "Room " + n;
      const remove = room.querySelector("[data-remove]");
      remove.hidden = all.length === 1;
      remove.setAttribute("aria-label", "Remove room " + n);
      room.querySelectorAll("[data-counter]").forEach(function (counter) {
        const label = counter.dataset.label || counter.dataset.counter;
        counter.querySelector("[data-step='-1']").setAttribute("aria-label", "Fewer " + label + " in room " + n);
        counter.querySelector("[data-step='1']").setAttribute("aria-label", "More " + label + " in room " + n);
      });
    });
  }

  function syncStock(room) {
    const select = room.querySelector("[data-field='type']");
    const stock = select.options[select.selectedIndex].dataset.stock || "6";
    const counter = room.querySelector("[data-counter='rooms']");
    counter.querySelector("input").max = stock;
    counter.querySelector("[data-stock-hint]").textContent = "Up to " + stock;
    syncStepper(counter);
  }

  function totalRooms() {
    return rooms().reduce(function (sum, room) { return sum + readRoom(room).quantity; }, 0);
  }

  function setRoomError(room, message) {
    const select = room.querySelector("[data-field='type']");
    room.querySelector("[data-error='type']").textContent = message;
    select.setAttribute("aria-invalid", message ? "true" : "false");
    return !message;
  }

  function dateWrap(room, kind) {
    return room.querySelector("[data-date-field='" + kind + "']");
  }

  function setDateError(room, kind, message) {
    const wrap = dateWrap(room, kind);
    wrap.querySelector("[data-error='" + kind + "']").textContent = message;
    wrap.querySelector("[data-date-toggle]").setAttribute("aria-invalid", message ? "true" : "false");
    return !message;
  }

  function syncDates(room) {
    ["checkin", "checkout"].forEach(function (kind) {
      const date = room._dates[kind];
      const toggle = dateWrap(room, kind).querySelector("[data-date-toggle]");
      toggle.querySelector("[data-date-label]").textContent = date ? formatLong(date) : "Select date";
      toggle.classList.toggle("is-empty", !date);
    });
  }

  function renderCalendar(room, kind) {
    const dates = room._dates;
    const view = dates.view;
    const calendar = dateWrap(room, kind).querySelector("[data-calendar]");
    const isCurrentMonth = view.y === today.getFullYear() && view.m === today.getMonth();
    const showPrev = new Date(view.y, view.m, 1) > new Date(today.getFullYear(), today.getMonth(), 1);
    const showNext = new Date(view.y, view.m + 1, 1) <= horizon;
    const spacer = "<span class='cal-nav-spacer" + (isCurrentMonth ? " is-hidden" : "") + "' aria-hidden='true'></span>";
    const firstDow = new Date(view.y, view.m, 1).getDay();
    const days = new Date(view.y, view.m + 1, 0).getDate();
    let html = "<div class='cal-head'>" +
      (showPrev
        ? "<button type='button' class='cal-nav' data-nav='-1' aria-label='Previous month'><i class='fa-solid fa-chevron-left'></i></button>"
        : spacer) +
      "<strong>" + MONTHS[view.m] + " " + view.y + "</strong>" +
      (showNext
        ? "<button type='button' class='cal-nav' data-nav='1' aria-label='Next month'><i class='fa-solid fa-chevron-right'></i></button>"
        : spacer) +
      "</div><div class='cal-grid'>";
    DOW.forEach(function (name) { html += "<span class='cal-dow'>" + name + "</span>"; });
    for (let i = 0; i < firstDow; i += 1) html += "<span class='cal-empty'></span>";
    for (let day = 1; day <= days; day += 1) {
      const date = startOfDay(new Date(view.y, view.m, day));
      const classes = ["cal-day"];
      const open = kind === "checkin"
        ? date >= today && date <= horizon
        : !!dates.checkin && date > dates.checkin && date <= addDays(horizon, 1);
      if (open) classes.push(kind === "checkin" ? "is-available" : "is-available-out");
      if ((dates.checkin && iso(date) === iso(dates.checkin)) || (dates.checkout && iso(date) === iso(dates.checkout))) classes.push("is-selected");
      if (dates.checkin && dates.checkout && date > dates.checkin && date < dates.checkout) classes.push("is-in-range");
      if (iso(date) === iso(today)) classes.push("is-today");
      html += "<button type='button' class='" + classes.join(" ") + "' data-date='" + iso(date) + "' aria-label='" + formatLong(date) + "'" + (open ? "" : " disabled") + ">" + day + "</button>";
    }
    html += "</div>";
    if (kind === "checkout" && !dates.checkin) html += "<p class='cal-hint'>Select a check-in date first.</p>";
    else html += "<p class='cal-hint'>" + (kind === "checkin" ? "Green dates can be used for check-in." : "Highlighted dates can be used for check-out.") + "</p>";
    calendar.innerHTML = html;
  }

  function closeCalendar(returnFocus) {
    if (!openCal) return;
    const wrap = dateWrap(openCal.room, openCal.kind);
    const calendar = wrap.querySelector("[data-calendar]");
    const toggle = wrap.querySelector("[data-date-toggle]");
    calendar.hidden = true;
    calendar.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    openCal.room.classList.remove("is-calendar-open");
    openCal = null;
    if (returnFocus) toggle.focus();
  }

  function openCalendar(room, kind) {
    closeCalendar(false);
    const selected = room._dates[kind];
    room._dates.view = selected
      ? { y: selected.getFullYear(), m: selected.getMonth() }
      : { y: today.getFullYear(), m: today.getMonth() };
    renderCalendar(room, kind);
    const wrap = dateWrap(room, kind);
    const calendar = wrap.querySelector("[data-calendar]");
    calendar.hidden = false;
    calendar.classList.add("is-open");
    wrap.querySelector("[data-date-toggle]").setAttribute("aria-expanded", "true");
    room.classList.add("is-calendar-open");
    openCal = { room: room, kind: kind };
  }

  function selectDate(room, kind, date) {
    const dates = room._dates;
    dates[kind] = date;
    if (kind === "checkin" && dates.checkout && dates.checkout <= date) dates.checkout = null;
    setDateError(room, kind, "");
    syncDates(room);
    closeCalendar(true);
  }

  function nights(dates) {
    return Math.round((dates.checkout - dates.checkin) / 86400000);
  }

  function validateRooms() {
    let firstInvalid = null;
    rooms().forEach(function (room) {
      const checks = [
        ["checkin", room._dates.checkin ? "" : "Please choose a check-in date."],
        ["checkout", room._dates.checkout ? "" : "Please choose a check-out date."]
      ];
      checks.forEach(function (check) {
        if (!setDateError(room, check[0], check[1]) && !firstInvalid) firstInvalid = dateWrap(room, check[0]).querySelector("[data-date-toggle]");
      });
      if (!setRoomError(room, readRoom(room).type ? "" : "Please choose a room type.") && !firstInvalid) firstInvalid = room.querySelector("[data-field='type']");
    });
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
  }

  function renderSummary() {
    let sum = 0;
    summary.innerHTML = "";
    rooms().forEach(function (room, i) {
      const data = readRoom(room);
      const cost = data.price * data.quantity;
      sum += cost;
      const item = document.createElement("li");
      const label = document.createElement("strong");
      label.textContent = "Room " + (i + 1) + " · " + (data.name ? data.quantity + " × " + data.name : "Room type not chosen");
      const detail = document.createElement("span");
      const dates = room._dates;
      const stay = dates.checkin && dates.checkout
        ? formatLong(dates.checkin) + " – " + formatLong(dates.checkout) + " (" + plural(nights(dates), "night") + ") · "
        : "";
      detail.textContent = stay + plural(data.adults, "adult") + ", " + plural(data.children, "child") + (cost ? " · " + formatINR(cost) : "");
      item.append(label, detail);
      summary.appendChild(item);
    });
    total.textContent = formatINR(sum);
  }

  function addRoom(focus) {
    uid += 1;
    const room = template.content.firstElementChild.cloneNode(true);
    const prefix = "room-" + uid + "-";
    room.setAttribute("aria-labelledby", prefix + "title");
    room.querySelector("[data-room-title]").id = prefix + "title";
    room.querySelectorAll("[data-field]").forEach(function (control) {
      control.id = prefix + control.dataset.field;
      control.name = prefix + control.dataset.field;
    });
    room.querySelectorAll("[data-label-for]").forEach(function (label) {
      label.htmlFor = prefix + label.dataset.labelFor;
    });
    const error = room.querySelector("[data-error='type']");
    error.id = prefix + "type-error";
    room.querySelector("[data-field='type']").setAttribute("aria-describedby", error.id);
    ["checkin", "checkout"].forEach(function (kind) {
      const wrap = dateWrap(room, kind);
      const toggle = wrap.querySelector("[data-date-toggle]");
      wrap.querySelector("[data-error]").id = prefix + kind + "-error";
      wrap.querySelector("[data-calendar]").id = prefix + kind + "-calendar";
      toggle.setAttribute("aria-describedby", prefix + kind + "-error");
      toggle.setAttribute("aria-controls", prefix + kind + "-calendar");
    });
    room._dates = { checkin: null, checkout: null, view: null };
    room.querySelectorAll("[data-counter]").forEach(syncStepper);
    list.appendChild(room);
    renumber();
    if (focus) {
      room.classList.add("is-new");
      room.addEventListener("animationend", function () { room.classList.remove("is-new"); }, { once: true });
      room.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      room.querySelector("[data-date-toggle]").focus({ preventScroll: true });
      announce("Room " + rooms().length + " added.");
    }
    return room;
  }

  function refreshGuest() {
    if (!guestForm.hidden) renderSummary();
    success.classList.remove("is-on");
  }

  list.addEventListener("click", function (event) {
    const toggle = event.target.closest("[data-date-toggle]");
    if (toggle) {
      const room = toggle.closest("[data-room]");
      const kind = toggle.dataset.dateToggle;
      if (openCal && openCal.room === room && openCal.kind === kind) closeCalendar(false);
      else openCalendar(room, kind);
      return;
    }
    const nav = event.target.closest("[data-nav]");
    if (nav && openCal) {
      const view = openCal.room._dates.view;
      const next = new Date(view.y, view.m + Number(nav.dataset.nav), 1);
      openCal.room._dates.view = { y: next.getFullYear(), m: next.getMonth() };
      renderCalendar(openCal.room, openCal.kind);
      const calendar = dateWrap(openCal.room, openCal.kind).querySelector("[data-calendar]");
      const focusNav = calendar.querySelector("[data-nav='" + nav.dataset.nav + "']") || calendar.querySelector("[data-nav]");
      if (focusNav) focusNav.focus();
      return;
    }
    const day = event.target.closest("[data-date]");
    if (day && openCal) {
      if (!day.disabled) {
        selectDate(openCal.room, openCal.kind, parseISO(day.dataset.date));
        refreshGuest();
      }
      return;
    }
    const step = event.target.closest("[data-step]");
    if (step) {
      const counter = step.closest("[data-counter]");
      const input = counter.querySelector("input");
      input.value = Number(input.value) + Number(step.dataset.step);
      syncStepper(counter);
      if (step.disabled) input.focus();
      refreshGuest();
      return;
    }
    if (event.target.closest("[data-add-room]")) {
      addRoom(true);
      refreshGuest();
      return;
    }
    const remove = event.target.closest("[data-remove]");
    if (remove) {
      const room = remove.closest("[data-room]");
      const all = rooms();
      const index = all.indexOf(room);
      if (openCal && openCal.room === room) closeCalendar(false);
      room.remove();
      renumber();
      const next = rooms()[Math.max(0, index - 1)];
      next.querySelector("[data-date-toggle]").focus();
      announce("Room " + (index + 1) + " removed. " + plural(rooms().length, "room") + " in your booking.");
      refreshGuest();
    }
  });

  document.addEventListener("click", function (event) {
    if (!openCal) return;
    const wrap = dateWrap(openCal.room, openCal.kind);
    if (event.composedPath().indexOf(wrap) === -1) closeCalendar(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && openCal) closeCalendar(true);
  });

  list.addEventListener("change", function (event) {
    if (event.target.matches("[data-field='type']")) {
      const room = event.target.closest("[data-room]");
      if (event.target.value) setRoomError(room, "");
      syncStock(room);
    }
    if (event.target.matches("input[type='number']")) syncStepper(event.target.closest("[data-counter]"));
    refreshGuest();
  });

  roomsForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!validateRooms()) return;
    renderSummary();
    success.classList.remove("is-on");
    guestForm.hidden = false;
    guestForm.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    guestTitle.focus({ preventScroll: true });
  });

  function setError(input, message) {
    guestForm.querySelector("[data-error-for='" + input.id + "']").textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
    return !message;
  }

  function messageFor(input) {
    const value = input.value.trim();
    if (input === fields.name) return value.length < 2 ? "Please enter your full name." : "";
    if (input === fields.email) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "Enter a valid email address.";
    const digits = value.replace(/\D/g, "");
    return digits.length < 10 || digits.length > 13 ? "Enter a phone number with at least 10 digits." : "";
  }

  Object.keys(fields).forEach(function (key) {
    const input = fields[key];
    input.setAttribute("aria-describedby", input.id + "-error");
    guestForm.querySelector("[data-error-for='" + input.id + "']").id = input.id + "-error";
    input.addEventListener("blur", function () { setError(input, messageFor(input)); });
  });

  guestForm.addEventListener("submit", function (event) {
    event.preventDefault();
    success.classList.remove("is-on");
    if (!validateRooms()) return;
    let firstInvalid = null;
    Object.keys(fields).forEach(function (key) {
      if (!setError(fields[key], messageFor(fields[key])) && !firstInvalid) firstInvalid = fields[key];
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    const count = totalRooms();
    success.textContent = "Thank you, " + fields.name.value.trim() + ". Your booking for " + plural(count, "room") +
      " is ready for payment. Online payment is not connected on this demonstration website, so no money has been taken. The residency will contact you at " +
      fields.email.value.trim() + " to confirm.";
    success.classList.add("is-on");
    success.focus();
  });

  addRoom(false);
})();
