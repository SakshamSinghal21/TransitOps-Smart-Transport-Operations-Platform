/* =============================================================================
   TransitOps — Smart Transport Operations Platform
   Static, fully client-side edition.
   Everything app.py used to do in Flask/SQLite is replicated here using
   localStorage as the "database", so the whole site works by simply opening
   the HTML files in a browser (no server required).
============================================================================= */

/* ---------------------------------------------------------------------------
   Database: seed + persistence (localStorage)
--------------------------------------------------------------------------- */
const DB_KEY = "transitops_db_v1";
const SESSION_KEY = "transitops_session_v1";

const ROLE_LABELS = {
  fleet_manager: "Fleet Manager",
  dispatcher: "Dispatcher",
  safety_officer: "Safety Officer",
  financial_analyst: "Financial Analyst",
};

/* 'edit' = full read/write, 'view' = read only, 'none' = no access at all */
const PERMISSIONS = {
  fleet_manager: {
    dashboard: "view", fleet: "edit", drivers: "edit", trips: "none",
    maintenance: "edit", fuel: "none", analytics: "view", settings: "edit",
  },
  dispatcher: {
    dashboard: "view", fleet: "view", drivers: "none", trips: "edit",
    maintenance: "none", fuel: "none", analytics: "none", settings: "view",
  },
  safety_officer: {
    dashboard: "view", fleet: "none", drivers: "edit", trips: "view",
    maintenance: "none", fuel: "none", analytics: "none", settings: "view",
  },
  financial_analyst: {
    dashboard: "view", fleet: "view", drivers: "none", trips: "none",
    maintenance: "none", fuel: "edit", analytics: "view", settings: "view",
  },
};

function seedData() {
  return {
    users: [
      { id: 1, email: "meera.f@transitops.in", password: "pass123", role: "fleet_manager", display_name: "Meera F.", failed_attempts: 0, locked: false },
      { id: 2, email: "raven.k@transitops.in", password: "pass123", role: "dispatcher", display_name: "Raven K.", failed_attempts: 0, locked: false },
      { id: 3, email: "sanjay.s@transitops.in", password: "pass123", role: "safety_officer", display_name: "Sanjay S.", failed_attempts: 0, locked: false },
      { id: 4, email: "anita.a@transitops.in", password: "pass123", role: "financial_analyst", display_name: "Anita A.", failed_attempts: 0, locked: false },
    ],
    vehicles: [
      { id: 1, reg_no: "GJ01AB4521", name: "VAN-05", type: "Van", capacity_kg: 500, odometer: 74000, acq_cost: 620000, status: "Available" },
      { id: 2, reg_no: "GJ01AB9981", name: "TRUCK-11", type: "Truck", capacity_kg: 5000, odometer: 182000, acq_cost: 2450000, status: "On Trip" },
      { id: 3, reg_no: "GJ01AB1120", name: "MINI-03", type: "Mini", capacity_kg: 1000, odometer: 66000, acq_cost: 410000, status: "In Shop" },
      { id: 4, reg_no: "GJ01AB0081", name: "VAN-09", type: "Van", capacity_kg: 750, odometer: 241900, acq_cost: 590000, status: "Retired" },
      { id: 5, reg_no: "GJ01AB0044", name: "TRUCK-04", type: "Truck", capacity_kg: 3000, odometer: 95000, acq_cost: 1800000, status: "Available" },
    ],
    drivers: [
      { id: 1, name: "Alex", license_no: "DL-88213", category: "LMV", expiry_date: "2028-12-31", contact: "9876500000", safety_score: 96, status: "Available" },
      { id: 2, name: "John", license_no: "DL-44120", category: "HMV", expiry_date: "2025-03-31", contact: "9822000000", safety_score: 81, status: "Suspended" },
      { id: 3, name: "Priya", license_no: "DL-77031", category: "LMV", expiry_date: "2027-08-31", contact: "9911000000", safety_score: 99, status: "On Trip" },
      { id: 4, name: "Suresh", license_no: "DL-90045", category: "HMV", expiry_date: "2027-01-31", contact: "9744000000", safety_score: 88, status: "Off Duty" },
    ],
    trips: [
      { id: 1, code: "TR001", source: "Gandhinagar Depot", destination: "Ahmedabad Hub", vehicle_id: 1, driver_id: 1, cargo_weight: 450, planned_distance: 45, status: "Dispatched", eta: "45 min", odometer_end: null, fuel_used: null },
      { id: 2, code: "TR004", source: "Vatva Industrial Area", destination: "Sanand Warehouse", vehicle_id: 5, driver_id: 4, cargo_weight: 900, planned_distance: 60, status: "Draft", eta: "Awaiting driver", odometer_end: null, fuel_used: null },
      { id: 3, code: "TR006", source: "Mansa", destination: "Kalol Depot", vehicle_id: null, driver_id: null, cargo_weight: 300, planned_distance: 25, status: "Cancelled", eta: "Vehicle went to shop", odometer_end: null, fuel_used: null },
    ],
    maintenance: [
      { id: 1, vehicle_id: 1, service_type: "Oil Change", cost: 2500, date: "2026-07-07", status: "Active" },
      { id: 2, vehicle_id: 2, service_type: "Engine Repair", cost: 18000, date: "2026-07-01", status: "Closed" },
      { id: 3, vehicle_id: 3, service_type: "Tyre Replace", cost: 6200, date: "2026-07-05", status: "Active" },
    ],
    fuel_logs: [
      { id: 1, vehicle_id: 1, date: "2026-07-05", liters: 42, cost: 3150 },
      { id: 2, vehicle_id: 2, date: "2026-07-06", liters: 110, cost: 8400 },
      { id: 3, vehicle_id: 3, date: "2026-07-06", liters: 28, cost: 2050 },
    ],
    expenses: [
      { id: 1, trip_id: 1, vehicle_id: 1, toll: 120, other: 0 },
      { id: 2, trip_id: 2, vehicle_id: 2, toll: 340, other: 150 },
    ],
  };
}

