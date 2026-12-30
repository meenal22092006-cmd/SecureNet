/* ==========================================================================
   SecureNet – Interactive Network Topology Diagram
   Shows Admin, HR, IT, Student VLANs + Core Firewall + Internet Gateway
   with click-to-inspect details, mode toggle, and live path tracing.
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const store = window.SecureNetStore;
    const ui = window.SecureNetUI;

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const linksLayer = document.getElementById('topo-links-layer');
    const zonesLayer = document.getElementById('topo-zones-layer');
    const pathLayer = document.getElementById('topo-path-layer');

    let viewMode = 'segmented'; // 'segmented' | 'flat'
    let linkFilter = 'all'; // 'all' | 'allow' | 'deny'
    let selectedZoneId = ui.getQueryParam('dept') || 'Admin';
    let activeTrace = null; // { src, dst, protocol, action }

    /* Fixed clean node coordinates inside viewBox 0 0 820 500 */
    const LAYOUT = {
      Internet: { x: 410, y: 66, w: 170, h: 66, cx: 410, cy: 66 },
      Firewall: { x: 410, y: 205, w: 210, h: 80, cx: 410, cy: 205 },
      Admin:    { x: 112, y: 392, w: 168, h: 118, cx: 112, cy: 392 },
      HR:       { x: 310, y: 392, w: 168, h: 118, cx: 310, cy: 392 },
      IT:       { x: 510, y: 392, w: 168, h: 118, cx: 510, cy: 392 },
      Student:  { x: 708, y: 392, w: 168, h: 118, cx: 708, cy: 392 }
    };

    function el(tag, attrs = {}, text = null) {
      const node = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
      if (text !== null) node.textContent = text;
      return node;
    }

    /* Compute zone edge status vs Firewall */
    function getZoneLinkStatus(zoneId) {
      if (viewMode === 'flat') return 'allow';
      if (zoneId === 'Student') return 'deny';
      if (zoneId === 'Internet') return 'allow';
      return 'allow';
    }

    function renderDiagram() {
      linksLayer.innerHTML = '';
      zonesLayer.innerHTML = '';
      pathLayer.innerHTML = '';

      const zones = store.getAllZones();
      const fw = LAYOUT.Firewall;

      // In Flat Network mode, draw lateral cross-links showing blast radius!
      if (viewMode === 'flat') {
        const flatPairs = [
          ['Student', 'IT'],
          ['Student', 'HR'],
          ['Student', 'Admin'],
          ['HR', 'Admin'],
          ['IT', 'HR']
        ];
        flatPairs.forEach(([a, b]) => {
          const za = LAYOUT[a];
          const zb = LAYOUT[b];
          const isRisk = a === 'Student' || b === 'Student';
          linksLayer.appendChild(el('path', {
            d: `M ${za.cx} ${za.cy - za.h / 2} Q ${(za.cx + zb.cx) / 2} 305 ${zb.cx} ${zb.cy - zb.h / 2}`,
            fill: 'none',
            stroke: isRisk ? 'rgba(244, 63, 94, 0.5)' : 'rgba(245, 158, 11, 0.38)',
            'stroke-width': isRisk ? '2' : '1.5',
            'stroke-dasharray': '5 5'
          }));
        });
      }

      // Draw links between Firewall/Switch and each zone
      zones.forEach((zone) => {
        const pos = LAYOUT[zone.id];
        if (!pos) return;
        const linkStatus = getZoneLinkStatus(zone.id);
        if (linkFilter === 'allow' && linkStatus !== 'allow') return;
        if (linkFilter === 'deny' && linkStatus !== 'deny') return;

        const isInternet = zone.id === 'Internet';
        const x1 = fw.cx;
        const y1 = isInternet ? fw.cy - fw.h / 2 : fw.cy + fw.h / 2;
        const x2 = pos.cx;
        const y2 = isInternet ? pos.cy + pos.h / 2 : pos.cy - pos.h / 2;

        const stroke =
          viewMode === 'flat' ? '#f59e0b' :
          linkStatus === 'deny' ? '#f43f5e' : '#10b981';

        const d = isInternet
          ? `M ${x1} ${y1} L ${x2} ${y2}`
          : `M ${x1} ${y1} C ${x1} ${y1 + 52}, ${x2} ${y2 - 52}, ${x2} ${y2}`;

        linksLayer.appendChild(el('path', {
          d,
          fill: 'none',
          stroke,
          'stroke-width': '2.4',
          opacity: '0.68',
          'stroke-dasharray': linkStatus === 'deny' ? '7 5' : 'none'
        }));

        // Small status label pill on trunk link
        if (!isInternet) {
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2 + 8;
          const labelTxt = viewMode === 'flat' ? 'OPEN' : linkStatus === 'deny' ? 'RESTRICTED' : 'FILTERED';
          linksLayer.appendChild(el('rect', {
            x: midX - 36,
            y: midY - 10,
            width: 72,
            height: 20,
            rx: 10,
            fill: '#081226',
            stroke,
            'stroke-width': '1'
          }));
          linksLayer.appendChild(el('text', {
            x: midX,
            y: midY + 4,
            fill: stroke,
            'font-size': '9.5',
            'font-weight': '700',
            'text-anchor': 'middle',
            'font-family': 'Consolas, monospace'
          }, labelTxt));
        }
      });

      // Draw Central Core Firewall / L3 Router Node
      const fwGroup = el('g');
      const fwBorder = viewMode === 'flat' ? '#f59e0b' : '#22d3ee';
      fwGroup.appendChild(el('rect', {
        x: fw.cx - fw.w / 2,
        y: fw.cy - fw.h / 2,
        width: fw.w,
        height: fw.h,
        rx: 14,
        fill: viewMode === 'flat' ? '#261a0e' : '#0f2549',
        stroke: fwBorder,
        'stroke-width': '2.5',
        filter: viewMode === 'segmented' ? 'url(#glow-cyan)' : 'none'
      }));
      fwGroup.appendChild(el('text', {
        x: fw.cx,
        y: fw.cy - 10,
        fill: '#f1f5f9',
        'font-size': '14',
        'font-weight': '800',
        'text-anchor': 'middle',
        'font-family': 'Segoe UI, sans-serif'
      }, viewMode === 'flat' ? 'Unmanaged Switch' : 'Core Firewall / L3 Router'));
      fwGroup.appendChild(el('text', {
        x: fw.cx,
        y: fw.cy + 10,
        fill: fwBorder,
        'font-size': '11',
        'font-weight': '600',
        'text-anchor': 'middle',
        'font-family': 'Consolas, monospace'
      }, viewMode === 'flat' ? 'NO ACLs • FLAT BROADCAST' : 'ACL Engine • Implicit Deny'));
      fwGroup.appendChild(el('text', {
        x: fw.cx,
        y: fw.cy + 27,
        fill: '#94a3b8',
        'font-size': '9.5',
        'text-anchor': 'middle',
        'font-family': 'Consolas, monospace'
      }, `${store.getRules().filter((r) => r.enabled).length} Active Policies`));
      zonesLayer.appendChild(fwGroup);

      // Draw each Department / Internet Zone
      zones.forEach((zone) => {
        const pos = LAYOUT[zone.id];
        if (!pos) return;
        const isSelected = selectedZoneId === zone.id;
        const g = el('g', { class: `topo-zone${isSelected ? ' selected' : ''}`, tabindex: '0', role: 'button', 'aria-label': `Inspect ${zone.name} zone` });

        g.appendChild(el('rect', {
          class: 'zone-box',
          x: pos.cx - pos.w / 2,
          y: pos.cy - pos.h / 2,
          width: pos.w,
          height: pos.h,
          rx: 12,
          fill: '#0d1a34',
          stroke: isSelected ? '#22d3ee' : zone.color,
          'stroke-width': isSelected ? '3' : '1.8'
        }));

        // Zone Color Top Strip
        g.appendChild(el('rect', {
          x: pos.cx - pos.w / 2 + 12,
          y: pos.cy - pos.h / 2,
          width: pos.w - 24,
          height: 3.5,
          rx: 2,
          fill: zone.color
        }));

        if (zone.id === 'Internet') {
          g.appendChild(el('text', {
            x: pos.cx,
            y: pos.cy - 4,
            fill: '#f1f5f9',
            'font-size': '13.5',
            'font-weight': '700',
            'text-anchor': 'middle',
            'font-family': 'Segoe UI, sans-serif'
          }, 'External Internet'));
          g.appendChild(el('text', {
            x: pos.cx,
            y: pos.cy + 15,
            fill: '#94a3b8',
            'font-size': '10.5',
            'text-anchor': 'middle',
            'font-family': 'Consolas, monospace'
          }, 'WAN • 0.0.0.0/0'));
        } else {
          g.appendChild(el('text', {
            x: pos.cx,
            y: pos.cy - 34,
            fill: '#f1f5f9',
            'font-size': '14',
            'font-weight': '800',
            'text-anchor': 'middle',
            'font-family': 'Segoe UI, sans-serif'
          }, `${zone.name} Zone`));

          g.appendChild(el('text', {
            x: pos.cx,
            y: pos.cy - 16,
            fill: zone.color,
            'font-size': '10.5',
            'font-weight': '700',
            'text-anchor': 'middle',
            'font-family': 'Consolas, monospace'
          }, `${zone.vlan} • ${zone.subnet}`));

          // Endpoint mini-boxes inside zone
          zone.hosts.forEach((h, idx) => {
            const hy = pos.cy + 2 + idx * 24;
            g.appendChild(el('rect', {
              x: pos.cx - pos.w / 2 + 12,
              y: hy,
              width: pos.w - 24,
              height: 20,
              rx: 5,
              fill: '#081226',
              stroke: 'rgba(148,163,184,0.2)',
              'stroke-width': '1'
            }));
            g.appendChild(el('text', {
              x: pos.cx - pos.w / 2 + 19,
              y: hy + 13.5,
              fill: '#cbd5e1',
              'font-size': '9.5',
              'font-family': 'Consolas, monospace'
            }, h.name));
            g.appendChild(el('circle', {
              cx: pos.cx + pos.w / 2 - 21,
              cy: hy + 10,
              r: 3,
              fill: '#10b981'
            }));
          });
        }

        const handleSelect = () => {
          selectedZoneId = zone.id;
          renderDiagram();
          renderInspector(zone.id);
        };
        g.addEventListener('click', handleSelect);
        g.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelect();
          }
        });
        zonesLayer.appendChild(g);
      });

      // Active Traced Path Overlay
      if (activeTrace && LAYOUT[activeTrace.src] && LAYOUT[activeTrace.dst]) {
        const s = LAYOUT[activeTrace.src];
        const d = LAYOUT[activeTrace.dst];
        const allow = viewMode === 'flat' ? true : activeTrace.action === 'ALLOW';
        const color = allow ? '#22d3ee' : '#f43f5e';

        // Leg 1: Source -> Firewall
        pathLayer.appendChild(el('path', {
          d: `M ${s.cx} ${s.id === 'Internet' ? s.cy + s.h / 2 : s.cy - s.h / 2} L ${fw.cx} ${fw.cy}`,
          fill: 'none',
          stroke: color,
          'stroke-width': '4',
          class: 'topo-link-animated',
          filter: 'url(#glow-cyan)'
        }));

        if (allow) {
          // Leg 2: Firewall -> Destination
          pathLayer.appendChild(el('path', {
            d: `M ${fw.cx} ${fw.cy} L ${d.cx} ${d.id === 'Internet' ? d.cy + d.h / 2 : d.cy - d.h / 2}`,
            fill: 'none',
            stroke: '#10b981',
            'stroke-width': '4',
            class: 'topo-link-animated'
          }));
        } else {
          // Red block badge at Firewall center
          pathLayer.appendChild(el('circle', {
            cx: fw.cx, cy: fw.cy - 38, r: 13, fill: '#f43f5e', stroke: '#fff', 'stroke-width': '2'
          }));
          pathLayer.appendChild(el('text', {
            x: fw.cx, y: fw.cy - 34, fill: '#fff', 'font-size': '13', 'font-weight': '800', 'text-anchor': 'middle'
          }, '✕'));
        }
      }

      // Status Badge
      const badge = document.getElementById('topo-status-badge');
      if (viewMode === 'flat') {
        badge.className = 'badge badge-warn';
        badge.textContent = 'Flat Network • Unprotected';
      } else {
        badge.className = 'badge badge-allow';
        badge.textContent = 'ACLs Enforced';
      }
    }

    function renderInspector(zoneId) {
      const zone = store.getZoneById(zoneId) || store.getDepartments()[0];
      document.getElementById('insp-title').textContent = zone.fullName;
      document.getElementById('insp-subtitle').textContent = zone.description;

      const sensClass =
        zone.sensitivity === 'Untrusted' ? 'badge-warn' :
        zone.sensitivity === 'Critical' ? 'badge-info' :
        zone.sensitivity === 'External' ? 'badge-muted' : 'badge-allow';
      document.getElementById('insp-badge').innerHTML = `<span class="badge ${sensClass}">${ui.escapeHtml(zone.sensitivity)}</span>`;

      document.getElementById('insp-meta').innerHTML = `
        <dt>Zone Name</dt><dd>${ui.deptBadge(zone.id)}</dd>
        <dt>VLAN ID</dt><dd class="mono">${ui.escapeHtml(zone.vlan)}</dd>
        <dt>Subnet</dt><dd class="mono text-cyan">${ui.escapeHtml(zone.subnet)}</dd>
        <dt>Gateway</dt><dd class="mono">${ui.escapeHtml(zone.gateway)}</dd>
      `;

      document.getElementById('insp-hosts').innerHTML = zone.hosts.map((h) => `
        <div class="trace-step" style="padding:8px 10px;">
          <div>
            <div class="font-bold text-sm">${ui.escapeHtml(h.name)}</div>
            <div class="text-xs text-muted">${ui.escapeHtml(h.role)}</div>
          </div>
          <span class="mono text-xs text-cyan">${ui.escapeHtml(h.ip)}</span>
        </div>`).join('');

      const rules = store.getRules().filter(
        (r) => r.enabled && (r.source === zone.id || r.destination === zone.id || r.source === 'ANY' || r.destination === 'ANY')
      );
      document.getElementById('insp-rule-count').textContent = `${rules.length} active`;
      document.getElementById('insp-rules').innerHTML = rules.length === 0
        ? '<div class="text-xs text-muted">No rules apply directly.</div>'
        : rules.map((r) => `
            <div class="trace-step" style="padding:8px 10px;">
              <div style="min-width:0;">
                <div class="text-xs font-bold truncate">${ui.escapeHtml(r.id)}: ${ui.escapeHtml(r.name)}</div>
                <div class="text-xs text-muted mono">${ui.escapeHtml(r.source)} → ${ui.escapeHtml(r.destination)} (${ui.escapeHtml(r.protocol)})</div>
              </div>
              ${ui.actionBadge(r.action)}
            </div>`).join('');

      document.getElementById('insp-test-src').href = `traffic.html?src=${encodeURIComponent(zone.id)}`;
      document.getElementById('insp-test-dst').href = `traffic.html?dst=${encodeURIComponent(zone.id)}`;
    }

    /* Populate Path Checker dropdowns */
    const allZones = store.getAllZones();
    const srcSel = document.getElementById('path-src');
    const dstSel = document.getElementById('path-dst');
    const protoSel = document.getElementById('path-proto');
    const zoneOpts = allZones.map((z) => `<option value="${z.id}">${z.name} (${z.vlan})</option>`).join('');
    srcSel.innerHTML = zoneOpts;
    dstSel.innerHTML = zoneOpts;
    srcSel.value = 'Student';
    dstSel.value = 'Admin';
    protoSel.innerHTML = store.getProtocols().filter((p) => p.id !== 'ANY').map((p) => `<option value="${p.id}">${p.label}</option>`).join('');
    protoSel.value = 'SSH';

    function runPathTrace() {
      const src = srcSel.value;
      const dst = dstSel.value;
      const protoObj = store.getProtocols().find((p) => p.id === protoSel.value);
      const result = store.evaluateTraffic({ source: src, destination: dst, protocol: protoSel.value, port: protoObj ? protoObj.defaultPort : 'ANY' });
      activeTrace = { src, dst, protocol: protoSel.value, action: result.action };
      renderDiagram();

      const box = document.getElementById('path-result-box');
      if (viewMode === 'flat') {
        box.innerHTML = `
          <div class="result-banner deny">
            <div>
              <strong>Flat Network Warning: ${ui.escapeHtml(src)} → ${ui.escapeHtml(dst)} (${ui.escapeHtml(protoSel.value)}) is OPEN!</strong>
              <div class="text-xs text-muted mt-2">Without VLAN ACL segmentation, this traffic bypasses inspection and reaches the target directly.</div>
            </div>
            <span class="badge badge-warn">Unrestricted</span>
          </div>`;
      } else {
        const allow = result.action === 'ALLOW';
        box.innerHTML = `
          <div class="result-banner ${allow ? 'allow' : 'deny'}">
            <div>
              <strong>${allow ? 'PERMITTED' : 'BLOCKED'}: ${ui.escapeHtml(src)} → ${ui.escapeHtml(dst)} (${ui.escapeHtml(protoSel.value)})</strong>
              <div class="text-xs text-muted mt-2">Matched <span class="mono text-cyan">${ui.escapeHtml(result.matchedRule.id)}</span> – ${ui.escapeHtml(result.matchedRule.name)}</div>
            </div>
            <a href="traffic.html?src=${encodeURIComponent(src)}&dst=${encodeURIComponent(dst)}&proto=${encodeURIComponent(protoSel.value)}&run=1" class="btn btn-secondary btn-sm">Full Trace →</a>
          </div>`;
      }
    }

    document.getElementById('btn-trace-path').addEventListener('click', runPathTrace);

    /* Mode Toggle */
    document.querySelectorAll('#topo-mode-toggle button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#topo-mode-toggle button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        viewMode = btn.dataset.mode;
        renderDiagram();
        if (activeTrace) runPathTrace();
      });
    });

    /* Filter Toggle */
    document.querySelectorAll('#topo-filter-toggle button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#topo-filter-toggle button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        linkFilter = btn.dataset.filter;
        renderDiagram();
      });
    });

    /* Initial Render */
    renderDiagram();
    renderInspector(selectedZoneId);
  });
})();
