/**
 * NeuroFine Fleet — Excel/Power BI Exporter & A4 Official Print Renderer
 */

window.NFExportPrint = (function () {
  "use strict";

  function escapeCsvCell(val) {
    const str = String(val ?? "");
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv(filename, headers, rows) {
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map(r => r.map(escapeCsvCell).join(","))
    ];
    // Prepend UTF-8 BOM so Microsoft Excel renders Arabic text cleanly!
    downloadFile(filename, "\uFEFF" + lines.join("\r\n"), "text/csv;charset=utf-8;");
  }

  function exportTripsCSV(state) {
    const headers = [
      "رقم البوليصة", "التاريخ", "العميل", "نوع التشغيل", "السيارة / المقاول", "السائق",
      "جهة التحميل", "جهة التفريغ", "الصنف", "وزن القيام (طن)", "وزن الوصول (طن)",
      "العجز (طن)", "نسبة العجز %", "نسبة السماح %", "خصم العجز", "إجمالي النولون", "الحالة"
    ];
    const rows = state.trips.map(t => {
      const m = NFEngine.calcTripMetrics(t, state);
      const client = state.clients.find(c => c.id === t.clientId);
      const veh = state.vehicles.find(v => v.id === t.vehicleId);
      const drv = state.drivers.find(d => d.id === t.driverId);
      const cont = state.contractors.find(k => k.id === t.contractorId);
      return [
        t.waybillNo, t.date, client ? client.name : "",
        t.mode === "contractor" ? "مقاول نقل" : "أسطول الشركة",
        t.mode === "contractor" ? (cont ? cont.name : "") : (veh ? veh.plate : ""),
        drv ? drv.name : "—",
        t.origin, t.destination, t.commodity,
        t.loadWeight, t.unloadWeight, m.shortageTons, m.shortagePct.toFixed(2) + "%",
        t.allowedShortagePct + "%", NFEngine.rawMoneyValue(m.shortageDeduction, state),
        NFEngine.rawMoneyValue(m.grossRevenue, state), t.status
      ];
    });
    exportCsv("NeuroFine_Trips_Weighbridge.csv", headers, rows);
  }

  function exportFleetPnLCSV(state) {
    const fleetPnL = NFEngine.calcFleetPnL(state);
    const headers = [
      "كود السيارة", "رقم اللوحة", "الموديل", "السائق", "الحالة", "عدد الرحلات", "الأطنان المنقولة",
      "إيراد النولون", "تكلفة السولار", "تكلفة الصيانة", "الكارتة والعمولات", "إجمالي التكلفة",
      "صافي الربح", "هامش الربح %", "متوسط السولار (لتر/100كم)", "المعيار القياسي"
    ];
    const rows = fleetPnL.map(r => [
      r.vehicle.id, r.vehicle.plate, r.vehicle.model, r.driverName, r.vehicle.status,
      r.tripsCount, r.totalTons,
      NFEngine.rawMoneyValue(r.revenue, state),
      NFEngine.rawMoneyValue(r.fuelCost, state),
      NFEngine.rawMoneyValue(r.maintenanceCost, state),
      NFEngine.rawMoneyValue(r.roadAndComm, state),
      NFEngine.rawMoneyValue(r.totalCost, state),
      NFEngine.rawMoneyValue(r.netProfit, state),
      r.profitMarginPct.toFixed(1) + "%",
      r.avgFuelPer100Km, r.standardFuel
    ]);
    exportCsv("NeuroFine_Fleet_PnL.csv", headers, rows);
  }

  function exportFuelCSV(state) {
    const headers = [
      "رقم الحركة", "التاريخ", "السيارة", "السائق", "المسافة (كم)", "اللترات",
      "التكلفة", "الاستهلاك الفعلي (لتر/100كم)", "المعيار", "الانحراف %", "حالة المراقبة", "المحطة"
    ];
    const rows = state.fuelLogs.map(f => {
      const fm = NFEngine.calcFuelMetrics(f, state);
      const veh = state.vehicles.find(v => v.id === f.vehicleId);
      const drv = state.drivers.find(d => d.id === f.driverId);
      return [
        f.id, f.date, veh ? veh.plate : f.vehicleId, drv ? drv.name : "",
        f.distanceKm, f.liters, NFEngine.rawMoneyValue(fm.cost, state),
        fm.litersPer100Km.toFixed(1), fm.standard, fm.variancePct.toFixed(1) + "%",
        fm.isAnomaly ? "تنبيه هدر سولار" : "طبيعي", f.station
      ];
    });
    exportCsv("NeuroFine_Fuel_Monitor.csv", headers, rows);
  }

  function exportAccountsCSV(state) {
    const ledgers = NFEngine.calcLedgers(state);
    const headers = ["النوع", "الاسم", "عدد الرحلات", "الإجمالي المستحق", "خصم العجز", "المدفوع / المحصل", "الرصيد المتبقي"];
    const rows = [];
    ledgers.clients.forEach(c => rows.push([
      "عميل", c.name, c.tripsCount,
      NFEngine.rawMoneyValue(c.totalBilled, state), 0,
      NFEngine.rawMoneyValue(c.totalPaid, state),
      NFEngine.rawMoneyValue(c.balance, state)
    ]));
    ledgers.contractors.forEach(k => rows.push([
      "مقاول نقل", k.name, k.tripsCount,
      NFEngine.rawMoneyValue(k.netPayable, state),
      NFEngine.rawMoneyValue(k.shortageDeductions, state),
      NFEngine.rawMoneyValue(k.totalPaid, state),
      NFEngine.rawMoneyValue(k.balance, state)
    ]));
    exportCsv("NeuroFine_Accounts_Ledger.csv", headers, rows);
  }

  function exportBackupJSON(state) {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(`NeuroFine_Fleet_Backup_${stamp}.json`, JSON.stringify(state, null, 2), "application/json;charset=utf-8;");
  }

  function triggerPrint(html) {
    const area = document.getElementById("printArea");
    if (!area) return;
    area.innerHTML = html;
    setTimeout(() => window.print(), 120);
  }

  function printWaybill(tripId, state) {
    const trip = state.trips.find(t => t.id === tripId);
    if (!trip) return;
    const m = NFEngine.calcTripMetrics(trip, state);
    const client = state.clients.find(c => c.id === trip.clientId);
    const veh = state.vehicles.find(v => v.id === trip.vehicleId);
    const drv = state.drivers.find(d => d.id === trip.driverId);
    const cont = state.contractors.find(k => k.id === trip.contractorId);

    const html = `
      <div class="print-doc">
        <div class="print-header">
          <div>
            <div class="print-brand">NeuroFine Fleet | نظام إدارة النقليات</div>
            <div class="print-sub">NeuroFine Akram Saad — محلل بيانات مالية | ماجستير المحاسبة</div>
          </div>
          <div class="print-meta">
            <div><strong>رقم البوليصة:</strong> ${trip.waybillNo}</div>
            <div><strong>التاريخ:</strong> ${trip.date}</div>
            <div><strong>الحالة:</strong> ${trip.status}</div>
          </div>
        </div>

        <div class="print-title-bar">بوليصة شحن ومذكرة ميزان بسكول رسمية</div>

        <div class="print-grid">
          <div class="print-box"><strong>العميل:</strong> ${client ? client.name : "—"}</div>
          <div class="print-box"><strong>الصنف المنقول:</strong> ${trip.commodity}</div>
          <div class="print-box"><strong>جهة التحميل (القيام):</strong> ${trip.origin}</div>
          <div class="print-box"><strong>جهة التفريغ (الوصول):</strong> ${trip.destination}</div>
          <div class="print-box"><strong>جهة التنفيذ:</strong> ${trip.mode === "contractor" ? ("مقاول: " + (cont ? cont.name : "—")) : ("أسطول الشركة — لوحة " + (veh ? veh.plate : "—"))}</div>
          <div class="print-box"><strong>السائق:</strong> ${drv ? drv.name : "تابع لمقاول النقل"}</div>
        </div>

        <table class="print-table">
          <thead>
            <tr>
              <th>وزن القيام (طن)</th>
              <th>وزن الوصول (طن)</th>
              <th>العجز الفعلي (طن)</th>
              <th>نسبة السماح</th>
              <th>العجز الزائد المخصوم</th>
              <th>فئة النولون / طن</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>${trip.loadWeight.toFixed(2)}</td>
              <td>${trip.unloadWeight.toFixed(2)}</td>
              <td>${m.shortageTons.toFixed(3)} (${m.shortagePct.toFixed(2)}%)</td>
              <td>${trip.allowedShortagePct}% (${m.allowedTons} طن)</td>
              <td>${m.excessShortageTons.toFixed(3)} طن</td>
              <td>${NFEngine.formatMoney(trip.ratePerTon, state)}</td>
            </tr>
          </tbody>
        </table>

        <div class="print-summary">
          <div class="print-summary-box">
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
              <span>إجمالي قيمة النولون:</span><strong>${NFEngine.formatMoney(m.grossRevenue, state)}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
              <span>قيمة خصم العجز الزائد:</span><strong>${NFEngine.formatMoney(m.shortageDeduction, state)}</strong>
            </div>
            ${trip.mode === "contractor" ? `
              <div style="display:flex;justify-content:space-between;border-top:1px solid #cbd5e1;padding-top:6px;">
                <span>صافي مستحق المقاول:</span><strong>${NFEngine.formatMoney(m.contractorNetPayable, state)}</strong>
              </div>
            ` : `
              <div style="display:flex;justify-content:space-between;border-top:1px solid #cbd5e1;padding-top:6px;">
                <span>مصاريف الطريق والعمولة:</span><strong>${NFEngine.formatMoney(m.roadExpenses + m.driverCommission, state)}</strong>
              </div>
            `}
          </div>
        </div>

        <div class="print-sigs">
          <div><div>أمين الميزان / الحركة</div><div class="print-sig-line">التوقيع</div></div>
          <div><div>السائق / مندوب المقاول</div><div class="print-sig-line">التوقيع</div></div>
          <div><div>الإدارة المالية والمراجعة</div><div class="print-sig-line">التوقيع والختم</div></div>
        </div>

        <div class="print-footer">
          <span>صادر من نظام NeuroFine Fleet لإدارة الأسطول والنقليات</span>
          <span>تطوير: NeuroFine Akram Saad</span>
        </div>
      </div>
    `;
    triggerPrint(html);
  }

  function printAccountStatement(partyType, partyId, state) {
    const ledgers = NFEngine.calcLedgers(state);
    const isClient = partyType === "client";
    const party = isClient
      ? ledgers.clients.find(c => c.id === partyId)
      : ledgers.contractors.find(k => k.id === partyId);
    if (!party) return;

    const trips = state.trips.filter(t => isClient ? (t.clientId === partyId) : (t.mode === "contractor" && t.contractorId === partyId));
    const payments = state.payments.filter(p => p.partyType === partyType && p.partyId === partyId);

    const tripRows = trips.map(t => {
      const m = NFEngine.calcTripMetrics(t, state);
      const val = isClient ? m.grossRevenue : m.contractorNetPayable;
      return `
        <tr>
          <td>${t.date}</td>
          <td>${t.waybillNo}</td>
          <td>${t.origin} ← ${t.destination} (${t.commodity})</td>
          <td>${m.billableWeight.toFixed(2)} طن</td>
          <td>${isClient ? "—" : NFEngine.formatMoney(m.shortageDeduction, state)}</td>
          <td><strong>${NFEngine.formatMoney(val, state)}</strong></td>
        </tr>
      `;
    }).join("");

    const payRows = payments.map(p => `
      <tr>
        <td>${p.date}</td>
        <td>${p.id}</td>
        <td>${p.method} — ${p.notes || ""}</td>
        <td><strong>${NFEngine.formatMoney(p.amount, state)}</strong></td>
      </tr>
    `).join("") || `<tr><td colspan="4" style="text-align:center;">لا توجد دفعات مسجلة بعد</td></tr>`;

    const html = `
      <div class="print-doc">
        <div class="print-header">
          <div>
            <div class="print-brand">NeuroFine Fleet | كشف حساب ومستخلص مالي</div>
            <div class="print-sub">NeuroFine Akram Saad — محلل بيانات مالية | ماجستير المحاسبة</div>
          </div>
          <div class="print-meta">
            <div><strong>نوع الحساب:</strong> ${isClient ? "حساب عميل" : "مستخلص مقاول نقل"}</div>
            <div><strong>تاريخ الإصدار:</strong> 2026-12-02</div>
          </div>
        </div>

        <div class="print-title-bar">السادة / ${party.name}</div>

        <h4 style="margin-bottom:8px;">أولاً: بيان الرحلات والنقلات</h4>
        <table class="print-table">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>البوليصة</th>
              <th>البيان وخط السير</th>
              <th>الوزن</th>
              <th>خصم العجز</th>
              <th>القيمة</th>
            </tr>
          </thead>
          <tbody>${tripRows}</tbody>
        </table>

        <h4 style="margin-bottom:8px;">ثانياً: بيان الدفعات والتحصيلات</h4>
        <table class="print-table">
          <thead>
            <tr><th>التاريخ</th><th>رقم السند</th><th>طريقة الدفع والبيان</th><th>المبلغ</th></tr>
          </thead>
          <tbody>${payRows}</tbody>
        </table>

        <div class="print-summary">
          <div class="print-summary-box">
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
              <span>إجمالي المستحق:</span><strong>${NFEngine.formatMoney(isClient ? party.totalBilled : party.netPayable, state)}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
              <span>إجمالي المدفوع:</span><strong>${NFEngine.formatMoney(party.totalPaid, state)}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;border-top:1px solid #cbd5e1;padding-top:6px;font-size:1rem;">
              <span>الرصيد المتبقي:</span><strong>${NFEngine.formatMoney(party.balance, state)}</strong>
            </div>
          </div>
        </div>

        <div class="print-footer">
          <span>صادر من نظام NeuroFine Fleet لإدارة الأسطول والنقليات</span>
          <span>تطوير: NeuroFine Akram Saad</span>
        </div>
      </div>
    `;
    triggerPrint(html);
  }

  function printFleetPnLReport(state) {
    const fleetPnL = NFEngine.calcFleetPnL(state);
    const kpis = NFEngine.calcDashboardKPIs(state);
    const rows = fleetPnL.map(r => `
      <tr>
        <td><strong>${r.vehicle.plate}</strong><br/><small>${r.vehicle.model}</small></td>
        <td>${r.tripsCount}</td>
        <td>${r.totalTons} طن</td>
        <td>${NFEngine.formatMoney(r.revenue, state)}</td>
        <td>${NFEngine.formatMoney(r.fuelCost, state)}</td>
        <td>${NFEngine.formatMoney(r.maintenanceCost, state)}</td>
        <td>${NFEngine.formatMoney(r.roadAndComm, state)}</td>
        <td><strong>${NFEngine.formatMoney(r.netProfit, state)}</strong></td>
        <td>${r.profitMarginPct.toFixed(1)}%</td>
      </tr>
    `).join("");

    const html = `
      <div class="print-doc">
        <div class="print-header">
          <div>
            <div class="print-brand">NeuroFine Fleet | تقرير ربحية الأسطول التنفيذي</div>
            <div class="print-sub">NeuroFine Akram Saad — محلل بيانات مالية | ماجستير المحاسبة</div>
          </div>
          <div class="print-meta">
            <div><strong>تاريخ التقرير:</strong> 2026-12-02</div>
            <div><strong>العملة:</strong> ${NFEngine.currencyLabel(state)}</div>
          </div>
        </div>

        <div class="print-title-bar">تحليل الأرباح والخسائر لكل سيارة (Vehicle P&amp;L)</div>
        <table class="print-table">
          <thead>
            <tr>
              <th>السيارة</th><th>الرحلات</th><th>الأطنان</th><th>الإيراد</th>
              <th>السولار</th><th>الصيانة</th><th>الطريق والعمولات</th><th>صافي الربح</th><th>الهامش</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>

        <div class="print-summary">
          <div class="print-summary-box">
            <div style="display:flex;justify-content:space-between;margin-bottom:5px;"><span>إجمالي إيرادات الشركة:</span><strong>${NFEngine.formatMoney(kpis.totalRevenue, state)}</strong></div>
            <div style="display:flex;justify-content:space-between;margin-bottom:5px;"><span>إجمالي مصاريف التشغيل:</span><strong>${NFEngine.formatMoney(kpis.totalExpenses, state)}</strong></div>
            <div style="display:flex;justify-content:space-between;border-top:1px solid #cbd5e1;padding-top:5px;"><span>صافي الربح الكلي:</span><strong>${NFEngine.formatMoney(kpis.netProfit, state)} (${kpis.profitMarginPct.toFixed(1)}%)</strong></div>
          </div>
        </div>

        <div class="print-footer">
          <span>صادر من نظام NeuroFine Fleet لإدارة الأسطول والنقليات</span>
          <span>تطوير: NeuroFine Akram Saad</span>
        </div>
      </div>
    `;
    triggerPrint(html);
  }

  return {
    exportTripsCSV,
    exportFleetPnLCSV,
    exportFuelCSV,
    exportAccountsCSV,
    exportBackupJSON,
    printWaybill,
    printAccountStatement,
    printFleetPnLReport
  };
})();
