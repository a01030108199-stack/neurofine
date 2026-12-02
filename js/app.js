/**
 * NeuroFine Fleet — Main Interactive Application Controller
 * Brand: NeuroFine Akram Saad | Financial Data Analytics
 */

(function () {
  "use strict";

  let state = NFEngine.loadState();
  let currentView = "dashboard";
  let tripsFilter = { q: "", mode: "all", shortageOnly: false };
  let fuelTab = "fuel";
  let accountsTab = "clients";

  const VIEW_META = {
    dashboard: {
      title: "لوحة التحكم التنفيذية",
      sub: "متابعة فورية لربحية الأسطول، ميزان البسكول، وكشف هدر السولار"
    },
    trips: {
      title: "الرحلات وبوالص الشحن وميزان البسكول",
      sub: "إدارة أوامر النقل، حساب العجز والزيادة تلقائياً، وطباعة البوالص A4"
    },
    fleet: {
      title: "الأسطول وربحية كل سيارة (Vehicle P&L)",
      sub: "تحليل صافي الربح والخسارة لكل شاحنة ومتابعة الرخص والتأمين"
    },
    fuel: {
      title: "مراقبة السولار والصيانة وكشف الهدر",
      sub: "اكتشاف استهلاك السولار غير الطبيعي تلقائياً وإدارة صيانة الأسطول"
    },
    accounts: {
      title: "الحسابات والمستخلصات المالية",
      sub: "حسابات العملاء، مستخلصات مقاولي النقل بعد خصم العجز، وعُهد السائقين"
    },
    reports: {
      title: "التقارير والتصدير لـ Excel و Power BI",
      sub: "تصدير جداول نظيفة جاهزة للتحليل، النسخ الاحتياطي، وإدارة العرض التسويقي"
    }
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const container = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s";
      setTimeout(() => el.remove(), 260);
    }, 3000);
  }

  function openModal(title, bodyHtml, onReady) {
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").innerHTML = bodyHtml;
    document.getElementById("modalBackdrop").hidden = false;
    if (typeof onReady === "function") onReady();
  }

  function closeModal() {
    document.getElementById("modalBackdrop").hidden = true;
    document.getElementById("modalBody").innerHTML = "";
  }

  function updateGlobalBadges() {
    const kpis = NFEngine.calcDashboardKPIs(state);
    const alertsCountEl = document.getElementById("alertsCount");
    if (alertsCountEl) {
      alertsCountEl.textContent = kpis.alerts.length;
      alertsCountEl.style.display = kpis.alerts.length > 0 ? "inline-flex" : "none";
    }
    const fuelBadge = document.getElementById("fuelAnomalyBadge");
    if (fuelBadge) {
      fuelBadge.textContent = kpis.fuelAnomaliesCount;
      fuelBadge.hidden = kpis.fuelAnomaliesCount === 0;
    }
    document.querySelectorAll(".curr-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.curr === (state.meta.currency || "EGP"));
    });
  }

  function navigate(view) {
    currentView = view;
    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === view);
    });
    const meta = VIEW_META[view] || VIEW_META.dashboard;
    document.getElementById("pageTitle").textContent = meta.title;
    document.getElementById("pageSubtitle").textContent = meta.sub;
    document.getElementById("sidebar").classList.remove("open");
    renderCurrentView();
  }

  function renderCurrentView() {
    updateGlobalBadges();
    const root = document.getElementById("mainContent");
    if (currentView === "dashboard") renderDashboard(root);
    else if (currentView === "trips") renderTrips(root);
    else if (currentView === "fleet") renderFleet(root);
    else if (currentView === "fuel") renderFuel(root);
    else if (currentView === "accounts") renderAccounts(root);
    else if (currentView === "reports") renderReports(root);
  }

  /* ==================== 1. DASHBOARD ==================== */
  function renderDashboard(root) {
    const kpis = NFEngine.calcDashboardKPIs(state);
    const fleetPnL = NFEngine.calcFleetPnL(state);
    const topAlerts = kpis.alerts.slice(0, 3);
    const recentTrips = [...state.trips].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

    const alertsHtml = topAlerts.length ? `
      <div class="alerts-strip">
        ${topAlerts.map(a => `
          <div class="alert-item alert-${a.severity}">
            <div>
              <span>${a.severity === "danger" ? "🚨" : "⚠️"}</span>
              <strong>${esc(a.title)}:</strong> ${esc(a.detail)}
            </div>
            <span class="badge badge-${a.severity}">${esc(a.category)}</span>
          </div>
        `).join("")}
      </div>
    ` : "";

    root.innerHTML = `
      <section class="kpi-grid">
        <div class="kpi-card" style="--kpi-accent:#0ea5e9;">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي إيرادات النولون</span>
            <span class="kpi-icon">💰</span>
          </div>
          <div class="kpi-value">${NFEngine.formatMoney(kpis.totalRevenue, state)}</div>
          <div class="kpi-meta">من إجمالي ${state.trips.length} رحلة وبوليصة شحن</div>
        </div>

        <div class="kpi-card" style="--kpi-accent:#f59e0b;">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي مصاريف التشغيل</span>
            <span class="kpi-icon">🧾</span>
          </div>
          <div class="kpi-value">${NFEngine.formatMoney(kpis.totalExpenses, state)}</div>
          <div class="kpi-meta">متوسط تكلفة الطن: ${NFEngine.formatMoney(kpis.costPerTon, state)}</div>
        </div>

        <div class="kpi-card" style="--kpi-accent:#10b981;">
          <div class="kpi-top">
            <span class="kpi-label">صافي الربح التشغيلي</span>
            <span class="kpi-icon">📈</span>
          </div>
          <div class="kpi-value ${kpis.netProfit >= 0 ? "text-emerald" : "text-danger"}">${NFEngine.formatMoney(kpis.netProfit, state)}</div>
          <div class="kpi-meta">هامش الربح الصافي: <strong class="text-emerald">${kpis.profitMarginPct.toFixed(1)}%</strong></div>
        </div>

        <div class="kpi-card" style="--kpi-accent:#8b5cf6;">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي الأطنان المنقولة</span>
            <span class="kpi-icon">⚖️</span>
          </div>
          <div class="kpi-value">${kpis.totalTons.toLocaleString("en-US")} طن</div>
          <div class="kpi-meta">خصم عجز بسكول: <strong class="text-gold">${NFEngine.formatMoney(kpis.totalShortageDeductions, state)}</strong></div>
        </div>

        <div class="kpi-card" style="--kpi-accent:#ef4444;">
          <div class="kpi-top">
            <span class="kpi-label">تنبيهات هدر السولار والرخص</span>
            <span class="kpi-icon">🚨</span>
          </div>
          <div class="kpi-value text-danger">${kpis.alerts.length} تنبيه</div>
          <div class="kpi-meta">هدر سولار مكتشف: <strong class="text-danger">${NFEngine.formatMoney(kpis.totalWastedFuelCost, state)}</strong></div>
        </div>
      </section>

      ${alertsHtml}

      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">📊 الأداء المالي الشهري</div>
              <div class="card-subtitle">مقارنة إيرادات النولون بمصاريف التشغيل وصافي الربح</div>
            </div>
          </div>
          <div class="card-body"><div class="chart-box" id="chartMonthly"></div></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">🏆 ربحية كل سيارة بالملّيم (Vehicle P&amp;L)</div>
              <div class="card-subtitle">ترتيب الشاحنات من الأعلى ربحية إلى الأقل</div>
            </div>
            <button class="btn btn-secondary btn-sm" id="dashGoFleetBtn">تفاصيل الأسطول</button>
          </div>
          <div class="card-body"><div class="chart-box" id="chartVehicleProfit"></div></div>
        </div>
      </section>

      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">🍩 هيكل مصاريف التشغيل</div>
              <div class="card-subtitle">توزيع التكاليف بين السولار، المقاولين، الصيانة، والعمولات</div>
            </div>
          </div>
          <div class="card-body"><div class="chart-box" id="chartCostDonut"></div></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">⛽ مراقبة استهلاك السولار (لتر / 100 كم)</div>
              <div class="card-subtitle">الفعلي مقابل المعيار القياسي لاكتشاف التسريب والأعطال</div>
            </div>
            <button class="btn btn-secondary btn-sm" id="dashGoFuelBtn">سجل السولار</button>
          </div>
          <div class="card-body"><div class="chart-box" id="chartFuelEff"></div></div>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">🚛 أحدث الرحلات وبوالص الشحن</div>
            <div class="card-subtitle">أحدث 6 حركات نقل مسجلة على النظام</div>
          </div>
          <button class="btn btn-secondary btn-sm" id="dashGoTripsBtn">عرض كل الرحلات</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>البوليصة</th>
                <th>التاريخ</th>
                <th>العميل</th>
                <th>خط السير</th>
                <th>وزن القيام / الوصول</th>
                <th>العجز</th>
                <th>إجمالي النولون</th>
                <th>الحالة</th>
                <th>طباعة</th>
              </tr>
            </thead>
            <tbody>
              ${recentTrips.map(t => {
                const m = NFEngine.calcTripMetrics(t, state);
                const client = state.clients.find(c => c.id === t.clientId);
                return `
                  <tr>
                    <td><strong>${esc(t.waybillNo)}</strong></td>
                    <td>${esc(t.date)}</td>
                    <td>${esc(client ? client.name : "—")}</td>
                    <td>${esc(t.origin)} ← ${esc(t.destination)}</td>
                    <td>${t.loadWeight.toFixed(2)} / ${t.unloadWeight.toFixed(2)} طن</td>
                    <td>
                      ${m.hasExcessShortage
                        ? `<span class="badge badge-danger">عجز ${m.shortageTons} طن (خصم ${NFEngine.formatMoney(m.shortageDeduction, state)})</span>`
                        : `<span class="badge badge-success">${m.shortageTons} طن (مسموح)</span>`}
                    </td>
                    <td><strong>${NFEngine.formatMoney(m.grossRevenue, state)}</strong></td>
                    <td><span class="badge ${t.status === "مكتملة" ? "badge-success" : "badge-info"}">${esc(t.status)}</span></td>
                    <td><button class="btn btn-secondary btn-sm print-waybill-btn" data-id="${t.id}">🖨️ A4</button></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    NFCharts.renderMonthlyPerformance(document.getElementById("chartMonthly"), kpis.monthlySeries, state);
    NFCharts.renderVehicleProfitChart(document.getElementById("chartVehicleProfit"), fleetPnL, state);
    NFCharts.renderCostDonut(document.getElementById("chartCostDonut"), kpis, state);
    NFCharts.renderFuelEfficiencyChart(document.getElementById("chartFuelEff"), fleetPnL);

    document.getElementById("dashGoFleetBtn").onclick = () => navigate("fleet");
    document.getElementById("dashGoFuelBtn").onclick = () => navigate("fuel");
    document.getElementById("dashGoTripsBtn").onclick = () => navigate("trips");
    root.querySelectorAll(".print-waybill-btn").forEach(btn => {
      btn.onclick = () => NFExportPrint.printWaybill(btn.dataset.id, state);
    });
  }

  /* ==================== 2. TRIPS & WEIGHBRIDGE ==================== */
  function renderTrips(root) {
    const q = tripsFilter.q.trim().toLowerCase();
    const filtered = state.trips.filter(t => {
      if (tripsFilter.mode !== "all" && t.mode !== tripsFilter.mode) return false;
      const m = NFEngine.calcTripMetrics(t, state);
      if (tripsFilter.shortageOnly && !m.hasExcessShortage) return false;
      if (q) {
        const client = state.clients.find(c => c.id === t.clientId);
        const hay = `${t.waybillNo} ${t.origin} ${t.destination} ${t.commodity} ${client ? client.name : ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));

    const totalRev = filtered.reduce((s, t) => s + NFEngine.calcTripMetrics(t, state).grossRevenue, 0);
    const totalTons = filtered.reduce((s, t) => s + NFEngine.calcTripMetrics(t, state).billableWeight, 0);
    const totalDed = filtered.reduce((s, t) => s + NFEngine.calcTripMetrics(t, state).shortageDeduction, 0);

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card" style="--kpi-accent:#0ea5e9;">
          <div class="kpi-top"><span class="kpi-label">عدد الرحلات المعروضة</span><span class="kpi-icon">📋</span></div>
          <div class="kpi-value">${filtered.length} رحلة</div>
        </div>
        <div class="kpi-card" style="--kpi-accent:#8b5cf6;">
          <div class="kpi-top"><span class="kpi-label">إجمالي الأوزان الواصلة</span><span class="kpi-icon">⚖️</span></div>
          <div class="kpi-value">${totalTons.toFixed(1)} طن</div>
        </div>
        <div class="kpi-card" style="--kpi-accent:#10b981;">
          <div class="kpi-top"><span class="kpi-label">إجمالي إيراد النولون</span><span class="kpi-icon">💵</span></div>
          <div class="kpi-value text-emerald">${NFEngine.formatMoney(totalRev, state)}</div>
        </div>
        <div class="kpi-card" style="--kpi-accent:#ef4444;">
          <div class="kpi-top"><span class="kpi-label">إجمالي خصومات العجز الزائد</span><span class="kpi-icon">⚠️</span></div>
          <div class="kpi-value text-danger">${NFEngine.formatMoney(totalDed, state)}</div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div class="filter-group">
            <input type="text" class="input" id="tripSearchInput" placeholder="بحث بالبوليصة، العميل، الصنف، خط السير..." value="${esc(tripsFilter.q)}" style="min-width:240px;" />
            <select class="select" id="tripModeFilter">
              <option value="all" ${tripsFilter.mode === "all" ? "selected" : ""}>كل أنواع التشغيل</option>
              <option value="fleet" ${tripsFilter.mode === "fleet" ? "selected" : ""}>أسطول الشركة</option>
              <option value="contractor" ${tripsFilter.mode === "contractor" ? "selected" : ""}>مقاولي نقل بالباطن</option>
            </select>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.84rem;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="tripShortageOnly" ${tripsFilter.shortageOnly ? "checked" : ""} />
              رحلات بها عجز مخصوم فقط
            </label>
          </div>
          <div class="filter-group">
            <button class="btn btn-secondary btn-sm" id="exportTripsQuickBtn">📥 تصدير Excel</button>
            <button class="btn btn-primary btn-sm" id="openAddTripModalBtn">+ رحلة وبوليصة جديدة</button>
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>البوليصة والتاريخ</th>
                <th>العميل والصنف</th>
                <th>التنفيذ</th>
                <th>خط السير</th>
                <th>بسكول القيام / الوصول</th>
                <th>العجز وخصم الميزان</th>
                <th>النولون</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(t => {
                const m = NFEngine.calcTripMetrics(t, state);
                const client = state.clients.find(c => c.id === t.clientId);
                const veh = state.vehicles.find(v => v.id === t.vehicleId);
                const cont = state.contractors.find(k => k.id === t.contractorId);
                return `
                  <tr>
                    <td><strong>${esc(t.waybillNo)}</strong><br/><small style="color:var(--text-muted);">${esc(t.date)}</small></td>
                    <td><strong>${esc(client ? client.name : "—")}</strong><br/><small style="color:var(--text-muted);">${esc(t.commodity)}</small></td>
                    <td>
                      ${t.mode === "contractor"
                        ? `<span class="badge badge-purple">مقاول</span><br/><small>${esc(cont ? cont.name : "—")}</small>`
                        : `<span class="badge badge-info">أسطول</span><br/><small>${esc(veh ? veh.plate : "—")}</small>`}
                    </td>
                    <td>${esc(t.origin)}<br/><small style="color:var(--text-muted);">← ${esc(t.destination)}</small></td>
                    <td>
                      <div>قيام: <strong>${t.loadWeight.toFixed(2)}</strong> طن</div>
                      <div>وصول: <strong>${t.unloadWeight.toFixed(2)}</strong> طن</div>
                    </td>
                    <td>
                      ${m.hasExcessShortage
                        ? `<span class="badge badge-danger">عجز ${m.shortageTons} طن (${m.shortagePct.toFixed(2)}%)</span><div class="text-danger" style="font-size:0.78rem;margin-top:3px;">خصم: ${NFEngine.formatMoney(m.shortageDeduction, state)}</div>`
                        : `<span class="badge badge-success">${m.shortageTons} طن (${m.shortagePct.toFixed(2)}%) — مسموح</span>`}
                    </td>
                    <td><strong>${NFEngine.formatMoney(m.grossRevenue, state)}</strong></td>
                    <td>
                      <button class="badge ${t.status === "مكتملة" ? "badge-success" : "badge-warning"} toggle-trip-status" data-id="${t.id}" style="border:none;cursor:pointer;" title="اضغط لتغيير الحالة">
                        ${esc(t.status)}
                      </button>
                    </td>
                    <td>
                      <div style="display:flex;gap:5px;">
                        <button class="btn btn-secondary btn-sm print-wb" data-id="${t.id}" title="طباعة بوليصة A4">🖨️</button>
                        <button class="btn btn-danger-outline btn-sm del-trip" data-id="${t.id}" title="حذف">🗑️</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("") || `<tr><td colspan="9" style="text-align:center;padding:28px;color:var(--text-muted);">لا توجد رحلات مطابقة للبحث</td></tr>`}
            </tbody>
          </table>
        </div>
      </section>
    `;

    document.getElementById("tripSearchInput").oninput = e => { tripsFilter.q = e.target.value; renderTrips(root); };
    document.getElementById("tripModeFilter").onchange = e => { tripsFilter.mode = e.target.value; renderTrips(root); };
    document.getElementById("tripShortageOnly").onchange = e => { tripsFilter.shortageOnly = e.target.checked; renderTrips(root); };
    document.getElementById("openAddTripModalBtn").onclick = openAddTripModal;
    document.getElementById("exportTripsQuickBtn").onclick = () => { NFExportPrint.exportTripsCSV(state); showToast("تم تصدير جدول الرحلات والبسكول لملف Excel بنجاح"); };

    root.querySelectorAll(".print-wb").forEach(b => b.onclick = () => NFExportPrint.printWaybill(b.dataset.id, state));
    root.querySelectorAll(".toggle-trip-status").forEach(b => {
      b.onclick = () => {
        const trip = state.trips.find(x => x.id === b.dataset.id);
        if (trip) {
          trip.status = trip.status === "مكتملة" ? "قيد التنفيذ" : "مكتملة";
          NFEngine.saveState(state);
          renderTrips(root);
          showToast(`تم تحديث حالة البوليصة ${trip.waybillNo} إلى "${trip.status}"`);
        }
      };
    });
    root.querySelectorAll(".del-trip").forEach(b => {
      b.onclick = () => {
        state.trips = state.trips.filter(x => x.id !== b.dataset.id);
        NFEngine.saveState(state);
        renderCurrentView();
        showToast("تم حذف الرحلة وتحديث الحسابات تلقائياً");
      };
    });
  }

  /* ==================== 3. FLEET & VEHICLE P&L ==================== */
  function renderFleet(root) {
    const fleetPnL = NFEngine.calcFleetPnL(state);
    const best = [...fleetPnL].sort((a, b) => b.netProfit - a.netProfit)[0];
    const worst = [...fleetPnL].sort((a, b) => a.netProfit - b.netProfit)[0];

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card" style="--kpi-accent:#0ea5e9;">
          <div class="kpi-top"><span class="kpi-label">إجمالي شاحنات الأسطول</span><span class="kpi-icon">🚛</span></div>
          <div class="kpi-value">${state.vehicles.length} شاحنة</div>
          <div class="kpi-meta">متاحة: ${state.vehicles.filter(v => v.status === "متاحة").length} | في رحلة: ${state.vehicles.filter(v => v.status === "في رحلة").length}</div>
        </div>
        <div class="kpi-card" style="--kpi-accent:#10b981;">
          <div class="kpi-top"><span class="kpi-label">أعلى سيارة ربحية</span><span class="kpi-icon">🏆</span></div>
          <div class="kpi-value text-emerald">${best ? esc(best.vehicle.plate) : "—"}</div>
          <div class="kpi-meta">صافي الربح: ${best ? NFEngine.formatMoney(best.netProfit, state) : "—"}</div>
        </div>
        <div class="kpi-card" style="--kpi-accent:#ef4444;">
          <div class="kpi-top"><span class="kpi-label">سيارة تحتاج مراجعة مالية</span><span class="kpi-icon">📉</span></div>
          <div class="kpi-value text-danger">${worst ? esc(worst.vehicle.plate) : "—"}</div>
          <div class="kpi-meta">صافي الربح: ${worst ? NFEngine.formatMoney(worst.netProfit, state) : "—"}</div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">📊 جدول الأرباح والخسائر لكل سيارة (Vehicle P&amp;L)</div>
            <div class="card-subtitle">صافي الربح = إيراد النولون − (السولار + الصيانة + مصاريف الطريق وعمولة السائق)</div>
          </div>
          <div class="filter-group">
            <button class="btn btn-secondary btn-sm" id="printFleetBtn">🖨️ طباعة التقرير A4</button>
            <button class="btn btn-primary btn-sm" id="addVehicleBtn">+ إضافة سيارة جديدة</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>السيارة والموديل</th>
                <th>الرحلات / الأطنان</th>
                <th>إيراد النولون</th>
                <th>السولار</th>
                <th>الصيانة</th>
                <th>طريق وعمولات</th>
                <th>صافي الربح</th>
                <th>الهامش</th>
                <th>السولار / 100كم</th>
              </tr>
            </thead>
            <tbody>
              ${fleetPnL.map(r => `
                <tr>
                  <td><span class="plate-pill">${esc(r.vehicle.plate)}</span><div style="font-size:0.78rem;color:var(--text-muted);margin-top:3px;">${esc(r.vehicle.model)}</div></td>
                  <td>${r.tripsCount} رحلة<br/><small style="color:var(--text-muted);">${r.totalTons} طن</small></td>
                  <td><strong>${NFEngine.formatMoney(r.revenue, state)}</strong></td>
                  <td>${NFEngine.formatMoney(r.fuelCost, state)}</td>
                  <td>${NFEngine.formatMoney(r.maintenanceCost, state)}</td>
                  <td>${NFEngine.formatMoney(r.roadAndComm, state)}</td>
                  <td class="${r.netProfit >= 0 ? "text-emerald" : "text-danger"}">${NFEngine.formatMoney(r.netProfit, state)}</td>
                  <td><span class="badge ${r.profitMarginPct >= 30 ? "badge-success" : r.profitMarginPct >= 0 ? "badge-warning" : "badge-danger"}">${r.profitMarginPct.toFixed(1)}%</span></td>
                  <td>
                    <span class="badge ${r.avgFuelPer100Km > r.standardFuel * 1.12 ? "badge-danger" : "badge-success"}">
                      ${r.avgFuelPer100Km} / معيار ${r.standardFuel}
                    </span>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="grid-3">
        ${fleetPnL.map(r => {
          const statusClass = r.vehicle.status === "متاحة" ? "badge-success" : r.vehicle.status === "في رحلة" ? "badge-info" : "badge-danger";
          return `
            <div class="fleet-card">
              <div class="fleet-card-head">
                <div>
                  <span class="plate-pill">${esc(r.vehicle.plate)}</span>
                  <div style="font-weight:800;margin-top:6px;font-size:0.92rem;">${esc(r.vehicle.model)}</div>
                  <div style="font-size:0.78rem;color:var(--text-muted);">السائق: ${esc(r.driverName)}</div>
                </div>
                <span class="badge ${statusClass}">${esc(r.vehicle.status)}</span>
              </div>
              <div class="fleet-metrics">
                <div><div class="fleet-metric-label">العداد الحالي</div><div class="fleet-metric-val">${r.vehicle.odometerKm.toLocaleString("en-US")} كم</div></div>
                <div><div class="fleet-metric-label">الحمولة القصوى</div><div class="fleet-metric-val">${r.vehicle.capacityTons} طن</div></div>
                <div><div class="fleet-metric-label">انتهاء الرخصة</div><div class="fleet-metric-val ${r.licenseDays <= 30 ? "text-danger" : ""}">${esc(r.vehicle.licenseExpiry)} ${r.licenseDays <= 30 ? `(${r.licenseDays} يوم!)` : ""}</div></div>
                <div><div class="fleet-metric-label">صافي الربح</div><div class="fleet-metric-val ${r.netProfit >= 0 ? "text-emerald" : "text-danger"}">${NFEngine.formatMoney(r.netProfit, state)}</div></div>
              </div>
            </div>
          `;
        }).join("")}
      </section>
    `;

    document.getElementById("printFleetBtn").onclick = () => NFExportPrint.printFleetPnLReport(state);
    document.getElementById("addVehicleBtn").onclick = openAddVehicleModal;
  }

  /* ==================== 4. FUEL & MAINTENANCE ==================== */
  function renderFuel(root) {
    const kpis = NFEngine.calcDashboardKPIs(state);
    const sortedFuel = [...state.fuelLogs].sort((a, b) => b.date.localeCompare(a.date));
    const sortedMaint = [...state.maintenanceLogs].sort((a, b) => b.date.localeCompare(a.date));

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card" style="--kpi-accent:#f59e0b;">
          <div class="kpi-top"><span class="kpi-label">إجمالي تكلفة السولار</span><span class="kpi-icon">⛽</span></div>
          <div class="kpi-value">${NFEngine.formatMoney(kpis.totalFuelCost, state)}</div>
          <div class="kpi-meta">${state.fuelLogs.length} عملية تفويل مسجلة</div>
        </div>
        <div class="kpi-card" style="--kpi-accent:#ef4444;">
          <div class="kpi-top"><span class="kpi-label">تنبيهات هدر / تسريب سولار</span><span class="kpi-icon">🚨</span></div>
          <div class="kpi-value text-danger">${kpis.fuelAnomaliesCount} حالة</div>
          <div class="kpi-meta">تجاوزت المعيار بأكثر من ${state.meta.fuelAnomalyThresholdPct}%</div>
        </div>
        <div class="kpi-card" style="--kpi-accent:#dc2626;">
          <div class="kpi-top"><span class="kpi-label">قيمة الهدر المكتشف</span><span class="kpi-icon">💸</span></div>
          <div class="kpi-value text-danger">${NFEngine.formatMoney(kpis.totalWastedFuelCost, state)}</div>
          <div class="kpi-meta">تكلفة لترات زائدة عن المعدل الطبيعي</div>
        </div>
        <div class="kpi-card" style="--kpi-accent:#8b5cf6;">
          <div class="kpi-top"><span class="kpi-label">إجمالي مصاريف الصيانة</span><span class="kpi-icon">🔧</span></div>
          <div class="kpi-value">${NFEngine.formatMoney(kpis.totalMaintenanceCost, state)}</div>
          <div class="kpi-meta">${state.maintenanceLogs.length} أمر صيانة وإصلاح</div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div class="tabs">
            <button class="tab-btn ${fuelTab === "fuel" ? "active" : ""}" data-tab="fuel">⛽ مراقبة السولار وكشف الهدر</button>
            <button class="tab-btn ${fuelTab === "maint" ? "active" : ""}" data-tab="maint">🔧 سجل الصيانة وقطع الغيار</button>
          </div>
          <div class="filter-group">
            <button class="btn btn-gold btn-sm" id="addFuelBtn">+ تسجيل تفويل سولار</button>
            <button class="btn btn-primary btn-sm" id="addMaintBtn">+ تسجيل أمر صيانة</button>
          </div>
        </div>

        <div class="table-wrap">
          ${fuelTab === "fuel" ? `
            <table>
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>السيارة والسائق</th>
                  <th>المسافة (كم)</th>
                  <th>اللترات والتكلفة</th>
                  <th>المعدل الفعلي / القياسي</th>
                  <th>حالة الرقابة الذكية</th>
                  <th>المحطة</th>
                </tr>
              </thead>
              <tbody>
                ${sortedFuel.map(f => {
                  const fm = NFEngine.calcFuelMetrics(f, state);
                  const veh = state.vehicles.find(v => v.id === f.vehicleId);
                  const drv = state.drivers.find(d => d.id === f.driverId);
                  return `
                    <tr>
                      <td>${esc(f.date)}</td>
                      <td><strong>${esc(veh ? veh.plate : f.vehicleId)}</strong><br/><small style="color:var(--text-muted);">${esc(drv ? drv.name : "—")}</small></td>
                      <td>${f.distanceKm} كم</td>
                      <td><strong>${f.liters} لتر</strong><br/><small style="color:var(--text-muted);">${NFEngine.formatMoney(fm.cost, state)}</small></td>
                      <td><strong>${fm.litersPer100Km.toFixed(1)}</strong> / ${fm.standard} لتر<br/><small style="color:${fm.isAnomaly ? '#dc2626' : 'var(--text-muted)'};">انحراف ${fm.variancePct >= 0 ? "+" : ""}${fm.variancePct.toFixed(1)}%</small></td>
                      <td>
                        ${fm.isAnomaly
                          ? `<span class="badge badge-danger">🚨 تنبيه هدر (+${fm.wastedLiters} لتر)</span>`
                          : `<span class="badge badge-success">✅ استهلاك طبيعي</span>`}
                      </td>
                      <td><small>${esc(f.station)}</small></td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          ` : `
            <table>
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>السيارة</th>
                  <th>نوع الصيانة</th>
                  <th>التكلفة</th>
                  <th>الورشة / المركز</th>
                  <th>ملاحظات فنية</th>
                </tr>
              </thead>
              <tbody>
                ${sortedMaint.map(m => {
                  const veh = state.vehicles.find(v => v.id === m.vehicleId);
                  return `
                    <tr>
                      <td>${esc(m.date)}</td>
                      <td><span class="plate-pill">${esc(veh ? veh.plate : m.vehicleId)}</span></td>
                      <td><strong>${esc(m.type)}</strong></td>
                      <td class="text-danger">${NFEngine.formatMoney(m.cost, state)}</td>
                      <td>${esc(m.workshop)}</td>
                      <td><small style="color:var(--text-muted);">${esc(m.notes)}</small></td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          `}
        </div>
      </section>
    `;

    root.querySelectorAll(".tab-btn").forEach(b => {
      b.onclick = () => { fuelTab = b.dataset.tab; renderFuel(root); };
    });
    document.getElementById("addFuelBtn").onclick = openAddFuelModal;
    document.getElementById("addMaintBtn").onclick = openAddMaintModal;
  }

  /* ==================== 5. ACCOUNTS & SETTLEMENTS ==================== */
  function renderAccounts(root) {
    const ledgers = NFEngine.calcLedgers(state);
    const totalReceivables = ledgers.clients.reduce((s, c) => s + c.balance, 0);
    const totalPayables = ledgers.contractors.reduce((s, k) => s + k.balance, 0);
    const totalDriverComm = ledgers.drivers.reduce((s, d) => s + d.netDue, 0);

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card" style="--kpi-accent:#0ea5e9;">
          <div class="kpi-top"><span class="kpi-label">مستحقات لنا عند العملاء</span><span class="kpi-icon">📥</span></div>
          <div class="kpi-value text-emerald">${NFEngine.formatMoney(totalReceivables, state)}</div>
          <div class="kpi-meta">${ledgers.clients.length} عملاء نشطين</div>
        </div>
        <div class="kpi-card" style="--kpi-accent:#8b5cf6;">
          <div class="kpi-top"><span class="kpi-label">مستحقات مقاولي النقل</span><span class="kpi-icon">📤</span></div>
          <div class="kpi-value text-gold">${NFEngine.formatMoney(totalPayables, state)}</div>
          <div class="kpi-meta">صافي بعد خصم العجز الزائد</div>
        </div>
        <div class="kpi-card" style="--kpi-accent:#10b981;">
          <div class="kpi-top"><span class="kpi-label">صافي مستحقات السائقين</span><span class="kpi-icon">🧑‍✈️</span></div>
          <div class="kpi-value">${NFEngine.formatMoney(totalDriverComm, state)}</div>
          <div class="kpi-meta">العمولات مطروحاً منها خصم العجز</div>
        </div>
      </div>

      <section class="card">
        <div class="card-header">
          <div class="tabs">
            <button class="tab-btn ${accountsTab === "clients" ? "active" : ""}" data-tab="clients">🏢 حسابات العملاء</button>
            <button class="tab-btn ${accountsTab === "contractors" ? "active" : ""}" data-tab="contractors">🤝 مستخلصات مقاولي النقل</button>
            <button class="tab-btn ${accountsTab === "drivers" ? "active" : ""}" data-tab="drivers">🧑‍✈️ السائقون والعُهد</button>
          </div>
          <button class="btn btn-primary btn-sm" id="addPaymentBtn">+ تسجيل دفعة تحصيل / سداد</button>
        </div>

        <div class="table-wrap">
          ${accountsTab === "clients" ? `
            <table>
              <thead>
                <tr>
                  <th>العميل</th><th>القطاع</th><th>الرحلات / الأطنان</th>
                  <th>إجمالي الفواتير</th><th>المحصل</th><th>الرصيد المستحق</th><th>كشف حساب</th>
                </tr>
              </thead>
              <tbody>
                ${ledgers.clients.map(c => `
                  <tr>
                    <td><strong>${esc(c.name)}</strong><br/><small style="color:var(--text-muted);">${esc(c.phone)}</small></td>
                    <td><span class="badge badge-info">${esc(c.sector)}</span></td>
                    <td>${c.tripsCount} رحلة (${c.totalTons} طن)</td>
                    <td><strong>${NFEngine.formatMoney(c.totalBilled, state)}</strong></td>
                    <td class="text-emerald">${NFEngine.formatMoney(c.totalPaid, state)}</td>
                    <td class="${c.balance > 0 ? "text-gold" : "text-emerald"}">${NFEngine.formatMoney(c.balance, state)}</td>
                    <td><button class="btn btn-secondary btn-sm print-stmt" data-type="client" data-id="${c.id}">🖨️ كشف حساب A4</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          ` : accountsTab === "contractors" ? `
            <table>
              <thead>
                <tr>
                  <th>مقاول النقل</th><th>المسؤول</th><th>الرحلات</th>
                  <th>إجمالي النولون</th><th>خصم العجز</th><th>صافي المستخلص</th><th>المدفوع</th><th>المتبقي</th><th>طباعة</th>
                </tr>
              </thead>
              <tbody>
                ${ledgers.contractors.map(k => `
                  <tr>
                    <td><strong>${esc(k.name)}</strong></td>
                    <td>${esc(k.contact)}<br/><small style="color:var(--text-muted);">${esc(k.phone)}</small></td>
                    <td>${k.tripsCount}</td>
                    <td>${NFEngine.formatMoney(k.grossFreight, state)}</td>
                    <td class="text-danger">${NFEngine.formatMoney(k.shortageDeductions, state)}</td>
                    <td><strong>${NFEngine.formatMoney(k.netPayable, state)}</strong></td>
                    <td class="text-emerald">${NFEngine.formatMoney(k.totalPaid, state)}</td>
                    <td class="text-gold">${NFEngine.formatMoney(k.balance, state)}</td>
                    <td><button class="btn btn-secondary btn-sm print-stmt" data-type="contractor" data-id="${k.id}">🖨️ مستخلص A4</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          ` : `
            <table>
              <thead>
                <tr>
                  <th>السائق</th><th>السيارة</th><th>عدد الرحلات</th>
                  <th>إجمالي العمولات</th><th>عُهد ومصاريف طريق</th><th>خصم عجز</th><th>صافي مستحق السائق</th>
                </tr>
              </thead>
              <tbody>
                ${ledgers.drivers.map(d => `
                  <tr>
                    <td><strong>${esc(d.name)}</strong><br/><small style="color:var(--text-muted);">${esc(d.phone)}</small></td>
                    <td><span class="plate-pill">${esc(d.vehiclePlate)}</span></td>
                    <td>${d.tripsCount} رحلة</td>
                    <td class="text-emerald">${NFEngine.formatMoney(d.totalCommissions, state)}</td>
                    <td>${NFEngine.formatMoney(d.totalRoadAdvances, state)}</td>
                    <td class="text-danger">${NFEngine.formatMoney(d.shortageDeductions, state)}</td>
                    <td><strong>${NFEngine.formatMoney(d.netDue, state)}</strong></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          `}
        </div>
      </section>
    `;

    root.querySelectorAll(".tab-btn").forEach(b => {
      b.onclick = () => { accountsTab = b.dataset.tab; renderAccounts(root); };
    });
    document.getElementById("addPaymentBtn").onclick = openAddPaymentModal;
    root.querySelectorAll(".print-stmt").forEach(b => {
      b.onclick = () => NFExportPrint.printAccountStatement(b.dataset.type, b.dataset.id, state);
    });
  }

  /* ==================== 6. REPORTS & POWER BI ==================== */
  function renderReports(root) {
    root.innerHTML = `
      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">📥 تصدير جداول نظيفة لـ Microsoft Excel و Power BI</div>
            <div class="card-subtitle">ملفات CSV بترميز UTF-8 BOM تفتح بالعربي السليم مباشرة وجاهزة لبناء نموذج Star Schema في Power BI</div>
          </div>
        </div>
        <div class="card-body grid-2">
          <div class="export-card">
            <div>
              <h4>🚛 جدول الرحلات وميزان البسكول (Fact_Trips)</h4>
              <p style="font-size:0.82rem;color:var(--text-muted);margin-top:4px;">كل البوالص، أوزان القيام والوصول، نسب العجز والخصومات، وإيرادات النولون.</p>
            </div>
            <button class="btn btn-primary btn-sm" id="expTripsBtn">تحميل NeuroFine_Trips_Weighbridge.csv</button>
          </div>
          <div class="export-card">
            <div>
              <h4>🏆 جدول ربحية السيارات (Fact_Fleet_PnL)</h4>
              <p style="font-size:0.82rem;color:var(--text-muted);margin-top:4px;">ملخص إيرادات وتكاليف وصافي ربح وهامش وكفاءة سولار كل شاحنة.</p>
            </div>
            <button class="btn btn-primary btn-sm" id="expFleetBtn">تحميل NeuroFine_Fleet_PnL.csv</button>
          </div>
          <div class="export-card">
            <div>
              <h4>⛽ جدول مراقبة السولار وكشف الهدر (Fact_Fuel)</h4>
              <p style="font-size:0.82rem;color:var(--text-muted);margin-top:4px;">حركات التفويل، معدل الاستهلاك الفعلي مقابل المعيار، وتصنيف حالات الهدر.</p>
            </div>
            <button class="btn btn-primary btn-sm" id="expFuelBtn">تحميل NeuroFine_Fuel_Monitor.csv</button>
          </div>
          <div class="export-card">
            <div>
              <h4>💼 كشف أرصدة العملاء والمقاولين (Dim_Accounts)</h4>
              <p style="font-size:0.82rem;color:var(--text-muted);margin-top:4px;">المستحقات والمدفوعات وخصومات العجز والأرصدة المتبقية لكل جهة.</p>
            </div>
            <button class="btn btn-primary btn-sm" id="expAccBtn">تحميل NeuroFine_Accounts_Ledger.csv</button>
          </div>
        </div>
      </section>

      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div class="card-title">💾 النسخ الاحتياطي وإدارة البيانات التجريبية</div>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:12px;">
            <p style="font-size:0.84rem;color:var(--text-secondary);">احفظ نسخة كاملة من بيانات النظام في ملف JSON أو استعدها في أي وقت، أو أعد ضبط البيانات التجريبية قبل عرض النظام للعملاء.</p>
            <div class="filter-group">
              <button class="btn btn-secondary" id="backupJsonBtn">⬇️ حفظ نسخة احتياطية JSON</button>
              <label class="btn btn-secondary" style="cursor:pointer;">
                ⬆️ استعادة نسخة JSON
                <input type="file" id="restoreJsonInput" accept=".json" hidden />
              </label>
              <button class="btn btn-danger-outline" id="resetDemoBtn">🔄 إعادة البيانات التجريبية</button>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">🎬 أفكار سريعة لتصوير ريلز تسويقية من السيستم</div>
          </div>
          <div class="card-body" style="font-size:0.84rem;display:flex;flex-direction:column;gap:9px;color:var(--text-secondary);">
            <div><strong>ريلز 1 (كشف سرقة السولار):</strong> افتح شاشة <em>السولار والهدر</em> وأظهر التنبيه الأحمر للسيارة <strong>م ن ي 6043</strong> التي تستهلك 46 لتر بدل 31!</div>
            <div><strong>ريلز 2 (العربية اللي بتخسّرك):</strong> افتح <em>لوحة التحكم</em> وأظهر رسم ربحية السيارات كيف يكشف السيارة الخاسرة في ثانية واحدة.</div>
            <div><strong>ريلز 3 (ميزان البسكول والخصم الآلي):</strong> اضغط <em>+ رحلة جديدة</em> وسجّل فرق وزن أكبر من 0.5% لتظهر الحاسبة الفورية تخصم العجز وتطبع بوليصة A4!</div>
          </div>
        </div>
      </section>
    `;

    document.getElementById("expTripsBtn").onclick = () => { NFExportPrint.exportTripsCSV(state); showToast("تم تحميل ملف الرحلات لـ Excel و Power BI"); };
    document.getElementById("expFleetBtn").onclick = () => { NFExportPrint.exportFleetPnLCSV(state); showToast("تم تحميل ملف ربحية الأسطول"); };
    document.getElementById("expFuelBtn").onclick = () => { NFExportPrint.exportFuelCSV(state); showToast("تم تحميل ملف مراقبة السولار"); };
    document.getElementById("expAccBtn").onclick = () => { NFExportPrint.exportAccountsCSV(state); showToast("تم تحميل كشف الحسابات"); };
    document.getElementById("backupJsonBtn").onclick = () => { NFExportPrint.exportBackupJSON(state); showToast("تم حفظ النسخة الاحتياطية بنجاح"); };
    document.getElementById("resetDemoBtn").onclick = () => {
      state = NFEngine.resetDemoState();
      renderCurrentView();
      showToast("تمت إعادة البيانات التجريبية للوضع الافتراضي بنجاح");
    };
    document.getElementById("restoreJsonInput").onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (parsed && Array.isArray(parsed.vehicles) && Array.isArray(parsed.trips)) {
            state = parsed;
            NFEngine.saveState(state);
            renderCurrentView();
            showToast("تمت استعادة النسخة الاحتياطية بنجاح ✅");
          } else {
            showToast("ملف النسخة الاحتياطية غير صالح");
          }
        } catch {
          showToast("تعذر قراءة الملف");
        }
      };
      reader.readAsText(file);
    };
  }

  /* ==================== MODALS ==================== */
  function openAlertsModal() {
    const alerts = NFEngine.calcAlerts(state);
    const html = alerts.length ? `
      <div class="alerts-strip">
        ${alerts.map(a => `
          <div class="alert-item alert-${a.severity}">
            <div>
              <div><strong>${a.severity === "danger" ? "🚨" : "⚠️"} ${esc(a.title)}</strong></div>
              <div style="font-weight:600;margin-top:3px;">${esc(a.detail)}</div>
            </div>
            <span class="badge badge-${a.severity}">${esc(a.category)}</span>
          </div>
        `).join("")}
      </div>
    ` : `<p style="text-align:center;padding:24px;color:var(--text-muted);">لا توجد تنبيهات حرجة حالياً — الأسطول يعمل بكفاءة ممتازة ✅</p>`;
    openModal(`مركز التنبيهات الذكية (${alerts.length})`, html);
  }

  function openAddTripModal() {
    const nextNum = 9001 + state.trips.length;
    const html = `
      <form id="addTripForm">
        <div class="form-grid">
          <div class="form-field">
            <label>رقم البوليصة</label>
            <input class="input" name="waybillNo" value="WB-${nextNum}" required />
          </div>
          <div class="form-field">
            <label>التاريخ</label>
            <input class="input" type="date" name="date" value="2026-12-02" required />
          </div>
          <div class="form-field">
            <label>العميل</label>
            <select class="select" name="clientId">
              ${state.clients.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label>نوع التشغيل</label>
            <select class="select" name="mode" id="fTripMode">
              <option value="fleet">أسطول الشركة</option>
              <option value="contractor">مقاول نقل بالباطن</option>
            </select>
          </div>
          <div class="form-field" id="fVehWrap">
            <label>السيارة</label>
            <select class="select" name="vehicleId">
              ${state.vehicles.map(v => `<option value="${v.id}">${esc(v.plate)} — ${esc(v.model)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field" id="fContWrap" style="display:none;">
            <label>مقاول النقل</label>
            <select class="select" name="contractorId">
              ${state.contractors.map(k => `<option value="${k.id}">${esc(k.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label>جهة التحميل (القيام)</label>
            <input class="input" name="origin" value="ميناء الإسكندرية" required />
          </div>
          <div class="form-field">
            <label>جهة التفريغ (الوصول)</label>
            <input class="input" name="destination" value="صومعة العاشر من رمضان" required />
          </div>
          <div class="form-field">
            <label>الصنف</label>
            <input class="input" name="commodity" value="قمح مستورد" required />
          </div>
          <div class="form-field">
            <label>سعر طن البضاعة (لحساب خصم العجز)</label>
            <input class="input" type="number" step="100" name="commodityPricePerTon" id="fCommPrice" value="15000" required />
          </div>
          <div class="form-field">
            <label>وزن القيام / التحميل (طن)</label>
            <input class="input" type="number" step="0.01" name="loadWeight" id="fLoadW" value="48.00" required />
          </div>
          <div class="form-field">
            <label>وزن الوصول / التفريغ (طن)</label>
            <input class="input" type="number" step="0.01" name="unloadWeight" id="fUnloadW" value="47.40" required />
          </div>
          <div class="form-field">
            <label>نسبة السماح المقررة (%)</label>
            <input class="input" type="number" step="0.1" name="allowedShortagePct" id="fAllowPct" value="0.5" required />
          </div>
          <div class="form-field">
            <label>فئة النولون للعميل (ج.م / طن)</label>
            <input class="input" type="number" step="5" name="ratePerTon" id="fRateTon" value="520" required />
          </div>
          <div class="form-field" id="fRoadWrap">
            <label>مصاريف طريق وكارتة (ج.م)</label>
            <input class="input" type="number" step="50" name="roadExpenses" value="1950" />
          </div>
          <div class="form-field" id="fContRateWrap" style="display:none;">
            <label>فئة نولون المقاول (ج.م / طن)</label>
            <input class="input" type="number" step="5" name="contractorCostPerTon" value="410" />
          </div>
        </div>

        <div class="live-calc-box" id="tripLivePreview"></div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="cancelTripBtn">إلغاء</button>
          <button type="submit" class="btn btn-primary">حفظ الرحلة وحساب البسكول</button>
        </div>
      </form>
    `;

    openModal("تسجيل رحلة وبوليصة شحن جديدة", html, () => {
      const form = document.getElementById("addTripForm");
      const modeSel = document.getElementById("fTripMode");

      function updateLive() {
        const fd = new FormData(form);
        const mode = fd.get("mode");
        document.getElementById("fVehWrap").style.display = mode === "fleet" ? "flex" : "none";
        document.getElementById("fRoadWrap").style.display = mode === "fleet" ? "flex" : "none";
        document.getElementById("fContWrap").style.display = mode === "contractor" ? "flex" : "none";
        document.getElementById("fContRateWrap").style.display = mode === "contractor" ? "flex" : "none";

        const sample = {
          mode,
          loadWeight: Number(fd.get("loadWeight")),
          unloadWeight: Number(fd.get("unloadWeight")),
          allowedShortagePct: Number(fd.get("allowedShortagePct")),
          commodityPricePerTon: Number(fd.get("commodityPricePerTon")),
          ratePerTon: Number(fd.get("ratePerTon")),
          contractorCostPerTon: Number(fd.get("contractorCostPerTon")),
          roadExpenses: Number(fd.get("roadExpenses")),
          driverId: "D-01"
        };
        const m = NFEngine.calcTripMetrics(sample, state);
        document.getElementById("tripLivePreview").innerHTML = `
          <div><div class="fleet-metric-label">العجز الفعلي</div><div class="fleet-metric-val">${m.shortageTons} طن (${m.shortagePct.toFixed(2)}%)</div></div>
          <div><div class="fleet-metric-label">عجز زائد مخصوم</div><div class="fleet-metric-val ${m.hasExcessShortage ? "text-danger" : "text-emerald"}">${m.excessShortageTons} طن</div></div>
          <div><div class="fleet-metric-label">قيمة خصم العجز</div><div class="fleet-metric-val ${m.shortageDeduction > 0 ? "text-danger" : "text-emerald"}">${NFEngine.formatMoney(m.shortageDeduction, state)}</div></div>
          <div><div class="fleet-metric-label">إجمالي النولون</div><div class="fleet-metric-val text-emerald">${NFEngine.formatMoney(m.grossRevenue, state)}</div></div>
        `;
      }

      form.addEventListener("input", updateLive);
      modeSel.addEventListener("change", updateLive);
      updateLive();

      document.getElementById("cancelTripBtn").onclick = closeModal;
      form.onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(form);
        const mode = fd.get("mode");
        const vehId = mode === "fleet" ? fd.get("vehicleId") : null;
        const veh = state.vehicles.find(v => v.id === vehId);

        const newTrip = {
          id: "TR-" + Date.now().toString().slice(-4),
          waybillNo: fd.get("waybillNo"),
          date: fd.get("date"),
          clientId: fd.get("clientId"),
          mode,
          vehicleId: vehId,
          driverId: veh ? veh.driverId : null,
          contractorId: mode === "contractor" ? fd.get("contractorId") : null,
          origin: fd.get("origin"),
          destination: fd.get("destination"),
          commodity: fd.get("commodity"),
          loadWeight: Number(fd.get("loadWeight")),
          unloadWeight: Number(fd.get("unloadWeight")),
          allowedShortagePct: Number(fd.get("allowedShortagePct")),
          commodityPricePerTon: Number(fd.get("commodityPricePerTon")),
          ratePerTon: Number(fd.get("ratePerTon")),
          contractorCostPerTon: mode === "contractor" ? Number(fd.get("contractorCostPerTon")) : 0,
          roadExpenses: mode === "fleet" ? Number(fd.get("roadExpenses")) : 0,
          status: "مكتملة"
        };

        state.trips.unshift(newTrip);
        NFEngine.saveState(state);
        closeModal();
        renderCurrentView();
        showToast(`تم تسجيل البوليصة ${newTrip.waybillNo} وتحديث الحسابات والداشبورد ✅`);
      };
    });
  }

  function openAddVehicleModal() {
    const html = `
      <form id="addVehicleForm">
        <div class="form-grid">
          <div class="form-field"><label>رقم اللوحة</label><input class="input" name="plate" placeholder="مثلاً: ط ظ ع 8841" required /></div>
          <div class="form-field"><label>الموديل والنوع</label><input class="input" name="model" placeholder="مرسيدس أكتروس 1848" required /></div>
          <div class="form-field"><label>الحمولة القصوى (طن)</label><input class="input" type="number" name="capacityTons" value="48" required /></div>
          <div class="form-field"><label>السائق المسؤول</label>
            <select class="select" name="driverId">
              ${state.drivers.map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field"><label>قراءة العداد الحالية (كم)</label><input class="input" type="number" name="odometerKm" value="150000" required /></div>
          <div class="form-field"><label>المعدل القياسي للسولار (لتر/100كم)</label><input class="input" type="number" name="standardFuelPer100Km" value="33" required /></div>
          <div class="form-field"><label>تاريخ انتهاء الرخصة</label><input class="input" type="date" name="licenseExpiry" value="2027-10-01" required /></div>
          <div class="form-field"><label>تاريخ انتهاء التأمين</label><input class="input" type="date" name="insuranceExpiry" value="2027-10-01" required /></div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('modalBackdrop').hidden=true">إلغاء</button>
          <button type="submit" class="btn btn-primary">إضافة للأسطول</button>
        </div>
      </form>
    `;
    openModal("إضافة شاحنة جديدة للأسطول", html, () => {
      document.getElementById("addVehicleForm").onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const odo = Number(fd.get("odometerKm"));
        state.vehicles.push({
          id: "V-" + (101 + state.vehicles.length),
          plate: fd.get("plate"),
          model: fd.get("model"),
          capacityTons: Number(fd.get("capacityTons")),
          driverId: fd.get("driverId"),
          status: "متاحة",
          odometerKm: odo,
          standardFuelPer100Km: Number(fd.get("standardFuelPer100Km")),
          licenseExpiry: fd.get("licenseExpiry"),
          insuranceExpiry: fd.get("insuranceExpiry"),
          nextMaintenanceKm: odo + 10000
        });
        NFEngine.saveState(state);
        closeModal();
        renderCurrentView();
        showToast("تمت إضافة الشاحنة بنجاح ✅");
      };
    });
  }

  function openAddFuelModal() {
    const html = `
      <form id="addFuelForm">
        <div class="form-grid">
          <div class="form-field"><label>التاريخ</label><input class="input" type="date" name="date" value="2026-12-02" required /></div>
          <div class="form-field"><label>السيارة</label>
            <select class="select" name="vehicleId" id="fuelVehSel">
              ${state.vehicles.map(v => `<option value="${v.id}">${esc(v.plate)} (معيار ${v.standardFuelPer100Km} لتر/100كم)</option>`).join("")}
            </select>
          </div>
          <div class="form-field"><label>المسافة المقطوعة (كم)</label><input class="input" type="number" name="distanceKm" id="fuelKm" value="500" required /></div>
          <div class="form-field"><label>كمية السولار (لتر)</label><input class="input" type="number" name="liters" id="fuelLiters" value="220" required /></div>
          <div class="form-field"><label>سعر اللتر (ج.م)</label><input class="input" type="number" step="0.25" name="pricePerLiter" value="13.5" required /></div>
          <div class="form-field"><label>المحطة</label><input class="input" name="station" value="وطنية — الطريق الصحراوي" required /></div>
        </div>
        <div class="live-calc-box" id="fuelLiveBox" style="grid-template-columns:repeat(3,1fr);"></div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('modalBackdrop').hidden=true">إلغاء</button>
          <button type="submit" class="btn btn-gold">حفظ التفويل وفحص الهدر</button>
        </div>
      </form>
    `;
    openModal("تسجيل تفويل سولار ومراقبة الكفاءة", html, () => {
      const form = document.getElementById("addFuelForm");
      function previewFuel() {
        const fd = new FormData(form);
        const fm = NFEngine.calcFuelMetrics({
          vehicleId: fd.get("vehicleId"),
          distanceKm: Number(fd.get("distanceKm")),
          liters: Number(fd.get("liters")),
          pricePerLiter: Number(fd.get("pricePerLiter"))
        }, state);
        document.getElementById("fuelLiveBox").innerHTML = `
          <div><div class="fleet-metric-label">الاستهلاك المحسوب</div><div class="fleet-metric-val">${fm.litersPer100Km.toFixed(1)} لتر/100كم</div></div>
          <div><div class="fleet-metric-label">التكلفة الإجمالية</div><div class="fleet-metric-val">${NFEngine.formatMoney(fm.cost, state)}</div></div>
          <div><div class="fleet-metric-label">نتيجة الرقابة</div><div class="fleet-metric-val ${fm.isAnomaly ? "text-danger" : "text-emerald"}">${fm.isAnomaly ? "🚨 تنبيه هدر سولار!" : "✅ ضمن الطبيعي"}</div></div>
        `;
      }
      form.addEventListener("input", previewFuel);
      form.addEventListener("change", previewFuel);
      previewFuel();

      form.onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(form);
        const veh = state.vehicles.find(v => v.id === fd.get("vehicleId"));
        state.fuelLogs.unshift({
          id: "FL-" + (state.fuelLogs.length + 1),
          date: fd.get("date"),
          vehicleId: fd.get("vehicleId"),
          driverId: veh ? veh.driverId : "D-01",
          distanceKm: Number(fd.get("distanceKm")),
          liters: Number(fd.get("liters")),
          pricePerLiter: Number(fd.get("pricePerLiter")),
          station: fd.get("station")
        });
        NFEngine.saveState(state);
        closeModal();
        renderCurrentView();
        showToast("تم تسجيل حركة السولار وتحديث مؤشر كفاءة الأسطول ✅");
      };
    });
  }

  function openAddMaintModal() {
    const html = `
      <form id="addMaintForm">
        <div class="form-grid">
          <div class="form-field"><label>التاريخ</label><input class="input" type="date" name="date" value="2026-12-02" required /></div>
          <div class="form-field"><label>السيارة</label>
            <select class="select" name="vehicleId">
              ${state.vehicles.map(v => `<option value="${v.id}">${esc(v.plate)} — ${esc(v.model)}</option>`).join("")}
            </select>
          </div>
          <div class="form-field"><label>نوع الصيانة</label><input class="input" name="type" placeholder="تغيير زيت وفلاتر / كاوتش / فرامل" required /></div>
          <div class="form-field"><label>التكلفة (ج.م)</label><input class="input" type="number" name="cost" value="5500" required /></div>
          <div class="form-field full"><label>الورشة / المركز</label><input class="input" name="workshop" value="مركز الخدمة المعتمد" required /></div>
          <div class="form-field full"><label>ملاحظات فنية</label><input class="input" name="notes" placeholder="تفاصيل قطع الغيار..." /></div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('modalBackdrop').hidden=true">إلغاء</button>
          <button type="submit" class="btn btn-primary">تسجيل الصيانة</button>
        </div>
      </form>
    `;
    openModal("تسجيل أمر صيانة جديد", html, () => {
      document.getElementById("addMaintForm").onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        state.maintenanceLogs.unshift({
          id: "MT-" + (state.maintenanceLogs.length + 1),
          date: fd.get("date"),
          vehicleId: fd.get("vehicleId"),
          type: fd.get("type"),
          cost: Number(fd.get("cost")),
          workshop: fd.get("workshop"),
          notes: fd.get("notes")
        });
        NFEngine.saveState(state);
        closeModal();
        renderCurrentView();
        showToast("تم تسجيل الصيانة وخصمها من ربحية السيارة ✅");
      };
    });
  }

  function openAddPaymentModal() {
    const html = `
      <form id="addPayForm">
        <div class="form-grid">
          <div class="form-field"><label>نوع الحركة</label>
            <select class="select" name="partyType" id="payTypeSel">
              <option value="client">تحصيل من عميل</option>
              <option value="contractor">سداد لمقاول نقل</option>
            </select>
          </div>
          <div class="form-field"><label>الجهة</label>
            <select class="select" name="partyId" id="payPartySel"></select>
          </div>
          <div class="form-field"><label>التاريخ</label><input class="input" type="date" name="date" value="2026-12-02" required /></div>
          <div class="form-field"><label>المبلغ (ج.م)</label><input class="input" type="number" name="amount" value="25000" required /></div>
          <div class="form-field"><label>طريقة الدفع</label>
            <select class="select" name="method">
              <option value="تحويل بنكي">تحويل بنكي</option>
              <option value="شيك بنكي">شيك بنكي</option>
              <option value="نقدي / خزينة">نقدي / خزينة</option>
            </select>
          </div>
          <div class="form-field"><label>البيان</label><input class="input" name="notes" placeholder="دفعة تحت الحساب..." /></div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('modalBackdrop').hidden=true">إلغاء</button>
          <button type="submit" class="btn btn-primary">ترحيل الدفعة للحساب</button>
        </div>
      </form>
    `;
    openModal("تسجيل سند تحصيل أو سداد", html, () => {
      const typeSel = document.getElementById("payTypeSel");
      const partySel = document.getElementById("payPartySel");
      function fillParties() {
        const list = typeSel.value === "client" ? state.clients : state.contractors;
        partySel.innerHTML = list.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join("");
      }
      typeSel.onchange = fillParties;
      fillParties();

      document.getElementById("addPayForm").onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        state.payments.unshift({
          id: "PY-" + (state.payments.length + 1),
          date: fd.get("date"),
          partyType: fd.get("partyType"),
          partyId: fd.get("partyId"),
          amount: Number(fd.get("amount")),
          method: fd.get("method"),
          notes: fd.get("notes")
        });
        NFEngine.saveState(state);
        closeModal();
        renderCurrentView();
        showToast("تم ترحيل السند المالي وتحديث كشف الحساب ✅");
      };
    });
  }

  /* ==================== INIT & EVENTS ==================== */
  function init() {
    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.addEventListener("click", () => navigate(btn.dataset.view));
    });

    document.querySelectorAll(".curr-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        state.meta.currency = btn.dataset.curr;
        NFEngine.saveState(state);
        renderCurrentView();
        showToast(btn.dataset.curr === "SAR" ? "تم تبديل العرض للريال السعودي (ر.س)" : "تم تبديل العرض للجنيه المصري (ج.م)");
      });
    });

    const themeBtn = document.getElementById("themeToggleBtn");
    themeBtn.addEventListener("click", () => {
      const htmlEl = document.documentElement;
      const isDark = htmlEl.getAttribute("data-theme") === "dark";
      htmlEl.setAttribute("data-theme", isDark ? "light" : "dark");
      themeBtn.textContent = isDark ? "🌙" : "☀️";
    });

    function setSidebarOpen(open) {
      document.getElementById("sidebar").classList.toggle("open", open);
      const bd = document.getElementById("sidebarBackdrop");
      if (bd) bd.classList.toggle("open", open);
    }

    document.getElementById("menuToggleBtn").addEventListener("click", () => {
      const isOpen = document.getElementById("sidebar").classList.contains("open");
      setSidebarOpen(!isOpen);
    });
    const sbClose = document.getElementById("sidebarCloseBtn");
    if (sbClose) sbClose.addEventListener("click", () => setSidebarOpen(false));
    const sbBd = document.getElementById("sidebarBackdrop");
    if (sbBd) sbBd.addEventListener("click", () => setSidebarOpen(false));
    document.querySelectorAll(".nav-item").forEach(btn => btn.addEventListener("click", () => setSidebarOpen(false)));

    document.getElementById("alertsBtn").addEventListener("click", openAlertsModal);
    document.getElementById("quickAddTripBtn").addEventListener("click", openAddTripModal);
    document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
    document.getElementById("modalBackdrop").addEventListener("click", e => {
      if (e.target.id === "modalBackdrop") closeModal();
    });

    renderCurrentView();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
