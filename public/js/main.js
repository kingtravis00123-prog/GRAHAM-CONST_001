// ==========================================================
// public/js/main.js
// Vanilla JS, loaded as an ES module (see <script type="module">).
// No frameworks — but interactions are built to feel like
// Framer Motion: eased entrances, staggered reveals, spring-like
// hover states (handled in CSS transitions + these JS triggers).
//
// Each feature below is self-contained and defensive: it checks
// that its target elements exist before wiring up listeners, so
// this single file works unmodified across every page.
// ==========================================================

/**
 * Mobile menu: toggles the slide-down nav panel and locks
 * body scroll while it's open.
 */
function initMobileMenu() {
  const openBtn = document.querySelector('[data-menu-open]');
  const closeBtn = document.querySelector('[data-menu-close]');
  const menu = document.querySelector('[data-mobile-menu]');
  if (!openBtn || !menu) return;

  const open = () => {
    menu.hidden = false;
    openBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  };

  const close = () => {
    menu.hidden = true;
    openBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  openBtn.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);

  // Close the menu automatically when a nav link is tapped.
  menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', close));

  // Close on Escape for keyboard users.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) close();
  });
}

/**
 * Sticky header: adds a slightly darker/tighter state once the
 * page has scrolled past the hero, purely a visual polish touch.
 */
function initHeaderScrollState() {
  const header = document.querySelector('[data-site-header]');
  if (!header) return;

  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/**
 * Scroll-reveal: IntersectionObserver adds `.is-visible` to any
 * element carrying `.reveal`, `.reveal-stagger`, or `.reveal-scale`
 * the first time it enters the viewport. This is the vanilla-JS
 * equivalent of a Framer Motion `whileInView` animation.
 */
function initScrollReveal() {
  const targets = document.querySelectorAll('.reveal, .reveal-stagger, .reveal-scale');
  if (!targets.length) return;

  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -60px 0px' }
  );

  targets.forEach((el) => observer.observe(el));
}

/**
 * Count-up stats: animates numeric text from 0 to its target
 * value once the stat scrolls into view. Reads the target from
 * `data-count-to` and an optional `data-count-suffix`.
 */
function initCountUpStats() {
  const counters = document.querySelectorAll('[data-count-to]');
  if (!counters.length) return;

  const animateCounter = (el) => {
    const target = Number(el.getAttribute('data-count-to')) || 0;
    const suffix = el.getAttribute('data-count-suffix') || '';
    const duration = 1400;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      // Ease-out cubic, matching the CSS --ease-out feel.
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(eased * target);
      el.textContent = `${value}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  };

  if (!('IntersectionObserver' in window)) {
    counters.forEach(animateCounter);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 }
  );

  counters.forEach((el) => observer.observe(el));
}

/**
 * Testimonial carousel: simple horizontal scroll-snap track
 * driven by two buttons. Falls back gracefully to native touch
 * scrolling if JS fails, since the track is `overflow-x: auto`.
 */
function initTestimonialCarousel() {
  const track = document.querySelector('[data-testimonial-track]');
  const prevBtn = document.querySelector('[data-testimonial-prev]');
  const nextBtn = document.querySelector('[data-testimonial-next]');
  if (!track || !prevBtn || !nextBtn) return;

  const scrollByCard = (direction) => {
    const card = track.querySelector('.testimonial-card');
    const distance = card ? card.getBoundingClientRect().width + 24 : 320;
    track.scrollBy({ left: distance * direction, behavior: 'smooth' });
  };

  prevBtn.addEventListener('click', () => scrollByCard(-1));
  nextBtn.addEventListener('click', () => scrollByCard(1));
}

/**
 * FAQ accordion: toggles one answer open at a time using a
 * `data-open` attribute (styled entirely in CSS via max-height).
 */
function initFaqAccordion() {
  const items = document.querySelectorAll('[data-faq-item]');
  if (!items.length) return;

  items.forEach((item) => {
    const question = item.querySelector('.faq-item__question');
    question?.addEventListener('click', () => {
      const isOpen = item.getAttribute('data-open') === 'true';
      items.forEach((other) => other.setAttribute('data-open', 'false'));
      item.setAttribute('data-open', isOpen ? 'false' : 'true');
    });
  });
}

/**
 * Contact form: light client-side polish — disables the submit
 * button during submission so users can't double-submit while
 * waiting on the server round-trip. Server-side validation
 * (express-validator) remains the source of truth.
 */
function initContactForm() {
  const form = document.querySelector('[data-contact-form]');
  if (!form) return;

  form.addEventListener('submit', () => {
    const submitBtn = form.querySelector('[type="submit"]');
    if (submitBtn) {
      submitBtn.setAttribute('disabled', 'true');
      submitBtn.textContent = 'Sending…';
    }
  });
}

// ---------- Boot ----------
document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initHeaderScrollState();
  initScrollReveal();
  initCountUpStats();
  initTestimonialCarousel();
  initFaqAccordion();
  initContactForm();
});
