/* ==========================================================================
   SecureNet – Dashboard Page Logic
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const store = window.SecureNetStore;
    const ui = window.SecureNetUI;
    const charts = window.SecureNetCharts;

    const metrics = store.getMetrics();
    const rules = store.getRules();
    const logs = store.getLogs();
    const depts = store.getDepartments();

    /* ---------- Populate KPI Cards ---------- */
    const scoreEl = document.getElementById('kpi-score');
    const scoreBar = document.getElementById('kpi-score-bar');
    const scoreLabel = document.getElementById('kpi-score-label');

    scoreEl.textContent = metrics.securityScore + '%';
    scoreBar.style.width = metrics.securityScore + '%';
    if (metrics.securityScore >= 85) {
      scoreLabel.textContent = 'Strong Zero Trust segmentation';
      scoreBar.className = 'progress-fill allow';
    } else if (metrics.securityScore >= 65) {
      scoreLabel.textContent = 'Moderate protection — review denials';
      scoreBar.className = 'progress-fill warn';
    } else {
      scoreLabel.textContent = 'At risk — add stricter Deny rules';
      scoreBar.className = 'progress-fill deny';
    }

    document.getElementById('kpi-active-rules').textContent = metrics.activeRules;
    document.getElementById('kpi-rules-breakdown').textContent =
      `${metrics.allowRules} Allow • ${metrics.denyRules} Deny • ${metrics.disabledRules} Disabled`;

    document.getElementById('kpi-blocked-hits').textContent = metrics.blockedHits;
    document.getElementById('kpi-block-rate').textContent = `${metrics.blockRate}% of total ACL hits`;

    document.getElementById('kpi-allowed-hits').textContent = metrics.allowedHits;
    document.getElementById('kpi-segments-meta').textContent =
      `${depts.length} VLAN segments • ${metrics.totalLogs} logged tests`;

    /* ---------- Department Health Cards ---------- */
    const deptGrid = document.getElementById('dash-dept-grid');
    deptGrid.innerHTML = depts.map((dept) => {
      const deptRules = rules.filter((r) => r.enabled && (r.source === dept.id || r.destination === dept.id));
      const allowCount = deptRules.filter((r) => r.action === 'ALLOW').length;
      const denyCount = deptRules.filter((r) => r.action === 'DENY').length;
      const badgeCls =
        dept.sensitivity === 'Untrusted' ? 'badge-warn' :
        dept.sensitivity === 'Critical' ? 'badge-info' : 'badge-allow';

      return `
        <a href="topology.html?dept=${encodeURIComponent(dept.id)}" class="compare-box card-interactive" style="color:inherit;display:flex;flex-direction:column;gap:8px;">
          <div class="flex items-center justify-between">
            ${ui.deptBadge(dept.id)}
            <span class="badge ${badgeCls}">${ui.escapeHtml(dept.sensitivity)}</span>
          </div>
          <div class="mono text-xs text-cyan">${dept.vlan} • ${dept.subnet}</div>
          <div class="text-xs text-muted">${dept.hosts.length} endpoints • ${allowCount} Allow / ${denyCount} Deny rules</div>
        </a>`;
    }).join('');

    /* ---------- Charts ---------- */
    const trend = store.getTrend();
    charts.drawAreaLineChart(
      'chart-traffic-trend',
      trend.map((t) => t.label),
      [
        { label: 'Allowed', data: trend.map((t) => t.allowed), color: '#22d3ee', fill: 'rgba(34, 211, 238, 0.22)' },
        { label: 'Blocked', data: trend.map((t) => t.blocked), color: '#f43f5e', fill: 'rgba(244, 63, 94, 0.18)' }
      ],
      { height: 245 }
    );

    charts.drawDonutChart(
      'chart-verdict-donut',
      [
        { label: 'Allowed Hits', value: metrics.allowedHits, color: '#10b981' },
        { label: 'Blocked Hits', value: metrics.blockedHits, color: '#f43f5e' }
      ],
      { height: 215, centerValue: metrics.totalRuleHits, centerLabel: 'Total Hits' }
    );

    const deptAllowHits = depts.map((d) =>
      rules
        .filter((r) => r.action === 'ALLOW' && (r.source === d.id || r.destination === d.id))
        .reduce((s, r) => s + (Number(r.hits) || 0), 0)
    );
    const deptDenyHits = depts.map((d) =>
      rules
        .filter((r) => r.action === 'DENY' && (r.source === d.id || r.destination === d.id))
        .reduce((s, r) => s + (Number(r.hits) || 0), 0)
    );

    charts.drawBarChart(
      'chart-dept-hits',
      depts.map((d) => d.name),
      [
        { label: 'Allow Hits', data: deptAllowHits, color: '#38bdf8' },
        { label: 'Deny Hits', data: deptDenyHits, color: '#f43f5e' }
      ],
      { height: 235 }
    );

    /* ---------- Recent Traffic Table ---------- */
    const logsBody = document.getElementById('dash-recent-logs');
    const recent = logs.slice(0, 6);
    if (recent.length === 0) {
      logsBody.innerHTML = '<tr><td colspan="6" class="empty-state">No simulated traffic logs yet. Run a test from the Traffic Testing page.</td></tr>';
    } else {
      logsBody.innerHTML = recent.map((entry) => `
        <tr>
          <td class="text-muted text-xs mono">${ui.formatRelativeTime(entry.timestamp)}</td>
          <td>${ui.deptBadge(entry.source)}</td>
          <td>${ui.deptBadge(entry.destination)}</td>
          <td class="mono text-xs">${ui.escapeHtml(entry.protocol)}:${ui.escapeHtml(entry.port)}</td>
          <td><span class="mono text-xs text-cyan">${ui.escapeHtml(entry.ruleId)}</span> <span class="text-muted text-xs">${ui.escapeHtml(entry.ruleName)}</span></td>
          <td>${ui.actionBadge(entry.action)}</td>
        </tr>`).join('');
    }

    /* ---------- Export Snapshot Button ---------- */
    document.getElementById('btn-export-summary').addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        project: 'SecureNet – Network Segmentation & Access Control',
        metrics,
        departments: depts,
        aclRules: rules,
        recentTraffic: logs.slice(0, 20)
      };
      ui.downloadFile('securenet-dashboard-snapshot.json', JSON.stringify(payload, null, 2), 'application/json');
      ui.showToast('Dashboard snapshot downloaded as JSON.', 'success');
    });
  });
})();