function loadDB() {
  const raw = localStorage.getItem(DB_KEY);
  if (!raw) {
    const fresh = seedData();
    localStorage.setItem(DB_KEY, JSON.stringify(fresh));
    return fresh;
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    const fresh = seedData();
    localStorage.setItem(DB_KEY, JSON.stringify(fresh));
    return fresh;
  }
}

function saveDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function nextId(rows) {
  return rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
}

function resetDemoData() {
  localStorage.removeItem(DB_KEY);
  loadDB();
}

/* ---------------------------------------------------------------------------
   Session / Auth
--------------------------------------------------------------------------- */
function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  } catch (e) {
    return null;
  }
}

function setSession(sess) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function permFor(role, module) {
  return (PERMISSIONS[role] && PERMISSIONS[role][module]) || "none";
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

/* Attempt login. Returns { ok:true } or { ok:false, error } */
function attemptLogin(email, password, role) {
  const db = loadDB();
  email = (email || "").trim().toLowerCase();
  const user = db.users.find((u) => u.email === email);

  if (user && user.locked) {
    return { ok: false, error: "Account locked after 5 failed attempts. Contact your administrator." };
  }

  if (!user || user.password !== password || user.role !== role) {
    if (user) {
      user.failed_attempts += 1;
      if (user.failed_attempts >= 5) user.locked = true;
      saveDB(db);
    }
    return { ok: false, error: "Invalid credentials." };
  }

  user.failed_attempts = 0;
  saveDB(db);

  setSession({
    user_id: user.id,
    role: user.role,
    display_name: user.display_name,
  });
  return { ok: true };
}

function logout() {
  clearSession();
  window.location.href = "login.html";
}

/* Guard called at top of every protected page. `page` is the module key
   ('dashboard','fleet','drivers','trips','maintenance','fuel','analytics','settings') */
function guardPage(page) {
  const sess = getSession();
  if (!sess) {
    window.location.href = "login.html";
    return null;
  }
  if (page !== "dashboard" && page !== "settings" && permFor(sess.role, page) === "none") {
    window.location.href = "dashboard.html";
    return null;
  }
  return sess;
}

/* ---------------------------------------------------------------------------
   Shell: sidebar + topbar (shared across every authenticated page)
--------------------------------------------------------------------------- */
const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", href: "dashboard.html" },
  { key: "fleet", label: "Fleet", href: "fleet.html" },
  { key: "drivers", label: "Drivers", href: "drivers.html" },
  { key: "trips", label: "Trips", href: "trips.html" },
  { key: "maintenance", label: "Maintenance", href: "maintenance.html" },
  { key: "fuel", label: "Fuel &amp; Expenses", href: "fuel.html" },
  { key: "analytics", label: "Analytics", href: "analytics.html" },
  { key: "settings", label: "Settings", href: "settings.html" },
];

function initials(name) {
  return name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
}

function renderShell(active, sess) {
  const navHtml = NAV_ITEMS.map((item) => {
    const disabled = item.key !== "dashboard" && item.key !== "settings" && permFor(sess.role, item.key) === "none";
    const cls = ["nav-item"];
    if (item.key === active) cls.push("active");
    if (disabled) cls.push("disabled");
    return `<a href="${disabled ? "javascript:void(0)" : item.href}" class="${cls.join(" ")}">${item.label}</a>`;
  }).join("\n");

  const shell = document.getElementById("app-shell");
  shell.innerHTML = `
  <aside class="sidebar">
    <div class="brand">
      <span class="brand-logo">T</span>
      <span class="brand-text">TransitOps</span>
    </div>
    <nav>${navHtml}</nav>
  </aside>
  <main class="main-panel">
    <header class="topbar">
      <input type="text" class="search-input" placeholder="Search...">
      <div class="topbar-right">
        <span class="user-name">${sess.display_name}</span>
        <div class="role-badge">
          ${ROLE_LABELS[sess.role]}
          <span class="avatar">${initials(sess.display_name)}</span>
        </div>
        <a class="logout-link" onclick="logout()">Logout</a>
      </div>
    </header>
    <div class="page-content">
      <h1 class="page-title">${document.title.replace("TransitOps - ", "")}</h1>
      <div id="page-body"></div>
    </div>
  </main>`;
}

/* Call this once per page: sets up shell + guard + returns {sess, perms} */
function bootPage(active, pageBodyHtml) {
  const sess = guardPage(active);
  if (!sess) return null;
  renderShell(active, sess);
  document.getElementById("page-body").innerHTML = pageBodyHtml;
  return { sess, perms: PERMISSIONS[sess.role] };
}

/* ---------------------------------------------------------------------------
   Small helpers
--------------------------------------------------------------------------- */
function statusClass(status) {
  return "status-" + String(status).replace(/\s+/g, "");
}
function pill(status) {
  return `<span class="status-pill ${statusClass(status)}">${status}</span>`;
}
function fmt(n) {
  return Number(n || 0).toLocaleString("en-IN");
}
function vehicleName(db, id) {
  const v = db.vehicles.find((x) => x.id === Number(id));
  return v ? v.name : "-";
}
function driverName(db, id) {
  const d = db.drivers.find((x) => x.id === Number(id));
  return d ? d.name : "-";
}

