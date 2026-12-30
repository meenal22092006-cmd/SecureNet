/* ==========================================================================
   SecureNet – Lightweight Canvas Chart Library (Zero Dependencies)
   Crisp HiDPI charts with automatic hover tooltips and responsive redraw.
   ========================================================================== */

(function (global) {
  'use strict';

  let tooltipEl = null;
  const chartRegistry = new Map();

  function getTooltip() {
    if (!tooltipEl) {
      tooltipEl = document.createElement('div');
      tooltipEl.className = 'chart-tooltip';
      document.body.appendChild(tooltipEl);
    }
    return tooltipEl;
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.classList.remove('visible');
  }

  function showTooltip(clientX, clientY, html) {
    const el = getTooltip();
    el.innerHTML = html;
    el.classList.add('visible');
    const pad = 14;
    let left = clientX + pad;
    let top = clientY - el.offsetHeight - 8;
    if (left + el.offsetWidth > window.innerWidth - 10) {
      left = clientX - el.offsetWidth - pad;
    }
    if (top < 10) top = clientY + pad;
    el.style.left = left + 'px';
    el.style.top = top + 'px';
  }

  function prepareCanvas(canvasId, heightPx) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    const parent = canvas.parentElement;
    const width = Math.max(240, parent ? parent.clientWidth : 400);
    const height = heightPx || 240;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { canvas, ctx, width, height };
  }

  /* ---------- Donut Chart ---------- */
  function drawDonutChart(canvasId, segments, options = {}) {
    chartRegistry.set(canvasId, () => drawDonutChart(canvasId, segments, options));
    const prep = prepareCanvas(canvasId, options.height || 220);
    if (!prep) return;
    const { canvas, ctx, width, height } = prep;

    const total = segments.reduce((s, seg) => s + Math.max(0, seg.value), 0);
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.39;
    const thickness = Math.max(18, radius * 0.34);

    if (total === 0) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    const slices = [];
    let angle = -Math.PI / 2;
    segments.forEach((seg) => {
      const value = Math.max(0, seg.value);
      const sliceAngle = total > 0 ? (value / total) * Math.PI * 2 : 0;
      if (sliceAngle > 0.005) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius, angle, angle + sliceAngle);
        ctx.strokeStyle = seg.color;
        ctx.lineWidth = thickness;
        ctx.lineCap = 'butt';
        ctx.stroke();

        // Thin gap between slices
        ctx.beginPath();
        ctx.arc(cx, cy, radius, angle, angle + 0.015);
        ctx.strokeStyle = '#0d1a34';
        ctx.lineWidth = thickness + 2;
        ctx.stroke();

        slices.push({
          start: angle,
          end: angle + sliceAngle,
          label: seg.label,
          value,
          pct: Math.round((value / total) * 100),
          color: seg.color
        });
      }
      angle += sliceAngle;
    });

    // Center text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '800 24px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(options.centerValue !== undefined ? String(options.centerValue) : String(total), cx, cy - 8);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 11px "Inter", "Segoe UI", sans-serif';
    ctx.fillText(options.centerLabel || 'Total', cx, cy + 16);

    // Interactive hover tooltip
    canvas.onmousemove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left - cx;
      const my = e.clientY - rect.top - cy;
      const dist = Math.hypot(mx, my);
      if (dist < radius - thickness / 2 || dist > radius + thickness / 2) {
        hideTooltip();
        return;
      }
      let a = Math.atan2(my, mx);
      if (a < -Math.PI / 2) a += Math.PI * 2;
      const hit = slices.find((s) => a >= s.start && a <= s.end);
      if (hit) {
        showTooltip(
          e.clientX,
          e.clientY,
          `<div style="display:flex;align-items:center;gap:6px;"><span style="width:9px;height:9px;border-radius:2px;background:${hit.color};display:inline-block;"></span><strong>${hit.label}</strong></div><div style="color:#cbd5e1;margin-top:2px;">${hit.value} (${hit.pct}%)</div>`
        );
      } else {
        hideTooltip();
      }
    };
    canvas.onmouseleave = hideTooltip;
  }

  /* ---------- Area / Line Chart ---------- */
  function drawAreaLineChart(canvasId, labels, datasets, options = {}) {
    chartRegistry.set(canvasId, () => drawAreaLineChart(canvasId, labels, datasets, options));
    const prep = prepareCanvas(canvasId, options.height || 245);
    if (!prep) return;
    const { canvas, ctx, width, height } = prep;

    const pad = { top: 20, right: 18, bottom: 32, left: 42 };
    const cw = width - pad.left - pad.right;
    const ch = height - pad.top - pad.bottom;

    const allValues = datasets.flatMap((d) => d.data);
    const maxVal = Math.max(10, Math.ceil((Math.max(...allValues, 1) * 1.15) / 10) * 10);

    // Grid lines
    const steps = 4;
    ctx.font = '500 11px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= steps; i++) {
      const y = pad.top + (ch / steps) * i;
      const val = Math.round(maxVal - (maxVal / steps) * i);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + cw, y);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.fillText(String(val), pad.left - 8, y);
    }

    const xStep = labels.length > 1 ? cw / (labels.length - 1) : cw / 2;

    // Draw datasets
    datasets.forEach((ds) => {
      const pts = ds.data.map((val, i) => ({
        x: pad.left + xStep * i,
        y: pad.top + ch - (val / maxVal) * ch,
        val
      }));

      // Soft area fill
      const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ch);
      grad.addColorStop(0, ds.fill || 'rgba(34, 211, 238, 0.22)');
      grad.addColorStop(1, 'rgba(6, 13, 31, 0)');
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pad.top + ch);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, pad.top + ch);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Line stroke
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = ds.color;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Data points
      pts.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#0d1a34';
        ctx.fill();
        ctx.strokeStyle = ds.color;
        ctx.lineWidth = 2;
        ctx.stroke();
      });
    });

    // X-axis labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 11px "Inter", "Segoe UI", sans-serif';
    labels.forEach((lbl, i) => {
      ctx.fillText(lbl, pad.left + xStep * i, pad.top + ch + 10);
    });

    // Hover Tooltip
    canvas.onmousemove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      if (mx < pad.left - 12 || mx > pad.left + cw + 12) {
        hideTooltip();
        return;
      }
      const idx = Math.max(0, Math.min(labels.length - 1, Math.round((mx - pad.left) / xStep)));
      const rows = datasets
        .map(
          (ds) =>
            `<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:3px;">
               <span style="display:flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;border-radius:2px;background:${ds.color};display:inline-block;"></span>${ds.label}</span>
               <strong style="font-family:var(--font-mono);">${ds.data[idx]}</strong>
             </div>`
        )
        .join('');
      showTooltip(e.clientX, e.clientY, `<div style="font-weight:700;color:#22d3ee;margin-bottom:2px;">${labels[idx]}</div>${rows}`);
    };
    canvas.onmouseleave = hideTooltip;
  }

  /* ---------- Grouped / Single Vertical Bar Chart ---------- */
  function drawBarChart(canvasId, labels, datasets, options = {}) {
    chartRegistry.set(canvasId, () => drawBarChart(canvasId, labels, datasets, options));
    const prep = prepareCanvas(canvasId, options.height || 240);
    if (!prep) return;
    const { canvas, ctx, width, height } = prep;

    const pad = { top: 20, right: 16, bottom: 34, left: 38 };
    const cw = width - pad.left - pad.right;
    const ch = height - pad.top - pad.bottom;

    const maxVal = Math.max(4, Math.ceil((Math.max(...datasets.flatMap((d) => d.data), 1) * 1.15) / 2) * 2);

    // Horizontal grid lines
    const steps = 4;
    ctx.font = '500 11px "JetBrains Mono", Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= steps; i++) {
      const y = pad.top + (ch / steps) * i;
      const val = Math.round(maxVal - (maxVal / steps) * i);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + cw, y);
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.fillText(String(val), pad.left - 8, y);
    }

    const groupCount = labels.length;
    const dsCount = datasets.length;
    const slotW = cw / Math.max(1, groupCount);
    const barGap = 5;
    const barW = Math.min(34, Math.max(10, (slotW * 0.68 - barGap * (dsCount - 1)) / dsCount));
    const totalGroupW = barW * dsCount + barGap * (dsCount - 1);

    const hitBoxes = [];

    labels.forEach((lbl, gi) => {
      const gx = pad.left + gi * slotW + (slotW - totalGroupW) / 2;
      datasets.forEach((ds, di) => {
        const val = ds.data[gi] || 0;
        const bh = Math.max(val > 0 ? 3 : 0, (val / maxVal) * ch);
        const bx = gx + di * (barW + barGap);
        const by = pad.top + ch - bh;
        const radius = Math.min(5, barW / 2, bh / 2);

        ctx.fillStyle = ds.color;
        ctx.beginPath();
        ctx.moveTo(bx, by + bh);
        ctx.lineTo(bx, by + radius);
        ctx.quadraticCurveTo(bx, by, bx + radius, by);
        ctx.lineTo(bx + barW - radius, by);
        ctx.quadraticCurveTo(bx + barW, by, bx + barW, by + radius);
        ctx.lineTo(bx + barW, by + bh);
        ctx.closePath();
        ctx.fill();

        hitBoxes.push({ x: bx, y: by, w: barW, h: Math.max(bh, 10), label: lbl, series: ds.label, value: val, color: ds.color });
      });

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11px "Inter", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(lbl, pad.left + gi * slotW + slotW / 2, pad.top + ch + 10);
    });

    canvas.onmousemove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hit = hitBoxes.find((b) => mx >= b.x - 2 && mx <= b.x + b.w + 2 && my >= pad.top && my <= pad.top + ch);
      if (hit) {
        showTooltip(
          e.clientX,
          e.clientY,
          `<div><strong>${hit.label}</strong></div><div style="display:flex;align-items:center;gap:6px;margin-top:3px;"><span style="width:8px;height:8px;border-radius:2px;background:${hit.color};display:inline-block;"></span>${hit.series}: <strong style="font-family:var(--font-mono);">${hit.value}</strong></div>`
        );
      } else {
        hideTooltip();
      }
    };
    canvas.onmouseleave = hideTooltip;
  }

  /* ---------- Horizontal Bar Chart ---------- */
  function drawHorizontalBarChart(canvasId, items, options = {}) {
    chartRegistry.set(canvasId, () => drawHorizontalBarChart(canvasId, items, options));
    const prep = prepareCanvas(canvasId, options.height || 240);
    if (!prep) return;
    const { canvas, ctx, width, height } = prep;

    const pad = { top: 10, right: 44, bottom: 10, left: 66 };
    const cw = width - pad.left - pad.right;
    const ch = height - pad.top - pad.bottom;
    const maxVal = Math.max(1, ...items.map((i) => i.value));
    const rowH = ch / Math.max(1, items.length);
    const barH = Math.min(20, rowH * 0.54);
    const hitBoxes = [];

    items.forEach((item, i) => {
      const y = pad.top + i * rowH + (rowH - barH) / 2;
      const bw = Math.max(item.value > 0 ? 4 : 0, (item.value / maxVal) * cw);

      // Label
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 12px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.label, pad.left - 12, y + barH / 2);

      // Track
      ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.beginPath();
      ctx.roundRect(pad.left, y, cw, barH, 5);
      ctx.fill();

      // Value bar
      ctx.fillStyle = item.color || '#38bdf8';
      if (bw > 0) {
        ctx.beginPath();
        ctx.roundRect(pad.left, y, bw, barH, 5);
        ctx.fill();
      }

      // Count text
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11.5px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(String(item.value), pad.left + cw + 8, y + barH / 2);

      hitBoxes.push({ y, h: barH, item });
    });

    canvas.onmousemove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const my = e.clientY - rect.top;
      const hit = hitBoxes.find((b) => my >= b.y - 4 && my <= b.y + b.h + 4);
      if (hit) {
        showTooltip(
          e.clientX,
          e.clientY,
          `<strong>${hit.item.label}</strong>: <span style="font-family:var(--font-mono);color:#22d3ee;">${hit.item.value}</span> ${options.unit || 'hits'}`
        );
      } else {
        hideTooltip();
      }
    };
    canvas.onmouseleave = hideTooltip;
  }

  /* Redraw all charts gracefully on window resize */
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      chartRegistry.forEach((redraw, id) => {
        if (document.getElementById(id)) redraw();
      });
    }, 150);
  });

  global.SecureNetCharts = {
    drawDonutChart,
    drawAreaLineChart,
    drawBarChart,
    drawHorizontalBarChart
  };
})(window);
