/**
 * NeuroFine Audit AI — Offline-First Interactive Forensic SVG Visualizations
 */

window.NFAuditCharts = (function () {
  "use strict";

  function renderRiskGauge(container, score, riskLevel) {
    if (!container) return;
    const clamped = Math.max(0, Math.min(100, Number(score) || 0));
    const R = 84;
    const halfCirc = Math.PI * R;
    const fillLen = (clamped / 100) * halfCirc;

    container.innerHTML = `
      <svg viewBox="0 0 220 132" style="width:220px;max-width:100%;height:auto;" role="img" aria-label="درجة المخاطرة المالية">
        <defs>
          <linearGradient id="riskArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#10b981"/>
            <stop offset="50%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#ef4444"/>
          </linearGradient>
        </defs>
        <path d="M 26 112 A ${R} ${R} 0 0 1 194 112" fill="none" stroke="var(--bg-subtle)" stroke-width="18" stroke-linecap="round"/>
        <path d="M 26 112 A ${R} ${R} 0 0 1 194 112" fill="none" stroke="url(#riskArcGrad)" stroke-width="18" stroke-linecap="round"
          stroke-dasharray="${fillLen} ${halfCirc}" />
        <text x="110" y="92" text-anchor="middle" fill="${riskLevel.color}" font-size="36" font-weight="900">${clamped}</text>
        <text x="110" y="114" text-anchor="middle" fill="var(--text-muted)" font-size="11.5" font-weight="800">مؤشر المخاطرة من 100</text>
      </svg>
      <div style="margin-top:8px;">
        <span class="badge ${riskLevel.badge}" style="font-size:0.8rem;padding:5px 13px;">${riskLevel.label}</span>
      </div>
    `;
  }

  function renderBenfordChart(container, benford) {
    if (!container) return;
    const rows = benford.rows || [];
    const maxPct = Math.max(36, ...rows.map(r => Math.max(r.actualPct, r.expectedPct))) + 4;

    const W = 560, H = 250, padL = 44, padR = 16, padT = 22, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const colW = plotW / 9;
    const barW = Math.min(30, colW * 0.56);

    let grid = "";
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH * i) / 4;
      const val = Math.round(maxPct * (1 - i / 4));
      grid += `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border-color)" stroke-dasharray="3 3" />
        <text x="${padL - 7}" y="${y + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10.5" font-weight="700">${val}%</text>
      `;
    }

    let bars = "";
    const curvePts = [];
    let dots = "";

    rows.forEach((r, idx) => {
      const cx = padL + idx * colW + colW / 2;
      const barH = (r.actualPct / maxPct) * plotH;
      const barY = padT + plotH - barH;
      const expY = padT + plotH - (r.expectedPct / maxPct) * plotH;
      const fill = r.isSuspiciousDigit ? "#ef4444" : "#6366f1";

      curvePts.push(`${cx.toFixed(1)},${expY.toFixed(1)}`);

      bars += `
        <g>
          <rect x="${cx - barW / 2}" y="${barY}" width="${barW}" height="${barH}" rx="5" fill="${fill}" opacity="0.88">
            <title>الرقم ${r.digit} — الفعلي: ${r.actualPct}% (${r.actualCount} عملية) | المتوقع بنفورد: ${r.expectedPct}%</title>
          </rect>
          <text x="${cx}" y="${barY - 5}" text-anchor="middle" fill="${fill}" font-size="9.8" font-weight="800">${r.actualPct.toFixed(1)}%</text>
          <text x="${cx}" y="${H - 11}" text-anchor="middle" fill="var(--text-secondary)" font-size="12" font-weight="900">${r.digit}</text>
        </g>
      `;

      dots += `
        <circle cx="${cx}" cy="${expY}" r="4.3" fill="#f59e0b" stroke="var(--bg-card)" stroke-width="1.8">
          <title>النسبة الطبيعية لقانون بنفورد للرقم ${r.digit}: ${r.expectedPct}%</title>
        </circle>
      `;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="منحنى قانون بنفورد الإحصائي">
        ${grid}
        ${bars}
        <polyline points="${curvePts.join(" ")}" fill="none" stroke="#f59e0b" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
        ${dots}
      </svg>
      <div class="chart-legend">
        <span><i class="legend-dot" style="background:#6366f1"></i>التوزيع الفعلي (طبيعي)</span>
        <span><i class="legend-dot" style="background:#ef4444"></i>رقم به انحراف مشبوه</span>
        <span><i class="legend-dot" style="background:#f59e0b"></i>المنحنى القياسي لقانون بنفورد</span>
      </div>
    `;
  }

  function renderAnomalyBreakdown(container, testCounts, state) {
    if (!container) return;
    const items = Object.values(testCounts).sort((a, b) => b.count - a.count);
    const maxCount = Math.max(1, ...items.map(i => i.count));

    container.innerHTML = items.map(item => {
      const pct = Math.round((item.count / maxCount) * 100);
      return `
        <div style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.83rem;margin-bottom:5px;">
            <span style="font-weight:800;">${item.label}</span>
            <span style="font-weight:800;color:${item.color};">
              ${item.count} حالة
              <small style="color:var(--text-muted);font-weight:700;">(${NFAuditEngine.formatMoney(item.amount, state)})</small>
            </span>
          </div>
          <div style="width:100%;height:11px;background:var(--bg-subtle);border-radius:999px;overflow:hidden;border:1px solid var(--border-color);">
            <div style="width:${pct}%;height:100%;background:${item.color};border-radius:999px;transition:width 0.35s;"></div>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderEntityRiskBars(container, list, state) {
    if (!container) return;
    if (!list || list.length === 0) {
      container.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:30px 0;">لا توجد جهات عالية المخاطرة</p>`;
      return;
    }
    const maxAmt = Math.max(1, ...list.map(x => x.amount));
    container.innerHTML = list.map(item => {
      const pct = Math.round((item.amount / maxAmt) * 100);
      return `
        <div style="margin-bottom:13px;">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.82rem;margin-bottom:4px;gap:8px;">
            <span style="font-weight:800;">${item.name} <span class="badge badge-danger">${item.flagCount} راية</span></span>
            <span class="text-danger">${NFAuditEngine.formatMoney(item.amount, state)}</span>
          </div>
          <div style="width:100%;height:9px;background:var(--bg-subtle);border-radius:999px;overflow:hidden;">
            <div style="width:${pct}%;height:100%;background:linear-gradient(90deg, #f59e0b, #ef4444);border-radius:999px;"></div>
          </div>
        </div>
      `;
    }).join("");
  }

  return {
    renderRiskGauge,
    renderBenfordChart,
    renderAnomalyBreakdown,
    renderEntityRiskBars
  };
})();
