// Keep old bookmarks working while showing the directory URL in the address bar.
// Some environments (local files, previews) refuse this; that must not stop the rest of the script.
try {
  const pageUrl = new URL(location.href);
  if (pageUrl.pathname.endsWith("/index.html")) {
    pageUrl.pathname = pageUrl.pathname.slice(0, -"index.html".length);
    history.replaceState(history.state, "", pageUrl);
  }
} catch {}

// Header: hides while scrolling down, comes back when scrolling up.
// "Back to top" button: same rhythm, and only once the visitor is past the first screen.
const header = document.querySelector(".header-bar");
const toTop = document.querySelector(".to-top");
let lastY = scrollY;
let ticking = false;
let navigating = false; // keep the header out of the way while a menu link scrolls the page

function update() {
  const y = Math.max(scrollY, 0);
  const pastHeader = y > header.offsetHeight;
  const goingDown = navigating || y > lastY;
  const goingUp = !navigating && y < lastY;
  if (goingDown && pastHeader) header.classList.add("is-hidden");
  else if (goingUp || !pastHeader) header.classList.remove("is-hidden");
  if (goingDown || y < innerHeight * 0.8) toTop.classList.remove("is-visible");
  else if (goingUp) toTop.classList.add("is-visible");
  lastY = y;
  ticking = false;
}

addEventListener("scroll", () => {
  if (!ticking) requestAnimationFrame(update);
  ticking = true;
}, { passive: true });

for (const link of document.querySelectorAll('.site-header a[href^="#"]:not([href="#start"]), .hero a[href^="#"]')) {
  link.addEventListener("click", () => {
    navigating = true;
    header.classList.add("is-hidden");
    const done = () => { navigating = false; };
    addEventListener("scrollend", done, { once: true });
    setTimeout(done, 1200); // browsers without scrollend, or when the page does not move
  });
}

// Keyboard users tabbing into a hidden header should see it.
// Contact form: sent with fetch; the form stays hidden for browsers without JavaScript.
const form = document.querySelector(".contact-form");
if (form) {
  const status = form.querySelector(".form-status");
  const button = form.querySelector("button[type=submit]");
  const show = (text, isError = false) => { status.textContent = text; status.classList.toggle("is-error", isError); };
  form.hidden = false;
  form.elements.t.value = Date.now();
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    show(form.dataset.sending);
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!response.ok) throw new Error(response.status);
      form.reset();
      form.elements.t.value = Date.now();
      show(form.dataset.sent);
    } catch {
      show(form.dataset.error, true);
    } finally {
      button.disabled = false;
    }
  });
}

header.addEventListener("focusin", () => header.classList.remove("is-hidden"));
update();
