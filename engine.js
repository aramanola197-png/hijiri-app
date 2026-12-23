/**
 * Nigeria Hijri — pure date engine (browser)
 * Hijri day boundary = local Maghrib, never midnight.
 * Official month start only from verified anchors.
 */
(function (global) {
  "use strict";

  const MONTH_NAMES = [
    "", "Muharram", "Safar", "Rabi' al-Awwal", "Rabi' al-Thani",
    "Jumada al-Ula", "Jumada al-Thani", "Rajab", "Sha'ban",
    "Ramadan", "Shawwal", "Dhu al-Qa'dah", "Dhu al-Hijjah"
  ];

  const ARABIC_MONTHS = [
    "", "محرم", "صفر", "ربيع الأول", "ربيع الثاني",
    "جمادى الأولى", "جمادى الثانية", "رجب", "شعبان",
    "رمضان", "شوال", "ذو القعدة", "ذو الحجة"
  ];

  const TZ = "Africa/Lagos";

  /** Seeded official anchor — Rajab 1448 (test + current production seed) */
  const SEEDED_ANCHOR = {
    country: "NG",
    hijriYear: 1448,
    hijriMonthNumber: 7,
    hijriMonthName: "Rajab",
    firstGregorianDate: "2026-12-11",
    authority: "Sultan of Sokoto / Sultanate Council",
    reportingBody: "National Moonsighting Committee Nigeria (NSCIA)",
    exactSourceUrl: "https://x.com/moonsightingng/status/2130789474972110952",
    evidenceText:
      "OFFICIAL DECLARATION OF THE COMMENCEMENT OF RAJAB 1448 AH — His Eminence, the Sultan of Sokoto, has officially declared, Friday 11th December 2026, as the 1st day of Rajab 1448 AH, following negative reports of the sighting of the new crescent across the country.",
    publishedAt: "2026-12-09T22:19:33Z",
    fetchedAt: "2026-12-11T08:00:00Z",
    verificationLevel: "OFFICIAL_VERIFIED",
    status: "VERIFIED"
  };

  function loadAnchors() {
    try {
      const raw = localStorage.getItem("nh_anchors");
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length) return list;
      }
    } catch (_) {}
    return [SEEDED_ANCHOR];
  }

  function saveAnchors(list) {
    localStorage.setItem("nh_anchors", JSON.stringify(list));
  }

  function parseLocalDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }

  function civilDateInLagos(now = new Date()) {
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    });
    return fmt.format(now); // YYYY-MM-DD
  }

  function timePartsInLagos(now = new Date()) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    }).formatToParts(now);

    const get = (t) => parts.find((p) => p.type === t)?.value || "";
    return {
      hour: get("hour"),
      minute: get("minute"),
      second: get("second"),
      weekday: get("weekday"),
      day: get("day"),
      month: get("month"),
      year: get("year"),
      timeStr: `${get("hour")}:${get("minute")}:${get("second")}`,
      dateStr: `${get("weekday")}, ${get("day")} ${get("month")} ${get("year")}`
    };
  }

  /**
   * Approximate sunset for Lagos area (good enough for boundary UX).
   * User can later add per-city adjustment.
   */
  function approximateSunset(isoDate, lat = 6.5244, lon = 3.3792, adjMinutes = 0) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const n = Math.floor(
      (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86400000
    );
    const decl = 23.45 * Math.sin(((360 / 365) * (n - 81) * Math.PI) / 180);
    const latR = (lat * Math.PI) / 180;
    const declR = (decl * Math.PI) / 180;
    let cosHa = -Math.tan(latR) * Math.tan(declR);
    cosHa = Math.max(-1, Math.min(1, cosHa));
    const ha = (Math.acos(cosHa) * 180) / Math.PI;
    const solarNoonUtc = 12 - lon / 15;
    const sunsetUtc = solarNoonUtc + ha / 15;
    const h = Math.floor(sunsetUtc);
    const min = Math.floor((sunsetUtc - h) * 60);
    const sec = Math.floor(((sunsetUtc - h) * 60 - min) * 60);
    const utcMs =
      Date.UTC(y, m - 1, d, h, min, sec) + adjMinutes * 60 * 1000;
    return new Date(utcMs);
  }

  function formatTimeLagos(date) {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(date);
  }

  function daysBetween(isoA, isoB) {
    const a = parseLocalDate(isoA).getTime();
    const b = parseLocalDate(isoB).getTime();
    return Math.round((b - a) / 86400000);
  }

  function findAnchorFor(civilIso, anchors) {
    const sorted = [...anchors].sort((a, b) =>
      a.firstGregorianDate < b.firstGregorianDate ? 1 : -1
    );
    return sorted.find((a) => a.firstGregorianDate <= civilIso) || null;
  }

  function computeHijri(now = new Date(), anchors = loadAnchors()) {
    const civil = civilDateInLagos(now);
    const sunset = approximateSunset(civil);
    const afterMaghrib = now.getTime() >= sunset.getTime();

    const anchor = findAnchorFor(civil, anchors);
    if (!anchor) {
      return {
        day: 0,
        monthNumber: 0,
        monthName: "Unknown",
        year: 0,
        civil,
        afterMaghrib,
        level: "UNVERIFIED",
        warning:
          "No verified Nigerian month-start anchor. Do not treat a calculated calendar as official.",
        provisional: true,
        anchor: null,
        sunset
      };
    }

    let day = daysBetween(anchor.firstGregorianDate, civil) + 1;
    if (afterMaghrib) day += 1;

    let warning = null;
    let provisional = false;
    let level = anchor.verificationLevel || "DERIVED_FROM_VERIFIED_ANCHOR";

    if (level === "OFFICIAL_VERIFIED") {
      level = "DERIVED_FROM_VERIFIED_ANCHOR";
    }
    if (anchor.status === "USER_ENTERED") {
      level = "USER_ENTERED";
    }

    if (day > 30) {
      warning =
        "The next Nigerian month has not yet been officially confirmed. Check the official announcement.";
      provisional = true;
      level = "UNVERIFIED";
      day = 30;
    } else if (day >= 29) {
      warning =
        "Near month end. Next official Nigerian month start not yet verified — check @moonsightingng.";
    }

    if (day < 1) {
      return {
        day: 0,
        monthNumber: 0,
        monthName: "Unknown",
        year: 0,
        civil,
        afterMaghrib,
        level: "UNVERIFIED",
        warning: "Selected date is before the verified month start.",
        provisional: true,
        anchor,
        sunset
      };
    }

    return {
      day,
      monthNumber: anchor.hijriMonthNumber,
      monthName: anchor.hijriMonthName || MONTH_NAMES[anchor.hijriMonthNumber],
      year: anchor.hijriYear,
      civil,
      afterMaghrib,
      level,
      warning,
      provisional,
      anchor,
      sunset
    };
  }

  function displayLine(r) {
    return `${r.day} ${r.monthName} ${r.year} AH`;
  }

  function arabicLine(r) {
    const name = ARABIC_MONTHS[r.monthNumber] || r.monthName;
    return `${r.day} ${name} ${r.year}`;
  }

  function statusLabel(level) {
    const map = {
      OFFICIAL_VERIFIED: "Official Nigerian month start verified",
      OFFICIAL_PLUS_DAILY_CROSS_CHECK: "Official daily date confirmation found",
      DERIVED_FROM_VERIFIED_ANCHOR:
        "Calculated from last verified Nigerian month start",
      CORROBORATED: "Corroborated (not primary verification)",
      STALE: "Stale — last check is old",
      CONFLICTED: "Conflicting reports — needs human confirmation",
      UNVERIFIED: "Not currently verified — check source",
      USER_ENTERED: "User-entered — not automatically verified"
    };
    return map[level] || level;
  }

  function boundaryMessage(r) {
    if (r.afterMaghrib) {
      return `Maghrib has passed. The Islamic date has moved to ${displayLine(r)}.`;
    }
    const nextDay = r.day + 1;
    return `The current Islamic date is ${displayLine(r)}. It changes to ${nextDay} ${r.monthName} ${r.year} AH after Maghrib.`;
  }

  function whySteps(r, now) {
    const steps = [];
    const tp = timePartsInLagos(now);
    if (r.anchor) {
      steps.push(
        `Nigeria's official source declared 1 ${r.anchor.hijriMonthName} ${r.anchor.hijriYear} AH to begin on ${r.anchor.firstGregorianDate}.`
      );
      steps.push(
        `Counting Gregorian days from that verified start gives ${r.day} ${r.monthName} for ${r.civil}${r.afterMaghrib ? " after Maghrib" : " during daylight"}.`
      );
    } else {
      steps.push("No verified Nigerian month-start declaration is stored.");
    }
    steps.push("The Islamic day begins at local sunset (Maghrib), not at midnight.");
    if (r.sunset) {
      const st = formatTimeLagos(r.sunset);
      if (r.afterMaghrib) {
        steps.push(
          `Sunset on ${r.civil} occurred around ${st}; the date has therefore advanced.`
        );
      } else {
        steps.push(
          `At ${tp.timeStr} the sunset on ${r.civil} (about ${st}) has not yet occurred, so the date remains ${displayLine(r)}.`
        );
      }
    }
    if (r.warning) steps.push(r.warning);
    return steps;
  }

  function whiteDays(r) {
    if (!r.anchor) return [];
    const start = r.anchor.firstGregorianDate;
    return [13, 14, 15].map((d) => {
      const base = parseLocalDate(start);
      base.setUTCDate(base.getUTCDate() + (d - 1));
      const iso = base.toISOString().slice(0, 10);
      return {
        hijriDay: d,
        gregorian: iso,
        isToday: r.day === d && !r.afterMaghrib,
        isTonight: r.day === d - 1 && r.afterMaghrib,
        provisional: r.provisional || r.level === "UNVERIFIED"
      };
    });
  }

  /**
   * Parse official declaration / daily text pasted by admin.
   * Returns a partial anchor or null.
   */
  function parseAnnouncementText(text) {
    if (!text || !text.trim()) return null;
    const t = text.replace(/\s+/g, " ").trim();

    // OFFICIAL DECLARATION … 1st day of MONTH YEAR
    // Examples:
    // "Friday 11th December 2026, as the 1st day of Rajab 1448 AH"
    // "declared Thursday 23/10/2025 as the first day of Jumadal'ula 1447"
    const monthStart =
      /(?:1st|first)\s+day\s+of\s+([A-Za-z'’\-]+)\s+(\d{4})\s*A\.?H\.?/i.exec(t) ||
      /commencement\s+of\s+([A-Za-z'’\-]+)\s+(\d{4})\s*A\.?H\.?/i.exec(t);

    const greg =
      /(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/i.exec(
        t
      ) ||
      /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/.exec(t);

    // Today's date is Nth Month YearH / Gregorian
    const daily =
      /Today['’]?s\s+date\s+is\s+\w+\s+(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z'’\-]+)\s+(\d{4})\s*H?\s*[\/,]?\s*(?:(\d{1,2})(?:st|nd|rd|th)?\s+)?([A-Za-z]+)?\s*(\d{4})?/i.exec(
        t
      );

    const MONTH_MAP = {
      muharram: 1,
      safar: 2,
      "rabi' al-awwal": 3,
      "rabi al-awwal": 3,
      rabialawwal: 3,
      "rabi' al-thani": 4,
      "rabi al-thani": 4,
      "jumada al-ula": 5,
      "jumadal ula": 5,
      jumadalula: 5,
      "jumada al-ula": 5,
      "jumada al-thani": 6,
      "jumada ath-thani": 6,
      "jumada assaniya": 6,
      jumadaassaniya: 6,
      rajab: 7,
      shaban: 8,
      "sha'ban": 8,
      ramadan: 9,
      shawwal: 10,
      "dhu al-qa'dah": 11,
      "dhul-qa'dah": 11,
      "dhu al-hijjah": 12,
      "dhul-hijjah": 12
    };

    function monthNum(name) {
      if (!name) return null;
      const key = name.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
      for (const [k, v] of Object.entries(MONTH_MAP)) {
        if (key.includes(k) || k.includes(key)) return v;
      }
      // fuzzy
      if (/rajab/i.test(name)) return 7;
      if (/ramadan/i.test(name)) return 9;
      if (/shawwal/i.test(name)) return 10;
      if (/muharram/i.test(name)) return 1;
      if (/safar/i.test(name)) return 2;
      if (/sha.?ban/i.test(name)) return 8;
      if (/jumad/i.test(name) && /thani|sani/i.test(name)) return 6;
      if (/jumad/i.test(name)) return 5;
      if (/rabi/i.test(name) && /thani|sani/i.test(name)) return 4;
      if (/rabi/i.test(name)) return 3;
      if (/qa.?dah/i.test(name)) return 11;
      if (/hijjah/i.test(name)) return 12;
      return null;
    }

    const GREG_MONTHS = {
      january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
      july: 7, august: 8, september: 9, october: 10, november: 11, december: 12
    };

    if (monthStart && greg) {
      let gDay, gMonth, gYear;
      if (greg[2] && isNaN(Number(greg[2]))) {
        // "11th December 2026"
        gDay = Number(greg[1]);
        gMonth = GREG_MONTHS[greg[2].toLowerCase()];
        gYear = Number(greg[3]);
      } else {
        // d/m/y
        gDay = Number(greg[1]);
        gMonth = Number(greg[2]);
        gYear = Number(greg[3]);
      }
      const mNum = monthNum(monthStart[1]);
      const hYear = Number(monthStart[2]);
      if (!mNum || !gMonth || !gYear) return null;
      const iso = `${gYear}-${String(gMonth).padStart(2, "0")}-${String(gDay).padStart(2, "0")}`;
      return {
        type: "month_start",
        hijriYear: hYear,
        hijriMonthNumber: mNum,
        hijriMonthName: MONTH_NAMES[mNum],
        firstGregorianDate: iso,
        evidenceText: t.slice(0, 500)
      };
    }

    if (daily) {
      const hDay = Number(daily[1]);
      const mNum = monthNum(daily[2]);
      const hYear = Number(daily[3]);
      if (!mNum) return null;
      return {
        type: "daily",
        hijriDay: hDay,
        hijriMonthNumber: mNum,
        hijriMonthName: MONTH_NAMES[mNum],
        hijriYear: hYear,
        evidenceText: t.slice(0, 500)
      };
    }

    return null;
  }

  global.NigeriaHijri = {
    TZ,
    SEEDED_ANCHOR,
    MONTH_NAMES,
    loadAnchors,
    saveAnchors,
    civilDateInLagos,
    timePartsInLagos,
    approximateSunset,
    formatTimeLagos,
    computeHijri,
    displayLine,
    arabicLine,
    statusLabel,
    boundaryMessage,
    whySteps,
    whiteDays,
    parseAnnouncementText,
    findAnchorFor
  };
})(typeof window !== "undefined" ? window : globalThis);