/* =============================================================================
   DASHBOARD
============================================================================= */
function pageDashboard() {
  const body = `
    <div class="filters-row">
      <label>Filters</label>
      <select id="f-type"><option>Vehicle Type: All</option></select>
      <select id="f-status"><option>Status: All</option></select>
      <select id="f-region"><option>Region: All</option></select>
    </div>
    <div class="kpi-grid" id="kpi-grid">
      <div class="kpi-card kpi-blue"><span class="kpi-label">Active Vehicles</span><span class="kpi-value" id="kpi-active-vehicles">-</span></div>
      <div class="kpi-card kpi-green"><span class="kpi-label">Available Vehicles</span><span class="kpi-value" id="kpi-available-vehicles">-</span></div>
      <div class="kpi-card kpi-orange"><span class="kpi-label">Vehicles in Maintenance</span><span class="kpi-value" id="kpi-in-maintenance">-</span></div>
      <div class="kpi-card kpi-blue"><span class="kpi-label">Active Trips</span><span class="kpi-value" id="kpi-active-trips">-</span></div>
      <div class="kpi-card kpi-blue"><span class="kpi-label">Pending Trips</span><span class="kpi-value" id="kpi-pending-trips">-</span></div>
      <div class="kpi-card kpi-blue"><span class="kpi-label">Drivers on Duty</span><span class="kpi-value" id="kpi-drivers-duty">-</span></div>
      <div class="kpi-card kpi-green"><span class="kpi-label">Fleet Utilization</span><span class="kpi-value" id="kpi-utilization">-</span></div>
    </div>
    <div class="two-col">
      <div class="panel">
        <h3>Recent Trips</h3>
        <table class="data-table">
          <thead><tr><th>Trip</th><th>Vehicle</th><th>Driver</th><th>Status</th><th>ETA</th></tr></thead>
          <tbody id="recent-trips-body"></tbody>
        </table>
      </div>
      <div class="panel">
        <h3>Vehicle Status</h3>
        <div id="vehicle-status-bars"></div>
      </div>
    </div>`;
  const ctx = bootPage("dashboard", body);
  if (!ctx) return;
  loadDashboard();
}

function loadDashboard() {
  const db = loadDB();
  const vehicles = db.vehicles, trips = db.trips, drivers = db.drivers;

  const activeVehicles = vehicles.filter((v) => v.status !== "Retired").length;
  const availableVehicles = vehicles.filter((v) => v.status === "Available").length;
  const inMaintenance = vehicles.filter((v) => v.status === "In Shop").length;
  const activeTrips = trips.filter((t) => t.status === "Dispatched").length;
  const pendingTrips = trips.filter((t) => t.status === "Draft").length;
  const driversOnDuty = drivers.filter((d) => d.status === "On Trip" || d.status === "Available").length;

  const usable = vehicles.filter((v) => v.status !== "Retired");
  const onTrip = usable.filter((v) => v.status === "On Trip").length;
  const utilization = usable.length ? Math.round((onTrip / usable.length) * 100) : 0;

  document.getElementById("kpi-active-vehicles").textContent = activeVehicles;
  document.getElementById("kpi-available-vehicles").textContent = availableVehicles;
  document.getElementById("kpi-in-maintenance").textContent = inMaintenance;
  document.getElementById("kpi-active-trips").textContent = activeTrips;
  document.getElementById("kpi-pending-trips").textContent = pendingTrips;
  document.getElementById("kpi-drivers-duty").textContent = driversOnDuty;
  document.getElementById("kpi-utilization").textContent = utilization + "%";

  document.getElementById("recent-trips-body").innerHTML = trips.map((t) => `
    <tr>
      <td>${t.code}</td><td>${vehicleName(db, t.vehicle_id)}</td><td>${driverName(db, t.driver_id)}</td>
      <td>${pill(t.status)}</td><td>${t.eta || "-"}</td>
    </tr>`).join("");

  const colors = { Available: "#22a559", "On Trip": "#2f6fed", "In Shop": "#f5a623", Retired: "#e0453b" };
  const counts = {
    Available: vehicles.filter((v) => v.status === "Available").length,
    "On Trip": vehicles.filter((v) => v.status === "On Trip").length,
    "In Shop": vehicles.filter((v) => v.status === "In Shop").length,
    Retired: vehicles.filter((v) => v.status === "Retired").length,
  };
  document.getElementById("vehicle-status-bars").innerHTML = Object.entries(counts).map(([label, count]) => {
    const pct = vehicles.length ? Math.round((count / vehicles.length) * 100) : 0;
    return `<div class="status-bar-row">
      <span class="label">${label}</span>
      <div class="status-bar-track"><div class="status-bar-fill" style="width:${pct}%;background:${colors[label]}"></div></div>
    </div>`;
  }).join("");
}

/* =============================================================================
   FLEET / VEHICLES
============================================================================= */
let allVehicles = [];

function pageFleet() {
  const body = `
    <div class="toolbar">
      <select id="filter-type"><option value="">Type: All</option><option>Van</option><option>Truck</option><option>Mini</option></select>
      <select id="filter-status"><option value="">Status: All</option><option>Available</option><option>On Trip</option><option>In Shop</option><option>Retired</option></select>
      <input type="text" id="filter-reg" placeholder="Search reg. no...">
      <button class="btn-primary" id="add-vehicle-btn" onclick="openVehicleModal()" style="display:none;">+ Add Vehicle</button>
    </div>
    <table class="data-table">
      <thead><tr><th>Reg. No. (unique)</th><th>Name/Model</th><th>Type</th><th>Capacity</th><th>Odometer</th><th>Acq. Cost</th><th>Status</th></tr></thead>
      <tbody id="vehicles-body"></tbody>
    </table>
    <p class="rule-note">Rule: Registration No. must be unique &middot; Retired/In Shop vehicles are hidden from Trip Dispatcher</p>
    <div class="modal-overlay" id="vehicle-modal">
      <div class="modal">
        <h3>Add Vehicle</h3>
        <label>Registration No.</label><input id="v-reg" placeholder="GJ01AB1234">
        <label>Name/Model</label><input id="v-name" placeholder="VAN-10">
        <label>Type</label>
        <select id="v-type"><option>Van</option><option>Truck</option><option>Mini</option></select>
        <label>Capacity (kg)</label><input id="v-capacity" type="number">
        <label>Odometer</label><input id="v-odometer" type="number">
        <label>Acquisition Cost</label><input id="v-cost" type="number">
        <div class="modal-actions">
          <button class="btn-secondary" onclick="closeVehicleModal()">Cancel</button>
          <button class="btn-primary" onclick="submitVehicle()">Save</button>
        </div>
        <p class="modal-error" id="vehicle-error"></p>
      </div>
    </div>`;
  const ctx = bootPage("fleet", body);
  if (!ctx) return;
  if (ctx.perms.fleet === "edit") document.getElementById("add-vehicle-btn").style.display = "";
  loadVehicles();
}

function loadVehicles() {
  const db = loadDB();
  allVehicles = db.vehicles;
  renderVehicles();
  ["filter-type", "filter-status", "filter-reg"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", renderVehicles);
  });
}

