/**
 * NeuroFine Audit AI — Realistic Egyptian Corporate Ledger Demo Dataset
 * Contains 130+ natural accounting transactions + deliberately planted forensic fraud cases
 * to demonstrate all 6 automated audit algorithms instantly.
 */

window.NF_AUDIT_DEMO = (function () {
  "use strict";

  // Deterministic pseudo-random generator for reproducible demos
  let seed = 20261202;
  function rand() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  }

  const vendors = [
    "شركة الرواد للتوريدات الصناعية",
    "المتحدة لقطع الغيار والمعدات",
    "مكتب النور للصيانة والتشغيل",
    "النيل لمستلزمات التعبئة والتغليف",
    "ألفا للخدمات اللوجستية والشحن",
    "مقاولات الشروق الهندسية",
    "الدلتا للكيماويات والزيوت",
    "الشركة المصرية لتقنية المعلومات",
    "مطبعة الأهرام التجارية",
    "مؤسسة الفتح للتوريدات العمومية",
    "سما للاستشارات الإدارية",
    "الأمل للنظافة والأمن الصناعي"
  ];

  const categories = [
    "مشتريات خامات ومستلزمات",
    "صيانة وإصلاح معدات",
    "نقل وشحن ولوجستيات",
    "خدمات استشارية ومهنية",
    "مستلزمات إدارية ومكتبية",
    "وقود وزيوت تشغيل"
  ];

  const users = [
    "أحمد شريف",
    "سارة المنصوري",
    "كريم طارق",
    "منى عبد العزيز",
    "هاني الجندي"
  ];

  const descriptions = [
    "توريد خامات تشغيل للمصنع",
    "فاتورة صيانة دورية لخط الإنتاج",
    "نولون نقل بضائع ومستلزمات",
    "توريد قطع غيار ميكانيكية وكهربائية",
    "مستلزمات تعبئة وتغليف شحنة شهرية",
    "أتعاب خدمات فنية واستشارات",
    "توريد زيوت وشحومات تشغيل",
    "مستلزمات مكتبية ومطبوعات رسمية"
  ];

  function pad(n) { return String(n).padStart(2, "0"); }

  // Build natural Benford-like base transactions (weekdays Sun-Thu in Egypt!)
  function generateDemoTransactions() {
    const list = [];
    let invSeq = 4001;

    // 112 realistic clean baseline entries (Sep - Nov 2026, Sun-Thu working days)
    const start = new Date("2026-09-01T00:00:00");
    for (let i = 0; i < 112; i++) {
      const offsetDays = Math.floor(rand() * 90);
      const dt = new Date(start.getTime() + offsetDays * 86400000);
      // Shift Friday (5) / Saturday (6) to Sunday for clean baseline entries
      if (dt.getDay() === 5) dt.setDate(dt.getDate() + 2);
      if (dt.getDay() === 6) dt.setDate(dt.getDate() + 1);
      // Avoid last day of month for baseline
      if (dt.getDate() >= 30) dt.setDate(24);

      const dateStr = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;

      // Log-uniform distribution naturally obeys Benford's Law (range ~1,100 to ~18,500)
      const logMin = Math.log(1150);
      const logMax = Math.log(17800);
      let amount = Math.round(Math.exp(logMin + rand() * (logMax - logMin)));
      // Avoid accidental exact 5,000 multiples on clean entries
      if (amount % 1000 === 0) amount += 135;

      const vendor = vendors[Math.floor(rand() * vendors.length)];
      const category = categories[Math.floor(rand() * categories.length)];
      const user = users[Math.floor(rand() * users.length)];
      const desc = descriptions[Math.floor(rand() * descriptions.length)];

      list.push({
        id: `TX-${invSeq}`,
        invoiceNo: `INV-${invSeq}`,
        date: dateStr,
        vendor,
        user,
        category,
        amount,
        description: desc,
        auditStatus: "قيد الفحص"
      });
      invSeq++;
    }

    // ==================== PLANTED FORENSIC FRAUD SCENARIOS ====================
    const planted = [
      // 1) Duplicate Invoice Payments (Exact same vendor & amount within days, tweaked invoice ID)
      { id: "TX-9001", invoiceNo: "INV-5102", date: "2026-10-11", vendor: "شركة الرواد للتوريدات الصناعية", user: "كريم طارق", category: "مشتريات خامات ومستلزمات", amount: 14750, description: "توريد مستلزمات تشغيل دفعة أكتوبر", auditStatus: "قيد الفحص" },
      { id: "TX-9002", invoiceNo: "INV-5102-A", date: "2026-10-13", vendor: "شركة الرواد للتوريدات الصناعية", user: "كريم طارق", category: "مشتريات خامات ومستلزمات", amount: 14750, description: "توريد مستلزمات تشغيل — إعادة صرف مكررة", auditStatus: "قيد الفحص" },

      { id: "TX-9003", invoiceNo: "INV-5218", date: "2026-11-03", vendor: "ألفا للخدمات اللوجستية والشحن", user: "هاني الجندي", category: "نقل وشحن ولوجستيات", amount: 16420, description: "نولون شحن بضائع مخازن العاشر", auditStatus: "قيد الفحص" },
      { id: "TX-9004", invoiceNo: "INV-5224", date: "2026-11-05", vendor: "ألفا للخدمات اللوجستية والشحن", user: "هاني الجندي", category: "نقل وشحن ولوجستيات", amount: 16420, description: "شحن بضائع مخازن العاشر (تكرار صرف)", auditStatus: "قيد الفحص" },

      // 2) Split Invoices / Structuring (Deliberately under 20,000 approval limit within 2 days!)
      { id: "TX-9005", invoiceNo: "INV-5301", date: "2026-10-18", vendor: "مكتب النور للصيانة والتشغيل", user: "كريم طارق", category: "صيانة وإصلاح معدات", amount: 18900, description: "أعمال صيانة خط 1 — جزء أول", auditStatus: "قيد الفحص" },
      { id: "TX-9006", invoiceNo: "INV-5302", date: "2026-10-18", vendor: "مكتب النور للصيانة والتشغيل", user: "كريم طارق", category: "صيانة وإصلاح معدات", amount: 19150, description: "أعمال صيانة خط 1 — جزء ثانٍ", auditStatus: "قيد الفحص" },
      { id: "TX-9007", invoiceNo: "INV-5303", date: "2026-10-19", vendor: "مكتب النور للصيانة والتشغيل", user: "كريم طارق", category: "صيانة وإصلاح معدات", amount: 18400, description: "أعمال صيانة خط 1 — استكمال", auditStatus: "قيد الفحص" },

      { id: "TX-9008", invoiceNo: "INV-5410", date: "2026-11-15", vendor: "مؤسسة الفتح للتوريدات العمومية", user: "كريم طارق", category: "مستلزمات إدارية ومكتبية", amount: 19450, description: "توريدات مكتبية عاجلة 1", auditStatus: "قيد الفحص" },
      { id: "TX-9009", invoiceNo: "INV-5411", date: "2026-11-16", vendor: "مؤسسة الفتح للتوريدات العمومية", user: "كريم طارق", category: "مستلزمات إدارية ومكتبية", amount: 19300, description: "توريدات مكتبية عاجلة 2", auditStatus: "قيد الفحص" },

      // 3) Statistical Z-Score Outliers (Massive unexplained amounts)
      { id: "TX-9010", invoiceNo: "INV-5501", date: "2026-10-27", vendor: "مقاولات الشروق الهندسية", user: "كريم طارق", category: "صيانة وإصلاح معدات", amount: 148500, description: "أعمال ترميم ومقاولات عاجلة بدون أمر توريد مسبق", auditStatus: "قيد الفحص" },
      { id: "TX-9011", invoiceNo: "INV-5508", date: "2026-11-22", vendor: "سما للاستشارات الإدارية", user: "هاني الجندي", category: "خدمات استشارية ومهنية", amount: 112000, description: "أتعاب استشارات تطوير إداري شاملة", auditStatus: "قيد الفحص" },

      // 4) Suspicious Round-Number Lump Sums & Benford Digit-5/9 Spike
      { id: "TX-9012", invoiceNo: "INV-5601", date: "2026-09-24", vendor: "سما للاستشارات الإدارية", user: "كريم طارق", category: "خدمات استشارية ومهنية", amount: 50000, description: "مصروفات استشارية عامة — مبلغ مقطوع", auditStatus: "قيد الفحص" },
      { id: "TX-9013", invoiceNo: "INV-5604", date: "2026-10-21", vendor: "مكتب النور للصيانة والتشغيل", user: "كريم طارق", category: "صيانة وإصلاح معدات", amount: 55000, description: "تسوية صيانة شاملة بدون تفصيل قطع غيار", auditStatus: "قيد الفحص" },
      { id: "TX-9014", invoiceNo: "INV-5609", date: "2026-11-09", vendor: "مؤسسة الفتح للتوريدات العمومية", user: "هاني الجندي", category: "مستلزمات إدارية ومكتبية", amount: 50000, description: "نثريات وتوريدات متنوعة — مبلغ مقطوع", auditStatus: "قيد الفحص" },
      { id: "TX-9015", invoiceNo: "INV-5612", date: "2026-11-18", vendor: "سما للاستشارات الإدارية", user: "كريم طارق", category: "خدمات استشارية ومهنية", amount: 50000, description: "خدمات استشارية إضافية", auditStatus: "قيد الفحص" },
      { id: "TX-9016", invoiceNo: "INV-5615", date: "2026-11-25", vendor: "مقاولات الشروق الهندسية", user: "كريم طارق", category: "صيانة وإصلاح معدات", amount: 55000, description: "دفعة أعمال صيانة طارئة", auditStatus: "قيد الفحص" },

      // 5) Weekend (Friday/Saturday) & Month-End Cutoff Entries
      { id: "TX-9017", invoiceNo: "INV-5701", date: "2026-10-30", vendor: "مقاولات الشروق الهندسية", user: "كريم طارق", category: "صيانة وإصلاح معدات", amount: 35000, description: "قيد تسوية مصروفات صيانة مسجل يوم الجمعة", auditStatus: "قيد الفحص" },
      { id: "TX-9018", invoiceNo: "INV-5705", date: "2026-11-27", vendor: "سما للاستشارات الإدارية", user: "كريم طارق", category: "خدمات استشارية ومهنية", amount: 45000, description: "تسوية أتعاب استشارات مسجلة يوم الجمعة", auditStatus: "قيد الفحص" },
      { id: "TX-9019", invoiceNo: "INV-5709", date: "2026-11-30", vendor: "مؤسسة الفتح للتوريدات العمومية", user: "هاني الجندي", category: "مشتريات خامات ومستلزمات", amount: 38500, description: "قيد مشتريات مسجل في آخر يوم بالشهر (إقفال)", auditStatus: "قيد الفحص" },
      { id: "TX-9020", invoiceNo: "INV-5712", date: "2026-10-31", vendor: "مكتب النور للصيانة والتشغيل", user: "كريم طارق", category: "صيانة وإصلاح معدات", amount: 28000, description: "قيد صيانة مسجل يوم السبت وآخر يوم في أكتوبر", auditStatus: "قيد الفحص" }
    ];

    return [...list, ...planted].sort((a, b) => b.date.localeCompare(a.date));
  }

  return {
    getDefaultState: function () {
      return {
        meta: {
          datasetName: "دفتر المشتريات والمصروفات — شركة النيل الصناعية (بيانات تجريبية)",
          currency: "EGP",
          sarRate: 0.078,
          approvalLimit: 20000, // Configurable live on dashboard!
          zThreshold: 2.5,
          roundBase: 5000
        },
        transactions: generateDemoTransactions()
      };
    }
  };
})();
