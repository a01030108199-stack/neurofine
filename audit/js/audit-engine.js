/**
 * NeuroFine Audit AI — 6-Algorithm Forensic Accounting & Anomaly Detection Engine
 * Algorithms: Benford's Law, Duplicate Payments, Split Invoices (Structuring),
 * Z-Score Statistical Outliers, Round-Number Bias, and Weekend/Cutoff Risk.
 */

window.NFAuditEngine = (function () {
  "use strict";

  const STORAGE_KEY = "neurofine_audit_ai_state_v1";
  const BENFORD_EXPECTED = [
    { digit: 1, expectedPct: 30.103 },
    { digit: 2, expectedPct: 17.609 },
    { digit: 3, expectedPct: 12.494 },
    { digit: 4, expectedPct: 9.691 },
    { digit: 5, expectedPct: 7.918 },
    { digit: 6, expectedPct: 6.695 },
    { digit: 7, expectedPct: 5.799 },
    { digit: 8, expectedPct: 5.115 },
    { digit: 9, expectedPct: 4.576 }
  ];

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.transactions) && parsed.meta) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Could not restore saved audit state.", e);
    }
    return window.NF_AUDIT_DEMO.getDefaultState();
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Could not persist audit state.", e);
    }
  }

  function resetDemoState() {
    const fresh = window.NF_AUDIT_DEMO.getDefaultState();
    saveState(fresh);
    return fresh;
  }

  function formatMoney(amountEGP, state) {
    const curr = (state && state.meta && state.meta.currency) || "EGP";
    const rate = curr === "SAR" ? ((state && state.meta && state.meta.sarRate) || 0.078) : 1;
    const val = Math.round((Number(amountEGP) || 0) * rate);
    return curr === "SAR" ? `${val.toLocaleString("en-US")} ر.س` : `${val.toLocaleString("en-US")} ج.م`;
  }

  function rawMoneyValue(amountEGP, state) {
    const curr = (state && state.meta && state.meta.currency) || "EGP";
    const rate = curr === "SAR" ? ((state && state.meta && state.meta.sarRate) || 0.078) : 1;
    return Math.round((Number(amountEGP) || 0) * rate);
  }

  function currencyLabel(state) {
    return ((state && state.meta && state.meta.currency) || "EGP") === "SAR" ? "ر.س" : "ج.م";
  }

  function parseDateMs(dateStr) {
    if (!dateStr) return 0;
    const d = new Date(dateStr + "T00:00:00");
    return isNaN(d.getTime()) ? 0 : d.getTime();
  }

  function isLastDayOfMonth(dateStr) {
    if (!dateStr) return false;
    const d = new Date(dateStr + "T00:00:00");
    if (isNaN(d.getTime())) return false;
    const nextDay = new Date(d.getTime() + 86400000);
    return nextDay.getDate() === 1;
  }

  function firstSignificantDigit(num) {
    const abs = Math.abs(Number(num) || 0);
    if (abs <= 0) return 0;
    const str = String(abs).replace(/^0+\.?0*/, "");
    const d = parseInt(str[0], 10);
    return d >= 1 && d <= 9 ? d : 0;
  }

  function runAudit(state) {
    const txs = state.transactions || [];
    const approvalLimit = Number(state.meta.approvalLimit) || 20000;
    const zThreshold = Number(state.meta.zThreshold) || 2.5;
    const roundBase = Number(state.meta.roundBase) || 5000;

    // Initialize flags map per transaction id
    const flagMap = {};
    txs.forEach(tx => {
      flagMap[tx.id] = { tx, flags: [], score: 0 };
    });

    function addFlag(txId, type, label, badgeClass, points, reason) {
      const entry = flagMap[txId];
      if (!entry) return;
      if (entry.flags.some(f => f.type === type)) return;
      entry.flags.push({ type, label, badgeClass, points, reason });
      entry.score = Math.min(100, entry.score + points);
    }

    // ---------- TEST 1: Benford's Law First-Digit Analysis ----------
    const digitCounts = Array(10).fill(0);
    let validBenfordN = 0;
    txs.forEach(tx => {
      const d = firstSignificantDigit(tx.amount);
      if (d >= 1 && d <= 9) {
        digitCounts[d]++;
        validBenfordN++;
      }
    });

    let madSum = 0;
    const benfordRows = BENFORD_EXPECTED.map(row => {
      const actualCount = digitCounts[row.digit];
      const actualPct = validBenfordN > 0 ? (actualCount / validBenfordN) * 100 : 0;
      const diffPct = actualPct - row.expectedPct;
      madSum += Math.abs(diffPct) / 100;
      const isSuspiciousDigit = diffPct >= 3.2; // Excess frequency spike
      return {
        digit: row.digit,
        actualCount,
        actualPct: Number(actualPct.toFixed(2)),
        expectedPct: Number(row.expectedPct.toFixed(2)),
        diffPct: Number(diffPct.toFixed(2)),
        isSuspiciousDigit
      };
    });

    const benfordMAD = Number((madSum / 9).toFixed(4));
    let benfordVerdict = { level: "success", text: "تطابق طبيعي مع قانون بنفورد (مخاطرة منخفضة)" };
    if (benfordMAD >= 0.015) {
      benfordVerdict = { level: "danger", text: "عدم تطابق حاد مع قانون بنفورد — مؤشر قوي على أرقام غير طبيعية أو تلاعب!" };
    } else if (benfordMAD >= 0.012) {
      benfordVerdict = { level: "warning", text: "انحراف متوسط عن قانون بنفورد — يستوجب فحص الأرقام الشاذة" };
    } else if (benfordMAD >= 0.006) {
      benfordVerdict = { level: "info", text: "تطابق مقبول إحصائياً مع بعض الملاحظات البسيطة" };
    }

    // ---------- TEST 2: Duplicate Invoice / Payment Detection ----------
    for (let i = 0; i < txs.length; i++) {
      for (let j = i + 1; j < txs.length; j++) {
        const a = txs[i], b = txs[j];
        if (a.vendor === b.vendor && Number(a.amount) === Number(b.amount) && Number(a.amount) > 0) {
          const daysDiff = Math.abs(parseDateMs(a.date) - parseDateMs(b.date)) / 86400000;
          if (daysDiff <= 7) {
            addFlag(a.id, "duplicate", "فاتورة مكررة", "badge-danger", 38,
              `تطابق تام في المورد والمبلغ مع الفاتورة ${b.invoiceNo} خلال ${Math.round(daysDiff)} يوم`);
            addFlag(b.id, "duplicate", "فاتورة مكررة", "badge-danger", 38,
              `تكرار صرف محتمل للفاتورة ${a.invoiceNo} بنفس المبلغ خلال ${Math.round(daysDiff)} يوم`);
          }
        }
      }
    }

    // ---------- TEST 3: Split Invoice / Structuring Detection ----------
    const groups = {};
    txs.forEach(tx => {
      const amt = Number(tx.amount) || 0;
      if (amt < approvalLimit && amt >= approvalLimit * 0.55) {
        const key = `${tx.vendor}|||${tx.user}`;
        if (!groups[key]) groups[key] = [];
        groups[key].push(tx);
      }
    });

    Object.values(groups).forEach(arr => {
      if (arr.length < 2) return;
      const sorted = [...arr].sort((x, y) => parseDateMs(x.date) - parseDateMs(y.date));
      for (let i = 0; i < sorted.length; i++) {
        const cluster = [sorted[i]];
        const baseMs = parseDateMs(sorted[i].date);
        for (let j = i + 1; j < sorted.length; j++) {
          const diffDays = (parseDateMs(sorted[j].date) - baseMs) / 86400000;
          if (diffDays <= 3) cluster.push(sorted[j]);
        }
        const sumAmt = cluster.reduce((s, x) => s + Number(x.amount), 0);
        if (cluster.length >= 2 && sumAmt >= approvalLimit) {
          cluster.forEach(item => {
            addFlag(item.id, "split", "تقسيم فواتير", "badge-danger", 40,
              `تم تقسيم ${cluster.length} فواتير بإجمالي ${formatMoney(sumAmt, state)} خلال 3 أيام للتهرب من حد الاعتماد (${formatMoney(approvalLimit, state)})`);
          });
        }
      }
    });

    // ---------- TEST 4: Statistical Z-Score Outlier Detection ----------
    const amounts = txs.map(t => Number(t.amount) || 0).filter(v => v > 0);
    const mean = amounts.length ? amounts.reduce((a, b) => a + b, 0) / amounts.length : 0;
    const variance = amounts.length ? amounts.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / amounts.length : 0;
    const stdDev = Math.sqrt(variance) || 1;

    txs.forEach(tx => {
      const amt = Number(tx.amount) || 0;
      const z = (amt - mean) / stdDev;
      if (z >= zThreshold) {
        addFlag(tx.id, "outlier", "شذوذ إحصائي", "badge-purple", 32,
          `مبلغ شاذ إحصائياً (معامل الانحراف Z = ${z.toFixed(2)} مقارنة بمتوسط الدفتر ${formatMoney(mean, state)})`);
      }
    });

    // ---------- TEST 5: Suspicious Round Numbers ----------
    txs.forEach(tx => {
      const amt = Number(tx.amount) || 0;
      if (amt >= 10000 && amt % roundBase === 0) {
        addFlag(tx.id, "round", "رقم مدوّر مشبوه", "badge-warning", 18,
          `مبلغ مقطوع مدوّر بالكامل من مضاعفات ${formatMoney(roundBase, state)} بدون كسور طبيعية`);
      }
    });

    // ---------- TEST 6: Weekend (Fri/Sat) & Month-End Cutoff ----------
    txs.forEach(tx => {
      const ms = parseDateMs(tx.date);
      if (!ms) return;
      const d = new Date(ms);
      const day = d.getDay();
      const amt = Number(tx.amount) || 0;
      const isWeekend = day === 5 || day === 6;
      const isMonthEndBig = isLastDayOfMonth(tx.date) && amt >= approvalLimit;

      if (isWeekend && isMonthEndBig) {
        addFlag(tx.id, "weekend", "عطلة + إقفال شهر", "badge-info", 28,
          `قيد مسجل يوم ${day === 5 ? "الجمعة" : "السبت"} ويوافق آخر يوم في الشهر بمبلغ مرتفع`);
      } else if (isWeekend) {
        addFlag(tx.id, "weekend", "قيد يوم عطلة", "badge-info", 22,
          `قيد مسجل خارج أيام العمل الرسمية (يوم ${day === 5 ? "الجمعة" : "السبت"})`);
      } else if (isMonthEndBig) {
        addFlag(tx.id, "weekend", "مخاطرة إقفال شهر", "badge-info", 20,
          `قيد بمبلغ كبير مسجل في آخر يوم من الشهر (مخاطرة تلاعب في توقيت الإثبات Cutoff)`);
      }
    });

    // Aggregate results
    const allAnalyzed = Object.values(flagMap);
    const redFlags = allAnalyzed
      .filter(item => item.flags.length > 0)
      .sort((a, b) => b.score - a.score || b.tx.amount - a.tx.amount);

    const totalAmount = txs.reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const flaggedAmount = redFlags.reduce((s, r) => s + (Number(r.tx.amount) || 0), 0);
    const flaggedPct = txs.length > 0 ? (redFlags.length / txs.length) * 100 : 0;
    const exposedValuePct = totalAmount > 0 ? (flaggedAmount / totalAmount) * 100 : 0;

    // Count by test type
    const testCounts = {
      duplicate: { label: "فواتير مكررة (Duplicate)", count: 0, amount: 0, color: "#ef4444" },
      split:     { label: "تقسيم فواتير (Split Invoices)", count: 0, amount: 0, color: "#dc2626" },
      outlier:   { label: "شذوذ إحصائي (Z-Score)", count: 0, amount: 0, color: "#8b5cf6" },
      round:     { label: "أرقام مدوّرة مشبوهة", count: 0, amount: 0, color: "#f59e0b" },
      weekend:   { label: "قيود عطلات / إقفال شهر", count: 0, amount: 0, color: "#0ea5e9" }
    };

    redFlags.forEach(item => {
      item.flags.forEach(f => {
        if (testCounts[f.type]) {
          testCounts[f.type].count++;
          testCounts[f.type].amount += Number(item.tx.amount) || 0;
        }
      });
    });

    // High-Risk Vendors & Users Leaderboard
    const vendorMap = {};
    const userMap = {};
    redFlags.forEach(item => {
      const v = item.tx.vendor || "غير محدد";
      const u = item.tx.user || "غير محدد";
      if (!vendorMap[v]) vendorMap[v] = { name: v, flagCount: 0, totalScore: 0, amount: 0 };
      vendorMap[v].flagCount++;
      vendorMap[v].totalScore += item.score;
      vendorMap[v].amount += Number(item.tx.amount) || 0;

      if (!userMap[u]) userMap[u] = { name: u, flagCount: 0, totalScore: 0, amount: 0 };
      userMap[u].flagCount++;
      userMap[u].totalScore += item.score;
      userMap[u].amount += Number(item.tx.amount) || 0;
    });

    const topRiskVendors = Object.values(vendorMap).sort((a, b) => b.amount - a.amount).slice(0, 6);
    const topRiskUsers = Object.values(userMap).sort((a, b) => b.flagCount - a.flagCount).slice(0, 5);

    // Composite Executive Audit Risk Score (0 - 100)
    const highSeverityCount = testCounts.duplicate.count + testCounts.split.count + testCounts.outlier.count;
    const benfordPenalty = benfordMAD >= 0.015 ? 22 : benfordMAD >= 0.012 ? 12 : benfordMAD >= 0.006 ? 5 : 0;
    const rawRiskScore = Math.min(
      98,
      Math.round((flaggedPct * 1.4) + (exposedValuePct * 0.55) + (highSeverityCount * 2.1) + benfordPenalty)
    );
    const riskScore = txs.length === 0 ? 0 : Math.max(5, rawRiskScore);

    let riskLevel = { label: "مخاطرة منخفضة", badge: "badge-success", color: "#10b981" };
    if (riskScore >= 65) riskLevel = { label: "مخاطرة مرتفعة جداً — تدخل فوري", badge: "badge-danger", color: "#ef4444" };
    else if (riskScore >= 35) riskLevel = { label: "مخاطرة متوسطة — مراجعة مطلوبة", badge: "badge-warning", color: "#f59e0b" };

    // Auto-generated Arabic Executive Recommendations
    const recommendations = [];
    if (testCounts.split.count > 0) {
      recommendations.push(`تم رصد ${testCounts.split.count} فواتير مقسّمة للتهرب من حد الاعتماد (${formatMoney(approvalLimit, state)}) — يُوصى بتفعيل حد اعتماد تراكمي أسبوعي لكل مورد.`);
    }
    if (testCounts.duplicate.count > 0) {
      recommendations.push(`اكتُشفت ${testCounts.duplicate.count} عمليات تكرار صرف محتملة — يُوصى بمراجعة سجل الصرف واسترداد أي مبالغ مدفوعة بالازدواج فوراً.`);
    }
    if (testCounts.outlier.count > 0) {
      recommendations.push(`وُجدت ${testCounts.outlier.count} فواتير شاذة إحصائياً تتجاوز Z = ${zThreshold} — تتطلب فحص أصل الفاتورة ومحضر الاستلام وعروض الأسعار.`);
    }
    if (topRiskUsers[0]) {
      recommendations.push(`المستخدم «${topRiskUsers[0].name}» يرتبط بأعلى عدد من المخالفات (${topRiskUsers[0].flagCount} عملية) — يُنصح بمراجعة صلاحيات الإدخال وفصل المهام.`);
    }
    if (benfordMAD >= 0.012) {
      recommendations.push(`انحراف توزيع الأرقام عن قانون بنفورد (MAD = ${benfordMAD}) يشير لاحتمال وجود تقديرات يدوية أو فواتير غير طبيعية.`);
    }

    return {
      totalCount: txs.length,
      totalAmount,
      meanAmount: Math.round(mean),
      stdDev: Math.round(stdDev),
      redFlags,
      flaggedCount: redFlags.length,
      flaggedPct,
      flaggedAmount,
      exposedValuePct,
      riskScore,
      riskLevel,
      testCounts,
      benford: {
        rows: benfordRows,
        mad: benfordMAD,
        verdict: benfordVerdict,
        sampleSize: validBenfordN
      },
      topRiskVendors,
      topRiskUsers,
      recommendations,
      flagMap
    };
  }

  return {
    loadState,
    saveState,
    resetDemoState,
    formatMoney,
    rawMoneyValue,
    currencyLabel,
    runAudit
  };
})();
