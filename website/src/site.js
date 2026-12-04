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
header.addEventListener("focusin", () => header.classList.remove("is-hidden"));
update();
