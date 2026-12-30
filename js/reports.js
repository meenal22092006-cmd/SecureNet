/* ==========================================================================
   SecureNet – Security Reports & Analytics Logic
   Renders KPI summaries, 4 Canvas charts, interactive 4x4 Access Control
   Matrix, Rule Utilization Audit table, CSV/JSON export, and Print view.
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const store = window.SecureNetStore;
    const ui = window.SecureNetUI;
    const charts = window.SecureNetCharts;

    function renderReport() {
      const metrics = store.getMetrics();
      const rules = store.getRules();
      const depts = store.getDepartments();
      const trend = store.getTrend();

      document.getElementById('report-generated-at').textContent = new Date().toLocaleString();

      /* KPI Cards */
      document.getElementById('rep-score').textContent = metrics.securityScore + '%';
      document.getElementById('rep-grade').textContent =
        metrics.securityScore >= 90 ? 'Grade A • Hardened' :
        metrics.securityScore >= 75 ? 'Grade B • Compliant' :
        metrics.securityScore >= 60 ? 'Grade C • Needs Hardening' : 'Grade D • Exposed';

      document.getElementById('rep-hits').textContent = metrics.totalRuleHits;
      document.getElementById('rep-logs-count').textContent = `${metrics.totalLogs} logged simulations`;
      document.getElementById('rep-block-rate').textContent = metrics.blockRate + '%';
      document.getElementById('rep-blocked-hits').textContent = `${metrics.blockedHits} denied matches`;
      document.getElementById('rep-unused').textContent = metrics.unusedRules;

      /* Chart 1: Allow vs Deny Rules by Department */
      const activeRules = rules.filter((r) => r.enabled);
      const deptAllowCounts = depts.map((d) => activeRules.filter((r) => r.action === 'ALLOW' && (r.source === d.id || r.destination === d.id)).length);
      const deptDenyCounts = depts.map((d) => activeRules.filter((r) => r.action === 'DENY' && (r.source === d.id || r.destination === d.id)).length);

      charts.drawBarChart(
        'rep-chart-dept-rules',
        depts.map((d) => d.name),
        [
          { label: 'Allow Rules', data: deptAllowCounts, color: '#10b981' },
          { label: 'Deny Rules', data: deptDenyCounts, color: '#f43f5e' }
        ],
        { height: 245 }
      );

      /* Chart 2: Rule Status Breakdown Donut */
      charts.drawDonutChart(
        'rep-chart-rule-status',
        [
          { label: 'Active Allow', value: metrics.allowRules, color: '#10b981' },
          { label: 'Active Deny', value: metrics.denyRules, color: '#f43f5e' },
          { label: 'Disabled', value: metrics.disabledRules, color: '#64748b' }
        ],
        { height: 215, centerValue: metrics.totalRules, centerLabel: 'Total Rules' }
      );

      /* Chart 3: Rule Hits by Protocol (Horizontal Bar) */
      const protoMap = {};
      rules.forEach((r) => {
        const key = r.protocol || 'ANY';
        protoMap[key] = (protoMap[key] || 0) + (Number(r.hits) || 0);
      });
      const palette = ['#22d3ee', '#38bdf8', '#818cf8', '#10b981', '#f59e0b', '#f43f5e', '#94a3b8'];
      const protoItems = Object.entries(protoMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 7)
        .map(([label, value], i) => ({ label, value, color: palette[i % palette.length] }));

      charts.drawHorizontalBarChart('rep-chart-protocols', protoItems, { height: 245, unit: 'hits' });

      /* Chart 4: Weekly Trend Area Chart */
      charts.drawAreaLineChart(
        'rep-chart-trend',
        trend.map((t) => t.label),
        [
          { label: 'Allowed', data: trend.map((t) => t.allowed), color: '#22d3ee', fill: 'rgba(34, 211, 238, 0.2)' },
          { label: 'Blocked', data: trend.map((t) => t.blocked), color: '#f43f5e', fill: 'rgba(244, 63, 94, 0.18)' }
        ],
        { height: 245 }
      );

      /* Interactive 4x4 Access Control Matrix */
      const matrixEl = document.getElementById('rep-matrix');
      const headerCols = depts.map((d) => `<th>${ui.escapeHtml(d.name)}</th>`).join('');
      const bodyRows = depts.map((src) => {
        const cells = depts.map((dst) => {
          const st = store.getZonePairStatus(src.id, dst.id);
          const sub = st.status === 'intra'
            ? 'Direct L2'
            : `${st.allowCount} Allow / ${st.denyCount} Deny`;
          return `
            <td>
              <div class="matrix-cell ${st.status}" data-src="${src.id}" data-dst="${dst.id}" title="Click to test ${src.id} → ${dst.id} in Traffic Simulator">
                ${ui.escapeHtml(st.label)}
                <span class="matrix-sub">${sub}</span>
              </div>
            </td>`;
        }).join('');
        return `<tr><th class="row-head">${ui.deptBadge(src.id)}</th>${cells}</tr>`;
      }).join('');
      matrixEl.innerHTML = `<thead><tr><th></th>${headerCols}</tr></thead><tbody>${bodyRows}</tbody>`;

      matrixEl.querySelectorAll('.matrix-cell').forEach((cell) => {
        cell.addEventListener('click', () => {
          const s = cell.dataset.src;
          const d = cell.dataset.dst;
          window.location.href = `traffic.html?src=${encodeURIComponent(s)}&dst=${encodeURIComponent(d)}&proto=HTTPS&run=1`;
        });
      });

      /* Rule Utilization Audit Table */
      const totalHits = Math.max(1, metrics.totalRuleHits);
      const sortedRules = [...rules].sort((a, b) => (Number(b.hits) || 0) - (Number(a.hits) || 0));
      const rulesBody = document.getElementById('rep-rules-table');
      rulesBody.innerHTML = sortedRules.map((r) => {
        const hits = Number(r.hits) || 0;
        const pct = Math.round((hits / totalHits) * 100);
        const statusBadge = !r.enabled
          ? '<span class="badge badge-muted">Disabled</span>'
          : hits === 0
            ? '<span class="badge badge-warn">Unused</span>'
            : '<span class="badge badge-allow">Active</span>';
        const barCls = r.action === 'DENY' ? 'deny' : 'allow';
        return `
          <tr class="${r.enabled ? '' : 'row-disabled'}">
            <td class="mono text-xs text-cyan">${ui.escapeHtml(r.id)}</td>
            <td class="font-bold">${ui.escapeHtml(r.name)}</td>
            <td class="mono text-xs">${ui.escapeHtml(r.source)} → ${ui.escapeHtml(r.destination)}</td>
            <td class="mono text-xs">${ui.escapeHtml(r.protocol)}:${ui.escapeHtml(r.port)}</td>
            <td>${ui.actionBadge(r.action)}</td>
            <td class="mono font-bold">${hits}</td>
            <td>
              <div class="flex items-center gap-2">
                <div class="progress-track"><div class="progress-fill ${barCls}" style="width:${pct}%"></div></div>
                <span class="mono text-xs text-muted" style="min-width:34px;">${pct}%</span>
              </div>
            </td>
            <td>${statusBadge}</td>
          </tr>`;
      }).join('');
    }

    /* ---------- Action Buttons ---------- */
    document.getElementById('btn-refresh-report').addEventListener('click', () => {
      renderReport();
      ui.showToast('Report metrics refreshed.', 'success');
    });

    document.getElementById('btn-export-csv').addEventListener('click', () => {
      const rules = store.getRules();
      const header = ['RuleID', 'Priority', 'Name', 'Source', 'Destination', 'Protocol', 'Port', 'Action', 'Enabled', 'Hits'];
      const rows = rules.map((r) => [
        r.id, r.priority, `"${String(r.name).replace(/"/g, '""')}"`, r.source, r.destination, r.protocol, r.port, r.action, r.enabled, r.hits || 0
      ].join(','));
      ui.downloadFile('securenet-security-report.csv', [header.join(','), ...rows].join('\n'), 'text/csv');
      ui.showToast('Security report exported as CSV.', 'success');
    });

    document.getElementById('btn-export-json').addEventListener('click', () => {
      const payload = {
        generatedAt: new Date().toISOString(),
        metrics: store.getMetrics(),
        rules: store.getRules(),
        trafficTrend: store.getTrend()
      };
      ui.downloadFile('securenet-security-report.json', JSON.stringify(payload, null, 2), 'application/json');
      ui.showToast('Security report exported as JSON.', 'success');
    });

    document.getElementById('btn-print-report').addEventListener('click', () => {
      window.print();
    });

    renderReport();
  });
})();
