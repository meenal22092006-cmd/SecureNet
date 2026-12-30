/* ==========================================================================
   SecureNet – Traffic Testing Simulator Logic
   Simulates packet traversal, animates firewall verdict, displays rule
   evaluation trace, logs history, and links to override rule creation.
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const store = window.SecureNetStore;
    const ui = window.SecureNetUI;

    const srcSel = document.getElementById('sim-src');
    const dstSel = document.getElementById('sim-dst');
    const protoSel = document.getElementById('sim-proto');
    const portInput = document.getElementById('sim-port');
    const srcIpHint = document.getElementById('sim-src-ip');
    const dstIpHint = document.getElementById('sim-dst-ip');
    const logFilter = document.getElementById('log-filter');
    const logBody = document.getElementById('traffic-log-body');

    const zones = store.getAllZones();
    const protocols = store.getProtocols().filter((p) => p.id !== 'ANY');

    const zoneOpts = zones.map((z) => `<option value="${z.id}">${z.name} (${z.vlan})</option>`).join('');
    srcSel.innerHTML = zoneOpts;
    dstSel.innerHTML = zoneOpts;
    srcSel.value = ui.getQueryParam('src') || 'Student';
    dstSel.value = ui.getQueryParam('dst') || 'Admin';

    protoSel.innerHTML = protocols.map((p) => `<option value="${p.id}">${p.label}</option>`).join('');
    protoSel.value = ui.getQueryParam('proto') || 'SSH';

    function updateIpHints() {
      const sZone = store.getZoneById(srcSel.value);
      const dZone = store.getZoneById(dstSel.value);
      const sHost = sZone && sZone.hosts[0] ? sZone.hosts[0] : { name: srcSel.value, ip: '0.0.0.0' };
      const dHost = dZone && dZone.hosts[0] ? dZone.hosts[0] : { name: dstSel.value, ip: '0.0.0.0' };
      srcIpHint.textContent = `${sHost.name} (${sHost.ip})`;
      dstIpHint.textContent = `${dHost.name} (${dHost.ip})`;

      document.getElementById('node-src-name').textContent = sZone ? sZone.name : srcSel.value;
      document.getElementById('node-src-ip').textContent = sHost.ip;
      document.getElementById('node-dst-name').textContent = dZone ? dZone.name : dstSel.value;
      document.getElementById('node-dst-ip').textContent = dHost.ip;
    }

    function syncDefaultPort() {
      const p = protocols.find((item) => item.id === protoSel.value);
      if (p) portInput.value = p.defaultPort;
    }

    srcSel.addEventListener('change', updateIpHints);
    dstSel.addEventListener('change', updateIpHints);
    protoSel.addEventListener('change', syncDefaultPort);

    updateIpHints();
    syncDefaultPort();

    /* Swap Zones Button */
    document.getElementById('btn-swap-zones').addEventListener('click', () => {
      const tmp = srcSel.value;
      srcSel.value = dstSel.value;
      dstSel.value = tmp;
      updateIpHints();
    });

    /* ---------- Run Simulation ---------- */
    function runSimulation() {
      const source = srcSel.value;
      const destination = dstSel.value;
      const protocol = protoSel.value;
      const port = portInput.value.trim() || 'ANY';

      const sZone = store.getZoneById(source);
      const dZone = store.getZoneById(destination);
      const sourceIp = sZone && sZone.hosts[0] ? sZone.hosts[0].ip : '0.0.0.0';
      const destIp = dZone && dZone.hosts[0] ? dZone.hosts[0].ip : '0.0.0.0';

      const result = store.evaluateTraffic({ source, destination, protocol, port });
      const isAllow = result.action === 'ALLOW';

      // Persist hit count and log entry
      if (!result.isLocal) {
        store.incrementRuleHit(result.matchedRule.id);
      }
      store.addLog({
        source,
        sourceIp,
        destination,
        destIp,
        protocol,
        port,
        action: result.action,
        ruleId: result.matchedRule.id,
        ruleName: result.matchedRule.name
      });

      // Animate visual packet stage
      const nodeSrc = document.getElementById('node-src');
      const nodeFw = document.getElementById('node-fw');
      const nodeDst = document.getElementById('node-dst');
      const wireL = document.getElementById('wire-left');
      const wireR = document.getElementById('wire-right');
      const statusPill = document.getElementById('sim-status-pill');

      nodeSrc.className = 'packet-node';
      nodeFw.className = 'packet-node firewall';
      nodeDst.className = 'packet-node';
      wireL.className = 'packet-wire';
      wireR.className = 'packet-wire';
      statusPill.className = 'badge badge-info';
      statusPill.textContent = 'Inspecting...';

      setTimeout(() => {
        nodeSrc.classList.add('state-allow');
        wireL.classList.add(isAllow ? 'wire-allow' : 'wire-deny');
        nodeFw.classList.add(isAllow ? 'state-allow' : 'state-deny');
        document.getElementById('node-fw-sub').textContent = `${result.matchedRule.id} → ${result.action}`;

        if (isAllow) {
          wireR.classList.add('wire-allow');
          nodeDst.classList.add('state-allow');
          statusPill.className = 'badge badge-allow';
          statusPill.textContent = 'PERMITTED';
        } else {
          nodeDst.classList.remove('state-allow');
          statusPill.className = 'badge badge-deny';
          statusPill.textContent = 'BLOCKED';
        }

        // Verdict Banner
        const banner = document.getElementById('result-banner');
        banner.className = `result-banner mt-3 ${isAllow ? 'allow' : 'deny'}`;
        document.getElementById('result-title').textContent = isAllow
          ? `ACCESS PERMITTED: ${source} → ${destination} (${protocol}/${port})`
          : `ACCESS BLOCKED: ${source} → ${destination} (${protocol}/${port})`;
        document.getElementById('result-desc').innerHTML =
          `Matched rule <strong class="mono">${ui.escapeHtml(result.matchedRule.id)}</strong> (${ui.escapeHtml(result.matchedRule.name)}) at priority ${result.matchedRule.priority}. ${ui.escapeHtml(result.matchedRule.description || '')}`;

        const oppositeAction = isAllow ? 'DENY' : 'ALLOW';
        const overrideUrl = `acl.html?action=new&src=${encodeURIComponent(source)}&dst=${encodeURIComponent(destination)}&proto=${encodeURIComponent(protocol)}&port=${encodeURIComponent(port)}&verdict=${oppositeAction}`;
        document.getElementById('result-action-slot').innerHTML = result.isLocal
          ? '<span class="badge badge-info">Intra-VLAN L2</span>'
          : `<a href="${overrideUrl}" class="btn btn-secondary btn-sm">Create ${oppositeAction} Override</a>`;

        // Rule Trace List
        document.getElementById('trace-summary').textContent = `${result.trace.length} rule(s) evaluated`;
        document.getElementById('trace-list').innerHTML = result.trace.map((step) => {
          const cls = step.status === 'MATCH-ALLOW' ? 'match-allow' : step.status === 'MATCH-DENY' ? 'match-deny' : '';
          const badge = step.status === 'MATCH-ALLOW'
            ? '<span class="badge badge-allow">Matched • Allow</span>'
            : step.status === 'MATCH-DENY'
              ? '<span class="badge badge-deny">Matched • Deny</span>'
              : '<span class="badge badge-muted">Skipped</span>';
          return `
            <div class="trace-step ${cls}">
              <div>
                <div class="font-bold"><span class="mono text-cyan">P${step.priority}</span> • ${ui.escapeHtml(step.ruleId)} – ${ui.escapeHtml(step.name)}</div>
                <div class="text-xs text-muted">${ui.escapeHtml(step.reason)}</div>
              </div>
              ${badge}
            </div>`;
        }).join('');

        renderLogs();
        ui.showToast(
          isAllow ? `Packet allowed by ${result.matchedRule.id}` : `Packet blocked by ${result.matchedRule.id}`,
          isAllow ? 'success' : 'error'
        );
      }, 180);
    }

    document.getElementById('traffic-form').addEventListener('submit', (e) => {
      e.preventDefault();
      runSimulation();
    });

    /* One-Click Quick Scenarios */
    document.querySelectorAll('#quick-scenarios .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        srcSel.value = chip.dataset.src;
        dstSel.value = chip.dataset.dst;
        protoSel.value = chip.dataset.proto;
        updateIpHints();
        syncDefaultPort();
        runSimulation();
      });
    });

    /* ---------- Render Logs Table ---------- */
    function renderLogs() {
      const filter = logFilter.value;
      const logs = store.getLogs().filter((l) => filter === 'ALL' || l.action === filter);
      if (logs.length === 0) {
        logBody.innerHTML = '<tr><td colspan="6" class="empty-state">No matching simulation logs recorded yet.</td></tr>';
        return;
      }
      logBody.innerHTML = logs.slice(0, 30).map((l) => `
        <tr>
          <td class="mono text-xs text-muted">${ui.formatRelativeTime(l.timestamp)}</td>
          <td>${ui.deptBadge(l.source)} <span class="mono text-xs text-dim">${ui.escapeHtml(l.sourceIp)}</span></td>
          <td>${ui.deptBadge(l.destination)} <span class="mono text-xs text-dim">${ui.escapeHtml(l.destIp)}</span></td>
          <td class="mono text-xs">${ui.escapeHtml(l.protocol)}:${ui.escapeHtml(l.port)}</td>
          <td><span class="mono text-xs text-cyan">${ui.escapeHtml(l.ruleId)}</span> <span class="text-xs text-muted">${ui.escapeHtml(l.ruleName)}</span></td>
          <td>${ui.actionBadge(l.action)}</td>
        </tr>`).join('');
    }

    logFilter.addEventListener('change', renderLogs);

    document.getElementById('btn-clear-logs').addEventListener('click', () => {
      if (confirm('Clear all simulated traffic logs?')) {
        store.clearLogs();
        renderLogs();
        ui.showToast('Traffic simulation log cleared.', 'warning');
      }
    });

    document.getElementById('btn-export-logs').addEventListener('click', () => {
      const logs = store.getLogs();
      const header = ['Timestamp', 'Source', 'SourceIP', 'Destination', 'DestIP', 'Protocol', 'Port', 'Action', 'RuleID', 'RuleName'];
      const rows = logs.map((l) => [
        l.timestamp, l.source, l.sourceIp, l.destination, l.destIp, l.protocol, l.port, l.action, l.ruleId, `"${String(l.ruleName).replace(/"/g, '""')}"`
      ].join(','));
      ui.downloadFile('securenet-traffic-logs.csv', [header.join(','), ...rows].join('\n'), 'text/csv');
      ui.showToast('Traffic logs exported to CSV.', 'success');
    });

    renderLogs();

    /* Auto-run if navigated with ?run=1 */
    if (ui.getQueryParam('run') === '1') {
      setTimeout(runSimulation, 250);
    }
  });
})();
