/* Decorative effects share one lifecycle: never run while the page is hidden. */
'use strict';
const html = document.documentElement;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const compact = matchMedia('(max-width: 900px)');
const compactNav = matchMedia('(max-width: 1100px)');
const loader = document.querySelector('.loader');
const hideLoader = () => loader.classList.add('hide');
hideLoader();
addEventListener('pageshow', hideLoader);

const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
try { html.classList.toggle('light', localStorage.getItem('theme') === 'light'); } catch (_) {}
function updateTheme() {
  const light = html.classList.contains('light');
  themeIcon.textContent = light ? '☀️' : '🌙';
  themeToggle.setAttribute('aria-checked', String(light));
}
updateTheme();
themeToggle.addEventListener('click', () => {
  html.classList.toggle('light');
  updateTheme();
  try { localStorage.setItem('theme', html.classList.contains('light') ? 'light' : 'dark'); } catch (_) {}
});

const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
function setMenu(open) {
  hamburger.classList.toggle('open', open);
  mobileMenu.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', String(open));
}
hamburger.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));
mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
document.addEventListener('click', e => {
  if (!mobileMenu.contains(e.target) && !hamburger.contains(e.target)) setMenu(false);
});
for (const control of [themeToggle, hamburger]) {
  control.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); control.click(); }
  });
}

const progressBar = document.getElementById('progressBar');
const topButton = document.getElementById('backToTop');
let scrollFrame = 0;
function updateScroll() {
  scrollFrame = 0;
  const height = document.documentElement.scrollHeight - innerHeight;
  progressBar.style.width = (height > 0 ? Math.min(100, Math.max(0, scrollY / height * 100)) : 0) + '%';
  topButton.classList.toggle('visible', scrollY > 400);
  updateActiveSection();
}
function scheduleScroll() {
  if (!scrollFrame && !document.hidden) scrollFrame = requestAnimationFrame(updateScroll);
}
addEventListener('scroll', scheduleScroll, {passive: true});
topButton.addEventListener('click', () => scrollTo({top: 0, behavior: motion.matches ? 'instant' : 'smooth'}));

const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('#navLinks a, #mobileMenu a');
let pendingSection = '', settleTimer = 0;
function updateActiveSection() {
  // Derive the active item from all sections, not only the observer's latest entries.
  const navBottom = document.querySelector('nav').getBoundingClientRect().bottom;
  html.style.setProperty('--nav-bottom', navBottom + 'px');
  const probe = navBottom + 45;
  let current = '';
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= probe) current = section.id;
  }
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1]?.id || '';
  current = pendingSection || current;
  navLinks.forEach(a => {
    const active = a.hash === '#' + current;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
  });
}
function finishNavigation() { clearTimeout(settleTimer); pendingSection = ''; scheduleScroll(); }
navLinks.forEach(a => a.addEventListener('click', () => {
  pendingSection = a.hash.slice(1); updateActiveSection();
  clearTimeout(settleTimer); settleTimer = setTimeout(finishNavigation, 1500);
}));
addEventListener('scroll', () => {
  if (pendingSection) { clearTimeout(settleTimer); settleTimer = setTimeout(finishNavigation, 160); }
}, {passive:true});
addEventListener('scrollend', finishNavigation);
addEventListener('wheel', finishNavigation, {passive:true});
addEventListener('touchstart', finishNavigation, {passive:true});
document.addEventListener('keydown', e => {
  if (['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)) finishNavigation();
});
if (document.fonts) document.fonts.ready.then(scheduleScroll);

const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !motion.matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('active'); observer.unobserve(e.target); }
    });
  }, {rootMargin: '0px 0px 80px 0px'});
  reveals.forEach(e => observer.observe(e));
  html.classList.add('reveal-ready');
}

const roles = ['AI & Data Analyst','Machine Learning Engineer','Data Scientist','Business Intelligence Dev'];
const typingEl = document.getElementById('typingText');
let roleIndex = 0, charIndex = 0, isDeleting = false, typeTimer = 0;
function typeRole() {
  typeTimer = 0;
  if (document.hidden || motion.matches) return;
  const current = roles[roleIndex];
  charIndex += isDeleting ? -1 : 1;
  typingEl.textContent = current.slice(0, charIndex);
  let delay = isDeleting ? 45 : 80;
  if (!isDeleting && charIndex === current.length) { isDeleting = true; delay = 1800; }
  else if (isDeleting && charIndex === 0) { isDeleting = false; roleIndex = (roleIndex + 1) % roles.length; }
  typeTimer = setTimeout(typeRole, delay);
}