function renderVehicles() {
  const type = document.getElementById("filter-type")?.value || "";
  const status = document.getElementById("filter-status")?.value || "";
  const reg = (document.getElementById("filter-reg")?.value || "").toLowerCase();

  const rows = allVehicles.filter((v) =>
    (!type || v.type === type) &&
    (!status || v.status === status) &&
    (!reg || v.reg_no.toLowerCase().includes(reg))
  );

  document.getElementById("vehicles-body").innerHTML = rows.map((v) => `
    <tr>
      <td>${v.reg_no}</td><td>${v.name}</td><td>${v.type}</td>
      <td>${v.capacity_kg} kg</td><td>${fmt(v.odometer)}</td>
      <td>${fmt(v.acq_cost)}</td><td>${pill(v.status)}</td>
    </tr>`).join("");
}

function openVehicleModal() { document.getElementById("vehicle-modal").classList.add("open"); }
function closeVehicleModal() { document.getElementById("vehicle-modal").classList.remove("open"); }

function submitVehicle() {
  const reg_no = document.getElementById("v-reg").value.trim();
  const name = document.getElementById("v-name").value.trim();
  const type = document.getElementById("v-type").value;
  const capacity_kg = parseFloat(document.getElementById("v-capacity").value || "0");
  const odometer = parseFloat(document.getElementById("v-odometer").value || "0");
  const acq_cost = parseFloat(document.getElementById("v-cost").value || "0");
  const errBox = document.getElementById("vehicle-error");

  const db = loadDB();
  if (db.vehicles.some((v) => v.reg_no === reg_no)) {
    errBox.textContent = "✕ Registration number must be unique.";
    return;
  }
  db.vehicles.push({ id: nextId(db.vehicles), reg_no, name, type, capacity_kg, odometer, acq_cost, status: "Available" });
  saveDB(db);
  errBox.textContent = "";
  closeVehicleModal();
  loadVehicles();
}

/* =============================================================================
   DRIVERS
============================================================================= */
let selectedDriverId = null;

function pageDrivers() {
  const body = `
    <div class="toolbar">
      <button class="btn-primary" id="add-driver-btn" onclick="openDriverModal()" style="display:none;">+ Add Driver</button>
    </div>
    <table class="data-table">
      <thead><tr><th>Driver</th><th>License No.</th><th>Category</th><th>Expiry</th><th>Contact</th><th>Trip Compl.</th><th>Safety</th><th>Status</th></tr></thead>
      <tbody id="drivers-body"></tbody>
    </table>
    <div class="toggle-row" id="toggle-row" style="display:none;">
      <p class="toggle-label">Toggle status (click a driver row, then a button):</p>
      <button class="pill pill-green" onclick="setDriverStatus('Available')">Available</button>
      <button class="pill pill-blue" onclick="setDriverStatus('On Trip')">On Trip</button>
      <button class="pill pill-grey" onclick="setDriverStatus('Off Duty')">Off Duty</button>
      <button class="pill pill-red" onclick="setDriverStatus('Suspended')">Suspended</button>
    </div>
    <p class="rule-note">Rule: Expired license or Suspended status → blocked from trip assignment</p>
    <div class="modal-overlay" id="driver-modal">
      <div class="modal">
        <h3>Add Driver</h3>
        <label>Name</label><input id="d-name">
        <label>License No.</label><input id="d-license" placeholder="DL-12345">
        <label>Category</label>
        <select id="d-category"><option>LMV</option><option>HMV</option></select>
        <label>Expiry Date</label><input id="d-expiry" type="date">
        <label>Contact</label><input id="d-contact" placeholder="98xxxxxxxx">
        <div class="modal-actions">
          <button class="btn-secondary" onclick="closeDriverModal()">Cancel</button>
          <button class="btn-primary" onclick="submitDriver()">Save</button>
        </div>
        <p class="modal-error" id="driver-error"></p>
      </div>
    </div>`;
  const ctx = bootPage("drivers", body);
  if (!ctx) return;
  if (ctx.perms.drivers === "edit") {
    document.getElementById("add-driver-btn").style.display = "";
    document.getElementById("toggle-row").style.display = "";
  }
  loadDrivers();
}

function loadDrivers() {
  const db = loadDB();
  const today = todayISO();
  document.getElementById("drivers-body").innerHTML = db.drivers.map((d) => {
    const expired = d.expiry_date < today;
    return `<tr onclick="selectDriver(${d.id}, this)">
      <td>${d.name}</td><td>${d.license_no}</td><td>${d.category}</td>
      <td>${d.expiry_date}${expired ? " (EXPIRED)" : ""}</td>
      <td>${d.contact}</td><td>${d.safety_score}%</td>
      <td>${pill(expired ? "Suspended" : d.status)}</td>
      <td>${pill(d.status)}</td>
    </tr>`;
  }).join("");
}

function selectDriver(id, row) {
  selectedDriverId = id;
  document.querySelectorAll("#drivers-body tr").forEach((r) => r.classList.remove("selected"));
  row.classList.add("selected");
}

function setDriverStatus(status) {
  if (!selectedDriverId) { alert("Select a driver row first."); return; }
  const db = loadDB();
  const d = db.drivers.find((x) => x.id === selectedDriverId);
  if (d) { d.status = status; saveDB(db); }
  loadDrivers();
}

function openDriverModal() { document.getElementById("driver-modal").classList.add("open"); }
function closeDriverModal() { document.getElementById("driver-modal").classList.remove("open"); }

function submitDriver() {
  const name = document.getElementById("d-name").value.trim();
  const license_no = document.getElementById("d-license").value.trim();
  const category = document.getElementById("d-category").value;
  const expiry_date = document.getElementById("d-expiry").value;
  const contact = document.getElementById("d-contact").value.trim();
  const errBox = document.getElementById("driver-error");

  const db = loadDB();
  if (db.drivers.some((d) => d.license_no === license_no)) {
    errBox.textContent = "✕ License number must be unique.";
    return;
  }
  db.drivers.push({ id: nextId(db.drivers), name, license_no, category, expiry_date, contact, safety_score: 100, status: "Available" });
  saveDB(db);
  errBox.textContent = "";
  closeDriverModal();
  loadDrivers();
}

