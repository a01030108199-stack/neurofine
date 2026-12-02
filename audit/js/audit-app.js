/**
 * NeuroFine Audit AI — Interactive Application Controller
 * Brand: NeuroFine Akram Saad | Financial Data Analytics
 */

(function () {
  "use strict";

  let state = NFAuditEngine.loadState();
  let audit = NFAuditEngine.runAudit(state);
  let currentView = "dashboard";
  let flagFilter = { q: "", type: "all", status: "all" };
  let ledgerSearch = "";

  const VIEW_META = {
    dashboard: {
      title: "لوحة المخاطر والمراجعة الجنائية",
      sub: "فحص فوري لـ 6 مؤشرات تلاعب وانحرافات مالية باستخدام الذكاء الإحصائي"
    },
    redflags: {
      title: "الرايات الحمراء وتحقيق المخالفات (Red Flags)",
      sub: "مراجعة كل عملية مشبوهة بالسبب الجنائي الدقيق وتصنيف حالة التحقيق"
    },
    benford: {
      title: "مختبر قانون بنفورد الإحصائي (Benford's Law)",
      sub: "اختبار مصداقية الأرقام في الدفاتر المالية وكشف التلاعب البشري"
    },
    upload: {
      title: "فحص ملف إكسيل / CSV حقيقي",
      sub: "ارفع دفاترك للفحص المحلي الفوري — بياناتك لا تغادر جهازك أبداً"
    },
    transactions: {
      title: "سجل الدفاتر المفحوصة بالكامل",
      sub: "استعراض جميع القيود والفواتير وإضافة عمليات تجريبية لاختبار الكاشف لحظياً"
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
    const c = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s";
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  function openModal(title, html, onReady) {
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").innerHTML = html;
    document.getElementById("modalBackdrop").hidden = false;
    if (typeof onReady === "function") onReady();
  }

  function closeModal() {
    document.getElementById("modalBackdrop").hidden = true;
    document.getElementById("modalBody").innerHTML = "";
  }

  function recomputeAndRender() {
    audit = NFAuditEngine.runAudit(state);
    NFAuditEngine.saveState(state);
    updateGlobalUI();
    renderCurrentView();
  }

  function updateGlobalUI() {
    const badge = document.getElementById("redFlagsBadge");
    if (badge) badge.textContent = audit.flaggedCount;
    document.querySelectorAll(".curr-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.curr === (state.meta.currency || "EGP"));
    });
  }

  function navigate(view) {
    currentView = view;
    document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === view));
    const m = VIEW_META[view] || VIEW_META.dashboard;
    document.getElementById("pageTitle").textContent = m.title;
    document.getElementById("pageSubtitle").textContent = m.sub;
    document.getElementById("sidebar").classList.remove("open");
    renderCurrentView();
  }

  function renderCurrentView() {
    updateGlobalUI();
    const root = document.getElementById("mainContent");
    if (currentView === "dashboard") renderDashboard(root);
    else if (currentView === "redflags") renderRedFlags(root);
    else if (currentView === "benford") renderBenfordView(root);
    else if (currentView === "upload") renderUploadView(root);
    else if (currentView === "transactions") renderTransactionsView(root);
  }

  /* ==================== 1. DASHBOARD ==================== */
  function renderDashboard(root) {
    root.innerHTML = `
      <section class="controls-bar">
        <div class="control-item">
          <span>📂 الدفتر النشط:</span>
          <strong style="color:var(--text-primary);">${esc(state.meta.datasetName)}</strong>
        </div>
        <div class="filter-group">
          <label class="control-item">
            <span>حد اعتماد المدير (ج.م):</span>
            <input type="number" class="input" id="cfgApprovalLimit" value="${state.meta.approvalLimit}" step="1000" min="5000" style="width:110px;font-weight:800;" />
          </label>
          <label class="control-item">
            <span>حساسية الشذوذ (Z-Score):</span>
            <select class="select" id="cfgZScore" style="font-weight:800;">
              <option value="2" ${state.meta.zThreshold == 2 ? "selected" : ""}>2.0 (صارم)</option>
              <option value="2.5" ${state.meta.zThreshold == 2.5 ? "selected" : ""}>2.5 (قياسي)</option>
              <option value="3" ${state.meta.zThreshold == 3 ? "selected" : ""}>3.0 (متساهل)</option>
            </select>
          </label>
          <button class="btn btn-emerald btn-sm" id="dashQuickTestBtn">+ اختبار قيد مشبوه</button>
        </div>
      </section>

      <section class="hero-audit-grid">
        <div class="risk-gauge-card">
          <div style="font-weight:800;font-size:0.9rem;color:var(--text-secondary);margin-bottom:6px;">تقييم الذكاء المالي للدفتر</div>
          <div id="riskGaugeBox"></div>
          <div style="font-size:0.76rem;color:var(--text-muted);margin-top:10px;">
            انحراف بنفورد MAD: <strong>${audit.benford.mad}</strong>
          </div>
        </div>

        <div class="kpi-grid-2x2">
          <div class="kpi-card" style="--kpi-accent:#6366f1;">
            <div class="kpi-top"><span class="kpi-label">إجمالي العمليات المفحوصة</span><span class="kpi-icon">📑</span></div>
            <div class="kpi-value">${audit.totalCount.toLocaleString("en-US")} عملية</div>
            <div class="kpi-meta">إجمالي قيمة الدفتر: <strong>${NFAuditEngine.formatMoney(audit.totalAmount, state)}</strong></div>
          </div>

          <div class="kpi-card" style="--kpi-accent:#ef4444;">
            <div class="kpi-top"><span class="kpi-label">الرايات الحمراء المكتشفة</span><span class="kpi-icon">🚩</span></div>
            <div class="kpi-value text-danger">${audit.flaggedCount} عملية مشبوهة</div>
            <div class="kpi-meta">تمثل <strong class="text-danger">${audit.flaggedPct.toFixed(1)}%</strong> من إجمالي العمليات</div>
          </div>

          <div class="kpi-card" style="--kpi-accent:#f59e0b;">
            <div class="kpi-top"><span class="kpi-label">القيمة المالية المعرضة للخطر</span><span class="kpi-icon">💸</span></div>
            <div class="kpi-value text-gold">${NFAuditEngine.formatMoney(audit.flaggedAmount, state)}</div>
            <div class="kpi-meta">تمثل <strong>${audit.exposedValuePct.toFixed(1)}%</strong> من قيمة المصروفات</div>
          </div>

          <div class="kpi-card" style="--kpi-accent:#10b981;">
            <div class="kpi-top"><span class="kpi-label">فواتير مكررة ومقسّمة (أولوية قصوى)</span><span class="kpi-icon">✂️</span></div>
            <div class="kpi-value text-danger">${audit.testCounts.duplicate.count + audit.testCounts.split.count} حالة</div>
            <div class="kpi-meta">تكرار: ${audit.testCounts.duplicate.count} | تقسيم فواتير: ${audit.testCounts.split.count}</div>
          </div>
        </div>
      </section>

      <section class="ai-insight-box">
        <div class="ai-insight-title">🤖 ملخص وتوصيات المراجعة الجنائية الفورية (NeuroFine Audit Insights)</div>
        <ul class="ai-insight-list">
          ${audit.recommendations.map(r => `<li>⚡ ${esc(r)}</li>`).join("") || "<li>✅ لم يتم رصد مخالفات عالية الخطورة — الدفاتر ضمن الحدود الآمنة.</li>"}
        </ul>
      </section>

      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">📊 اختبار قانون بنفورد (Benford's Law)</div>
              <div class="card-subtitle">${esc(audit.benford.verdict.text)}</div>
            </div>
            <button class="btn btn-secondary btn-sm" id="goBenfordBtn">المختبر التفصيلي</button>
          </div>
          <div class="card-body"><div class="chart-box" id="chartBenford"></div></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">🎯 تصنيف المخالفات حسب نوع الخوارزمية</div>
              <div class="card-subtitle">توزيع الرايات الحمراء المكتشفة وقيمتها المالية</div>
            </div>
            <button class="btn btn-secondary btn-sm" id="goFlagsBtn">جدول التحقيق</button>
          </div>
          <div class="card-body"><div class="chart-box" id="chartAnomalyBreak"></div></div>
        </div>
      </section>

      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">🏢 أعلى الموردين خطورة (High-Risk Vendors)</div>
              <div class="card-subtitle">ترتيب الموردين حسب قيمة العمليات المشبوهة</div>
            </div>
          </div>
          <div class="card-body"><div id="chartRiskVendors"></div></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">👤 أعلى الموظفين ارتباطاً بالمخالفات (User Risk)</div>
              <div class="card-subtitle">تحديد حسابات الإدخال التي تحتاج مراجعة صلاحيات</div>
            </div>
          </div>
          <div class="card-body"><div id="chartRiskUsers"></div></div>
        </div>
      </section>
    `;

    NFAuditCharts.renderRiskGauge(document.getElementById("riskGaugeBox"), audit.riskScore, audit.riskLevel);
    NFAuditCharts.renderBenfordChart(document.getElementById("chartBenford"), audit.benford);
    NFAuditCharts.renderAnomalyBreakdown(document.getElementById("chartAnomalyBreak"), audit.testCounts, state);
    NFAuditCharts.renderEntityRiskBars(document.getElementById("chartRiskVendors"), audit.topRiskVendors, state);
    NFAuditCharts.renderEntityRiskBars(document.getElementById("chartRiskUsers"), audit.topRiskUsers, state);

    document.getElementById("cfgApprovalLimit").onchange = e => {
      state.meta.approvalLimit = Math.max(1000, Number(e.target.value) || 20000);
      recomputeAndRender();
      showToast(`تم إعادة الفحص فوراً بحد اعتماد ${NFAuditEngine.formatMoney(state.meta.approvalLimit, state)}`);
    };
    document.getElementById("cfgZScore").onchange = e => {
      state.meta.zThreshold = Number(e.target.value) || 2.5;
      recomputeAndRender();
      showToast(`تم تحديث حساسية الشذوذ الإحصائي إلى Z = ${state.meta.zThreshold}`);
    };
    document.getElementById("goBenfordBtn").onclick = () => navigate("benford");
    document.getElementById("goFlagsBtn").onclick = () => navigate("redflags");
    document.getElementById("dashQuickTestBtn").onclick = openAddTransactionModal;
  }

  /* ==================== 2. RED FLAGS INVESTIGATION ==================== */
  function renderRedFlags(root) {
    const q = flagFilter.q.trim().toLowerCase();
    const list = audit.redFlags.filter(item => {
      if (flagFilter.type !== "all" && !item.flags.some(f => f.type === flagFilter.type)) return false;
      if (flagFilter.status !== "all" && (item.tx.auditStatus || "قيد الفحص") !== flagFilter.status) return false;
      if (q) {
        const hay = `${item.tx.invoiceNo} ${item.tx.vendor} ${item.tx.user} ${item.tx.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    root.innerHTML = `
      <section class="card">
        <div class="card-header">
          <div class="filter-group">
            <input type="text" class="input" id="rfSearch" placeholder="بحث برقم الفاتورة، المورد، الموظف..." value="${esc(flagFilter.q)}" style="min-width:230px;" />
            <select class="select" id="rfType">
              <option value="all" ${flagFilter.type === "all" ? "selected" : ""}>كل أنواع المخالفات</option>
              <option value="split" ${flagFilter.type === "split" ? "selected" : ""}>✂️ تقسيم فواتير</option>
              <option value="duplicate" ${flagFilter.type === "duplicate" ? "selected" : ""}>📑 فواتير مكررة</option>
              <option value="outlier" ${flagFilter.type === "outlier" ? "selected" : ""}>📈 شذوذ إحصائي</option>
              <option value="round" ${flagFilter.type === "round" ? "selected" : ""}>🔴 أرقام مدوّرة</option>
              <option value="weekend" ${flagFilter.type === "weekend" ? "selected" : ""}>📅 عطلات / إقفال شهر</option>
            </select>
            <select class="select" id="rfStatus">
              <option value="all" ${flagFilter.status === "all" ? "selected" : ""}>كل حالات التحقيق</option>
              <option value="قيد الفحص" ${flagFilter.status === "قيد الفحص" ? "selected" : ""}>قيد الفحص</option>
              <option value="مخالفة مؤكدة" ${flagFilter.status === "مخالفة مؤكدة" ? "selected" : ""}>مخالفة مؤكدة</option>
              <option value="مبررة" ${flagFilter.status === "مبررة" ? "selected" : ""}>مبررة / تم التحقق</option>
            </select>
          </div>
          <span class="badge badge-danger" style="font-size:0.82rem;padding:6px 12px;">المعروض: ${list.length} راية حمراء</span>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>الفاتورة والتاريخ</th>
                <th>المورد والموظف</th>
                <th>المبلغ</th>
                <th>درجة الخطورة</th>
                <th>المخالفات المكتشفة</th>
                <th>التحليل الجنائي التفصيلي</th>
                <th>قرار المراجع</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(item => `
                <tr>
                  <td><strong>${esc(item.tx.invoiceNo)}</strong><br/><small style="color:var(--text-muted);">${esc(item.tx.date)}</small></td>
                  <td><strong>${esc(item.tx.vendor)}</strong><br/><small style="color:var(--text-muted);">المُدخِل: ${esc(item.tx.user)}</small></td>
                  <td><strong class="text-danger">${NFAuditEngine.formatMoney(item.tx.amount, state)}</strong></td>
                  <td>
                    <span class="badge ${item.score >= 40 ? "badge-danger" : item.score >= 25 ? "badge-warning" : "badge-info"}">
                      ${item.score} / 100
                    </span>
                  </td>
                  <td>
                    <div class="flags-wrap">
                      ${item.flags.map(f => `<span class="badge ${f.badgeClass}">${esc(f.label)}</span>`).join("")}
                    </div>
                  </td>
                  <td style="max-width:310px;font-size:0.8rem;color:var(--text-secondary);">
                    ${item.flags.map(f => `<div style="margin-bottom:4px;">• ${esc(f.reason)}</div>`).join("")}
                  </td>
                  <td>
                    <select class="select audit-status-sel" data-id="${item.tx.id}" style="font-size:0.78rem;padding:5px 8px;">
                      <option value="قيد الفحص" ${(item.tx.auditStatus || "قيد الفحص") === "قيد الفحص" ? "selected" : ""}>⏳ قيد الفحص</option>
                      <option value="مخالفة مؤكدة" ${item.tx.auditStatus === "مخالفة مؤكدة" ? "selected" : ""}>🚨 مخالفة مؤكدة</option>
                      <option value="مبررة" ${item.tx.auditStatus === "مبررة" ? "selected" : ""}>✅ مبررة</option>
                    </select>
                  </td>
                </tr>
              `).join("") || `<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--text-muted);">لا توجد رايات حمراء مطابقة للفلتر المحدد ✅</td></tr>`}
            </tbody>
          </table>
        </div>
      </section>
    `;

    document.getElementById("rfSearch").oninput = e => { flagFilter.q = e.target.value; renderRedFlags(root); };
    document.getElementById("rfType").onchange = e => { flagFilter.type = e.target.value; renderRedFlags(root); };
    document.getElementById("rfStatus").onchange = e => { flagFilter.status = e.target.value; renderRedFlags(root); };
    root.querySelectorAll(".audit-status-sel").forEach(sel => {
      sel.onchange = () => {
        const tx = state.transactions.find(t => t.id === sel.dataset.id);
        if (tx) {
          tx.auditStatus = sel.value;
          NFAuditEngine.saveState(state);
          showToast(`تم تحديث حالة الفاتورة ${tx.invoiceNo} إلى "${sel.value}"`);
        }
      };
    });
  }

  /* ==================== 3. BENFORD'S LAW LAB ==================== */
  function renderBenfordView(root) {
    const b = audit.benford;
    root.innerHTML = `
      <section class="ai-insight-box">
        <div class="ai-insight-title">💡 ما هو قانون بنفورد (Benford's Law) وكيف يفضح التلاعب المالي؟</div>
        <p style="font-size:0.86rem;color:var(--text-secondary);line-height:1.7;">
          في أي دفاتر مالية حقيقية، لا تظهر الأرقام من 1 إلى 9 كأول رقم على يسار المبلغ بنسب متساوية؛ بل يظهر الرقم <strong>(1)</strong> بنسبة <strong>30.1%</strong> والرقم <strong>(2)</strong> بنسبة <strong>17.6%</strong> وتتناقص النسبة حتى الرقم <strong>(9)</strong> بنسبة <strong>4.6%</strong> فقط!
          عندما يخترع شخص فواتير وهمية أو يكرر مبالغ مدوّرة (مثل 50,000 أو 19,000 تحت حد الاعتماد)، يختل التوزيع فوراً ويكشفه المؤشر الرياضي <strong>MAD</strong>.
        </p>
      </section>

      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">📊 منحنى التوزيع الفعلي مقابل قانون بنفورد</div>
              <div class="card-subtitle">حجم العينة المفحوصة: ${b.sampleSize} عملية | معامل الانحراف MAD = ${b.mad}</div>
            </div>
            <span class="badge badge-${b.verdict.level}">${b.verdict.level === "danger" ? "انحراف حاد" : b.verdict.level === "warning" ? "انحراف متوسط" : "مقبول"}</span>
          </div>
          <div class="card-body"><div class="chart-box" id="benfordLabChart"></div></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">🔢 الجدول الإحصائي للأرقام القيادية (1 — 9)</div>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الرقم الأول</th><th>التكرار الفعلي</th><th>النسبة الفعلية</th>
                  <th>المتوقع (بنفورد)</th><th>الانحراف</th><th>التقييم</th>
                </tr>
              </thead>
              <tbody>
                ${b.rows.map(r => `
                  <tr>
                    <td><strong style="font-size:1rem;">${r.digit}</strong></td>
                    <td>${r.actualCount}</td>
                    <td><strong>${r.actualPct}%</strong></td>
                    <td>${r.expectedPct}%</td>
                    <td class="${r.isSuspiciousDigit ? "text-danger" : ""}" dir="ltr">${r.diffPct >= 0 ? "+" : ""}${r.diffPct}%</td>
                    <td>
                      ${r.isSuspiciousDigit
                        ? `<span class="badge badge-danger">🚨 زيادة مشبوهة</span>`
                        : `<span class="badge badge-success">طبيعي</span>`}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;

    NFAuditCharts.renderBenfordChart(document.getElementById("benfordLabChart"), b);
  }

  /* ==================== 4. UPLOAD EXCEL / CSV ==================== */
  function renderUploadView(root) {
    root.innerHTML = `
      <section class="card">
        <div class="card-header">
          <div>
            <div class="card-title">📂 ارفع ملف إكسيل (CSV) للفحص الجنائي الفوري</div>
            <div class="card-subtitle">يتم تحليل الملف بالكامل داخل متصفحك بدون إنترنت وبدون إرسال أي بيانات لأي سيرفر خارجي 🔒</div>
          </div>
          <div class="filter-group">
            <button class="btn btn-secondary btn-sm" id="dlTemplateBtn">📥 تحميل نموذج إكسيل جاهز للتجربة</button>
            <button class="btn btn-secondary btn-sm" id="resetDemoDataBtn">🔄 استعادة بيانات الشركة التجريبية</button>
          </div>
        </div>
        <div class="card-body">
          <div class="dropzone" id="csvDropzone">
            <div style="font-size:2.6rem;margin-bottom:8px;">📄✨</div>
            <h3 style="margin-bottom:6px;">اسحب ملف الـ CSV هنا أو اضغط لاختيار ملف من جهازك</h3>
            <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:14px;">
              من داخل Microsoft Excel اختر <strong>Save As ← CSV UTF-8</strong> ثم ارفعه هنا ليتعرف النظام على الأعمدة العربية والإنجليزية تلقائياً.
            </p>
            <input type="file" id="csvFileInput" accept=".csv,.tsv,.txt" hidden />
            <button type="button" class="btn btn-primary" id="pickFileBtn">اختيار ملف من الجهاز</button>
          </div>

          <div style="margin-top:20px;background:var(--bg-subtle);border:1px solid var(--border-color);border-radius:12px;padding:16px;">
            <h4 style="margin-bottom:8px;">الأعمدة المدعومة تلقائياً (بالعربي أو الإنجليزي):</h4>
            <div style="display:flex;flex-wrap:wrap;gap:8px;font-size:0.82rem;">
              <span class="badge badge-info">رقم الفاتورة / Invoice</span>
              <span class="badge badge-info">التاريخ / Date</span>
              <span class="badge badge-info">المورد / Vendor</span>
              <span class="badge badge-info">الموظف / User</span>
              <span class="badge badge-info">البند / Category</span>
              <span class="badge badge-danger">المبلغ / Amount (أساسي)</span>
              <span class="badge badge-info">الوصف / Description</span>
            </div>
          </div>
        </div>
      </section>
    `;

    const dropzone = document.getElementById("csvDropzone");
    const fileInput = document.getElementById("csvFileInput");

    function handleFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = NFAuditIO.parseSpreadsheetText(reader.result);
        if (res.error) {
          showToast("❌ " + res.error);
          return;
        }
        state.meta.datasetName = `ملف مستورد: ${file.name} (${res.transactions.length} عملية)`;
        state.transactions = res.transactions;
        recomputeAndRender();
        navigate("dashboard");
        showToast(`✅ تم فحص ${res.transactions.length} عملية بنجاح واكتشاف ${audit.flaggedCount} راية حمراء!`);
      };
      reader.readAsText(file, "UTF-8");
    }

    document.getElementById("pickFileBtn").onclick = () => fileInput.click();
    dropzone.onclick = e => { if (e.target.id !== "pickFileBtn") fileInput.click(); };
    fileInput.onchange = e => handleFile(e.target.files[0]);

    dropzone.ondragover = e => { e.preventDefault(); dropzone.classList.add("dragover"); };
    dropzone.ondragleave = () => dropzone.classList.remove("dragover");
    dropzone.ondrop = e => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      handleFile(e.dataTransfer.files[0]);
    };

    document.getElementById("dlTemplateBtn").onclick = () => {
      NFAuditIO.downloadSampleTemplate();
      showToast("تم تحميل النموذج الجاهز — افتحه في Excel وعدّله ثم ارفعه هنا!");
    };
    document.getElementById("resetDemoDataBtn").onclick = () => {
      state = NFAuditEngine.resetDemoState();
      recomputeAndRender();
      navigate("dashboard");
      showToast("تمت استعادة بيانات الشركة التجريبية (132 عملية) ✅");
    };
  }

  /* ==================== 5. FULL LEDGER EXPLORER ==================== */
  function renderTransactionsView(root) {
    const q = ledgerSearch.trim().toLowerCase();
    const list = state.transactions.filter(t => {
      if (!q) return true;
      return `${t.invoiceNo} ${t.vendor} ${t.user} ${t.category} ${t.description}`.toLowerCase().includes(q);
    });

    root.innerHTML = `
      <section class="card">
        <div class="card-header">
          <div class="filter-group">
            <input type="text" class="input" id="ledgerSearchInput" placeholder="بحث في كل الدفاتر..." value="${esc(ledgerSearch)}" style="min-width:250px;" />
            <span class="badge badge-info">إجمالي السجلات: ${list.length}</span>
          </div>
          <button class="btn btn-primary btn-sm" id="addTxBtn">+ إضافة فاتورة / قيد لاختبار الكاشف</button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>الفاتورة</th><th>التاريخ</th><th>المورد</th><th>الموظف</th>
                <th>البند</th><th>المبلغ</th><th>نتيجة الذكاء الجنائي</th>
              </tr>
            </thead>
            <tbody>
              ${list.slice(0, 80).map(tx => {
                const entry = audit.flagMap[tx.id];
                const hasFlags = entry && entry.flags.length > 0;
                return `
                  <tr>
                    <td><strong>${esc(tx.invoiceNo)}</strong></td>
                    <td>${esc(tx.date)}</td>
                    <td>${esc(tx.vendor)}</td>
                    <td>${esc(tx.user)}</td>
                    <td><small>${esc(tx.category)}</small></td>
                    <td><strong>${NFAuditEngine.formatMoney(tx.amount, state)}</strong></td>
                    <td>
                      ${hasFlags
                        ? `<div class="flags-wrap">${entry.flags.map(f => `<span class="badge ${f.badgeClass}">${esc(f.label)}</span>`).join("")}</div>`
                        : `<span class="badge badge-success">✅ سليم</span>`}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;

    document.getElementById("ledgerSearchInput").oninput = e => { ledgerSearch = e.target.value; renderTransactionsView(root); };
    document.getElementById("addTxBtn").onclick = openAddTransactionModal;
  }

  /* ==================== ADD TEST TRANSACTION MODAL ==================== */
  function openAddTransactionModal() {
    const html = `
      <form id="addTxForm">
        <p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:14px;">
          أضف فاتورة جديدة (مثلاً مبلغ مقطوع 50,000 أو فاتورة مقسّمة بـ 19,000 أو بتاريخ يوم جمعة) وشاهد المحرك يكتشفها لحظياً!
        </p>
        <div class="form-grid">
          <div class="form-field"><label>رقم الفاتورة</label><input class="input" name="invoiceNo" value="INV-TEST-${state.transactions.length + 1}" required /></div>
          <div class="form-field"><label>التاريخ</label><input class="input" type="date" name="date" value="2026-11-27" required /></div>
          <div class="form-field"><label>المورد</label><input class="input" name="vendor" value="مكتب النور للصيانة والتشغيل" required /></div>
          <div class="form-field"><label>الموظف المُدخِل</label><input class="input" name="user" value="كريم طارق" required /></div>
          <div class="form-field"><label>البند</label><input class="input" name="category" value="صيانة وإصلاح معدات" required /></div>
          <div class="form-field"><label>المبلغ (ج.م)</label><input class="input" type="number" name="amount" value="50000" required /></div>
          <div class="form-field full"><label>الوصف</label><input class="input" name="description" value="اختبار حي لكاشف الانحرافات المالية" /></div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('modalBackdrop').hidden=true">إلغاء</button>
          <button type="submit" class="btn btn-primary">إضافة وفحص فوري</button>
        </div>
      </form>
    `;
    openModal("إضافة قيد / فاتورة لاختبار الكاشف لحظياً", html, () => {
      document.getElementById("addTxForm").onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const newTx = {
          id: "TX-LIVE-" + Date.now().toString().slice(-4),
          invoiceNo: fd.get("invoiceNo"),
          date: fd.get("date"),
          vendor: fd.get("vendor"),
          user: fd.get("user"),
          category: fd.get("category"),
          amount: Number(fd.get("amount")),
          description: fd.get("description"),
          auditStatus: "قيد الفحص"
        };
        state.transactions.unshift(newTx);
        closeModal();
        recomputeAndRender();
        const entry = audit.flagMap[newTx.id];
        if (entry && entry.flags.length > 0) {
          showToast(`🚨 تم اصطياد الفاتورة فوراً! (${entry.flags.map(f => f.label).join(" + ")})`);
        } else {
          showToast("✅ تم فحص الفاتورة الجديدة وظهرت سليمة");
        }
      };
    });
  }

  /* ==================== INIT ==================== */
  function init() {
    document.querySelectorAll(".nav-item").forEach(b => b.addEventListener("click", () => navigate(b.dataset.view)));
    document.querySelectorAll(".curr-btn").forEach(b => {
      b.addEventListener("click", () => {
        state.meta.currency = b.dataset.curr;
        recomputeAndRender();
        showToast(b.dataset.curr === "SAR" ? "تم التبديل للريال السعودي (ر.س)" : "تم التبديل للجنيه المصري (ج.م)");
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
    document.querySelectorAll(".nav-item").forEach(b => b.addEventListener("click", () => setSidebarOpen(false)));

    document.getElementById("exportFlagsBtn").addEventListener("click", () => {
      NFAuditIO.exportRedFlagsCSV(audit, state);
      showToast("تم تصدير جدول الرايات الحمراء لملف Excel بنجاح 📥");
    });
    document.getElementById("printReportBtn").addEventListener("click", () => {
      NFAuditIO.printForensicReport(audit, state);
    });
    document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
    document.getElementById("modalBackdrop").addEventListener("click", e => {
      if (e.target.id === "modalBackdrop") closeModal();
    });

    renderCurrentView();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
