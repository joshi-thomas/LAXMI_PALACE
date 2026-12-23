(function () {
  const form = document.querySelector("[data-contact]");
  if (!form) return;

  const success = form.querySelector(".form-success");
  const fields = {
    name: form.querySelector("#name"),
    email: form.querySelector("#email"),
    phone: form.querySelector("#phone"),
    message: form.querySelector("#message")
  };

  const rooms = {
    double: "Double Room",
    deluxe: "Deluxe Room",
    superior: "Superior Room",
    suite: "Suite Room",
    family: "Family Room"
  };

  function formatISO(value) {
    const parts = value.split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  const params = new URLSearchParams(window.location.search);
  const roomName = rooms[params.get("room")];
  if (roomName && params.get("checkin") && params.get("checkout")) {
    fields.message.value = "I would like to enquire about the " + roomName + " from " + formatISO(params.get("checkin")) + " to " + formatISO(params.get("checkout")) + ". This message was prepared by the website demonstration and is not a confirmed booking.";
    const banner = document.querySelector("[data-enquiry]");
    if (banner) banner.hidden = false;
  }

  function setError(input, message) {
    const slot = form.querySelector("[data-error-for='" + input.id + "']");
    slot.textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
    return !message;
  }

  function messageFor(input) {
    const value = input.value.trim();
    if (input === fields.name) return value.length < 2 ? "Please enter your name." : "";
    if (input === fields.email) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "Enter a valid email address.";
    if (input === fields.phone) {
      const digits = value.replace(/\D/g, "");
      return digits.length < 10 || digits.length > 13 ? "Enter a phone number with at least 10 digits." : "";
    }
    return value.length < 12 ? "Please write a short message (at least 12 characters)." : "";
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    success.classList.remove("is-on");
    let ok = true;
    Object.keys(fields).forEach(function (key) {
      if (!setError(fields[key], messageFor(fields[key]))) ok = false;
    });
    if (!ok) return;
    success.classList.add("is-on");
    success.focus();
    form.reset();
    Object.keys(fields).forEach(function (key) { setError(fields[key], ""); });
  });

  Object.keys(fields).forEach(function (key) {
    fields[key].addEventListener("blur", function () {
      setError(fields[key], messageFor(fields[key]));
    });
  });
})();