/* =============================================================================
   TRIPS
============================================================================= */
let tripVehicleOptions = [];

function pageTrips() {
  const body = `
    <div class="lifecycle-row">
      <span class="lifecycle-dot done"></span><span class="lifecycle-label done">Draft</span>
      <span class="lifecycle-line"></span>
      <span class="lifecycle-dot current"></span><span class="lifecycle-label current">Dispatched</span>
      <span class="lifecycle-line"></span>
      <span class="lifecycle-dot"></span><span class="lifecycle-label">Completed</span>
      <span class="lifecycle-line"></span>
      <span class="lifecycle-dot"></span><span class="lifecycle-label">Cancelled</span>
    </div>
    <div class="two-col">
      <div class="panel" id="create-trip-panel">
        <h3>Create Trip</h3>
      </div>
      <div class="panel">
        <h3>Live Board</h3>
        <div id="live-board"></div>
        <p class="on-complete-note">On Complete: odometer → fuel log → expenses → Vehicle &amp; Driver Available</p>
      </div>
    </div>`;
  const ctx = bootPage("trips", body);
  if (!ctx) return;

  const panel = document.getElementById("create-trip-panel");
  if (ctx.perms.trips === "edit") {
    panel.insertAdjacentHTML("beforeend", `
      <label>Source</label><input id="t-source" placeholder="Gandhinagar Depot">
      <label>Destination</label><input id="t-destination" placeholder="Ahmedabad Hub">
      <label>Vehicle (available only)</label>
      <select id="t-vehicle"></select>
      <label>Driver (available only)</label>
      <select id="t-driver"></select>
      <label>Cargo Weight (kg)</label><input id="t-cargo" type="number">
      <label>Planned Distance (km)</label><input id="t-distance" type="number">
      <p class="capacity-warning" id="t-capacity-warning"></p>
      <div class="modal-actions">
        <button class="btn-primary" id="t-dispatch-btn" onclick="submitTrip()">Dispatch</button>
        <button class="btn-secondary" onclick="resetTripForm()">Cancel</button>
      </div>`);
  } else {
    panel.insertAdjacentHTML("beforeend", `<p class="muted">You have view-only access to trips.</p>`);
  }
  loadTrips();
}

function loadTrips() {
  refreshTripOptions();
  refreshLiveBoard();
  const cargoInput = document.getElementById("t-cargo");
  const vehicleSelect = document.getElementById("t-vehicle");
  if (cargoInput) cargoInput.addEventListener("input", checkCapacity);
  if (vehicleSelect) vehicleSelect.addEventListener("change", checkCapacity);
}

function refreshTripOptions() {
  const db = loadDB();
  const today = todayISO();
  const vehicles = db.vehicles.filter((v) => v.status === "Available");
  const drivers = db.drivers.filter((d) => d.status === "Available" && d.expiry_date >= today);
  tripVehicleOptions = vehicles;

  const vSel = document.getElementById("t-vehicle");
  const dSel = document.getElementById("t-driver");
  if (vSel) vSel.innerHTML = vehicles.map((v) => `<option value="${v.id}">${v.name} — ${v.capacity_kg} kg capacity</option>`).join("");
  if (dSel) dSel.innerHTML = drivers.map((d) => `<option value="${d.id}">${d.name}</option>`).join("");
}

function checkCapacity() {
  const vId = parseInt(document.getElementById("t-vehicle").value);
  const cargo = parseFloat(document.getElementById("t-cargo").value || "0");
  const vehicle = tripVehicleOptions.find((v) => v.id === vId);
  const warn = document.getElementById("t-capacity-warning");
  const btn = document.getElementById("t-dispatch-btn");
  if (vehicle && cargo > vehicle.capacity_kg) {
    warn.textContent = `Vehicle Capacity: ${vehicle.capacity_kg} kg\nCargo Weight: ${cargo} kg\n✕ Capacity exceeded by ${cargo - vehicle.capacity_kg} kg — dispatch blocked`;
    btn.disabled = true;
  } else {
    warn.textContent = "";
    btn.disabled = false;
  }
}

function refreshLiveBoard() {
  const db = loadDB();
  const board = document.getElementById("live-board");
  board.innerHTML = db.trips.map((t) => `
    <div class="panel" style="margin-bottom:12px;">
      <strong>${t.code}</strong> — ${vehicleName(db, t.vehicle_id)} / ${driverName(db, t.driver_id)}<br>
      <span class="muted">${t.source} → ${t.destination}</span><br>
      ${pill(t.status)} &nbsp; <span class="muted">${t.eta || ""}</span>
      ${t.status === "Dispatched" ? `
        <div class="modal-actions">
          <button class="btn-primary" onclick="completeTrip(${t.id})">Complete</button>
          <button class="btn-secondary" onclick="cancelTrip(${t.id})">Cancel</button>
        </div>` : ""}
    </div>`).join("");
}

function nextTripCode(db) {
  let maxNum = 0;
  db.trips.forEach((t) => {
    const n = parseInt(String(t.code).replace("TR", ""), 10);
    if (!isNaN(n)) maxNum = Math.max(maxNum, n);
  });
  return "TR" + String(maxNum + 1).padStart(3, "0");
}

