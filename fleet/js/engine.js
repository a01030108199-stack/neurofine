/**
 * NeuroFine Fleet — Accounting & Logistics Calculation Engine
 * Single source of truth ensuring 100% financial reconciliation across all screens.
 */

window.NFEngine = (function () {
  "use strict";

  const STORAGE_KEY = "neurofine_fleet_state_v1";
  const REFERENCE_TODAY = new Date("2026-12-02T00:00:00");

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.vehicles) && Array.isArray(parsed.trips)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Failed to parse saved state, falling back to demo data.", e);
    }
    return deepClone(window.NF_DEMO_DATA);
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Could not persist state to localStorage.", e);
    }
  }

  function resetDemoState() {
    const fresh = deepClone(window.NF_DEMO_DATA);
    saveState(fresh);
    return fresh;
  }

  function formatMoney(amountEGP, state) {
    const curr = (state && state.meta && state.meta.currency) || "EGP";
    const rate = curr === "SAR" ? ((state && state.meta && state.meta.sarRate) || 0.078) : 1;
    const val = Math.round((Number(amountEGP) || 0) * rate);
    const formatted = val.toLocaleString("en-US");
    return curr === "SAR" ? `${formatted} ر.س` : `${formatted} ج.م`;
  }

  function rawMoneyValue(amountEGP, state) {
    const curr = (state && state.meta && state.meta.currency) || "EGP";
    const rate = curr === "SAR" ? ((state && state.meta && state.meta.sarRate) || 0.078) : 1;
    return Math.round((Number(amountEGP) || 0) * rate);
  }

  function currencyLabel(state) {
    return ((state && state.meta && state.meta.currency) || "EGP") === "SAR" ? "ر.س" : "ج.م";
  }

  function daysUntil(dateStr) {
    if (!dateStr) return 999;
    const target = new Date(dateStr + "T00:00:00");
    return Math.ceil((target - REFERENCE_TODAY) / (1000 * 60 * 60 * 24));
  }

  function calcTripMetrics(trip, state) {
    const loadW = Number(trip.loadWeight) || 0;
    const unloadW = Number(trip.unloadWeight) || 0;
    const diff = loadW - unloadW;
    const shortageTons = diff > 0 ? Number(diff.toFixed(3)) : 0;
    const surplusTons = diff < 0 ? Number(Math.abs(diff).toFixed(3)) : 0;
    const shortagePct = loadW > 0 ? (shortageTons / loadW) * 100 : 0;

    const allowedPct = Number(trip.allowedShortagePct ?? 0.5);
    const allowedTons = Number((loadW * (allowedPct / 100)).toFixed(3));
    const excessShortageTons = Math.max(0, Number((shortageTons - allowedTons).toFixed(3)));
    const commodityPrice = Number(trip.commodityPricePerTon) || 0;
    const shortageDeduction = Math.round(excessShortageTons * commodityPrice);

    const billableWeight = unloadW > 0 ? unloadW : loadW;
    const grossRevenue = Math.round(billableWeight * (Number(trip.ratePerTon) || 0));

    let driverCommission = 0;
    let contractorGross = 0;
    let contractorNetPayable = 0;

    if (trip.mode === "contractor") {
      contractorGross = Math.round(billableWeight * (Number(trip.contractorCostPerTon) || 0));
      contractorNetPayable = Math.max(0, contractorGross - shortageDeduction);
    } else {
      const driver = state.drivers.find(d => d.id === trip.driverId);
      driverCommission = driver ? (Number(driver.baseCommissionPerTrip) || 1200) : 1200;
    }

    const roadExpenses = Number(trip.roadExpenses) || 0;
    const directCost = trip.mode === "contractor" ? contractorNetPayable : (roadExpenses + driverCommission);

    return {
      shortageTons,
      surplusTons,
      shortagePct,
      allowedTons,
      excessShortageTons,
      shortageDeduction,
      hasExcessShortage: excessShortageTons > 0.0001,
      billableWeight,
      grossRevenue,
      driverCommission,
      roadExpenses,
      contractorGross,
      contractorNetPayable,
      directCost
    };
  }

  function calcFuelMetrics(log, state) {
    const vehicle = state.vehicles.find(v => v.id === log.vehicleId);
    const standard = vehicle ? (Number(vehicle.standardFuelPer100Km) || 33) : 33;
    const km = Number(log.distanceKm) || 0;
    const liters = Number(log.liters) || 0;
    const price = Number(log.pricePerLiter) || 13.5;
    const cost = Math.round(liters * price);
    const litersPer100Km = km > 0 ? (liters / km) * 100 : 0;
    const variancePct = standard > 0 ? ((litersPer100Km - standard) / standard) * 100 : 0;
    const threshold = (state.meta && state.meta.fuelAnomalyThresholdPct) || 12;
    const isAnomaly = variancePct > threshold;
    const wastedLiters = isAnomaly ? Math.max(0, Math.round(liters - (km * standard / 100))) : 0;
    const wastedCost = Math.round(wastedLiters * price);

    return {
      cost,
      litersPer100Km,
      standard,
      variancePct,
      isAnomaly,
      wastedLiters,
      wastedCost
    };
  }

  function calcFleetPnL(state) {
    return state.vehicles.map(vehicle => {
      const driver = state.drivers.find(d => d.id === vehicle.driverId);
      const vTrips = state.trips.filter(t => t.mode === "fleet" && t.vehicleId === vehicle.id);
      const vFuel = state.fuelLogs.filter(f => f.vehicleId === vehicle.id);
      const vMaint = state.maintenanceLogs.filter(m => m.vehicleId === vehicle.id);

      let revenue = 0;
      let roadAndComm = 0;
      let totalTons = 0;
      let totalShortageTons = 0;
      vTrips.forEach(t => {
        const m = calcTripMetrics(t, state);
        revenue += m.grossRevenue;
        roadAndComm += m.roadExpenses + m.driverCommission;
        totalTons += m.billableWeight;
        totalShortageTons += m.shortageTons;
      });

      let fuelCost = 0;
      let totalKm = 0;
      let totalLiters = 0;
      let anomalyCount = 0;
      let wastedFuelCost = 0;
      vFuel.forEach(f => {
        const fm = calcFuelMetrics(f, state);
        fuelCost += fm.cost;
        totalKm += Number(f.distanceKm) || 0;
        totalLiters += Number(f.liters) || 0;
        if (fm.isAnomaly) {
          anomalyCount++;
          wastedFuelCost += fm.wastedCost;
        }
      });

      const maintenanceCost = vMaint.reduce((acc, m) => acc + (Number(m.cost) || 0), 0);
      const totalCost = fuelCost + maintenanceCost + roadAndComm;
      const netProfit = revenue - totalCost;
      const profitMarginPct = revenue > 0 ? (netProfit / revenue) * 100 : 0;
      const avgFuelPer100Km = totalKm > 0 ? (totalLiters / totalKm) * 100 : vehicle.standardFuelPer100Km;
      const licenseDays = daysUntil(vehicle.licenseExpiry);
      const insuranceDays = daysUntil(vehicle.insuranceExpiry);
      const kmToMaint = (Number(vehicle.nextMaintenanceKm) || 0) - (Number(vehicle.odometerKm) || 0);

      return {
        vehicle,
        driverName: driver ? driver.name : "غير محدد",
        tripsCount: vTrips.length,
        totalTons: Number(totalTons.toFixed(2)),
        totalShortageTons: Number(totalShortageTons.toFixed(2)),
        revenue,
        fuelCost,
        maintenanceCost,
        roadAndComm,
        totalCost,
        netProfit,
        profitMarginPct,
        avgFuelPer100Km: Number(avgFuelPer100Km.toFixed(1)),
        standardFuel: vehicle.standardFuelPer100Km,
        anomalyCount,
        wastedFuelCost,
        licenseDays,
        insuranceDays,
        kmToMaint
      };
    });
  }

  function calcAlerts(state) {
    const alerts = [];
    const fleetPnL = calcFleetPnL(state);

    // 1. Fuel Anomalies
    state.fuelLogs.forEach(log => {
      const fm = calcFuelMetrics(log, state);
      if (fm.isAnomaly) {
        const v = state.vehicles.find(x => x.id === log.vehicleId);
        alerts.push({
          severity: "danger",
          category: "هدر سولار",
          title: `استهلاك سولار غير طبيعي — ${v ? v.plate : log.vehicleId}`,
          detail: `معدل ${fm.litersPer100Km.toFixed(1)} لتر/100كم مقارنة بالمعيار ${fm.standard} (+${fm.variancePct.toFixed(0)}%) بتاريخ ${log.date} — هدر مقدّر ${fm.wastedLiters} لتر.`
        });
      }
    });

    // 2. License, Insurance & Maintenance Alerts
    fleetPnL.forEach(row => {
      if (row.licenseDays <= 30) {
        alerts.push({
          severity: row.licenseDays <= 10 ? "danger" : "warning",
          category: "رخصة سيارة",
          title: `قرب انتهاء رخصة السيارة ${row.vehicle.plate}`,
          detail: `تنتهي الرخصة بتاريخ ${row.vehicle.licenseExpiry} (متبقي ${row.licenseDays} يوم فقط).`
        });
      }
      if (row.insuranceDays <= 30) {
        alerts.push({
          severity: "warning",
          category: "تأمين",
          title: `قرب انتهاء تأمين السيارة ${row.vehicle.plate}`,
          detail: `ينتهي التأمين بتاريخ ${row.vehicle.insuranceExpiry} (متبقي ${row.insuranceDays} يوم).`
        });
      }
      if (row.kmToMaint <= 2000) {
        alerts.push({
          severity: "warning",
          category: "صيانة",
          title: `استحقاق صيانة دورية — ${row.vehicle.plate}`,
          detail: `المتبقي للصيانة القادمة ${Math.max(0, row.kmToMaint).toLocaleString("en-US")} كم فقط (العداد الحالي ${row.vehicle.odometerKm.toLocaleString("en-US")} كم).`
        });
      }
      if (row.netProfit < 0) {
        alerts.push({
          severity: "danger",
          category: "ربحية سلبية",
          title: `السيارة ${row.vehicle.plate} تحقق خسارة تشغيلية`,
          detail: `صافي الربح الحالي سلبي (${formatMoney(row.netProfit, state)}) بسبب ارتفاع الصيانة والسولار.`
        });
      }
    });

    return alerts;
  }

  function calcDashboardKPIs(state) {
    let totalRevenue = 0;
    let totalRoadAndComm = 0;
    let totalContractorCost = 0;
    let totalTons = 0;
    let totalShortageDeductions = 0;
    let excessShortageTrips = 0;

    state.trips.forEach(t => {
      const m = calcTripMetrics(t, state);
      totalRevenue += m.grossRevenue;
      totalTons += m.billableWeight;
      totalShortageDeductions += m.shortageDeduction;
      if (m.hasExcessShortage) excessShortageTrips++;
      if (t.mode === "contractor") {
        totalContractorCost += m.contractorNetPayable;
      } else {
        totalRoadAndComm += m.roadExpenses + m.driverCommission;
      }
    });

    let totalFuelCost = 0;
    let fuelAnomaliesCount = 0;
    let totalWastedFuelCost = 0;
    state.fuelLogs.forEach(f => {
      const fm = calcFuelMetrics(f, state);
      totalFuelCost += fm.cost;
      if (fm.isAnomaly) {
        fuelAnomaliesCount++;
        totalWastedFuelCost += fm.wastedCost;
      }
    });

    const totalMaintenanceCost = state.maintenanceLogs.reduce((acc, m) => acc + (Number(m.cost) || 0), 0);
    const totalExpenses = totalFuelCost + totalMaintenanceCost + totalRoadAndComm + totalContractorCost;
    const netProfit = totalRevenue - totalExpenses;
    const profitMarginPct = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
    const costPerTon = totalTons > 0 ? totalExpenses / totalTons : 0;
    const alerts = calcAlerts(state);

    // Monthly Series
    const monthNames = {
      "2026-09": "سبتمبر",
      "2026-10": "أكتوبر",
      "2026-11": "نوفمبر",
      "2026-12": "ديسمبر"
    };
    const monthMap = {};
    function ensureMonth(ym) {
      if (!monthMap[ym]) {
        monthMap[ym] = { ym, label: monthNames[ym] || ym, revenue: 0, expenses: 0 };
      }
      return monthMap[ym];
    }

    state.trips.forEach(t => {
      const ym = (t.date || "").slice(0, 7);
      const m = calcTripMetrics(t, state);
      const bucket = ensureMonth(ym);
      bucket.revenue += m.grossRevenue;
      bucket.expenses += t.mode === "contractor" ? m.contractorNetPayable : (m.roadExpenses + m.driverCommission);
    });
    state.fuelLogs.forEach(f => {
      const ym = (f.date || "").slice(0, 7);
      ensureMonth(ym).expenses += calcFuelMetrics(f, state).cost;
    });
    state.maintenanceLogs.forEach(mt => {
      const ym = (mt.date || "").slice(0, 7);
      ensureMonth(ym).expenses += Number(mt.cost) || 0;
    });

    const monthlySeries = Object.values(monthMap)
      .sort((a, b) => a.ym.localeCompare(b.ym))
      .map(item => ({
        ...item,
        profit: item.revenue - item.expenses
      }));

    return {
      totalRevenue,
      totalFuelCost,
      totalMaintenanceCost,
      totalRoadAndComm,
      totalContractorCost,
      totalExpenses,
      netProfit,
      profitMarginPct,
      totalTons: Number(totalTons.toFixed(1)),
      costPerTon: Math.round(costPerTon),
      totalShortageDeductions,
      excessShortageTrips,
      fuelAnomaliesCount,
      totalWastedFuelCost,
      alerts,
      monthlySeries
    };
  }

  function calcLedgers(state) {
    // Clients Receivable
    const clients = state.clients.map(client => {
      const cTrips = state.trips.filter(t => t.clientId === client.id);
      const totalBilled = cTrips.reduce((s, t) => s + calcTripMetrics(t, state).grossRevenue, 0);
      const totalTons = cTrips.reduce((s, t) => s + calcTripMetrics(t, state).billableWeight, 0);
      const totalPaid = state.payments
        .filter(p => p.partyType === "client" && p.partyId === client.id)
        .reduce((s, p) => s + (Number(p.amount) || 0), 0);
      return {
        ...client,
        tripsCount: cTrips.length,
        totalTons: Number(totalTons.toFixed(1)),
        totalBilled,
        totalPaid,
        balance: totalBilled - totalPaid
      };
    });

    // Contractors Payable
    const contractors = state.contractors.map(contractor => {
      const kTrips = state.trips.filter(t => t.mode === "contractor" && t.contractorId === contractor.id);
      let grossFreight = 0;
      let shortageDeductions = 0;
      let netPayable = 0;
      kTrips.forEach(t => {
        const m = calcTripMetrics(t, state);
        grossFreight += m.contractorGross;
        shortageDeductions += m.shortageDeduction;
        netPayable += m.contractorNetPayable;
      });
      const totalPaid = state.payments
        .filter(p => p.partyType === "contractor" && p.partyId === contractor.id)
        .reduce((s, p) => s + (Number(p.amount) || 0), 0);
      return {
        ...contractor,
        tripsCount: kTrips.length,
        grossFreight,
        shortageDeductions,
        netPayable,
        totalPaid,
        balance: netPayable - totalPaid
      };
    });

    // Drivers Ledger
    const drivers = state.drivers.map(driver => {
      const dTrips = state.trips.filter(t => t.mode === "fleet" && t.driverId === driver.id);
      let totalCommissions = 0;
      let totalRoadAdvances = 0;
      let shortageDeductions = 0;
      dTrips.forEach(t => {
        const m = calcTripMetrics(t, state);
        totalCommissions += m.driverCommission;
        totalRoadAdvances += m.roadExpenses;
        shortageDeductions += m.shortageDeduction;
      });
      const vehicle = state.vehicles.find(v => v.driverId === driver.id);
      return {
        ...driver,
        vehiclePlate: vehicle ? vehicle.plate : "—",
        tripsCount: dTrips.length,
        totalCommissions,
        totalRoadAdvances,
        shortageDeductions,
        netDue: totalCommissions - shortageDeductions
      };
    });

    return { clients, contractors, drivers };
  }

  return {
    loadState,
    saveState,
    resetDemoState,
    formatMoney,
    rawMoneyValue,
    currencyLabel,
    daysUntil,
    calcTripMetrics,
    calcFuelMetrics,
    calcFleetPnL,
    calcAlerts,
    calcDashboardKPIs,
    calcLedgers
  };
})();
