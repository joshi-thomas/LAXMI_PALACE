/* Sample room inventory for the LAXMI PALACE demonstration.
   Dates are generated from today so the calendars stay usable.
   Nothing here checks a live reservation system. */

(function () {
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DOW = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  const ROOMS = [
    { id: "double", name: "Double Room", price: 1500, total: 6, climate: "Non-AC", seed: 3, full: [3, 4, 12, 13, 21], partial: [6, 18] },
    { id: "deluxe", name: "Deluxe Room", price: 2400, total: 4, climate: "AC", seed: 5, full: [2, 8, 9, 16], partial: [5, 19] },
    { id: "superior", name: "Superior Room", price: 3200, total: 3, climate: "AC", seed: 2, full: [1, 7, 15, 22], partial: [10] },
    { id: "suite", name: "Suite Room", price: 4800, total: 2, climate: "AC", seed: 8, full: [4, 5, 11, 20], partial: [9, 17] },
    { id: "family", name: "Family Room", price: 3600, total: 2, climate: "AC", seed: 1, full: [6, 14, 23], partial: [2, 12] }
  ];

  const state = { roomId: "", checkin: null, checkout: null };
  const widgets = [];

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
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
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

  function getRoom(id) {
    return ROOMS.find(function (room) { return room.id === id; }) || null;
  }

  function bookedMap(room) {
    const map = {};
    const today = startOfDay(new Date());
    for (let i = 0; i < 400; i += 1) {
      if (i % 17 === room.seed) map[iso(addDays(today, i))] = room.total;
      else if (i % 11 === room.seed) map[iso(addDays(today, i))] = Math.max(1, room.total - 1);
    }
    room.full.forEach(function (offset) { map[iso(addDays(today, offset))] = room.total; });
    room.partial.forEach(function (offset) { map[iso(addDays(today, offset))] = Math.max(1, room.total - 1); });
    return map;
  }

  ROOMS.forEach(function (room) { room.booked = bookedMap(room); });

  function freeOn(room, date) {
    return Math.max(0, room.total - (room.booked[iso(date)] || 0));
  }

  function isCheckinAvailable(room, date) {
    const today = startOfDay(new Date());
    if (date < today) return false;
    return freeOn(room, date) > 0;
  }

  function stayAvailability(room, checkin, checkout) {
    let min = Infinity;
    for (let cursor = new Date(checkin); cursor < checkout; cursor = addDays(cursor, 1)) {
      min = Math.min(min, freeOn(room, cursor));
    }
    return min === Infinity ? 0 : min;
  }

  function isCheckoutAvailable(room, checkin, date) {
    if (!checkin || date <= checkin) return false;
    return stayAvailability(room, checkin, date) > 0;
  }

  function nightsBetween(checkin, checkout) {
    return Math.round((checkout - checkin) / 86400000);
  }

  function clearResults() {
    widgets.forEach(function (widget) {
      widget.result.classList.remove("is-visible");
      widget.result.innerHTML = "";
      widget.alert.textContent = "";
    });
  }

  function normalise() {
    const room = getRoom(state.roomId);
    if (room && state.checkin && !isCheckinAvailable(room, state.checkin)) state.checkin = null;
    if (!room || !state.checkin || !state.checkout || !isCheckoutAvailable(room, state.checkin, state.checkout)) {
      if (state.checkout && state.checkin && room && !isCheckoutAvailable(room, state.checkin, state.checkout)) {
        state.checkout = null;
      }
      if (!state.checkin) state.checkout = null;
    }
  }

  function syncAll() {
    normalise();
    widgets.forEach(function (widget) { widget.sync(); });
  }

  function setRoom(id) {
    if (!getRoom(id)) return;
    state.roomId = id;
    clearResults();
    syncAll();
  }

  function createWidget(form) {
    const roomBtn = form.querySelector("[data-room-toggle]");
    const roomMenu = form.querySelector("[data-room-menu]");
    const roomLabel = form.querySelector("[data-room-label]");
    const checkinBtn = form.querySelector("[data-checkin-toggle]");
    const checkoutBtn = form.querySelector("[data-checkout-toggle]");
    const checkinLabel = form.querySelector("[data-checkin-label]");
    const checkoutLabel = form.querySelector("[data-checkout-label]");
    const checkinCal = form.querySelector("[data-calendar='checkin']");
    const checkoutCal = form.querySelector("[data-calendar='checkout']");
    const alertBox = form.querySelector("[data-alert]");
    const result = form.querySelector("[data-result]");
    const today = startOfDay(new Date());

    checkinCal._view = { y: today.getFullYear(), m: today.getMonth() };
    checkoutCal._view = { y: today.getFullYear(), m: today.getMonth() };

    roomMenu.innerHTML = ROOMS.map(function (room) {
      return "<button type='button' data-room='" + room.id + "'>" + room.name + "<small>" + room.climate + " · sample " + formatINR(room.price) + " / night</small></button>";
    }).join("");

    function closeAll() {
      roomMenu.hidden = true;
      checkinCal.hidden = true;
      checkoutCal.hidden = true;
      checkinCal.classList.remove("is-open");
      checkoutCal.classList.remove("is-open");
      roomBtn.setAttribute("aria-expanded", "false");
      checkinBtn.setAttribute("aria-expanded", "false");
      checkoutBtn.setAttribute("aria-expanded", "false");
    }

    function openMenu() {
      closeAll();
      roomMenu.hidden = false;
      roomBtn.setAttribute("aria-expanded", "true");
      roomMenu.querySelectorAll("button").forEach(function (button) {
        button.setAttribute("aria-selected", button.dataset.room === state.roomId ? "true" : "false");
      });
    }

    function renderCalendar(calendar, kind) {
      const view = calendar._view;
      const room = getRoom(state.roomId);
      const monthStart = new Date(view.y, view.m, 1);
      const showPrev = view.y > today.getFullYear() || (view.y === today.getFullYear() && view.m > today.getMonth());
      const horizon = addDays(today, 370);
      const nextMonth = new Date(view.y, view.m + 1, 1);
      const showNext = nextMonth <= horizon;
      const firstDow = monthStart.getDay();
      const days = new Date(view.y, view.m + 1, 0).getDate();
      const isCurrentMonth = view.y === today.getFullYear() && view.m === today.getMonth();
      const spacer = "<span class='cal-nav-spacer" + (isCurrentMonth ? " is-hidden" : "") + "' aria-hidden='true'></span>";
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
        let disabled = true;
        if (room && kind === "checkin" && isCheckinAvailable(room, date)) {
          disabled = false;
          classes.push("is-available");
        }
        if (room && kind === "checkout" && isCheckoutAvailable(room, state.checkin, date)) {
          disabled = false;
          classes.push("is-available-out");
        }
        if (state.checkin && iso(date) === iso(state.checkin)) classes.push("is-selected");
        if (state.checkout && iso(date) === iso(state.checkout)) classes.push("is-selected");
        if (state.checkin && state.checkout && date > state.checkin && date < state.checkout) classes.push("is-in-range");
        if (iso(date) === iso(today)) classes.push("is-today");
        html += "<button type='button' class='" + classes.join(" ") + "' data-date='" + iso(date) + "'" + (disabled ? " disabled" : "") + ">" + day + "</button>";
      }
      html += "</div>";
      if (!room) html += "<p class='cal-hint'>Select a room type to see open dates.</p>";
      else if (kind === "checkout" && !state.checkin) html += "<p class='cal-hint'>Select a check-in date first.</p>";
      else html += "<p class='cal-hint'>" + (kind === "checkin" ? "Green dates can be used for check-in." : "Highlighted dates can be used for check-out.") + "</p>";
      calendar.innerHTML = html;
    }

    function openCalendar(kind) {
      const calendar = kind === "checkin" ? checkinCal : checkoutCal;
      const button = kind === "checkin" ? checkinBtn : checkoutBtn;
      const selected = kind === "checkin" ? state.checkin : state.checkout;
      closeAll();
      if (selected) calendar._view = { y: selected.getFullYear(), m: selected.getMonth() };
      else calendar._view = { y: today.getFullYear(), m: today.getMonth() };
      renderCalendar(calendar, kind);
      calendar.hidden = false;
      calendar.classList.add("is-open");
      button.setAttribute("aria-expanded", "true");
    }

    function sync() {
      const room = getRoom(state.roomId);
      roomLabel.textContent = room ? room.name : "Select room type";
      roomBtn.classList.toggle("is-empty", !room);
      checkinLabel.textContent = state.checkin ? formatLong(state.checkin) : "Select date";
      checkoutLabel.textContent = state.checkout ? formatLong(state.checkout) : "Select date";
      checkinBtn.classList.toggle("is-empty", !state.checkin);
      checkoutBtn.classList.toggle("is-empty", !state.checkout);
      if (!checkinCal.hidden) renderCalendar(checkinCal, "checkin");
      if (!checkoutCal.hidden) renderCalendar(checkoutCal, "checkout");
    }

    roomBtn.addEventListener("click", function () {
      if (roomMenu.hidden) openMenu();
      else closeAll();
    });

    roomMenu.addEventListener("click", function (event) {
      const button = event.target.closest("[data-room]");
      if (!button) return;
      state.roomId = button.dataset.room;
      clearResults();
      closeAll();
      syncAll();
    });

    checkinBtn.addEventListener("click", function () {
      if (checkinCal.hidden) openCalendar("checkin");
      else closeAll();
    });

    checkoutBtn.addEventListener("click", function () {
      if (checkoutCal.hidden) openCalendar("checkout");
      else closeAll();
    });

    form.addEventListener("click", function (event) {
      const nav = event.target.closest("[data-nav]");
      if (nav) {
        const calendar = nav.closest(".calendar");
        const kind = calendar.dataset.calendar;
        const view = calendar._view;
        const next = new Date(view.y, view.m + Number(nav.dataset.nav), 1);
        calendar._view = { y: next.getFullYear(), m: next.getMonth() };
        renderCalendar(calendar, kind);
        return;
      }
      const day = event.target.closest("[data-date]");
      if (!day || day.disabled) return;
      const date = parseISO(day.dataset.date);
      const kind = day.closest(".calendar").dataset.calendar;
      if (kind === "checkin") {
        state.checkin = date;
        state.checkout = null;
      } else {
        state.checkout = date;
      }
      clearResults();
      closeAll();
      syncAll();
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const room = getRoom(state.roomId);
      if (!room || !state.checkin || !state.checkout) {
        alertBox.textContent = "Please choose a room type, a check-in date, and a check-out date.";
        result.classList.remove("is-visible");
        return;
      }
      if (state.checkout <= state.checkin) {
        alertBox.textContent = "Check-out must be later than check-in.";
        return;
      }
      const count = stayAvailability(room, state.checkin, state.checkout);
      const nights = nightsBetween(state.checkin, state.checkout);
      alertBox.textContent = "";
      if (count < 1) {
        result.innerHTML = "<div class='avail-result-card'><p class='eyebrow'>Sample availability</p><h3>Those dates are fully taken in this sample calendar.</h3><p>No " + room.name + " is free for every night from " + formatLong(state.checkin) + " to " + formatLong(state.checkout) + ". Try another room or a different stay.</p><p class='note'>This is a frontend demonstration. It does not confirm live inventory.</p></div>";
      } else {
        const noun = count === 1 ? "room is" : "rooms are";
        result.innerHTML = "<div class='avail-result-card'><p class='eyebrow'>Sample availability</p><h3>Great news! " + count + " " + noun + " available for your selected dates.</h3><p class='avail-meta'>" + room.name + " · " + formatLong(state.checkin) + " – " + formatLong(state.checkout) + " · " + nights + (nights === 1 ? " night" : " nights") + "</p><p class='note'>Sample rate " + formatINR(room.price) + " per night. This result uses demonstration data and does not confirm a reservation.</p><div class='avail-actions'><a class='btn btn-gold' href='online-booking.html'>Book Now</a></div></div>";
      }
      result.classList.add("is-visible");
      result.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    document.addEventListener("click", function (event) {
      if (!form.contains(event.target)) closeAll();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeAll();
    });

    widgets.push({
      root: form,
      result: result,
      alert: alertBox,
      closeAll: closeAll,
      sync: sync
    });
    sync();
  }

  document.querySelectorAll("[data-avail]").forEach(createWidget);

  const params = new URLSearchParams(window.location.search);
  if (params.get("room")) setRoom(params.get("room"));

  window.LaxmiStay = { rooms: ROOMS, setRoom: setRoom, state: state };
})();