function submitTrip() {
  const source = document.getElementById("t-source").value.trim();
  const destination = document.getElementById("t-destination").value.trim();
  const vehicle_id = parseInt(document.getElementById("t-vehicle").value);
  const driver_id = parseInt(document.getElementById("t-driver").value);
  const cargo_weight = parseFloat(document.getElementById("t-cargo").value || "0");
  const planned_distance = parseFloat(document.getElementById("t-distance").value || "0");

  const db = loadDB();
  const vehicle = db.vehicles.find((v) => v.id === vehicle_id);
  const driver = db.drivers.find((d) => d.id === driver_id);

  if (!vehicle || vehicle.status !== "Available") { alert("Selected vehicle is not available for dispatch."); return; }
  if (!driver || driver.status !== "Available") { alert("Selected driver is not available for dispatch."); return; }
  if (driver.expiry_date < todayISO()) { alert("Driver's license has expired."); return; }
  if (cargo_weight > vehicle.capacity_kg) {
    alert(`Capacity exceeded by ${(cargo_weight - vehicle.capacity_kg).toFixed(0)} kg — dispatch blocked.`);
    return;
  }

  const code = nextTripCode(db);
  db.trips.push({
    id: nextId(db.trips), code, source, destination, vehicle_id: vehicle.id, driver_id: driver.id,
    cargo_weight, planned_distance, status: "Dispatched", eta: "TBD", odometer_end: null, fuel_used: null,
  });
  vehicle.status = "On Trip";
  driver.status = "On Trip";
  saveDB(db);

  resetTripForm();
  refreshTripOptions();
  refreshLiveBoard();
}

function resetTripForm() {
  ["t-source", "t-destination", "t-cargo", "t-distance"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  const warn = document.getElementById("t-capacity-warning");
  if (warn) warn.textContent = "";
}

function completeTrip(id) {
  const odometer_end = prompt("Final odometer reading (km):");
  const fuel_used = prompt("Fuel consumed (liters):");
  const db = loadDB();
  const trip = db.trips.find((t) => t.id === id);
  if (!trip || trip.status !== "Dispatched") { alert("Only dispatched trips can be completed."); return; }

  trip.status = "Completed";
  trip.odometer_end = odometer_end ? parseFloat(odometer_end) : null;
  trip.fuel_used = fuel_used ? parseFloat(fuel_used) : null;

  const vehicle = db.vehicles.find((v) => v.id === trip.vehicle_id);
  const driver = db.drivers.find((d) => d.id === trip.driver_id);
  if (vehicle) {
    vehicle.status = "Available";
    if (trip.odometer_end) vehicle.odometer = trip.odometer_end;
  }
  if (driver) driver.status = "Available";
  saveDB(db);

  refreshTripOptions();
  refreshLiveBoard();
}

function cancelTrip(id) {
  const db = loadDB();
  const trip = db.trips.find((t) => t.id === id);
  if (!trip) return;
  const wasDispatched = trip.status === "Dispatched";
  trip.status = "Cancelled";
  if (wasDispatched) {
    const vehicle = db.vehicles.find((v) => v.id === trip.vehicle_id);
    const driver = db.drivers.find((d) => d.id === trip.driver_id);
    if (vehicle) vehicle.status = "Available";
    if (driver) driver.status = "Available";
  }
  saveDB(db);
  refreshTripOptions();
  refreshLiveBoard();
}

/* =============================================================================
   MAINTENANCE
============================================================================= */
function pageMaintenance() {
  const body = `
    <div class="two-col">
      <div class="panel" id="maintenance-form-panel">
        <h3>Log Service Record</h3>
      </div>
      <div class="panel">
        <h3>Service Log</h3>
        <table class="data-table">
          <thead><tr><th>Vehicle</th><th>Service</th><th>Cost</th><th>Status</th><th></th></tr></thead>
          <tbody id="maintenance-body"></tbody>
        </table>
      </div>
    </div>`;
  const ctx = bootPage("maintenance", body);
  if (!ctx) return;

  const panel = document.getElementById("maintenance-form-panel");
  if (ctx.perms.maintenance === "edit") {
    panel.insertAdjacentHTML("beforeend", `
      <label>Vehicle</label>
      <select id="m-vehicle"></select>
      <label>Service Type</label><input id="m-service" placeholder="Oil Change">
      <label>Cost</label><input id="m-cost" type="number">
      <label>Date</label><input id="m-date" type="date">
      <label>Status</label>
      <select id="m-status"><option>Active</option></select>
      <button class="btn-primary btn-block" onclick="submitMaintenance()">Save</button>
      <p class="modal-error" id="maintenance-error"></p>`);
  } else {
    panel.insertAdjacentHTML("beforeend", `<p class="muted">You have view-only access to maintenance.</p>`);
  }
  panel.insertAdjacentHTML("beforeend", `
    <div class="flow-note">
      <p><span class="tag tag-green">Available</span> — creating active record →  <span class="tag tag-orange">In Shop</span></p>
      <p><span class="tag tag-orange">In Shop</span> — closing record (not retired) →  <span class="tag tag-green">Available</span></p>
      <p class="rule-note">Note: In Shop vehicles are removed from the dispatch pool.</p>
    </div>`);

  loadMaintenance();
}

function loadMaintenance() {
  const db = loadDB();
  const vSel = document.getElementById("m-vehicle");
  if (vSel) vSel.innerHTML = db.vehicles.map((v) => `<option value="${v.id}">${v.name}</option>`).join("");
  refreshMaintenanceLog();
}

function refreshMaintenanceLog() {
  const db = loadDB();
  document.getElementById("maintenance-body").innerHTML = db.maintenance.map((m) => `
    <tr>
      <td>${vehicleName(db, m.vehicle_id)}</td><td>${m.service_type}</td><td>${fmt(m.cost)}</td>
      <td>${pill(m.status === "Active" ? "In Shop" : "Completed")}</td>
      <td>${m.status === "Active" ? `<button class="btn-secondary" onclick="closeMaintenance(${m.id})">Close</button>` : ""}</td>
    </tr>`).join("");
}

function submitMaintenance() {
  const vehicle_id = parseInt(document.getElementById("m-vehicle").value);
  const service_type = document.getElementById("m-service").value.trim();
  const cost = parseFloat(document.getElementById("m-cost").value || "0");
  const date = document.getElementById("m-date").value;
  const errBox = document.getElementById("maintenance-error");

  const db = loadDB();
  const vehicle = db.vehicles.find((v) => v.id === vehicle_id);
  if (!vehicle) { errBox.textContent = "✕ Vehicle not found."; return; }
  if (vehicle.status === "On Trip") { errBox.textContent = "✕ Vehicle currently on a trip cannot be sent to maintenance."; return; }

  db.maintenance.push({ id: nextId(db.maintenance), vehicle_id, service_type, cost, date, status: "Active" });
  vehicle.status = "In Shop";
  saveDB(db);
  errBox.textContent = "";
  refreshMaintenanceLog();
}

function closeMaintenance(id) {
  const db = loadDB();
  const record = db.maintenance.find((m) => m.id === id);
  if (!record) return;
  record.status = "Closed";
  const vehicle = db.vehicles.find((v) => v.id === record.vehicle_id);
  if (vehicle && vehicle.status !== "Retired") vehicle.status = "Available";
  saveDB(db);
  refreshMaintenanceLog();
}

/* =============================================================================
   FUEL & EXPENSES
============================================================================= */
function pageFuel() {
  const body = `
    <div class="toolbar" id="fuel-toolbar"></div>
    <h3>Fuel Logs</h3>
    <table class="data-table">
      <thead><tr><th>Vehicle</th><th>Date</th><th>Liters</th><th>Fuel Cost</th></tr></thead>
      <tbody id="fuel-body"></tbody>
    </table>
    <h3>Other Expenses (Toll / Misc)</h3>
    <table class="data-table">
      <thead><tr><th>Trip</th><th>Vehicle</th><th>Toll</th><th>Other</th><th>Maint. (linked)</th><th>Total</th></tr></thead>
      <tbody id="expenses-body"></tbody>
    </table>
    <p class="total-cost">Total Operational Cost (auto) = Fuel + Maintenance: <span id="total-cost-value">-</span></p>
    <div class="modal-overlay" id="fuel-modal">
      <div class="modal">
        <h3>Log Fuel</h3>
        <label>Vehicle</label><select id="f-vehicle"></select>
        <label>Date</label><input id="f-date" type="date">
        <label>Liters</label><input id="f-liters" type="number">
        <label>Cost</label><input id="f-cost" type="number">
        <div class="modal-actions">
          <button class="btn-secondary" onclick="closeFuelModal()">Cancel</button>
          <button class="btn-primary" onclick="submitFuel()">Save</button>
        </div>
      </div>
    </div>
    <div class="modal-overlay" id="expense-modal">
      <div class="modal">
        <h3>Add Expense</h3>
        <label>Vehicle</label><select id="e-vehicle"></select>
        <label>Toll</label><input id="e-toll" type="number">
        <label>Other</label><input id="e-other" type="number">
        <div class="modal-actions">
          <button class="btn-secondary" onclick="closeExpenseModal()">Cancel</button>
          <button class="btn-primary" onclick="submitExpense()">Save</button>
        </div>
      </div>
    </div>`;
  const ctx = bootPage("fuel", body);
  if (!ctx) return;
  if (ctx.perms.fuel === "edit") {
    document.getElementById("fuel-toolbar").innerHTML = `
      <button class="btn-primary" onclick="openFuelModal()">+ Log Fuel</button>
      <button class="btn-primary" onclick="openExpenseModal()">+ Add Expense</button>`;
  }
  loadFuelExpenses();
}

function loadFuelExpenses() {
  const db = loadDB();
  ["f-vehicle", "e-vehicle"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = db.vehicles.map((v) => `<option value="${v.id}">${v.name}</option>`).join("");
  });

  document.getElementById("fuel-body").innerHTML = db.fuel_logs.map((f) => `
    <tr><td>${vehicleName(db, f.vehicle_id)}</td><td>${f.date}</td><td>${f.liters} L</td><td>${fmt(f.cost)}</td></tr>
  `).join("");

  const expensesOut = db.expenses.map((e) => {
    const trip = db.trips.find((t) => t.id === e.trip_id);
    const maintTotal = db.maintenance.filter((m) => m.vehicle_id === e.vehicle_id).reduce((s, m) => s + m.cost, 0);
    const total = (e.toll || 0) + (e.other || 0) + maintTotal;
    return { ...e, trip_code: trip ? trip.code : "-", maint_linked: maintTotal, total };
  });

  document.getElementById("expenses-body").innerHTML = expensesOut.map((e) => `
    <tr>
      <td>${e.trip_code}</td><td>${vehicleName(db, e.vehicle_id)}</td><td>${e.toll}</td><td>${e.other}</td>
      <td>${fmt(e.maint_linked)}</td><td>${fmt(e.total)}</td>
    </tr>`).join("");

  const totalFuel = db.fuel_logs.reduce((s, f) => s + f.cost, 0);
  const totalExp = expensesOut.reduce((s, e) => s + e.total, 0);
  document.getElementById("total-cost-value").textContent = fmt(totalFuel + totalExp);
}

