/**
 * NeuroFine Audit AI — Local CSV/Excel Parser, Exporter & A4 Forensic Report Printer
 */

window.NFAuditIO = (function () {
  "use strict";

  function escapeCsv(val) {
    const str = String(val ?? "");
    return /[",\n\r;]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function detectDelimiter(headerLine) {
    const commas = (headerLine.match(/,/g) || []).length;
    const semis = (headerLine.match(/;/g) || []).length;
    const tabs = (headerLine.match(/\t/g) || []).length;
    if (tabs >= commas && tabs >= semis && tabs > 0) return "\t";
    if (semis > commas) return ";";
    return ",";
  }

  function splitCsvLine(line, sep) {
    const out = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === sep && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function normalizeDate(raw) {
    const s = String(raw || "").trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    // Handle DD/MM/YYYY or MM/DD/YYYY
    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) {
      const a = parseInt(m[1], 10), b = parseInt(m[2], 10), y = m[3];
      const day = a > 12 ? a : (b > 12 ? b : a);
      const month = a > 12 ? b : (b > 12 ? a : b);
      return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }
    return "2026-12-01";
  }

  function parseNumber(raw) {
    const cleaned = String(raw || "").replace(/[^\d.\-]/g, "");
    const n = parseFloat(cleaned);
    return isNaN(n) ? 0 : Math.abs(n);
  }

  function parseSpreadsheetText(text) {
    const cleanText = String(text || "").replace(/^\uFEFF/, "");
    const lines = cleanText.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length < 2) return { error: "الملف فارغ أو يحتوي على صف واحد فقط." };

    const sep = detectDelimiter(lines[0]);
    const headers = splitCsvLine(lines[0], sep).map(h => h.toLowerCase());

    function findCol(patterns, fallbackIdx) {
      for (const pat of patterns) {
        const idx = headers.findIndex(h => h.includes(pat));
        if (idx >= 0) return idx;
      }
      return fallbackIdx;
    }

    const colInv  = findCol(["فاتور", "قيد", "invoice", "inv", "ref", "id", "رقم"], 0);
    const colDate = findCol(["تاريخ", "date", "يوم"], 1);
    const colVend = findCol(["مورد", "جه", "حساب", "عميل", "vendor", "supplier", "account", "party"], 2);
    const colUser = findCol(["موظف", "مستخدم", "محاسب", "مدخل", "user", "employee", "created"], 3);
    const colCat  = findCol(["بند", "فئ", "تصنيف", "نوع", "category", "type"], 4);
    const colAmt  = findCol(["مبلغ", "قيم", "إجمالي", "اجمالي", "صافي", "amount", "total", "value", "debit"], 5);
    const colDesc = findCol(["وصف", "بيان", "ملاحظ", "description", "notes", "memo"], 6);

    const transactions = [];
    for (let i = 1; i < lines.length; i++) {
      const cells = splitCsvLine(lines[i], sep);
      const amount = parseNumber(cells[colAmt]);
      if (amount <= 0) continue;
      transactions.push({
        id: `UP-${1000 + i}`,
        invoiceNo: cells[colInv] || `INV-${1000 + i}`,
        date: normalizeDate(cells[colDate]),
        vendor: cells[colVend] || "مورد غير محدد",
        user: cells[colUser] || "مستخدم النظام",
        category: cells[colCat] || "مصروفات عامة",
        amount,
        description: cells[colDesc] || "قيد مالي مستورد من إكسيل",
        auditStatus: "قيد الفحص"
      });
    }

    if (transactions.length === 0) {
      return { error: "لم يتم العثور على مبالغ رقمية صالحة داخل الملف. تأكد من وجود عمود للمبلغ (Amount / المبلغ)." };
    }

    return { transactions, detectedDelimiter: sep };
  }

  function downloadSampleTemplate() {
    const headers = ["رقم الفاتورة", "التاريخ", "المورد", "الموظف", "البند", "المبلغ", "الوصف"];
    const sampleRows = [
      ["INV-101", "2026-11-02", "شركة النيل للتوريدات", "أحمد شريف", "مشتريات خامات", 12450, "توريد خامات شهر نوفمبر"],
      ["INV-102", "2026-11-04", "شركة النيل للتوريدات", "أحمد شريف", "مشتريات خامات", 12450, "فاتورة مكررة لاختبار الكاشف"],
      ["INV-103", "2026-11-08", "مكتب النور للصيانة", "كريم طارق", "صيانة معدات", 19200, "تقسيم فاتورة جزء 1"],
      ["INV-104", "2026-11-09", "مكتب النور للصيانة", "كريم طارق", "صيانة معدات", 18900, "تقسيم فاتورة جزء 2"],
      ["INV-105", "2026-11-13", "سما للاستشارات", "هاني الجندي", "خدمات مهنية", 50000, "قيد مسجل يوم الجمعة بمبلغ مدوّر"],
      ["INV-106", "2026-11-16", "المتحدة لقطع الغيار", "سارة المنصوري", "قطع غيار", 4320, "توريد فلاتر وزيوت"],
      ["INV-107", "2026-11-18", "مقاولات الشروق", "كريم طارق", "صيانة معدات", 135000, "مبلغ شاذ إحصائياً للمراجعة"]
    ];
    const csv = "\uFEFF" + [headers.map(escapeCsv).join(","), ...sampleRows.map(r => r.map(escapeCsv).join(","))].join("\r\n");
    downloadFile("NeuroFine_Audit_Template.csv", csv, "text/csv;charset=utf-8;");
  }

  function exportRedFlagsCSV(auditResult, state) {
    const headers = [
      "رقم الفاتورة", "التاريخ", "المورد", "الموظف المُدخِل", "البند",
      "المبلغ", "درجة الخطورة", "أنواع المخالفات المكتشفة", "السبب الجنائي التفصيلي", "حالة التحقيق"
    ];
    const rows = auditResult.redFlags.map(item => [
      item.tx.invoiceNo,
      item.tx.date,
      item.tx.vendor,
      item.tx.user,
      item.tx.category,
      NFAuditEngine.rawMoneyValue(item.tx.amount, state),
      item.score + "/100",
      item.flags.map(f => f.label).join(" | "),
      item.flags.map(f => f.reason).join(" — "),
      item.tx.auditStatus || "قيد الفحص"
    ]);
    const csv = "\uFEFF" + [headers.map(escapeCsv).join(","), ...rows.map(r => r.map(escapeCsv).join(","))].join("\r\n");
    downloadFile("NeuroFine_Audit_RedFlags.csv", csv, "text/csv;charset=utf-8;");
  }

  function printForensicReport(auditResult, state) {
    const area = document.getElementById("printArea");
    if (!area) return;

    const topRows = auditResult.redFlags.slice(0, 25).map(item => `
      <tr>
        <td><strong>${item.tx.invoiceNo}</strong><br/>${item.tx.date}</td>
        <td>${item.tx.vendor}</td>
        <td>${item.tx.user}</td>
        <td><strong>${NFAuditEngine.formatMoney(item.tx.amount, state)}</strong></td>
        <td><strong>${item.score}/100</strong></td>
        <td>${item.flags.map(f => f.label).join(" + ")}</td>
        <td>${item.flags.map(f => f.reason).join(" — ")}</td>
      </tr>
    `).join("");

    const recsHtml = auditResult.recommendations.map(r => `<li style="margin-bottom:5px;">• ${r}</li>`).join("");

    area.innerHTML = `
      <div class="print-doc">
        <div class="print-header">
          <div>
            <div class="print-brand">NeuroFine Audit AI | تقرير المراجعة الجنائية الذكي</div>
            <div class="print-sub">NeuroFine Akram Saad — محلل بيانات مالية | ماجستير المحاسبة</div>
          </div>
          <div class="print-meta">
            <div><strong>نطاق الفحص:</strong> ${state.meta.datasetName}</div>
            <div><strong>تاريخ التقرير:</strong> 2026-12-02</div>
            <div><strong>حد الاعتماد المفحوص:</strong> ${NFAuditEngine.formatMoney(state.meta.approvalLimit, state)}</div>
          </div>
        </div>

        <div class="print-banner">
          تقييم درجة المخاطرة الكلية (Audit Risk Score): ${auditResult.riskScore} / 100 — ${auditResult.riskLevel.label}
        </div>

        <div class="print-kpis">
          <div class="print-kpi"><div>إجمالي العمليات المفحوصة</div><strong>${auditResult.totalCount} عملية</strong></div>
          <div class="print-kpi"><div>إجمالي قيمة الدفاتر</div><strong>${NFAuditEngine.formatMoney(auditResult.totalAmount, state)}</strong></div>
          <div class="print-kpi"><div>الرايات الحمراء المكتشفة</div><strong>${auditResult.flaggedCount} عملية (${auditResult.flaggedPct.toFixed(1)}%)</strong></div>
          <div class="print-kpi"><div>القيمة المعرضة للمخاطرة</div><strong>${NFAuditEngine.formatMoney(auditResult.flaggedAmount, state)}</strong></div>
        </div>

        <h4 style="margin-bottom:6px;">ملخص التوصيات الرقابية الفورية (AI Audit Findings):</h4>
        <ul style="list-style:none;margin-bottom:14px;font-size:0.84rem;background:#f8fafc;padding:10px 12px;border:1px solid #cbd5e1;border-radius:6px;">
          ${recsHtml || "<li>لا توجد توصيات حرجة.</li>"}
        </ul>

        <h4 style="margin-bottom:6px;">تفاصيل أعلى العمليات المشبوهة (Red Flags):</h4>
        <table class="print-table">
          <thead>
            <tr>
              <th>الفاتورة والتاريخ</th><th>المورد</th><th>الموظف</th>
              <th>المبلغ</th><th>الخطورة</th><th>نوع المخالفة</th><th>التحليل الجنائي</th>
            </tr>
          </thead>
          <tbody>${topRows}</tbody>
        </table>

        <div class="print-footer">
          <span>صادر من منظومة NeuroFine Audit AI للمراجعة الجنائية والذكاء المالي</span>
          <span>إعداد وتطوير: أكرم سعد | ماجستير المحاسبة</span>
        </div>
      </div>
    `;
    setTimeout(() => window.print(), 120);
  }

  return {
    parseSpreadsheetText,
    downloadSampleTemplate,
    exportRedFlagsCSV,
    printForensicReport
  };
})();
