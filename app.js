(function () {
  "use strict";
  const E = window.NigeriaHijri;

  const el = {
    time: document.getElementById("live-time"),
    greg: document.getElementById("gregorian-date"),
    hijri: document.getElementById("hijri-date"),
    arabic: document.getElementById("hijri-arabic"),
    warn: document.getElementById("hijri-warning"),
    maghrib: document.getElementById("maghrib-time"),
    boundary: document.getElementById("boundary-msg"),
    statusDot: document.getElementById("status-dot"),
    statusLabel: document.getElementById("status-label"),
    lastChecked: document.getElementById("last-checked"),
    btnSource: document.getElementById("btn-source"),
    white: document.getElementById("white-days"),
    btnWhy: document.getElementById("btn-why"),
    dialog: document.getElementById("why-dialog"),
    whyTitle: document.getElementById("why-title"),
    whySteps: document.getElementById("why-steps"),
    whySource: document.getElementById("why-source")
  };

  let lastResult = null;

  function render() {
    const now = new Date();
    const tp = E.timePartsInLagos(now);
    const r = E.computeHijri(now);
    lastResult = r;

    el.time.textContent = tp.timeStr;
    el.greg.textContent = tp.dateStr;

    if (r.day > 0) {
      el.hijri.textContent = E.displayLine(r);
      el.arabic.textContent = E.arabicLine(r);
    } else {
      el.hijri.textContent = "Date unavailable";
      el.arabic.textContent = "—";
    }

    if (r.warning) {
      el.warn.textContent = r.warning;
      el.warn.classList.remove("hidden");
    } else {
      el.warn.classList.add("hidden");
    }

    el.maghrib.textContent = r.sunset
      ? E.formatTimeLagos(r.sunset)
      : "—";
    el.boundary.textContent = E.boundaryMessage(r);

    el.statusLabel.textContent = E.statusLabel(r.level);
    el.statusDot.className = "status-dot";
    if (
      r.level === "OFFICIAL_VERIFIED" ||
      r.level === "OFFICIAL_PLUS_DAILY_CROSS_CHECK"
    ) {
      el.statusDot.classList.add("verified");
    } else if (
      r.level === "DERIVED_FROM_VERIFIED_ANCHOR" ||
      r.level === "USER_ENTERED"
    ) {
      el.statusDot.classList.add("derived");
    } else if (r.level === "UNVERIFIED" || r.level === "CONFLICTED") {
      el.statusDot.classList.add("error");
    } else {
      el.statusDot.classList.add("warning");
    }

    if (r.anchor?.fetchedAt) {
      const d = new Date(r.anchor.fetchedAt);
      el.lastChecked.textContent =
        "Last checked: " +
        d.toLocaleString("en-GB", { timeZone: E.TZ });
    } else {
      el.lastChecked.textContent = "";
    }

    if (r.anchor?.exactSourceUrl) {
      el.btnSource.href = r.anchor.exactSourceUrl;
      el.btnSource.style.opacity = "1";
    } else {
      el.btnSource.href = "https://x.com/moonsightingng";
    }

    // White days
    const wd = E.whiteDays(r);
    el.white.innerHTML = wd
      .map((w) => {
        let extra = "";
        if (w.isToday) extra = '<span class="badge">today (before Maghrib)</span>';
        if (w.isTonight)
          extra = '<span class="badge tonight">tonight (after Maghrib)</span>';
        if (w.provisional) extra += ' <span class="badge">provisional</span>';
        return `<li>${w.hijriDay} · ${w.gregorian}${extra}</li>`;
      })
      .join("");
  }

  el.btnWhy.addEventListener("click", () => {
    if (!lastResult) return;
    const steps = E.whySteps(lastResult, new Date());
    el.whyTitle.textContent =
      "Why the site says " +
      (lastResult.day > 0 ? E.displayLine(lastResult) : "this date");
    el.whySteps.innerHTML = steps.map((s) => `<li>${s}</li>`).join("");
    el.whySource.textContent = lastResult.anchor?.exactSourceUrl
      ? "Source: " + lastResult.anchor.exactSourceUrl
      : "";
    el.dialog.showModal();
  });

  render();
  setInterval(render, 1000);
})();