function openFuelModal() { document.getElementById("fuel-modal").classList.add("open"); }
function closeFuelModal() { document.getElementById("fuel-modal").classList.remove("open"); }
function submitFuel() {
  const vehicle_id = parseInt(document.getElementById("f-vehicle").value);
  const date = document.getElementById("f-date").value;
  const liters = parseFloat(document.getElementById("f-liters").value || "0");
  const cost = parseFloat(document.getElementById("f-cost").value || "0");
  const db = loadDB();
  db.fuel_logs.push({ id: nextId(db.fuel_logs), vehicle_id, date, liters, cost });
  saveDB(db);
  closeFuelModal();
  loadFuelExpenses();
}

function openExpenseModal() { document.getElementById("expense-modal").classList.add("open"); }
function closeExpenseModal() { document.getElementById("expense-modal").classList.remove("open"); }
function submitExpense() {
  const vehicle_id = parseInt(document.getElementById("e-vehicle").value);
  const toll = parseFloat(document.getElementById("e-toll").value || "0");
  const other = parseFloat(document.getElementById("e-other").value || "0");
  const db = loadDB();
  db.expenses.push({ id: nextId(db.expenses), trip_id: null, vehicle_id, toll, other });
  saveDB(db);
  closeExpenseModal();
  loadFuelExpenses();
}

