/* ==========================================================================
   SecureNet – Shared Application Shell & UI Helpers
   Renders the consistent Sidebar, Topbar, Footer, Icons, and Toasts.
   ========================================================================== */

(function (global) {
  'use strict';

  /* ---------- Inline SVG Icon Library (Zero External Dependencies) ---------- */
  const ICONS = {
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    shieldCheck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    shieldX: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m14.5 9.5-5 5"/><path d="m9.5 9.5 5 5"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
    topology: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    report: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    arrowUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
    arrowDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
  };

  const NAV_ITEMS = [
    { id: 'home', label: 'Home', href: 'index.html', icon: 'home', group: 'Overview' },
    { id: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: 'dashboard', group: 'Overview' },
    { id: 'topology', label: 'Network Topology', href: 'topology.html', icon: 'topology', group: 'Security Controls' },
    { id: 'acl', label: 'ACL Management', href: 'acl.html', icon: 'lock', group: 'Security Controls', showBadge: true },
    { id: 'traffic', label: 'Traffic Testing', href: 'traffic.html', icon: 'activity', group: 'Security Controls' },
    { id: 'reports', label: 'Security Reports', href: 'reports.html', icon: 'report', group: 'Analytics' }
  ];

  /* ---------- Build Shared Shell Around Page Main Content ---------- */
  function initShell() {
    const body = document.body;
    const pageId = body.dataset.page || 'home';
    const pageTitle = body.dataset.title || 'SecureNet';
    const pageSubtitle = body.dataset.subtitle || 'Network Segmentation & Access Control';
    const pageContent = document.getElementById('page-content');
    if (!pageContent) return;

    const rulesCount = global.SecureNetStore ? global.SecureNetStore.getRules().filter((r) => r.enabled).length : 0;

    // Group nav items cleanly
    let navHtml = '';
    let lastGroup = '';
    for (const item of NAV_ITEMS) {
      if (item.group !== lastGroup) {
        navHtml += `<div class="nav-section-label">${item.group}</div>`;
        lastGroup = item.group;
      }
      const activeClass = item.id === pageId ? 'active' : '';
      const badgeHtml = item.showBadge ? `<span class="nav-badge" id="nav-acl-count">${rulesCount}</span>` : '';
      navHtml += `
        <a href="${item.href}" class="nav-link ${activeClass}">
          ${ICONS[item.icon]}
          <span>${item.label}</span>
          ${badgeHtml}
        </a>`;
    }

    const shell = document.createElement('div');
    shell.className = 'app-shell';
    shell.innerHTML = `
      <div class="sidebar-overlay" id="sidebar-overlay"></div>
      <aside class="sidebar" id="sidebar" aria-label="Primary Navigation">
        <a href="index.html" class="sidebar-brand">
          <div class="brand-icon">${ICONS.shieldCheck}</div>
          <div>
            <div class="brand-title">SecureNet</div>
            <div class="brand-subtitle">ACL &amp; Segmentation</div>
          </div>
        </a>
        <nav class="sidebar-nav">${navHtml}</nav>
        <div class="sidebar-footer">
          <div class="status-pill-card">
            <span class="status-dot"></span>
            <div>
              <div class="status-pill-title">ACL Engine Active</div>
              <div class="status-pill-sub">Implicit Deny Enabled</div>
            </div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-reset-demo" style="width:100%;">
            ${ICONS.refresh}
            <span>Reset Demo Data</span>
          </button>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="menu-btn" id="menu-toggle" aria-label="Toggle Navigation">
              ${ICONS.menu}
            </button>
            <div class="page-title-wrap">
              <div class="page-title">${pageTitle}</div>
              <div class="page-breadcrumb">${pageSubtitle}</div>
            </div>
          </div>
          <div class="topbar-right">
            <span class="live-clock" id="live-clock">--:--:--</span>
            <a href="traffic.html" class="btn btn-outline btn-sm">
              ${ICONS.activity}
              <span>Test Traffic</span>
            </a>
          </div>
        </header>

        <main class="content" id="main-slot"></main>

        <footer class="page-footer">
          <span><strong>SecureNet</strong> – Network Segmentation &amp; Access Control Simulator</span>
          <span>Zero Trust Model • 4 Segmented VLANs • Client-Side Demo</span>
        </footer>
      </div>
    `;

    // Move existing page-content nodes inside the shell's main slot
    const mainSlot = shell.querySelector('#main-slot');
    while (pageContent.firstChild) {
      mainSlot.appendChild(pageContent.firstChild);
    }
    pageContent.replaceWith(shell);

    // Ensure toast container exists
    if (!document.getElementById('toast-container')) {
      const tc = document.createElement('div');
      tc.id = 'toast-container';
      tc.className = 'toast-container';
      document.body.appendChild(tc);
    }

    // Wire sidebar mobile drawer
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    const menuBtn = document.getElementById('menu-toggle');
    const closeSidebar = () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('open');
    };
    if (menuBtn) {
      menuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        overlay.classList.toggle('open');
      });
    }
    if (overlay) {
      overlay.addEventListener('click', closeSidebar);
    }

    // Wire reset demo data button
    const resetBtn = document.getElementById('btn-reset-demo');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('Reset all ACL rules, hit counts, and traffic simulation logs back to default demo data?')) {
          global.SecureNetStore.resetAll();
          showToast('Demo data restored to defaults.', 'success');
          setTimeout(() => window.location.reload(), 450);
        }
      });
    }

    // Start live clock
    const clockEl = document.getElementById('live-clock');
    function updateClock() {
      if (!clockEl) return;
      const now = new Date();
      clockEl.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    updateClock();
    setInterval(updateClock, 1000);
  }

  /* ---------- Refresh Nav Badge Count ---------- */
  function refreshNavBadge() {
    const badge = document.getElementById('nav-acl-count');
    if (badge && global.SecureNetStore) {
      badge.textContent = global.SecureNetStore.getRules().filter((r) => r.enabled).length;
    }
  }

  /* ---------- Toast Notifications ---------- */
  function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? ICONS.shieldCheck : type === 'error' ? ICONS.shieldX : ICONS.info;
    const colorClass = type === 'success' ? 'text-allow' : type === 'error' ? 'text-deny' : type === 'warning' ? 'text-warn' : 'text-cyan';
    toast.innerHTML = `<span class="${colorClass}" style="display:flex;width:18px;height:18px;flex-shrink:0;">${icon}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(14px)';
      toast.style.transition = 'all 220ms ease';
      setTimeout(() => toast.remove(), 240);
    }, 3200);
  }

  /* ---------- Formatting & Download Helpers ---------- */
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function deptBadge(deptId) {
    const cls = 'dept-' + String(deptId || 'any').toLowerCase();
    return `<span class="dept-pill"><span class="dept-dot ${escapeHtml(cls)}"></span>${escapeHtml(deptId)}</span>`;
  }

  function actionBadge(action) {
    const isAllow = String(action).toUpperCase() === 'ALLOW';
    return `<span class="badge ${isAllow ? 'badge-allow' : 'badge-deny'}">${isAllow ? 'ALLOW' : 'DENY'}</span>`;
  }

  function formatRelativeTime(iso) {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return new Date(iso).toLocaleDateString();
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function getQueryParam(key) {
    return new URLSearchParams(window.location.search).get(key);
  }

  /* Auto-init shell on DOMContentLoaded */
  document.addEventListener('DOMContentLoaded', initShell);

  global.SecureNetUI = {
    ICONS,
    showToast,
    refreshNavBadge,
    escapeHtml,
    deptBadge,
    actionBadge,
    formatRelativeTime,
    downloadFile,
    getQueryParam
  };
})(window);
