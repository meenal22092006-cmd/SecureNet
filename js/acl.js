/* ==========================================================================
   SecureNet – ACL Management Page Logic
   Full CRUD, priority reordering, toggle enable/disable, search & filter,
   quick rule templates, Implicit Deny footer, and JSON export.
   ========================================================================== */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const store = window.SecureNetStore;
    const ui = window.SecureNetUI;

    const tbody = document.getElementById('acl-table-body');
    const searchInput = document.getElementById('acl-search');
    const filterAction = document.getElementById('acl-filter-action');
    const filterDept = document.getElementById('acl-filter-dept');
    const filterProto = document.getElementById('acl-filter-proto');

    // Modal Elements
    const modal = document.getElementById('rule-modal');
    const modalTitle = document.getElementById('rule-modal-title');
    const form = document.getElementById('rule-form');
    const fieldId = document.getElementById('rule-id');
    const fieldName = document.getElementById('rule-name');
    const fieldPriority = document.getElementById('rule-priority');
    const fieldAction = document.getElementById('rule-action');
    const fieldSource = document.getElementById('rule-source');
    const fieldDest = document.getElementById('rule-dest');
    const fieldProto = document.getElementById('rule-protocol');
    const fieldPort = document.getElementById('rule-port');
    const fieldDesc = document.getElementById('rule-desc');
    const fieldEnabled = document.getElementById('rule-enabled');

    /* Populate Select Options */
    const zoneOptions = ['ANY', ...store.getAllZones().map((z) => z.id)]
      .map((z) => `<option value="${z}">${z === 'ANY' ? 'ANY (All Zones)' : z}</option>`)
      .join('');
    fieldSource.innerHTML = zoneOptions;
    fieldDest.innerHTML = zoneOptions;

    const protocols = store.getProtocols();
    fieldProto.innerHTML = protocols.map((p) => `<option value="${p.id}">${p.label}</option>`).join('');
    filterProto.innerHTML = '<option value="ALL">All Protocols</option>' +
      protocols.map((p) => `<option value="${p.id}">${p.id}</option>`).join('');

    // Auto-fill default port when protocol changes
    fieldProto.addEventListener('change', () => {
      const match = protocols.find((p) => p.id === fieldProto.value);
      if (match) fieldPort.value = match.defaultPort;
    });

    /* ---------- Render Stats & Table ---------- */
    function renderStats(rules) {
      const enabled = rules.filter((r) => r.enabled);
      document.getElementById('acl-stat-total').textContent = rules.length;
      document.getElementById('acl-stat-enabled').textContent = `${enabled.length} active`;
      document.getElementById('acl-stat-allow').textContent = enabled.filter((r) => r.action === 'ALLOW').length;
      document.getElementById('acl-stat-deny').textContent = enabled.filter((r) => r.action === 'DENY').length;
      document.getElementById('acl-stat-disabled').textContent = rules.length - enabled.length;
      ui.refreshNavBadge();
    }

    function renderTable() {
      const allRules = store.getRules();
      renderStats(allRules);

      const q = searchInput.value.trim().toLowerCase();
      const act = filterAction.value;
      const dept = filterDept.value;
      const proto = filterProto.value;

      const filtered = allRules.filter((r) => {
        if (act !== 'ALL' && r.action !== act) return false;
        if (dept !== 'ALL' && r.source !== dept && r.destination !== dept) return false;
        if (proto !== 'ALL' && r.protocol !== proto) return false;
        if (q) {
          const hay = `${r.id} ${r.name} ${r.description} ${r.source} ${r.destination} ${r.protocol}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const rowsHtml = filtered.map((r) => {
        const globalIdx = allRules.findIndex((item) => item.id === r.id);
        const isFirst = globalIdx === 0;
        const isLast = globalIdx === allRules.length - 1;
        return `
          <tr class="${r.enabled ? '' : 'row-disabled'}">
            <td>
              <div class="flex items-center gap-2">
                <span class="mono font-bold text-cyan" style="min-width:28px;">${r.priority}</span>
                <div class="flex" style="gap:3px;">
                  <button type="button" class="btn-icon" style="width:24px;height:24px;" title="Move Up (Higher Priority)" data-move="up" data-id="${r.id}" ${isFirst ? 'disabled' : ''}>${ui.ICONS.arrowUp}</button>
                  <button type="button" class="btn-icon" style="width:24px;height:24px;" title="Move Down (Lower Priority)" data-move="down" data-id="${r.id}" ${isLast ? 'disabled' : ''}>${ui.ICONS.arrowDown}</button>
                </div>
              </div>
            </td>
            <td>
              <div class="font-bold">${ui.escapeHtml(r.name)}</div>
              <div class="text-xs text-muted"><span class="mono text-cyan">${ui.escapeHtml(r.id)}</span>${r.description ? ' • ' + ui.escapeHtml(r.description) : ''}</div>
            </td>
            <td>${ui.deptBadge(r.source)}</td>
            <td>${ui.deptBadge(r.destination)}</td>
            <td class="mono text-xs">${ui.escapeHtml(r.protocol)} <span class="text-dim">/ ${ui.escapeHtml(r.port)}</span></td>
            <td>${ui.actionBadge(r.action)}</td>
            <td class="mono">${Number(r.hits) || 0}</td>
            <td>
              <label class="switch" title="Enable / Disable rule">
                <input type="checkbox" data-toggle-id="${r.id}" ${r.enabled ? 'checked' : ''} />
                <span class="switch-track"></span>
              </label>
            </td>
            <td style="text-align:right;white-space:nowrap;">
              <button type="button" class="btn-icon" title="Edit rule" data-edit-id="${r.id}">${ui.ICONS.edit}</button>
              <button type="button" class="btn-icon danger" title="Delete rule" data-delete-id="${r.id}">${ui.ICONS.trash}</button>
            </td>
          </tr>`;
      }).join('');

      // Append locked Implicit Deny-All footer row
      const implicitRow = `
        <tr class="row-implicit">
          <td><span class="mono text-deny font-bold">999</span></td>
          <td>
            <div class="font-bold">Implicit Deny All (Zero Trust Default)</div>
            <div class="text-xs text-muted"><span class="mono">IMP-DENY</span> • Locked rule: blocks all unmatched packets.</div>
          </td>
          <td>${ui.deptBadge('ANY')}</td>
          <td>${ui.deptBadge('ANY')}</td>
          <td class="mono text-xs">ANY / ANY</td>
          <td>${ui.actionBadge('DENY')}</td>
          <td class="mono text-muted">Auto</td>
          <td><span class="badge badge-muted">Locked</span></td>
          <td style="text-align:right;" class="text-xs text-dim">System</td>
        </tr>`;

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty-state">No ACL rules match your current filters.</td></tr>' + implicitRow;
      } else {
        tbody.innerHTML = rowsHtml + implicitRow;
      }
    }

    /* ---------- Table Delegated Actions ---------- */
    tbody.addEventListener('click', (e) => {
      const moveBtn = e.target.closest('[data-move]');
      if (moveBtn) {
        const id = moveBtn.dataset.id;
        const dir = moveBtn.dataset.move;
        const rules = store.getRules();
        const idx = rules.findIndex((r) => r.id === id);
        const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
        if (idx >= 0 && swapIdx >= 0 && swapIdx < rules.length) {
          const tempPriority = rules[idx].priority;
          rules[idx].priority = rules[swapIdx].priority;
          rules[swapIdx].priority = tempPriority;
          if (rules[idx].priority === rules[swapIdx].priority) {
            rules[idx].priority = dir === 'up' ? Math.max(1, tempPriority - 1) : tempPriority + 1;
          }
          store.saveRules(rules);
          renderTable();
          ui.showToast(`Rule ${id} priority updated.`, 'info');
        }
        return;
      }

      const editBtn = e.target.closest('[data-edit-id]');
      if (editBtn) {
        const rule = store.getRules().find((r) => r.id === editBtn.dataset.editId);
        if (rule) openModal('edit', rule);
        return;
      }

      const delBtn = e.target.closest('[data-delete-id]');
      if (delBtn) {
        const id = delBtn.dataset.deleteId;
        const rule = store.getRules().find((r) => r.id === id);
        if (rule && confirm(`Delete ACL rule "${rule.name}" (${rule.id})?`)) {
          store.deleteRule(id);
          renderTable();
          ui.showToast(`Deleted rule ${id}.`, 'warning');
        }
      }
    });

    tbody.addEventListener('change', (e) => {
      const toggle = e.target.closest('[data-toggle-id]');
      if (toggle) {
        const id = toggle.dataset.toggleId;
        store.updateRule(id, { enabled: toggle.checked });
        renderTable();
        ui.showToast(`Rule ${id} ${toggle.checked ? 'enabled' : 'disabled'}.`, toggle.checked ? 'success' : 'warning');
      }
    });

    /* ---------- Filters ---------- */
    [searchInput, filterAction, filterDept, filterProto].forEach((el) => {
      el.addEventListener('input', renderTable);
      el.addEventListener('change', renderTable);
    });

    document.getElementById('btn-clear-filters').addEventListener('click', () => {
      searchInput.value = '';
      filterAction.value = 'ALL';
      filterDept.value = 'ALL';
      filterProto.value = 'ALL';
      renderTable();
    });

    /* ---------- Modal Helpers ---------- */
    function clearErrors() {
      document.querySelectorAll('.form-error').forEach((el) => el.classList.remove('visible'));
    }

    function openModal(mode, preset = {}) {
      clearErrors();
      if (mode === 'edit') {
        modalTitle.textContent = `Edit ACL Rule (${preset.id})`;
        fieldId.value = preset.id;
        fieldName.value = preset.name || '';
        fieldPriority.value = preset.priority || 10;
        fieldAction.value = preset.action || 'DENY';
        fieldSource.value = preset.source || 'Student';
        fieldDest.value = preset.destination || 'Admin';
        fieldProto.value = preset.protocol || 'ANY';
        fieldPort.value = preset.port || 'ANY';
        fieldDesc.value = preset.description || '';
        fieldEnabled.checked = preset.enabled !== false;
      } else {
        modalTitle.textContent = 'Add New ACL Rule';
        fieldId.value = '';
        fieldName.value = preset.name || '';
        fieldPriority.value = preset.priority || 15;
        fieldAction.value = preset.action || 'DENY';
        fieldSource.value = preset.source || 'Student';
        fieldDest.value = preset.destination || 'Admin';
        fieldProto.value = preset.protocol || 'SSH';
        fieldPort.value = preset.port || '22';
        fieldDesc.value = preset.description || '';
        fieldEnabled.checked = true;
      }
      modal.classList.add('open');
      setTimeout(() => fieldName.focus(), 80);
    }

    function closeModal() {
      modal.classList.remove('open');
    }

    document.getElementById('btn-new-rule').addEventListener('click', () => openModal('new'));
    document.getElementById('modal-close-btn').addEventListener('click', closeModal);
    document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
    });

    /* ---------- Form Validation & Save ---------- */
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearErrors();
      let valid = true;

      const name = fieldName.value.trim();
      const priority = Number(fieldPriority.value);
      const portRaw = fieldPort.value.trim().toUpperCase() || 'ANY';

      if (!name) {
        document.getElementById('err-rule-name').classList.add('visible');
        valid = false;
      }
      if (!Number.isInteger(priority) || priority < 1 || priority > 998) {
        document.getElementById('err-rule-priority').classList.add('visible');
        valid = false;
      }
      if (portRaw !== 'ANY' && !(/^\d+$/.test(portRaw) && Number(portRaw) >= 0 && Number(portRaw) <= 65535)) {
        document.getElementById('err-rule-port').classList.add('visible');
        valid = false;
      }

      if (!valid) return;

      const data = {
        name,
        priority,
        action: fieldAction.value,
        source: fieldSource.value,
        destination: fieldDest.value,
        protocol: fieldProto.value,
        port: portRaw,
        description: fieldDesc.value.trim(),
        enabled: fieldEnabled.checked
      };

      if (fieldId.value) {
        store.updateRule(fieldId.value, data);
        ui.showToast(`Updated rule ${fieldId.value}.`, 'success');
      } else {
        const created = store.addRule(data);
        ui.showToast(`Created new rule ${created.id}.`, 'success');
      }

      closeModal();
      renderTable();
    });

    /* ---------- Quick Templates ---------- */
    const TEMPLATES = {
      'block-student-it': {
        name: 'Block Student to IT SSH',
        priority: 12,
        action: 'DENY',
        source: 'Student',
        destination: 'IT',
        protocol: 'SSH',
        port: '22',
        description: 'Protect IT jump hosts from unauthorized student SSH login attempts.'
      },
      'allow-admin-it': {
        name: 'Allow Admin to IT Dashboard HTTPS',
        priority: 55,
        action: 'ALLOW',
        source: 'Admin',
        destination: 'IT',
        protocol: 'HTTPS',
        port: '443',
        description: 'Allow executive leadership read-only access to the IT status portal.'
      },
      'block-hr-student': {
        name: 'Block HR to Student Network',
        priority: 25,
        action: 'DENY',
        source: 'HR',
        destination: 'Student',
        protocol: 'ANY',
        port: 'ANY',
        description: 'Prevent sensitive HR endpoints from initiating connections into untrusted zones.'
      }
    };

    document.querySelectorAll('[data-template]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tpl = TEMPLATES[btn.dataset.template];
        if (tpl) openModal('new', tpl);
      });
    });

    /* ---------- Export Rules JSON ---------- */
    document.getElementById('btn-export-rules').addEventListener('click', () => {
      const rules = store.getRules();
      ui.downloadFile('securenet-acl-rules.json', JSON.stringify(rules, null, 2), 'application/json');
      ui.showToast(`Exported ${rules.length} ACL rules as JSON.`, 'success');
    });

    /* ---------- Support Query Param Prefill (from Dashboard / Traffic) ---------- */
    if (ui.getQueryParam('action') === 'new') {
      const prefill = {
        source: ui.getQueryParam('src') || 'Student',
        destination: ui.getQueryParam('dst') || 'Admin',
        protocol: ui.getQueryParam('proto') || 'SSH',
        action: ui.getQueryParam('verdict') || 'DENY'
      };
      const pObj = protocols.find((p) => p.id === prefill.protocol);
      prefill.port = ui.getQueryParam('port') || (pObj ? pObj.defaultPort : 'ANY');
      prefill.name = ui.getQueryParam('name') || `${prefill.action === 'ALLOW' ? 'Allow' : 'Block'} ${prefill.source} to ${prefill.destination} ${prefill.protocol}`;
      openModal('new', prefill);
    }

    renderTable();
  });
})();
