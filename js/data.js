/* ==========================================================================
   SecureNet – Data Store & ACL Evaluation Engine
   Stores departments, ACL rules, and traffic logs in browser localStorage
   so every page stays synchronized in real time.
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    rules: 'securenet_acl_rules_v1',
    logs: 'securenet_traffic_logs_v1',
    trend: 'securenet_traffic_trend_v1'
  };

  /* ---------- Network Departments (VLAN Segments) ---------- */
  const DEPARTMENTS = [
    {
      id: 'Admin',
      name: 'Admin',
      fullName: 'Administration & Finance',
      vlan: 'VLAN 10',
      subnet: '10.10.10.0/24',
      gateway: '10.10.10.1',
      sensitivity: 'Critical',
      color: '#3b82f6',
      cssClass: 'dept-admin',
      hosts: [
        { name: 'Admin-PC-01', ip: '10.10.10.12', role: 'Executive Workstation' },
        { name: 'Finance-SRV', ip: '10.10.10.50', role: 'Financial ERP Server' }
      ],
      description: 'Houses executive leadership systems, budgets, and sensitive financial ERP resources. Strictly isolated from untrusted zones.'
    },
    {
      id: 'HR',
      name: 'HR',
      fullName: 'Human Resources',
      vlan: 'VLAN 20',
      subnet: '10.10.20.0/24',
      gateway: '10.10.20.1',
      sensitivity: 'Restricted',
      color: '#22d3ee',
      cssClass: 'dept-hr',
      hosts: [
        { name: 'HR-WS-04', ip: '10.10.20.15', role: 'HR Staff Workstation' },
        { name: 'Payroll-DB', ip: '10.10.20.60', role: 'Employee & Payroll DB' }
      ],
      description: 'Stores personally identifiable information (PII), hiring records, and payroll databases protected by strict ACL rules.'
    },
    {
      id: 'IT',
      name: 'IT',
      fullName: 'IT Operations & Infra',
      vlan: 'VLAN 30',
      subnet: '10.10.30.0/24',
      gateway: '10.10.30.1',
      sensitivity: 'Privileged',
      color: '#818cf8',
      cssClass: 'dept-it',
      hosts: [
        { name: 'IT-Console-01', ip: '10.10.30.10', role: 'SysAdmin Jump Host' },
        { name: 'Core-DNS-SRV', ip: '10.10.30.53', role: 'DNS & Monitoring Server' }
      ],
      description: 'Manages network infrastructure, patching, DNS, and security monitoring with controlled administrative access to servers.'
    },
    {
      id: 'Student',
      name: 'Student',
      fullName: 'Student Labs & Wi-Fi',
      vlan: 'VLAN 40',
      subnet: '10.10.40.0/24',
      gateway: '10.10.40.1',
      sensitivity: 'Untrusted',
      color: '#f59e0b',
      cssClass: 'dept-student',
      hosts: [
        { name: 'Lab-PC-104', ip: '10.10.40.25', role: 'Computer Lab Desktop' },
        { name: 'Student-WiFi', ip: '10.10.40.180', role: 'Campus BYOD Network' }
      ],
      description: 'High-volume campus lab and BYOD zone treated as untrusted. Allowed only DNS and web egress; blocked from internal corporate VLANs.'
    }
  ];

  const EXTRA_ZONES = [
    {
      id: 'Internet',
      name: 'Internet',
      fullName: 'External WAN',
      vlan: 'WAN',
      subnet: '0.0.0.0/0',
      gateway: '203.0.113.1',
      sensitivity: 'External',
      color: '#64748b',
      cssClass: 'dept-internet',
      hosts: [{ name: 'External-Web', ip: '93.184.216.34', role: 'Public Web / Cloud' }],
      description: 'External public network reachable only through approved NAT and outbound firewall policies.'
    }
  ];

  const PROTOCOLS = [
    { id: 'ANY', label: 'ANY (All)', defaultPort: 'ANY' },
    { id: 'HTTPS', label: 'HTTPS (443)', defaultPort: '443' },
    { id: 'HTTP', label: 'HTTP (80)', defaultPort: '80' },
    { id: 'SSH', label: 'SSH (22)', defaultPort: '22' },
    { id: 'RDP', label: 'RDP (3389)', defaultPort: '3389' },
    { id: 'SQL', label: 'SQL (5432)', defaultPort: '5432' },
    { id: 'SMB', label: 'SMB (445)', defaultPort: '445' },
    { id: 'DNS', label: 'DNS (53)', defaultPort: '53' },
    { id: 'ICMP', label: 'ICMP (Ping)', defaultPort: '0' }
  ];

  /* ---------- Default Realistic ACL Rules (Priority Order) ---------- */
  const DEFAULT_RULES = [
    {
      id: 'ACL-101',
      priority: 10,
      name: 'Block Student to Admin SSH',
      source: 'Student',
      destination: 'Admin',
      protocol: 'SSH',
      port: '22',
      action: 'DENY',
      enabled: true,
      hits: 42,
      description: 'Prevent untrusted student devices from attempting SSH brute-force logins on Admin systems.'
    },
    {
      id: 'ACL-102',
      priority: 20,
      name: 'Block Student to HR Zone',
      source: 'Student',
      destination: 'HR',
      protocol: 'ANY',
      port: 'ANY',
      action: 'DENY',
      enabled: true,
      hits: 67,
      description: 'Isolate confidential HR employee records and payroll databases from all student traffic.'
    },
    {
      id: 'ACL-103',
      priority: 30,
      name: 'Block Student to Admin Zone',
      source: 'Student',
      destination: 'Admin',
      protocol: 'ANY',
      port: 'ANY',
      action: 'DENY',
      enabled: true,
      hits: 51,
      description: 'Complete L3 isolation stopping any lateral movement from Student VLAN 40 to Admin VLAN 10.'
    },
    {
      id: 'ACL-104',
      priority: 40,
      name: 'Allow IT SSH Management',
      source: 'IT',
      destination: 'Admin',
      protocol: 'SSH',
      port: '22',
      action: 'ALLOW',
      enabled: true,
      hits: 29,
      description: 'Permit authorized IT jump hosts to administer Admin servers over encrypted SSH.'
    },
    {
      id: 'ACL-105',
      priority: 50,
      name: 'Allow IT Diagnostics to HR',
      source: 'IT',
      destination: 'HR',
      protocol: 'HTTPS',
      port: '443',
      action: 'ALLOW',
      enabled: true,
      hits: 18,
      description: 'Allow IT monitoring and patch management console to reach HR web endpoints via HTTPS.'
    },
    {
      id: 'ACL-106',
      priority: 60,
      name: 'Allow Admin to HR Reports',
      source: 'Admin',
      destination: 'HR',
      protocol: 'HTTPS',
      port: '443',
      action: 'ALLOW',
      enabled: true,
      hits: 34,
      description: 'Permit executive leadership to view approved HR analytics portal securely over TLS.'
    },
    {
      id: 'ACL-107',
      priority: 70,
      name: 'Deny Admin Direct HR Payroll SQL',
      source: 'Admin',
      destination: 'HR',
      protocol: 'SQL',
      port: '5432',
      action: 'DENY',
      enabled: true,
      hits: 9,
      description: 'Least privilege: block raw database queries directly from Admin workstations to Payroll-DB.'
    },
    {
      id: 'ACL-108',
      priority: 80,
      name: 'Allow All Internal DNS Queries',
      source: 'ANY',
      destination: 'IT',
      protocol: 'DNS',
      port: '53',
      action: 'ALLOW',
      enabled: true,
      hits: 148,
      description: 'Allow all campus VLANs to resolve internal and external hostnames through Core-DNS-SRV.'
    },
    {
      id: 'ACL-109',
      priority: 90,
      name: 'Allow Student HTTPS Internet',
      source: 'Student',
      destination: 'Internet',
      protocol: 'HTTPS',
      port: '443',
      action: 'ALLOW',
      enabled: true,
      hits: 215,
      description: 'Permit encrypted outbound web browsing for student labs and campus Wi-Fi.'
    },
    {
      id: 'ACL-110',
      priority: 100,
      name: 'Deny Student SMB File Sharing',
      source: 'Student',
      destination: 'IT',
      protocol: 'SMB',
      port: '445',
      action: 'DENY',
      enabled: true,
      hits: 23,
      description: 'Block SMB traffic from untrusted zone to reduce ransomware propagation risk.'
    },
    {
      id: 'ACL-111',
      priority: 110,
      name: 'Allow HR to IT Helpdesk',
      source: 'HR',
      destination: 'IT',
      protocol: 'HTTPS',
      port: '443',
      action: 'ALLOW',
      enabled: true,
      hits: 27,
      description: 'Allow HR staff to access the internal IT ticketing and support portal.'
    },
    {
      id: 'ACL-112',
      priority: 120,
      name: 'Allow IT Ping Health Check',
      source: 'IT',
      destination: 'ANY',
      protocol: 'ICMP',
      port: '0',
      action: 'ALLOW',
      enabled: true,
      hits: 38,
      description: 'Enable IT network engineers to run ICMP reachability checks across departments.'
    },
    {
      id: 'ACL-113',
      priority: 130,
      name: 'Allow HR Outbound HTTPS',
      source: 'HR',
      destination: 'Internet',
      protocol: 'HTTPS',
      port: '443',
      action: 'ALLOW',
      enabled: true,
      hits: 62,
      description: 'Permit HR workstations to reach vetted SaaS recruitment and benefits portals.'
    },
    {
      id: 'ACL-114',
      priority: 140,
      name: 'Legacy Admin RDP Temporary Rule',
      source: 'IT',
      destination: 'Admin',
      protocol: 'RDP',
      port: '3389',
      action: 'ALLOW',
      enabled: false,
      hits: 0,
      description: 'Disabled legacy RDP access rule kept for emergency maintenance review only.'
    }
  ];

  /* ---------- Default Simulated Traffic Logs ---------- */
  function minutesAgo(mins) {
    return new Date(Date.now() - mins * 60000).toISOString();
  }

  const DEFAULT_LOGS = [
    {
      id: 'LOG-1001',
      timestamp: minutesAgo(4),
      source: 'Student',
      sourceIp: '10.10.40.25',
      destination: 'Admin',
      destIp: '10.10.10.50',
      protocol: 'SSH',
      port: '22',
      action: 'DENY',
      ruleId: 'ACL-101',
      ruleName: 'Block Student to Admin SSH'
    },
    {
      id: 'LOG-1002',
      timestamp: minutesAgo(9),
      source: 'IT',
      sourceIp: '10.10.30.10',
      destination: 'Admin',
      destIp: '10.10.10.50',
      protocol: 'SSH',
      port: '22',
      action: 'ALLOW',
      ruleId: 'ACL-104',
      ruleName: 'Allow IT SSH Management'
    },
    {
      id: 'LOG-1003',
      timestamp: minutesAgo(14),
      source: 'Student',
      sourceIp: '10.10.40.180',
      destination: 'HR',
      destIp: '10.10.20.60',
      protocol: 'SQL',
      port: '5432',
      action: 'DENY',
      ruleId: 'ACL-102',
      ruleName: 'Block Student to HR Zone'
    },
    {
      id: 'LOG-1004',
      timestamp: minutesAgo(21),
      source: 'Admin',
      sourceIp: '10.10.10.12',
      destination: 'HR',
      destIp: '10.10.20.60',
      protocol: 'HTTPS',
      port: '443',
      action: 'ALLOW',
      ruleId: 'ACL-106',
      ruleName: 'Allow Admin to HR Reports'
    },
    {
      id: 'LOG-1005',
      timestamp: minutesAgo(29),
      source: 'Student',
      sourceIp: '10.10.40.25',
      destination: 'Internet',
      destIp: '93.184.216.34',
      protocol: 'HTTPS',
      port: '443',
      action: 'ALLOW',
      ruleId: 'ACL-109',
      ruleName: 'Allow Student HTTPS Internet'
    },
    {
      id: 'LOG-1006',
      timestamp: minutesAgo(36),
      source: 'HR',
      sourceIp: '10.10.20.15',
      destination: 'IT',
      destIp: '10.10.30.53',
      protocol: 'DNS',
      port: '53',
      action: 'ALLOW',
      ruleId: 'ACL-108',
      ruleName: 'Allow All Internal DNS Queries'
    },
    {
      id: 'LOG-1007',
      timestamp: minutesAgo(45),
      source: 'Admin',
      sourceIp: '10.10.10.12',
      destination: 'HR',
      destIp: '10.10.20.60',
      protocol: 'SQL',
      port: '5432',
      action: 'DENY',
      ruleId: 'ACL-107',
      ruleName: 'Deny Admin Direct HR Payroll SQL'
    },
    {
      id: 'LOG-1008',
      timestamp: minutesAgo(53),
      source: 'Student',
      sourceIp: '10.10.40.180',
      destination: 'IT',
      destIp: '10.10.30.53',
      protocol: 'SMB',
      port: '445',
      action: 'DENY',
      ruleId: 'ACL-110',
      ruleName: 'Deny Student SMB File Sharing'
    }
  ];

  /* 7-day baseline traffic trend for charts */
  const DEFAULT_TREND = [
    { label: 'Mon', allowed: 184, blocked: 64 },
    { label: 'Tue', allowed: 212, blocked: 78 },
    { label: 'Wed', allowed: 196, blocked: 92 },
    { label: 'Thu', allowed: 245, blocked: 105 },
    { label: 'Fri', allowed: 229, blocked: 88 },
    { label: 'Sat', allowed: 118, blocked: 49 },
    { label: 'Sun', allowed: 142, blocked: 61 }
  ];

  /* ---------- Safe Storage Helpers ---------- */
  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return structuredClone(fallback);
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : structuredClone(fallback);
    } catch (err) {
      return structuredClone(fallback);
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn('SecureNet storage write failed:', err);
    }
  }

  function sortRules(rules) {
    return [...rules].sort((a, b) => Number(a.priority) - Number(b.priority));
  }

  /* ---------- Public Store API ---------- */
  const SecureNetStore = {
    getDepartments() {
      return DEPARTMENTS;
    },

    getAllZones() {
      return [...DEPARTMENTS, ...EXTRA_ZONES];
    },

    getZoneById(id) {
      return this.getAllZones().find((z) => z.id === id) || null;
    },

    getProtocols() {
      return PROTOCOLS;
    },

    getRules() {
      return sortRules(readJson(STORAGE_KEYS.rules, DEFAULT_RULES));
    },

    saveRules(rules) {
      const sorted = sortRules(rules);
      writeJson(STORAGE_KEYS.rules, sorted);
      return sorted;
    },

    addRule(rule) {
      const rules = this.getRules();
      const maxNum = rules.reduce((max, r) => {
        const m = String(r.id).match(/(\d+)$/);
        return m ? Math.max(max, Number(m[1])) : max;
      }, 100);
      const newRule = {
        id: 'ACL-' + (maxNum + 1),
        priority: Number(rule.priority) || (rules.length ? Number(rules[rules.length - 1].priority) + 10 : 10),
        name: rule.name.trim(),
        source: rule.source,
        destination: rule.destination,
        protocol: rule.protocol,
        port: rule.port || 'ANY',
        action: rule.action === 'ALLOW' ? 'ALLOW' : 'DENY',
        enabled: rule.enabled !== false,
        hits: 0,
        description: (rule.description || '').trim()
      };
      rules.push(newRule);
      this.saveRules(rules);
      return newRule;
    },

    updateRule(id, updates) {
      const rules = this.getRules();
      const idx = rules.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      rules[idx] = { ...rules[idx], ...updates, id };
      this.saveRules(rules);
      return rules[idx];
    },

    deleteRule(id) {
      const rules = this.getRules().filter((r) => r.id !== id);
      this.saveRules(rules);
      return rules;
    },

    incrementRuleHit(id) {
      if (!id || id === 'IMP-DENY') return;
      const rules = this.getRules();
      const target = rules.find((r) => r.id === id);
      if (target) {
        target.hits = (Number(target.hits) || 0) + 1;
        this.saveRules(rules);
      }
    },

    getLogs() {
      return readJson(STORAGE_KEYS.logs, DEFAULT_LOGS);
    },

    addLog(entry) {
      const logs = this.getLogs();
      const newEntry = {
        id: 'LOG-' + Date.now().toString().slice(-5),
        timestamp: new Date().toISOString(),
        ...entry
      };
      logs.unshift(newEntry);
      writeJson(STORAGE_KEYS.logs, logs.slice(0, 120));

      // Reflect simulated packet in today's trend point (Sun/latest)
      const trend = this.getTrend();
      if (trend.length > 0) {
        const last = trend[trend.length - 1];
        if (entry.action === 'ALLOW') last.allowed += 1;
        else last.blocked += 1;
        writeJson(STORAGE_KEYS.trend, trend);
      }
      return newEntry;
    },

    clearLogs() {
      writeJson(STORAGE_KEYS.logs, []);
    },

    getTrend() {
      return readJson(STORAGE_KEYS.trend, DEFAULT_TREND);
    },

    resetAll() {
      writeJson(STORAGE_KEYS.rules, DEFAULT_RULES);
      writeJson(STORAGE_KEYS.logs, DEFAULT_LOGS);
      writeJson(STORAGE_KEYS.trend, DEFAULT_TREND);
    },

    /* ---------- ACL Evaluation Engine (First Match Wins) ---------- */
    evaluateTraffic({ source, destination, protocol, port }) {
      const rules = this.getRules();
      const trace = [];
      const reqProto = (protocol || 'ANY').toUpperCase();
      const reqPort = String(port || '').trim().toUpperCase();

      // Same-VLAN local traffic is switched directly inside the segment (L2)
      if (source === destination && source !== 'Internet') {
        return {
          action: 'ALLOW',
          matchedRule: {
            id: 'LOCAL-L2',
            priority: 0,
            name: 'Intra-VLAN Local Switching',
            description: `Hosts within ${source} communicate directly on the same subnet without crossing the L3 firewall.`
          },
          isLocal: true,
          isImplicit: false,
          trace: [{
            ruleId: 'LOCAL-L2',
            priority: 0,
            name: 'Intra-VLAN Local Switching',
            status: 'MATCH-ALLOW',
            reason: `Source and destination are both in ${source} VLAN.`
          }]
        };
      }

      for (const rule of rules) {
        if (!rule.enabled) {
          trace.push({
            ruleId: rule.id,
            priority: rule.priority,
            name: rule.name,
            action: rule.action,
            status: 'SKIP',
            reason: 'Rule is disabled'
          });
          continue;
        }

        const srcMatch = rule.source === 'ANY' || rule.source === source;
        const dstMatch = rule.destination === 'ANY' || rule.destination === destination;
        const protoMatch = rule.protocol === 'ANY' || rule.protocol.toUpperCase() === reqProto;
        const rulePort = String(rule.port || 'ANY').toUpperCase();
        const portMatch =
          rulePort === 'ANY' ||
          !reqPort ||
          reqPort === 'ANY' ||
          rulePort === reqPort;

        if (srcMatch && dstMatch && protoMatch && portMatch) {
          trace.push({
            ruleId: rule.id,
            priority: rule.priority,
            name: rule.name,
            action: rule.action,
            status: rule.action === 'ALLOW' ? 'MATCH-ALLOW' : 'MATCH-DENY',
            reason: `Matched ${rule.source} → ${rule.destination} (${rule.protocol}/${rulePort})`
          });
          return {
            action: rule.action,
            matchedRule: rule,
            isLocal: false,
            isImplicit: false,
            trace
          };
        }

        const mismatches = [];
        if (!srcMatch) mismatches.push('source');
        if (!dstMatch) mismatches.push('destination');
        if (!protoMatch) mismatches.push('protocol');
        if (!portMatch) mismatches.push('port');

        trace.push({
          ruleId: rule.id,
          priority: rule.priority,
          name: rule.name,
          action: rule.action,
          status: 'SKIP',
          reason: `Did not match: ${mismatches.join(', ')}`
        });
      }

      // Zero Trust Implicit Deny at the bottom of every ACL
      const implicitRule = {
        id: 'IMP-DENY',
        priority: 999,
        name: 'Implicit Deny All',
        source: 'ANY',
        destination: 'ANY',
        protocol: 'ANY',
        port: 'ANY',
        action: 'DENY',
        description: 'Zero Trust default policy: any traffic not explicitly allowed is dropped.'
      };
      trace.push({
        ruleId: implicitRule.id,
        priority: implicitRule.priority,
        name: implicitRule.name,
        action: 'DENY',
        status: 'MATCH-DENY',
        reason: 'No preceding rule matched — dropped by default policy.'
      });

      return {
        action: 'DENY',
        matchedRule: implicitRule,
        isLocal: false,
        isImplicit: true,
        trace
      };
    },

    /* ---------- Computed Security Metrics ---------- */
    getMetrics() {
      const rules = this.getRules();
      const logs = this.getLogs();
      const activeRules = rules.filter((r) => r.enabled);
      const allowRules = activeRules.filter((r) => r.action === 'ALLOW');
      const denyRules = activeRules.filter((r) => r.action === 'DENY');
      const totalRuleHits = rules.reduce((sum, r) => sum + (Number(r.hits) || 0), 0);
      const blockedHits = rules
        .filter((r) => r.action === 'DENY')
        .reduce((sum, r) => sum + (Number(r.hits) || 0), 0);
      const allowedHits = rules
        .filter((r) => r.action === 'ALLOW')
        .reduce((sum, r) => sum + (Number(r.hits) || 0), 0);

      // Security posture score (0 - 100) based on real segmentation best practices
      let score = 45;
      const studentToAdmin = this.evaluateTraffic({ source: 'Student', destination: 'Admin', protocol: 'SSH', port: '22' });
      const studentToHr = this.evaluateTraffic({ source: 'Student', destination: 'HR', protocol: 'HTTPS', port: '443' });
      const studentToAdminHttp = this.evaluateTraffic({ source: 'Student', destination: 'Admin', protocol: 'HTTPS', port: '443' });
      const studentSmb = this.evaluateTraffic({ source: 'Student', destination: 'IT', protocol: 'SMB', port: '445' });
      const adminHrSql = this.evaluateTraffic({ source: 'Admin', destination: 'HR', protocol: 'SQL', port: '5432' });
      const itAdminSsh = this.evaluateTraffic({ source: 'IT', destination: 'Admin', protocol: 'SSH', port: '22' });

      if (studentToAdmin.action === 'DENY') score += 12;
      if (studentToHr.action === 'DENY') score += 12;
      if (studentToAdminHttp.action === 'DENY') score += 8;
      if (studentSmb.action === 'DENY') score += 8;
      if (adminHrSql.action === 'DENY') score += 7;
      if (itAdminSsh.action === 'ALLOW') score += 4;
      if (denyRules.length >= 4) score += 4;
      // Penalize broad ANY -> ANY ALLOW rules
      const riskyAnyAny = activeRules.some(
        (r) => r.action === 'ALLOW' && r.source === 'ANY' && r.destination === 'ANY' && r.protocol === 'ANY'
      );
      if (riskyAnyAny) score -= 25;
      score = Math.max(10, Math.min(100, score));

      return {
        totalRules: rules.length,
        activeRules: activeRules.length,
        disabledRules: rules.length - activeRules.length,
        allowRules: allowRules.length,
        denyRules: denyRules.length,
        totalRuleHits,
        allowedHits,
        blockedHits,
        totalLogs: logs.length,
        blockedLogs: logs.filter((l) => l.action === 'DENY').length,
        allowedLogs: logs.filter((l) => l.action === 'ALLOW').length,
        blockRate: totalRuleHits > 0 ? Math.round((blockedHits / totalRuleHits) * 100) : 0,
        securityScore: score,
        unusedRules: rules.filter((r) => r.enabled && (Number(r.hits) || 0) === 0).length
      };
    },

    /* ---------- Summarize Zone-to-Zone Policy ---------- */
    getZonePairStatus(source, destination) {
      if (source === destination) return { status: 'intra', label: 'Local VLAN', allowCount: 0, denyCount: 0 };
      const testProtos = ['HTTPS', 'SSH', 'SQL', 'SMB', 'DNS', 'ICMP'];
      let allowCount = 0;
      let denyCount = 0;
      testProtos.forEach((p) => {
        const res = this.evaluateTraffic({ source, destination, protocol: p });
        if (res.action === 'ALLOW') allowCount++;
        else denyCount++;
      });
      if (allowCount === 0) return { status: 'deny', label: 'Blocked', allowCount, denyCount };
      if (denyCount === 0) return { status: 'allow', label: 'Allowed', allowCount, denyCount };
      return { status: 'partial', label: 'Filtered', allowCount, denyCount };
    }
  };

  global.SecureNetStore = SecureNetStore;
})(window);