/* =============================================================================
   ANALYTICS
============================================================================= */
function pageAnalytics() {
  const body = `
    <div class="kpi-grid">
      <div class="kpi-card kpi-blue"><span class="kpi-label">Fuel Efficiency</span><span class="kpi-value" id="a-fuel-eff">-</span></div>
      <div class="kpi-card kpi-green"><span class="kpi-label">Fleet Utilization</span><span class="kpi-value" id="a-utilization">-</span></div>
      <div class="kpi-card kpi-orange"><span class="kpi-label">Operational Cost</span><span class="kpi-value" id="a-op-cost">-</span></div>
      <div class="kpi-card kpi-orange"><span class="kpi-label">Vehicle ROI</span><span class="kpi-value" id="a-roi">-</span></div>
    </div>
    <p class="roi-formula">ROI = (Revenue − (Maintenance + Fuel)) / Acquisition Cost</p>
    <div class="two-col">
      <div class="panel">
        <h3>Monthly Revenue</h3>
        <div class="bar-chart" id="revenue-chart"></div>
      </div>
      <div class="panel">
        <h3>Top Costliest Vehicles</h3>
        <div id="costliest-list"></div>
      </div>
    </div>
    <button class="btn-secondary" onclick="exportCSV()">Export CSV</button>`;
  const ctx = bootPage("analytics", body);
  if (!ctx) return;
  loadAnalytics();
}

function loadAnalytics() {
  const db = loadDB();
  const vehicles = db.vehicles, fuelRows = db.fuel_logs, maintRows = db.maintenance;
  const completedTrips = db.trips.filter((t) => t.status === "Completed");

  const totalLiters = fuelRows.reduce((s, f) => s + f.liters, 0) || 1;
  const completedDistance = completedTrips.reduce((s, t) => s + (t.planned_distance || 0), 0);
  const fuelEfficiency = Math.round(((completedDistance || 353) / totalLiters) * 10) / 10;

  const usable = vehicles.filter((v) => v.status !== "Retired");
  const onTrip = usable.filter((v) => v.status === "On Trip").length;
  const utilization = usable.length ? Math.round((onTrip / usable.length) * 100) : 0;

  const totalFuelCost = fuelRows.reduce((s, f) => s + f.cost, 0);
  const totalMaintCost = maintRows.reduce((s, m) => s + m.cost, 0);
  const operationalCost = totalFuelCost + totalMaintCost;

  const perVehicleCost = {};
  vehicles.forEach((v) => {
    const fuelCost = fuelRows.filter((f) => f.vehicle_id === v.id).reduce((s, f) => s + f.cost, 0);
    const maintCost = maintRows.filter((m) => m.vehicle_id === v.id).reduce((s, m) => s + m.cost, 0);
    perVehicleCost[v.name] = fuelCost + maintCost;
  });
  const topCostly = Object.entries(perVehicleCost).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const revenueEstimate = operationalCost ? operationalCost * 1.6 : 0;
  const acqTotal = vehicles.reduce((s, v) => s + v.acq_cost, 0) || 1;
  const roi = Math.round((((revenueEstimate - operationalCost) / acqTotal) * 100) * 10) / 10;

  const monthlyRevenue = [12000, 15500, 14200, 18700, 16500, 21000, 19800];

  document.getElementById("a-fuel-eff").textContent = fuelEfficiency + " km/l";
  document.getElementById("a-utilization").textContent = utilization + "%";
  document.getElementById("a-op-cost").textContent = fmt(operationalCost);
  document.getElementById("a-roi").textContent = roi + "%";

  const max = Math.max(...monthlyRevenue);
  document.getElementById("revenue-chart").innerHTML = monthlyRevenue.map((v) =>
    `<div class="bar" style="height:${(v / max) * 100}%" title="${v}"></div>`
  ).join("");

  const maxCost = Math.max(...topCostly.map((v) => v[1]), 1);
  document.getElementById("costliest-list").innerHTML = topCostly.map(([name, cost]) => `
    <div class="status-bar-row">
      <span class="label">${name}</span>
      <div class="status-bar-track"><div class="status-bar-fill" style="width:${(cost / maxCost) * 100}%;background:#e0453b"></div></div>
    </div>`).join("");
}

function exportCSV() {
  const db = loadDB();
  let csv = "Vehicle,Reg No,Type,Status,Odometer,Acq Cost\n";
  db.vehicles.forEach((v) => {
    csv += `${v.name},${v.reg_no},${v.type},${v.status},${v.odometer},${v.acq_cost}\n`;
  });
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "transitops_fleet_export.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* =============================================================================
   SETTINGS
============================================================================= */
function pageSettings() {
  const body = `
    <div class="two-col">
      <div class="panel">
        <h3>General</h3>
        <label>Depot Name</label><input id="s-depot" value="Gandhinagar Depot GJ4">
        <label>Currency</label><input id="s-currency" value="INR (₹)">
        <label>Distance Unit</label><input id="s-unit" value="Kilometers">
        <button class="btn-primary" id="s-save-btn" onclick="alert('Settings saved (demo only).')" style="display:none;">Save changes</button>
        <button class="btn-secondary" style="margin-top:12px;" onclick="if(confirm('Reset all demo data back to the original seed values?')){resetDemoData();location.reload();}">Reset Demo Data</button>
      </div>
      <div class="panel">
        <h3>Role-Based Access (RBAC)</h3>
        <table class="data-table">
          <thead><tr><th>Role</th><th>Fleet</th><th>Drivers</th><th>Trips</th><th>Fuel/Exp.</th><th>Analytics</th></tr></thead>
          <tbody>
            <tr><td>Fleet Manager</td><td>✓</td><td>✓</td><td>—</td><td>—</td><td>✓</td></tr>
            <tr><td>Dispatcher</td><td>view</td><td>—</td><td>✓</td><td>—</td><td>—</td></tr>
            <tr><td>Safety Officer</td><td>—</td><td>✓</td><td>view</td><td>—</td><td>—</td></tr>
            <tr><td>Financial Analyst</td><td>view</td><td>—</td><td>—</td><td>✓</td><td>✓</td></tr>
          </tbody>
        </table>
      </div>
    </div>`;
  const ctx = bootPage("settings", body);
  if (!ctx) return;
  const editable = ctx.perms.settings === "edit";
  ["s-depot", "s-currency", "s-unit"].forEach((id) => { document.getElementById(id).disabled = !editable; });
  if (editable) document.getElementById("s-save-btn").style.display = "";
}
