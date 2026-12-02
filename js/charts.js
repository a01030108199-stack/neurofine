/**
 * NeuroFine Fleet — Offline-First Crisp SVG Executive Charts
 * Works 100% offline with zero external chart libraries required.
 */

window.NFCharts = (function () {
  "use strict";

  function shortNum(v) {
    const abs = Math.abs(v);
    if (abs >= 1000000) return (v / 1000000).toFixed(1) + "M";
    if (abs >= 1000) return (v / 1000).toFixed(0) + "K";
    return String(Math.round(v));
  }

  function renderMonthlyPerformance(container, series, state) {
    if (!container) return;
    if (!series || series.length === 0) {
      container.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:40px 0;">لا توجد بيانات كافية</p>`;
      return;
    }

    const curr = NFEngine.currencyLabel(state);
    const data = series.map(s => ({
      label: s.label,
      rev: NFEngine.rawMoneyValue(s.revenue, state),
      exp: NFEngine.rawMoneyValue(s.expenses, state),
      prof: NFEngine.rawMoneyValue(s.profit, state)
    }));

    const maxVal = Math.max(100, ...data.flatMap(d => [d.rev, d.exp, Math.max(0, d.prof)])) * 1.16;
    const W = 540, H = 245, padL = 48, padR = 16, padT = 22, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const groupW = plotW / data.length;
    const barW = Math.min(26, groupW / 4.2);

    let gridLines = "";
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      const val = Math.round(maxVal * (1 - i / 4));
      gridLines += `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border-color)" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10.5" font-weight="700">${shortNum(val)}</text>
      `;
    }

    let bars = "";
    data.forEach((d, idx) => {
      const cx = padL + idx * groupW + groupW / 2;
      const revH = (d.rev / maxVal) * plotH;
      const expH = (d.exp / maxVal) * plotH;
      const profH = (Math.max(0, d.prof) / maxVal) * plotH;

      const x1 = cx - barW * 1.65;
      const x2 = cx - barW * 0.5;
      const x3 = cx + barW * 0.65;

      bars += `
        <g>
          <rect x="${x1}" y="${padT + plotH - revH}" width="${barW}" height="${revH}" rx="5" fill="#0ea5e9">
            <title>${d.label} — الإيرادات: ${d.rev.toLocaleString("en-US")} ${curr}</title>
          </rect>
          <rect x="${x2}" y="${padT + plotH - expH}" width="${barW}" height="${expH}" rx="5" fill="#f59e0b">
            <title>${d.label} — المصاريف: ${d.exp.toLocaleString("en-US")} ${curr}</title>
          </rect>
          <rect x="${x3}" y="${padT + plotH - profH}" width="${barW}" height="${profH}" rx="5" fill="#10b981">
            <title>${d.label} — صافي الربح: ${d.prof.toLocaleString("en-US")} ${curr}</title>
          </rect>
          <text x="${cx}" y="${H - 10}" text-anchor="middle" fill="var(--text-secondary)" font-size="11.5" font-weight="800">${d.label}</text>
        </g>
      `;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="الأداء المالي الشهري">
        ${gridLines}
        ${bars}
      </svg>
      <div class="chart-legend">
        <span><i class="legend-dot" style="background:#0ea5e9"></i>إيرادات النولون</span>
        <span><i class="legend-dot" style="background:#f59e0b"></i>مصاريف التشغيل</span>
        <span><i class="legend-dot" style="background:#10b981"></i>صافي الربح</span>
      </div>
    `;
  }

  function renderVehicleProfitChart(container, fleetPnL, state) {
    if (!container) return;
    const curr = NFEngine.currencyLabel(state);
    const sorted = [...fleetPnL].sort((a, b) => b.netProfit - a.netProfit);
    const maxAbs = Math.max(1000, ...sorted.map(r => Math.abs(NFEngine.rawMoneyValue(r.netProfit, state)))) * 1.15;

    let rowsHtml = "";
    sorted.forEach(row => {
      const val = NFEngine.rawMoneyValue(row.netProfit, state);
      const pct = Math.min(100, Math.round((Math.abs(val) / maxAbs) * 100));
      const isNeg = val < 0;
      const barColor = isNeg ? "linear-gradient(90deg, #ef4444, #dc2626)" : "linear-gradient(90deg, #0ea5e9, #10b981)";
      const valClass = isNeg ? "text-danger" : "text-emerald";

      rowsHtml += `
        <div style="margin-bottom:13px;">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.83rem;margin-bottom:5px;">
            <span style="font-weight:800;color:var(--text-primary);">
              ${row.vehicle.plate}
              <span style="font-weight:600;color:var(--text-muted);font-size:0.75rem;">(${row.vehicle.model.split(" ").slice(0, 2).join(" ")})</span>
            </span>
            <span class="${valClass}" dir="ltr">${val >= 0 ? "+" : ""}${val.toLocaleString("en-US")} ${curr}</span>
          </div>
          <div style="width:100%;height:11px;background:var(--bg-subtle);border-radius:999px;overflow:hidden;border:1px solid var(--border-color);">
            <div style="width:${pct}%;height:100%;background:${barColor};border-radius:999px;transition:width 0.4s ease;" title="صافي الربح: ${val.toLocaleString("en-US")} ${curr}"></div>
          </div>
        </div>
      `;
    });

    container.innerHTML = `<div style="padding-top:4px;">${rowsHtml}</div>`;
  }

  function renderCostDonut(container, kpis, state) {
    if (!container) return;
    const curr = NFEngine.currencyLabel(state);
    const items = [
      { label: "السولار والوقود", value: NFEngine.rawMoneyValue(kpis.totalFuelCost, state), color: "#f59e0b" },
      { label: "مقاولو النقل بالباطن", value: NFEngine.rawMoneyValue(kpis.totalContractorCost, state), color: "#8b5cf6" },
      { label: "الصيانة وقطع الغيار", value: NFEngine.rawMoneyValue(kpis.totalMaintenanceCost, state), color: "#ef4444" },
      { label: "الكارتة وعمولات السائقين", value: NFEngine.rawMoneyValue(kpis.totalRoadAndComm, state), color: "#0ea5e9" }
    ].filter(x => x.value > 0);

    const total = items.reduce((s, x) => s + x.value, 0) || 1;
    const R = 74, C = 2 * Math.PI * R;
    let offset = 0;

    let arcs = "";
    items.forEach(item => {
      const frac = item.value / total;
      const dash = frac * C;
      arcs += `
        <circle cx="105" cy="105" r="${R}" fill="transparent" stroke="${item.color}" stroke-width="24"
          stroke-dasharray="${dash} ${C - dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 105 105)">
          <title>${item.label}: ${item.value.toLocaleString("en-US")} ${curr} (${(frac * 100).toFixed(1)}%)</title>
        </circle>
      `;
      offset += dash;
    });

    let legendRows = items.map(item => {
      const pct = ((item.value / total) * 100).toFixed(1);
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed var(--border-color);font-size:0.82rem;">
          <span style="display:flex;align-items:center;gap:7px;font-weight:700;">
            <i class="legend-dot" style="background:${item.color};margin:0;"></i>${item.label}
          </span>
          <span style="font-weight:800;">${item.value.toLocaleString("en-US")} ${curr} <small style="color:var(--text-muted);">(${pct}%)</small></span>
        </div>
      `;
    }).join("");

    container.innerHTML = `
      <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;justify-content:center;">
        <svg viewBox="0 0 210 210" style="width:190px;height:190px;flex-shrink:0;">
          <circle cx="105" cy="105" r="${R}" fill="transparent" stroke="var(--bg-subtle)" stroke-width="24" />
          ${arcs}
          <text x="105" y="99" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-weight="700">إجمالي المصاريف</text>
          <text x="105" y="121" text-anchor="middle" fill="var(--text-primary)" font-size="16" font-weight="900">${shortNum(total)} ${curr}</text>
        </svg>
        <div style="flex:1;min-width:210px;">${legendRows}</div>
      </div>
    `;
  }

  function renderFuelEfficiencyChart(container, fleetPnL) {
    if (!container) return;
    const W = 520, H = 225, padL = 42, padR = 14, padT = 22, padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxVal = Math.max(50, ...fleetPnL.map(r => Math.max(r.avgFuelPer100Km, r.standardFuel))) + 6;
    const step = plotW / fleetPnL.length;
    const bw = Math.min(24, step / 3);

    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      const val = Math.round(maxVal * (1 - i / 4));
      grid += `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border-color)" stroke-dasharray="3 3"/>
        <text x="${padL - 7}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10.5" font-weight="700">${val}</text>
      `;
    }

    let bars = "";
    fleetPnL.forEach((row, idx) => {
      const cx = padL + idx * step + step / 2;
      const stdH = (row.standardFuel / maxVal) * plotH;
      const actH = (row.avgFuelPer100Km / maxVal) * plotH;
      const isBad = row.avgFuelPer100Km > row.standardFuel * 1.12;
      const actColor = isBad ? "#ef4444" : "#10b981";

      bars += `
        <g>
          <rect x="${cx - bw - 2}" y="${padT + plotH - stdH}" width="${bw}" height="${stdH}" rx="4" fill="#94a3b8" opacity="0.65">
            <title>${row.vehicle.plate} — المعدل القياسي: ${row.standardFuel} لتر/100كم</title>
          </rect>
          <rect x="${cx + 2}" y="${padT + plotH - actH}" width="${bw}" height="${actH}" rx="4" fill="${actColor}">
            <title>${row.vehicle.plate} — الاستهلاك الفعلي: ${row.avgFuelPer100Km} لتر/100كم ${isBad ? '(تنبيه هدر!)' : '(طبيعي)'}</title>
          </rect>
          <text x="${cx + 2 + bw / 2}" y="${padT + plotH - actH - 5}" text-anchor="middle" fill="${actColor}" font-size="10" font-weight="800">${row.avgFuelPer100Km}</text>
          <text x="${cx}" y="${H - 12}" text-anchor="middle" fill="var(--text-secondary)" font-size="10" font-weight="800">${row.vehicle.plate.split(" ").pop()}</text>
        </g>
      `;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="كفاءة استهلاك السولار لكل 100 كم">
        ${grid}
        ${bars}
      </svg>
      <div class="chart-legend">
        <span><i class="legend-dot" style="background:#94a3b8"></i>المعدل القياسي (لتر/100كم)</span>
        <span><i class="legend-dot" style="background:#10b981"></i>استهلاك طبيعي</span>
        <span><i class="legend-dot" style="background:#ef4444"></i>تجاوز / تنبيه هدر سولار</span>
      </div>
    `;
  }

  return {
    renderMonthlyPerformance,
    renderVehicleProfitChart,
    renderCostDonut,
    renderFuelEfficiencyChart
  };
})();
