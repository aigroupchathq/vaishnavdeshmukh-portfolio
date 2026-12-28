/* The menu slides away while you read on, comes back when you scroll up, and marks where you are */
const head = document.querySelector('header'), links = [...head.querySelectorAll('nav a[href^="#"]')]; let y = scrollY, run = 0, away = false;
const set = x => { if (x !== away) head.classList.toggle('away', away = x); };
addEventListener('scroll', () => { const n = scrollY, d = n - y; y = n; run = Math.sign(d) === Math.sign(run) ? run + d : d; if (n < innerHeight * .3 || run < -60) set(false); else if (run > 40 && !head.contains(document.activeElement)) set(true); }, { passive: true });
head.addEventListener('focusin', () => set(false)); head.addEventListener('click', e => { if (e.target.closest('a')) document.activeElement.blur(); });
const spot = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) for (const a of links) { const id = a.hash.slice(1), on = e.target.id === id || e.target.dataset.of === id; on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); } }, { rootMargin: '-50% 0px -50% 0px' });
for (const s of document.querySelectorAll('main>section')) spot.observe(s);
