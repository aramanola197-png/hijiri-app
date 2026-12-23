(function () {
  "use strict";
  const E = window.NigeriaHijri;

  const form = document.getElementById("paste-form");
  const textEl = document.getElementById("text");
  const urlEl = document.getElementById("url");
  const preview = document.getElementById("preview");
  const msg = document.getElementById("msg");
  const list = document.getElementById("anchor-list");
  const btnReset = document.getElementById("btn-reset");

  function showMsg(text, ok) {
    msg.textContent = text;
    msg.className = "msg " + (ok ? "ok" : "err");
    msg.classList.remove("hidden");
  }

  function renderList() {
    const anchors = E.loadAnchors();
    list.innerHTML = anchors
      .map((a) => {
        const link = a.exactSourceUrl
          ? `<a href="${a.exactSourceUrl}" target="_blank" rel="noopener">source</a>`
          : "no url";
        return `<li>
          <strong>1 ${a.hijriMonthName} ${a.hijriYear}</strong> = ${a.firstGregorianDate}
          <br /><span class="muted small">${a.verificationLevel || a.status} · ${link}</span>
        </li>`;
      })
      .join("");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = textEl.value.trim();
    const url = urlEl.value.trim();
    const parsed = E.parseAnnouncementText(text);

    if (!parsed) {
      preview.textContent =
        "Could not parse. Make sure the text includes either:\n" +
        "• OFFICIAL DECLARATION … 1st day of MONTH YEAR … Gregorian date\n" +
        "• or Today’s date is Nth Month YearH / …";
      showMsg("Could not understand the text. Paste the full official post.", false);
      return;
    }

    preview.textContent = JSON.stringify(parsed, null, 2);

    if (parsed.type === "month_start") {
      const anchor = {
        country: "NG",
        hijriYear: parsed.hijriYear,
        hijriMonthNumber: parsed.hijriMonthNumber,
        hijriMonthName: parsed.hijriMonthName,
        firstGregorianDate: parsed.firstGregorianDate,
        authority: "Sultan of Sokoto / National Moonsighting Committee",
        reportingBody: "User-pasted from official post",
        exactSourceUrl: url || "https://x.com/moonsightingng",
        evidenceText: parsed.evidenceText,
        publishedAt: null,
        fetchedAt: new Date().toISOString(),
        verificationLevel: "USER_ENTERED",
        status: "USER_ENTERED"
      };

      const anchors = E.loadAnchors().filter(
        (a) =>
          !(
            a.hijriYear === anchor.hijriYear &&
            a.hijriMonthNumber === anchor.hijriMonthNumber
          )
      );
      anchors.push(anchor);
      E.saveAnchors(anchors);
      showMsg(
        `Saved: 1 ${anchor.hijriMonthName} ${anchor.hijriYear} = ${anchor.firstGregorianDate}. Open Home to see the date.`,
        true
      );
      renderList();
    } else if (parsed.type === "daily") {
      showMsg(
        `Parsed daily confirmation: ${parsed.hijriDay} ${parsed.hijriMonthName} ${parsed.hijriYear}. ` +
          `(Daily notes are shown for evidence; month-start anchors drive the calendar.)`,
        true
      );
    }
  });

  btnReset.addEventListener("click", () => {
    if (!confirm("Remove all pasted anchors and keep only the seeded Rajab 1448?")) return;
    E.saveAnchors([E.SEEDED_ANCHOR]);
    showMsg("Reset to seeded Rajab 1448 anchor.", true);
    renderList();
  });

  renderList();
})();
