# SecureNet – Network Segmentation & Access Control

An interactive, responsive cybersecurity web application demonstrating how **VLAN-based Network Segmentation** and **Access Control Lists (ACLs)** protect internal networks from unauthorized lateral movement.

Built with clean, beginner-friendly **HTML5**, **CSS3**, and **vanilla JavaScript** — zero external frameworks, build steps, or CDN dependencies required.

## Pages & Features

1. **Home (`index.html`)** – Project introduction, live security posture snapshot, interactive *Flat Network vs. Segmented Network* comparison toggle, 4 department cards, and module launchpad.
2. **Dashboard (`dashboard.html`)** – Security overview KPIs (Security Score, Active Rules, Blocked Attempts, Allowed Hits), 7-day Traffic Trend chart, Verdict Donut chart, Rule Hits by Zone bar chart, Department status grid, Recent Traffic table, and JSON snapshot export.
3. **Network Topology (`topology.html`)** – Interactive SVG topology displaying **Admin (VLAN 10)**, **HR (VLAN 20)**, **IT (VLAN 30)**, **Student (VLAN 40)**, the **Core Firewall / L3 Router**, and **External Internet**. Includes a *Segmented vs. Flat Network* blast-radius toggle, link filters, zone inspector panel, and live path tracer.
4. **ACL Management (`acl.html`)** – Full CRUD interface for ordered **Allow** and **Deny** rules (first-match wins) with Add/Edit modal validation, priority reordering, Enable/Disable switches, search and multi-filters, quick rule templates, locked *Implicit Deny-All (999)* footer rule, and JSON export.
5. **Traffic Testing (`traffic.html`)** – Packet simulator with animated firewall inspection, step-by-step ACL rule evaluation trace, one-click attack/benign scenarios, override rule shortcut, and persistent traffic log with CSV export.
6. **Security Reports (`reports.html`)** – Executive metrics, 4 interactive charts, clickable 4×4 *Department Access Control Matrix*, Rule Utilization & Hygiene audit table, CSV/JSON exports, and print-ready layout.

## Project Structure

```text
securenet/
├── index.html          # Home page
├── dashboard.html      # Security Dashboard
├── topology.html       # Interactive Network Topology
├── acl.html            # ACL Management
├── traffic.html        # Traffic Testing Simulator
├── reports.html        # Security Reports & Analytics
├── css/
│   └── styles.css      # Dark navy cybersecurity theme & responsive layout
├── js/
│   ├── data.js         # Departments, default ACL rules, localStorage store & ACL engine
│   ├── app.js          # Shared sidebar, topbar, icons, toasts & helpers
│   ├── charts.js       # Lightweight Canvas charts with hover tooltips
│   ├── dashboard.js    # Dashboard logic
│   ├── topology.js     # Interactive SVG topology logic
│   ├── acl.js          # ACL CRUD & filtering logic
│   ├── traffic.js      # Traffic simulation & trace logic
│   └── reports.js      # Analytics, matrix & export logic
└── README.md
```

## How to Run Locally

### Option 1: Open directly in your browser (Easiest)
Double-click `index.html` inside the `securenet` folder to open it in Chrome, Edge, Firefox, or Safari. All pages, charts, and `localStorage` state work offline without a server.

### Option 2: Run with Python's built-in HTTP server
Open a terminal in the `securenet` folder and run:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000` in your browser.

### Option 3: VS Code Live Server
Open the `securenet` folder in VS Code, install the **Live Server** extension, right-click `index.html`, and click **Open with Live Server**.