const cursor = document.querySelector('.cursor');
const cursor2 = document.querySelector('.cursor2');
let cursorFrame = 0, cursorX = 0, cursorY = 0;
document.addEventListener('pointermove', e => {
  if (!finePointer.matches || document.hidden || motion.matches || e.pointerType === 'touch') return;
  html.classList.add('custom-cursor');
  cursorX = e.clientX; cursorY = e.clientY;
  if (cursorFrame) return;
  cursorFrame = requestAnimationFrame(() => {
    cursorFrame = 0;
    for (const el of [cursor, cursor2]) el.style.transform = `translate3d(${cursorX}px,${cursorY}px,0) translate(-50%,-50%)`;
  });
}, {passive: true});

const canvas = document.getElementById('bg');
const ctx = canvas.getContext('2d');
let particles = [], width = 0, height = 0, animationFrame = 0, lastFrame = 0, resizeTimer = 0;
function resizeCanvas() {
  const w = innerWidth, h = innerHeight;
  const count = motion.matches ? 24 : compact.matches ? 36 : 90;
  if (w === width && h === height && particles.length === count) return;
  const oldWidth = width, oldHeight = height;
  width = w; height = h;
  const scale = Math.min(devicePixelRatio || 1, compact.matches ? 1 : 1.5);
  canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
  canvas.style.width = '100%'; canvas.style.height = '100%';
  if (ctx) ctx.setTransform(scale, 0, 0, scale, 0, 0);
  particles = Array.from({length: count}, (_, i) => {
    const p = particles[i];
    return {x: p && oldWidth ? p.x / oldWidth * width : Math.random() * width,
      y: p && oldHeight ? p.y / oldHeight * height : Math.random() * height,
      vx: p ? p.vx : (Math.random() - .5), vy: p ? p.vy : (Math.random() - .5)};
  });
  draw(0);
}
function draw(step) {
  if (!ctx) return;
  ctx.clearRect(0, 0, width, height);
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.x += p.vx * step; p.y += p.vy * step;
    if (p.x < 0 || p.x > width) { p.vx *= -1; p.x = Math.max(0, Math.min(width, p.x)); }
    if (p.y < 0 || p.y > height) { p.vy *= -1; p.y = Math.max(0, Math.min(height, p.y)); }
    ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
    for (let j = i + 1; j < particles.length; j++) {
      const q = particles[j], dx = p.x - q.x, dy = p.y - q.y;
      if (dx * dx + dy * dy < 14400) {
        ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y);
        ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.stroke();
      }
    }
  }
}
function animate(now) {
  animationFrame = 0;
  if (document.hidden || motion.matches || !ctx) return;
  const elapsed = lastFrame ? now - lastFrame : 34;
  if (elapsed >= 1000 / 30 - 1) {
    draw(Math.min(elapsed, 50) / (1000 / 60)); lastFrame = now;
  }
  animationFrame = requestAnimationFrame(animate);
}
function stopEffects() {
  cancelAnimationFrame(animationFrame); animationFrame = 0; lastFrame = 0;
  cancelAnimationFrame(cursorFrame); cursorFrame = 0;
  cancelAnimationFrame(scrollFrame); scrollFrame = 0;
  clearTimeout(typeTimer); typeTimer = 0;
  clearTimeout(resizeTimer); resizeTimer = 0;
  html.classList.add('page-paused');
}
function resumeEffects() {
  stopEffects();
  if (document.hidden) return;
  html.classList.remove('page-paused');
  hideLoader(); resizeCanvas(); updateScroll();
  if (motion.matches) {
    html.classList.remove('custom-cursor');
    typingEl.textContent = roles[roleIndex];
    reveals.forEach(e => e.classList.add('active'));
  } else {
    if (ctx) animationFrame = requestAnimationFrame(animate);
    typeTimer = setTimeout(typeRole, 80);
  }
}
document.addEventListener('visibilitychange', () => document.hidden ? stopEffects() : resumeEffects());
addEventListener('pagehide', stopEffects);
addEventListener('pageshow', resumeEffects);
motion.addEventListener('change', resumeEffects);
finePointer.addEventListener('change', () => html.classList.remove('custom-cursor'));
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  if (!document.hidden) resizeTimer = setTimeout(() => {
    resizeCanvas(); updateScroll(); if (!compactNav.matches) setMenu(false);
  }, 120);
}, {passive: true});
resumeEffects();
