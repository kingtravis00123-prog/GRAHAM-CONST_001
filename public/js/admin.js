// ==========================================================
// public/js/admin.js
// Powers two things on the admin dashboard:
// 1. Mobile sidebar toggle (the shell collapses to an off-canvas
//    panel below 980px — same breakpoint as admin.css).
// 2. A lightweight poll against /admin/api/lead-count that keeps
//    the "New" badge in the sidebar current without a full page
//    reload. This is what makes a lead submitted on the public
//    site "show up" in the dashboard without the admin manually
//    refreshing — the underlying page data itself is always fresh
//    on load/navigation since every admin page queries Postgres
//    directly; this poll just updates the badge in between visits.
// ==========================================================

function initSidebarToggle() {
  const toggle = document.querySelector('[data-sidebar-toggle]');
  const sidebar = document.querySelector('[data-admin-sidebar]');
  if (!toggle || !sidebar) return;

  toggle.addEventListener('click', () => {
    sidebar.classList.toggle('is-open');
  });

  document.addEventListener('click', (e) => {
    if (
      sidebar.classList.contains('is-open') &&
      !sidebar.contains(e.target) &&
      !toggle.contains(e.target)
    ) {
      sidebar.classList.remove('is-open');
    }
  });
}

function initLeadBadgePolling() {
  const badge = document.querySelector('[data-lead-badge]');
  if (!badge) return;

  const POLL_INTERVAL_MS = 20000;

  const refresh = async () => {
    try {
      const res = await fetch('/admin/api/lead-count', { headers: { Accept: 'application/json' } });
      if (!res.ok) return; // e.g. session expired — fail silently, next page nav will redirect to login
      const data = await res.json();
      if (typeof data.newCount === 'number') {
        if (data.newCount > 0) {
          badge.textContent = data.newCount > 99 ? '99+' : String(data.newCount);
          badge.hidden = false;
        } else {
          badge.hidden = true;
        }
      }
    } catch {
      // Network hiccup — silently skip this cycle, try again next interval.
    }
  };

  refresh();
  setInterval(refresh, POLL_INTERVAL_MS);
}

document.addEventListener('DOMContentLoaded', () => {
  initSidebarToggle();
  initLeadBadgePolling();
});
