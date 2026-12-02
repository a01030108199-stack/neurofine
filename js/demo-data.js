/**
 * NeuroFine Fleet — Realistic Egyptian Transport & Logistics Demo Dataset
 * Brand: NeuroFine Akram Saad | Financial Data Analytics
 */

window.NF_DEMO_DATA = {
  meta: {
    companyName: "NeuroFine Fleet — نظام إدارة النقليات والأسطول",
    ownerBrand: "NeuroFine Akram Saad",
    ownerArabic: "أكرم سعد | محلل بيانات مالية — ماجستير المحاسبة",
    currency: "EGP",
    sarRate: 0.078, // Display conversion factor when switching to SAR for Gulf demos
    defaultAllowedShortagePct: 0.5, // 0.5% standard weighbridge tolerance
    fuelAnomalyThresholdPct: 12 // Alert if fuel consumption exceeds norm by > 12%
  },

  vehicles: [
    {
      id: "V-101",
      plate: "أ ب ج 4821",
      model: "مرسيدس أكتروس 1845 تريلا",
      capacityTons: 48,
      driverId: "D-01",
      status: "في رحلة",
      odometerKm: 284500,
      standardFuelPer100Km: 34,
      licenseExpiry: "2027-06-15",
      insuranceExpiry: "2027-04-20",
      nextMaintenanceKm: 290000
    },
    {
      id: "V-102",
      plate: "د هـ و 7390",
      model: "فولفو FH 460 تريلا",
      capacityTons: 50,
      driverId: "D-02",
      status: "متاحة",
      odometerKm: 312800,
      standardFuelPer100Km: 33,
      licenseExpiry: "2026-12-18", // Near expiry alert!
      insuranceExpiry: "2027-03-10",
      nextMaintenanceKm: 315000
    },
    {
      id: "V-103",
      plate: "س ص ع 9154",
      model: "مان TGX 18.440 تريلا",
      capacityTons: 46,
      driverId: "D-03",
      status: "في رحلة",
      odometerKm: 398200,
      standardFuelPer100Km: 35,
      licenseExpiry: "2027-08-01",
      insuranceExpiry: "2027-02-14",
      nextMaintenanceKm: 400000
    },
    {
      id: "V-104",
      plate: "ق ك ل 2287",
      model: "سكانيا R450 تريلا",
      capacityTons: 48,
      driverId: "D-04",
      status: "متاحة",
      odometerKm: 221400,
      standardFuelPer100Km: 32,
      licenseExpiry: "2027-09-25",
      insuranceExpiry: "2027-07-01",
      nextMaintenanceKm: 230000
    },
    {
      id: "V-105",
      plate: "م ن ي 6043",
      model: "مرسيدس أكسور 1840",
      capacityTons: 38,
      driverId: "D-05",
      status: "صيانة",
      odometerKm: 467900,
      standardFuelPer100Km: 31,
      licenseExpiry: "2026-12-10", // Urgent expiry alert!
      insuranceExpiry: "2026-12-22",
      nextMaintenanceKm: 468000
    },
    {
      id: "V-106",
      plate: "ر ز ط 5519",
      model: "رينو T440 تريلا",
      capacityTons: 45,
      driverId: "D-06",
      status: "متاحة",
      odometerKm: 194300,
      standardFuelPer100Km: 33,
      licenseExpiry: "2027-11-12",
      insuranceExpiry: "2027-08-19",
      nextMaintenanceKm: 205000
    }
  ],

  drivers: [
    { id: "D-01", name: "أحمد محمود حسن", phone: "01012345671", licenseNo: "DL-88421", baseCommissionPerTrip: 1200 },
    { id: "D-02", name: "محمود السيد إبراهيم", phone: "01123456782", licenseNo: "DL-77310", baseCommissionPerTrip: 1200 },
    { id: "D-03", name: "خالد عبد الرحمن علي", phone: "01234567893", licenseNo: "DL-66920", baseCommissionPerTrip: 1150 },
    { id: "D-04", name: "طارق فاروق محمد", phone: "01098765434", licenseNo: "DL-55418", baseCommissionPerTrip: 1250 },
    { id: "D-05", name: "سمير عادل مصطفى", phone: "01554321985", licenseNo: "DL-44291", baseCommissionPerTrip: 1100 },
    { id: "D-06", name: "إسلام جمال الدين", phone: "01067891236", licenseNo: "DL-99104", baseCommissionPerTrip: 1200 }
  ],

  contractors: [
    { id: "K-01", name: "شركة الأمل للنقل الثقيل", contact: "م. حسام المنشاوي", phone: "01001122334" },
    { id: "K-02", name: "مجموعة الصعيد للنقليات", contact: "أ. علاء الجبالي", phone: "01112233445" },
    { id: "K-03", name: "مكتب الدلتا للشحن البري", contact: "أ. وائل الشربيني", phone: "01223344556" }
  ],

  clients: [
    { id: "C-01", name: "الشركة العربية للمطاحن والصوامع", sector: "حبوب وصوامع", phone: "0223456789" },
    { id: "C-02", name: "الدلتا للأعلاف والحبوب", sector: "أعلاف وغلال", phone: "0403312456" },
    { id: "C-03", name: "المتحدة لمواد البناء والأسمنت", sector: "مقاولات وأسمنت", phone: "0238214490" },
    { id: "C-04", name: "النيل للأسمدة والكيماويات", sector: "أسمدة زراعية", phone: "0623345120" },
    { id: "C-05", name: "أكتوبر للحديد والصلب", sector: "حديد ومعادن", phone: "0238331122" }
  ],

  trips: [
    // September 2026
    { id: "TR-2601", waybillNo: "WB-9001", date: "2026-09-05", clientId: "C-01", mode: "fleet", vehicleId: "V-101", driverId: "D-01", contractorId: null, origin: "ميناء الإسكندرية", destination: "صومعة العاشر من رمضان", commodity: "قمح مستورد", loadWeight: 46.50, unloadWeight: 46.35, allowedShortagePct: 0.5, commodityPricePerTon: 14500, ratePerTon: 480, contractorCostPerTon: 0, roadExpenses: 1850, status: "مكتملة" },
    { id: "TR-2602", waybillNo: "WB-9002", date: "2026-09-10", clientId: "C-02", mode: "fleet", vehicleId: "V-102", driverId: "D-02", contractorId: null, origin: "ميناء دمياط", destination: "مصنع أعلاف 6 أكتوبر", commodity: "ذرة صفراء", loadWeight: 48.00, unloadWeight: 47.82, allowedShortagePct: 0.5, commodityPricePerTon: 13200, ratePerTon: 510, contractorCostPerTon: 0, roadExpenses: 2100, status: "مكتملة" },
    { id: "TR-2603", waybillNo: "WB-9003", date: "2026-09-14", clientId: "C-03", mode: "contractor", vehicleId: null, driverId: null, contractorId: "K-01", origin: "محاجر السويس", destination: "العاصمة الإدارية", commodity: "أسمنت صب", loadWeight: 45.00, unloadWeight: 44.40, allowedShortagePct: 0.5, commodityPricePerTon: 3200, ratePerTon: 420, contractorCostPerTon: 335, roadExpenses: 0, status: "مكتملة" },
    { id: "TR-2604", waybillNo: "WB-9004", date: "2026-09-19", clientId: "C-04", mode: "fleet", vehicleId: "V-103", driverId: "D-03", contractorId: null, origin: "ميناء العين السخنة", destination: "مدينة السادات", commodity: "سماد يوريا", loadWeight: 44.20, unloadWeight: 44.08, allowedShortagePct: 0.5, commodityPricePerTon: 11800, ratePerTon: 530, contractorCostPerTon: 0, roadExpenses: 2250, status: "مكتملة" },
    { id: "TR-2605", waybillNo: "WB-9005", date: "2026-09-25", clientId: "C-05", mode: "fleet", vehicleId: "V-104", driverId: "D-04", contractorId: null, origin: "السويس للصلب", destination: "مخازن 6 أكتوبر", commodity: "حديد تسليح", loadWeight: 47.00, unloadWeight: 47.00, allowedShortagePct: 0.2, commodityPricePerTon: 38000, ratePerTon: 540, contractorCostPerTon: 0, roadExpenses: 1950, status: "مكتملة" },

    // October 2026
    { id: "TR-2606", waybillNo: "WB-9006", date: "2026-10-03", clientId: "C-01", mode: "fleet", vehicleId: "V-101", driverId: "D-01", contractorId: null, origin: "ميناء الدخيلة", destination: "صومعة بني سويف", commodity: "قمح روسي", loadWeight: 47.80, unloadWeight: 47.62, allowedShortagePct: 0.5, commodityPricePerTon: 14500, ratePerTon: 560, contractorCostPerTon: 0, roadExpenses: 2400, status: "مكتملة" },
    { id: "TR-2607", waybillNo: "WB-9007", date: "2026-10-07", clientId: "C-02", mode: "fleet", vehicleId: "V-105", driverId: "D-05", contractorId: null, origin: "ميناء دمياط", destination: "طنطا اللوجستية", commodity: "كسب صويا", loadWeight: 36.50, unloadWeight: 36.10, allowedShortagePct: 0.5, commodityPricePerTon: 21000, ratePerTon: 430, contractorCostPerTon: 0, roadExpenses: 2350, status: "مكتملة" },
    { id: "TR-2608", waybillNo: "WB-9008", date: "2026-10-12", clientId: "C-01", mode: "contractor", vehicleId: null, driverId: null, contractorId: "K-02", origin: "ميناء سفاجا", destination: "صومعة أسيوط", commodity: "قمح مستورد", loadWeight: 46.00, unloadWeight: 45.35, allowedShortagePct: 0.5, commodityPricePerTon: 14500, ratePerTon: 590, contractorCostPerTon: 470, roadExpenses: 0, status: "مكتملة" },
    { id: "TR-2609", waybillNo: "WB-9009", date: "2026-10-16", clientId: "C-03", mode: "fleet", vehicleId: "V-106", driverId: "D-06", contractorId: null, origin: "مصنع أسمنت بني سويف", destination: "القاهرة الجديدة", commodity: "أسمنت معبأ", loadWeight: 44.50, unloadWeight: 44.45, allowedShortagePct: 0.5, commodityPricePerTon: 3200, ratePerTon: 460, contractorCostPerTon: 0, roadExpenses: 1750, status: "مكتملة" },
    { id: "TR-2610", waybillNo: "WB-9010", date: "2026-10-21", clientId: "C-04", mode: "fleet", vehicleId: "V-102", driverId: "D-02", contractorId: null, origin: "أبو قير للأسمدة", destination: "صوامع المنيا", commodity: "سماد نترات", loadWeight: 48.60, unloadWeight: 48.42, allowedShortagePct: 0.5, commodityPricePerTon: 12000, ratePerTon: 610, contractorCostPerTon: 0, roadExpenses: 2650, status: "مكتملة" },
    { id: "TR-2611", waybillNo: "WB-9011", date: "2026-10-27", clientId: "C-05", mode: "fleet", vehicleId: "V-104", driverId: "D-04", contractorId: null, origin: "الإسكندرية للحديد", destination: "العاشر من رمضان", commodity: "لفائف صاج", loadWeight: 47.40, unloadWeight: 47.40, allowedShortagePct: 0.2, commodityPricePerTon: 39000, ratePerTon: 520, contractorCostPerTon: 0, roadExpenses: 1900, status: "مكتملة" },

    // November 2026
    { id: "TR-2612", waybillNo: "WB-9012", date: "2026-11-02", clientId: "C-01", mode: "fleet", vehicleId: "V-101", driverId: "D-01", contractorId: null, origin: "ميناء الإسكندرية", destination: "مطاحن جنوب القاهرة", commodity: "قمح مستورد", loadWeight: 47.20, unloadWeight: 47.05, allowedShortagePct: 0.5, commodityPricePerTon: 14800, ratePerTon: 510, contractorCostPerTon: 0, roadExpenses: 1980, status: "مكتملة" },
    { id: "TR-2613", waybillNo: "WB-9013", date: "2026-11-06", clientId: "C-02", mode: "fleet", vehicleId: "V-103", driverId: "D-03", contractorId: null, origin: "ميناء دمياط", destination: "الشرقية للأعلاف", commodity: "ذرة صفراء", loadWeight: 45.80, unloadWeight: 45.28, allowedShortagePct: 0.5, commodityPricePerTon: 13500, ratePerTon: 470, contractorCostPerTon: 0, roadExpenses: 2150, status: "مكتملة" },
    { id: "TR-2614", waybillNo: "WB-9014", date: "2026-11-11", clientId: "C-03", mode: "contractor", vehicleId: null, driverId: null, contractorId: "K-03", origin: "العين السخنة", destination: "العلمين الجديدة", commodity: "كلينكر وأسمنت", loadWeight: 48.00, unloadWeight: 47.80, allowedShortagePct: 0.5, commodityPricePerTon: 3300, ratePerTon: 640, contractorCostPerTon: 515, roadExpenses: 0, status: "مكتملة" },
    { id: "TR-2615", waybillNo: "WB-9015", date: "2026-11-15", clientId: "C-01", mode: "fleet", vehicleId: "V-105", driverId: "D-05", contractorId: null, origin: "ميناء بورسعيد", destination: "صومعة الزقازيق", commodity: "قمح أوكراني", loadWeight: 37.00, unloadWeight: 36.85, allowedShortagePct: 0.5, commodityPricePerTon: 14800, ratePerTon: 440, contractorCostPerTon: 0, roadExpenses: 2100, status: "مكتملة" },
    { id: "TR-2616", waybillNo: "WB-9016", date: "2026-11-20", clientId: "C-04", mode: "fleet", vehicleId: "V-106", driverId: "D-06", contractorId: null, origin: "السويس للأسمدة", destination: "النوبارية", commodity: "سماد فوسفات", loadWeight: 44.80, unloadWeight: 44.65, allowedShortagePct: 0.5, commodityPricePerTon: 12200, ratePerTon: 550, contractorCostPerTon: 0, roadExpenses: 2200, status: "مكتملة" },
    { id: "TR-2617", waybillNo: "WB-9017", date: "2026-11-24", clientId: "C-05", mode: "fleet", vehicleId: "V-104", driverId: "D-04", contractorId: null, origin: "ميناء الدخيلة", destination: "6 أكتوبر الصناعية", commodity: "حديد بليت", loadWeight: 48.00, unloadWeight: 48.00, allowedShortagePct: 0.2, commodityPricePerTon: 38500, ratePerTon: 535, contractorCostPerTon: 0, roadExpenses: 1920, status: "مكتملة" },
    { id: "TR-2618", waybillNo: "WB-9018", date: "2026-11-28", clientId: "C-02", mode: "contractor", vehicleId: null, driverId: null, contractorId: "K-01", origin: "ميناء الإسكندرية", destination: "صومعة الفيوم", commodity: "ذرة صفراء", loadWeight: 46.50, unloadWeight: 45.95, allowedShortagePct: 0.5, commodityPricePerTon: 13500, ratePerTon: 540, contractorCostPerTon: 430, roadExpenses: 0, status: "مكتملة" },

    // December 2026 (Current Month)
    { id: "TR-2619", waybillNo: "WB-9019", date: "2026-12-01", clientId: "C-01", mode: "fleet", vehicleId: "V-102", driverId: "D-02", contractorId: null, origin: "ميناء دمياط", destination: "صومعة إمبابة", commodity: "قمح مستورد", loadWeight: 49.00, unloadWeight: 48.84, allowedShortagePct: 0.5, commodityPricePerTon: 15000, ratePerTon: 525, contractorCostPerTon: 0, roadExpenses: 2050, status: "مكتملة" },
    { id: "TR-2620", waybillNo: "WB-9020", date: "2026-12-01", clientId: "C-03", mode: "fleet", vehicleId: "V-106", driverId: "D-06", contractorId: null, origin: "السويس", destination: "التجمع الخامس", commodity: "أسمنت صب", loadWeight: 45.00, unloadWeight: 44.90, allowedShortagePct: 0.5, commodityPricePerTon: 3350, ratePerTon: 450, contractorCostPerTon: 0, roadExpenses: 1650, status: "مكتملة" },
    { id: "TR-2621", waybillNo: "WB-9021", date: "2026-12-02", clientId: "C-01", mode: "fleet", vehicleId: "V-101", driverId: "D-01", contractorId: null, origin: "ميناء الإسكندرية", destination: "صومعة العاشر من رمضان", commodity: "قمح روسي", loadWeight: 47.60, unloadWeight: 47.60, allowedShortagePct: 0.5, commodityPricePerTon: 15000, ratePerTon: 515, contractorCostPerTon: 0, roadExpenses: 1800, status: "قيد التنفيذ" },
    { id: "TR-2622", waybillNo: "WB-9022", date: "2026-12-02", clientId: "C-04", mode: "fleet", vehicleId: "V-103", driverId: "D-03", contractorId: null, origin: "العين السخنة", destination: "مدينة السادات", commodity: "سماد يوريا", loadWeight: 45.50, unloadWeight: 45.50, allowedShortagePct: 0.5, commodityPricePerTon: 12200, ratePerTon: 545, contractorCostPerTon: 0, roadExpenses: 2150, status: "قيد التنفيذ" }
  ],

  fuelLogs: [
    { id: "FL-01", date: "2026-09-06", vehicleId: "V-101", driverId: "D-01", distanceKm: 520, liters: 175, pricePerLiter: 13.5, station: "وطنية — الإسكندرية الصحراوي" },
    { id: "FL-02", date: "2026-09-11", vehicleId: "V-102", driverId: "D-02", distanceKm: 560, liters: 184, pricePerLiter: 13.5, station: "توتال — الطريق الدولي الساحلي" },
    { id: "FL-03", date: "2026-09-20", vehicleId: "V-103", driverId: "D-03", distanceKm: 610, liters: 216, pricePerLiter: 13.5, station: "شيل أوت — السخنة" },
    { id: "FL-04", date: "2026-09-26", vehicleId: "V-104", driverId: "D-04", distanceKm: 490, liters: 156, pricePerLiter: 13.5, station: "وطنية — السويس" },
    { id: "FL-05", date: "2026-10-04", vehicleId: "V-101", driverId: "D-01", distanceKm: 640, liters: 218, pricePerLiter: 13.5, station: "تعاون — الدائري الإقليمي" },
    { id: "FL-06", date: "2026-10-08", vehicleId: "V-105", driverId: "D-05", distanceKm: 410, liters: 192, pricePerLiter: 13.5, station: "مصر للبترول — طنطا" }, // ANOMALY! 46.8 L/100km vs 31 norm!
    { id: "FL-07", date: "2026-10-17", vehicleId: "V-106", driverId: "D-06", distanceKm: 430, liters: 141, pricePerLiter: 13.5, station: "وطنية — الكريمات" },
    { id: "FL-08", date: "2026-10-22", vehicleId: "V-102", driverId: "D-02", distanceKm: 720, liters: 238, pricePerLiter: 13.5, station: "شيل أوت — الصحراوي الغربي" },
    { id: "FL-09", date: "2026-10-28", vehicleId: "V-104", driverId: "D-04", distanceKm: 540, liters: 171, pricePerLiter: 13.5, station: "وطنية — العاشر" },
    { id: "FL-10", date: "2026-11-03", vehicleId: "V-101", driverId: "D-01", distanceKm: 500, liters: 172, pricePerLiter: 13.5, station: "توتال — الإسكندرية" },
    { id: "FL-11", date: "2026-11-07", vehicleId: "V-103", driverId: "D-03", distanceKm: 480, liters: 215, pricePerLiter: 13.5, station: "مصر للبترول — الإسماعيلية" }, // ANOMALY! 44.8 L/100km vs 35 norm!
    { id: "FL-12", date: "2026-11-16", vehicleId: "V-105", driverId: "D-05", distanceKm: 390, liters: 176, pricePerLiter: 13.5, station: "التعاون — الزقازيق" }, // ANOMALY! 45.1 L/100km vs 31 norm!
    { id: "FL-13", date: "2026-11-21", vehicleId: "V-106", driverId: "D-06", distanceKm: 590, liters: 194, pricePerLiter: 13.5, station: "وطنية — وادي النطرون" },
    { id: "FL-14", date: "2026-11-25", vehicleId: "V-104", driverId: "D-04", distanceKm: 510, liters: 162, pricePerLiter: 13.5, station: "شيل أوت — المحور" },
    { id: "FL-15", date: "2026-12-01", vehicleId: "V-102", driverId: "D-02", distanceKm: 520, liters: 170, pricePerLiter: 13.5, station: "وطنية — دمياط" },
    { id: "FL-16", date: "2026-12-02", vehicleId: "V-106", driverId: "D-06", distanceKm: 380, liters: 124, pricePerLiter: 13.5, station: "توتال — السويس" }
  ],

  maintenanceLogs: [
    { id: "MT-01", date: "2026-09-18", vehicleId: "V-101", type: "صيانة دورية وزيت", cost: 6800, workshop: "مركز مرسيدس المعتمد", notes: "تغيير زيت محرك وفلاتر سولار وهواء" },
    { id: "MT-02", date: "2026-10-05", vehicleId: "V-105", type: "إصلاح طلمبة جاز ورشاشات", cost: 18500, workshop: "ورشة الدلتا للديزل", notes: "ارتفاع استهلاك سولار وضعف سحب" },
    { id: "MT-03", date: "2026-10-19", vehicleId: "V-102", type: "تغيير كاوتش أمامي", cost: 14200, workshop: "النيل للإطارات", notes: "طقم إطارات أمامي جديد" },
    { id: "MT-04", date: "2026-11-04", vehicleId: "V-103", type: "صيانة فرامل وتيل", cost: 9400, workshop: "مركز مان للخدمة", notes: "تغيير تيل فرامل ودورة هواء" },
    { id: "MT-05", date: "2026-11-18", vehicleId: "V-105", type: "عمرة فتيس ودبرياج", cost: 24500, workshop: "الورشة الهندسية للنقل الثقيل", notes: "السيارة متوقفة للصيانة الجسيمة" },
    { id: "MT-06", date: "2026-11-26", vehicleId: "V-104", type: "تغيير زيت وفلاتر", cost: 6200, workshop: "سكانيا سيرفس", notes: "صيانة 220 ألف كم" },
    { id: "MT-07", date: "2026-12-01", vehicleId: "V-106", type: "فحص وتشحيم دوري", cost: 3400, workshop: "مركز رينو", notes: "فحص عفشة وتشحيم قبل السفر" }
  ],

  payments: [
    { id: "PY-01", date: "2026-09-28", partyType: "client", partyId: "C-01", amount: 45000, method: "تحويل بنكي", notes: "دفعة على حساب نقل سبتمبر" },
    { id: "PY-02", date: "2026-10-15", partyType: "client", partyId: "C-02", amount: 38000, method: "شيك بنكي", notes: "سداد مستخلص أعلاف" },
    { id: "PY-03", date: "2026-10-25", partyType: "client", partyId: "C-05", amount: 50000, method: "تحويل بنكي", notes: "تحصيل فواتير حديد" },
    { id: "PY-04", date: "2026-11-10", partyType: "client", partyId: "C-01", amount: 52000, method: "تحويل بنكي", notes: "تحصيل دفعة أكتوبر" },
    { id: "PY-05", date: "2026-11-22", partyType: "client", partyId: "C-03", amount: 40000, method: "نقدي / خزينة", notes: "تحصيل نقل أسمنت" },
    { id: "PY-06", date: "2026-11-29", partyType: "client", partyId: "C-04", amount: 55000, method: "تحويل بنكي", notes: "سداد مستخلص الأسمدة" },
    { id: "PY-07", date: "2026-10-20", partyType: "contractor", partyId: "K-01", amount: 22000, method: "تحويل بنكي", notes: "دفعة مستخلص شركة الأمل" },
    { id: "PY-08", date: "2026-11-14", partyType: "contractor", partyId: "K-02", amount: 12000, method: "تحويل بنكي", notes: "دفعة لمجموعة الصعيد" },
    { id: "PY-09", date: "2026-11-25", partyType: "contractor", partyId: "K-03", amount: 18000, method: "شيك بنكي", notes: "دفعة مكتب الدلتا" }
  ]
};
