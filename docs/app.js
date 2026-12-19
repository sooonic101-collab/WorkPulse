const $ = (id) => document.getElementById(id);
const paths = {
  calc: "M5 2h14v20H5z M8 6h8v3H8z M9 13h.1 M12 13h.1 M15 13h.1 M9 17h.1 M12 17h.1 M15 17h.1",
  calendar: "M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M8 14h1 M14 14h1 M8 17h1",
  box: "M12 2l10 5v10l-10 5-10-5V7z M2 7l10 5 10-5 M12 12v10 M7 4.5l10 5",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17h.01",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2",
  target: "M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12l9-9 M17 3v4h4",
  down: "M6 9l6 6 6-6",
  swap: "M3 8h17l-4-4 M21 16H4l4 4",
  arrow: "M4 12h16m-6-6 6 6-6 6",
};
for (const i of document.querySelectorAll("i"))
  i.innerHTML =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[i.dataset.i] +
    '"/></svg>';
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const fmt = (v, n = 2) =>
  v.toLocaleString("pl-PL", { maximumFractionDigits: n });
const duration = (m) =>
  Math.floor(m / 60) + " h" + (m % 60 ? " " + fmt(m % 60) + " min" : "");
const btn = (a, t, c = "link") =>
  '<button class="' + c + '" data-action="' + a + '">' + t + "</button>";
function field(id, label, v, unit = "", min = 0, max = 1000000, step = 1) {
  return (
    "<label>" +
    label +
    '<span class="control"><input required type="number" step="' +
    step +
    '" min="' +
    min +
    '" max="' +
    max +
    '" id="' +
    id +
    '" aria-label="' +
    (label || unit) +
    '" value="' +
    esc(v) +
    '"><em>' +
    unit +
    "</em></span></label>"
  );
}
const line = (text, value) =>
  '<div class="line"><div>' +
  text +
  "</div><strong>" +
  value +
  "</strong></div>";
const today = new Date();
const local = (t) =>
  new Date(+t - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
function initial(date = local(today)) {
  const [y, m, d] = date.split("-").map(Number),
    fest = holidays(y),
    days = [],
    names = {};
  for (let i = 1; i <= new Date(y, m, 0).getDate(); i++) {
    const dow = new Date(y, m - 1, i).getDay();
    names[i] = fest[m + "-" + i];
    if (dow > 0 && dow < 6 && !names[i]) days.push(i);
  }
  return {
    date,
    y,
    m,
    d,
    names,
    days: days.filter((i) => i >= d),
    count: days.filter((i) => i < d).length,
    current: 95,
    target: 95,
    adjust: 0,
    overtime: 0,
    shifts: {},
    rates: [
      { name: "Moduł 2601", qty: 39, min: 10 },
      { name: "510", qty: 20, min: 10 },
    ],
    defaultsAdded: true,
    history: [[0, 0]],
  };
}
let s = initial(),
  key = "workpulse-1";
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved && /^\d{4}-\d{2}-\d{2}$/.test(saved.date) &&
      saved.days.every(day => Number.isInteger(day) && day >= 1 && day <= 31)) {
    saved.names = initial(saved.date).names;
    saved.overtime ??= 0;
    if (!saved.defaultsAdded) {
      for (const rate of s.rates) {
        const name = rate.name.toLowerCase();
        if (!saved.rates.some(r => r.name.trim().toLowerCase() === name))
          saved.rates.push(rate);
      }
      saved.defaultsAdded = true;
    }
    s = saved;
  }
} catch {}
const normal = () => ({
  hours: 8,
  delta: 0,
  pause: 0,
  rows: [[0, 0]],
  events: [],
});
function shift(day = s.d) {
  return (s.shifts[day] ??= normal());
}
let selected = s.d;
const baseMinutesWorked = () => s.count * 480 + Math.round(s.overtime * 60);
const past = () => baseMinutesWorked() + s.adjust;
const calendarDate = (i, long = false) =>
  new Date(s.y, s.m - 1, i).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: long ? "long" : "short",
    year: long ? "numeric" : undefined,
  });
const dialog = document.querySelector("dialog");
function modal(title, body) {
  $("title").textContent = title;
  $("body").innerHTML = body;
  if (!dialog.open) dialog.showModal();
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(s));
    $("save").textContent = "Zapisano w tej przeglądarce";
  } catch {
    $("save").textContent = "Zapis lokalny niedostępny";
  }
}
function options(id, exclude) {
  return s.rates
    .map(
      (r, j) => j === exclude ? "" :
        '<option value="' +
        j +
        '" ' +
        (j === id ? "selected" : "") +
        ">" +
        esc(r.name) +
        "</option>",
    )
    .join("");
}
function elapsed(e) {
  return e.start
    ? Math.max(0, Math.floor((Date.now() - e.start) / 1000) / 60)
    : e.time;
}
function data(day) {
  const a = shift(day);
  const pauses = a.rows.map((_, j) =>
    a.events.filter((e) => e.row === j).reduce((sum, e) => sum + elapsed(e), 0),
  );
  const total = net(a) - pauses.reduce((x, y) => x + y, 0);

  // Distribute a general break proportionally across all scheduled blocks.
  const gross = net(a) + a.pause;
  const blocks = calculate({ ...a, pause: 0 }, s.rates, 100);
  blocks.forEach((b, j) => (b.time = (b.time * net(a)) / gross - pauses[j]));
  return {
    total,
    blocks,
    valid:
      gross > 0 &&
      gross <= 1440 &&
      total > 0 &&
      blocks.every((b) => b.time >= 0),
  };
}
function forecast() {
  const future = s.days.reduce((n, i) => n + data(i).total, 0);
  const valid =
    past() >= 0 &&
    s.days.every((i) => data(i).valid) &&
    !$("monthly").querySelector("input:invalid");
  return {
    future,
    pct: valid ? required(s.current, s.target, past(), future) : null,
  };
}
function gauge(pct) {
  const max = Math.max(200, Math.ceil(pct / 50) * 50);
  const angle = (180 * pct) / max;
  const tick = Array.from(
    { length: 41 },
    (_, i) =>
      '<path d="M22 155h' +
      (i % 5 ? 5 : 10) +
      '" stroke="#9589c2" stroke-width="1.5" transform="rotate(' +
      i * 4.5 +
      ' 160 155)"/>',
  ).join("");
  return (
    '<svg viewBox="0 0 320 185"><defs><linearGradient id="grad"><stop stop-color="#ab91ff"/><stop offset="1" stop-color="#5a33e2"/></linearGradient></defs><path d="M12 155a148 148 0 0 1 296 0" fill="none" stroke="#dcd6f8" stroke-width="16" stroke-linecap="round"/><path d="M12 155a148 148 0 0 1 296 0" stroke="url(#grad)" pathLength="180" stroke-dasharray="' +
    angle +
    ' 181" fill="none" stroke-width="16" stroke-linecap="round"/>' +
    tick +
    '<circle cx="12" cy="155" r="8" stroke="#6840ea" stroke-width="5" fill="white" transform="rotate(' +
    angle +
    ' 160 155)"/><g fill="#686183" font-size="12"><text x="3" y="182">0%</text><text x="317" y="182" text-anchor="end">' +
    max +
    '%</text></g></svg><div class="reading">' +
    (pct === null
      ? "—"
      : fmt(Math.ceil(pct * 100 - 1e-8) / 100) + "<span>%</span>") +
    "</div>"
  );
}
function output(i, pct) {
  return data(i)
    .blocks.map((b, j) => {
      const r = s.rates[shift(i).rows[j][0]];
      return line(
        esc(r.name) +
          "<br><small>" +
          fmt(b.time) +
          " min netto · " +
          fmt((((r.qty * 10) / r.min) * pct) / 100) +
          " szt./10 min</small>",
        fmt(Math.ceil((((b.time * r.qty) / r.min) * pct) / 100 - 1e-9)) +
          " szt.",
      );
    })
    .join("");
}
function update() {
  $("adjustNote").hidden = !s.adjust;
  $("workedTotal").textContent = past() >= 0 && !$("goals").querySelector(":invalid") && $("adjust").validity.valid
    ? duration(past()) : "—";
  const { future, pct } = forecast();
  $("meter").innerHTML = gauge(pct);
  $("stats").innerHTML = ["Pozostałe dni", "Czas pracy netto"]
    .map(
      (t, j) =>
        "<div><small>" +
        t +
        "</small><strong>" +
        (j ? duration(Math.max(0, Math.round(future))) : s.days.length) +
        "</strong></div>",
    )
    .join("");
  const i = s.days.includes(selected) ? selected : s.days[0];
  $("result").innerHTML = !i
    ? "<p>Dodaj dzień pracy w grafiku.</p>"
    : pct === null
      ? '<p class="warn">Sprawdź pola, czas pracy i postoje. Nieprawidłowe dni: ' +
        s.days.filter((i) => !data(i).valid).join(", ") +
        "</p>"
      : output(i, pct);
  $("forDay").textContent = i ? calendarDate(i) : "";
  if ($("net"))
    $("net").textContent = "Czas netto: " + fmt(data(selected).total) + " min";
  if ($("timer"))
    $("timer").textContent =
      fmt(elapsed(shift(selected).events.find((e) => e.start))) + " min";
  save();
}
function render() {
  $("date").value = s.date;
  $("dateText").textContent = calendarDate(s.d, true);
  $("goals").innerHTML =
    field("current", "Obecna wydajność", s.current, "%", 0, 9999, "any") +
    field("target", "Cel na koniec miesiąca", s.target, "%", 0, 9999, "any") +
    field("count", "Przepracowane dni", s.count, "dni", 0, 31) +
    field(
      "remaining",
      "Pozostałe dni pracy",
      s.days.length,
      "dni",
      0,
      new Date(s.y, s.m, 0).getDate() - s.d + 1,
    ) +
    field("overtime", "Przepracowane nadgodziny", s.overtime, "h", 0, 744, "any") +
    '<div class="caption">Przepracowano netto<p id="workedTotal" aria-live="polite"></p></div>';
  $("past").innerHTML =
    field(
      "adjust",
      "Pozostała korekta czasu (± min)",
      s.adjust,
      "min",
      -baseMinutesWorked(),
      44640,
    ) + "<small>Odejmij przerwy, postoje i wcześniejsze wyjścia. Jeśli w korekcie są już nadgodziny, odejmij je z niej po wpisaniu ich w osobnym polu.</small>";
  $("shiftDate").textContent = calendarDate(selected) + " · Zmień grafik";
  const a = shift(selected),
    running = a.events.some((e) => e.start);
  $("shift").innerHTML = !s.days.includes(selected)
    ? "<p>Dzień wolny. " +
      esc(s.names[selected] || "") +
      "</p>" +
      btn("calendar", "Edytuj grafik")
    : '<div class="fields triple">' +
      field("hours", "Długość zmiany", a.hours, "h", 0.01, 24, "any") +
      field("pause", "Przerwy", a.pause, "min", 0, 1440) +
      field("delta", "Korekta ±", a.delta, "min", -1440, 1440) +
      "</div><p><small>Wpisz czas z nadgodzinami. Wcześniejsze wyjście wpisz z minusem.</small></p><h3>Artykuły na zmianie</h3><small>Czas w minutach przed odjęciem przerw. Ostatni artykuł zajmuje resztę zmiany.</small>" +
      a.rows
        .map(
          ([id, m], j) =>
            '<div class="row"><select aria-label="Artykuł ' +
            (j + 1) +
            '" id="row' +
            j +
            '">' +
            options(id) +
            "</select>" +
            (j === a.rows.length - 1
              ? "<small>" + (j ? "Reszta zmiany" : "Cała zmiana") + "</small>"
              : field("time" + j, "", m, "min", 1, 1440)) +
            (a.rows.length > 1 ? btn("remove-" + j, "Usuń") : "") +
            "</div>",
        )
        .join("") +
      '<div class="actions">' +
      btn("add", "＋ Dodaj artykuł") +
      btn("rates", "Edytuj normy") +
      "</div><h3>Zatrzymania czasu</h3>" +
      a.events
        .map((e, j) =>
          line(
            esc(e.type) +
              " · " +
              esc(s.rates[a.rows[e.row][0]].name) +
              "<br>" +
              (e.start ? '<span id="timer"></span>' : fmt(e.time) + " min"),
            e.start ? btn("stop", "Zakończ") : btn("del-" + j, "Usuń"),
          ),
        )
        .join("") +
      (running ? "" : btn("event", "＋ Awaria, postój lub przerwa")) +
      '<p id="net"></p>' +
      btn("copy", "Powtórz plan w kolejnych dniach");
  update();
}

function calendar() {
  let html =
    "<p>Wybierz dni pracy od " +
    calendarDate(s.d) +
    '. Fioletowe dni są pracujące. Kreska oznacza święto.</p><div class="grid">';
  html += ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"]
    .map((x) => "<small>" + x + "</small>")
    .join("");
  html += "<span></span>".repeat((new Date(s.y, s.m - 1, 1).getDay() + 6) % 7);
  for (let i = 1; i <= new Date(s.y, s.m, 0).getDate(); i++)
    html +=
      "<button " +
      (i < s.d ? "disabled" : "") +
      ' class="' +
      (s.days.includes(i) ? "chosen " : "") +
      (s.names[i] ? "holiday " : "") +
      (s.d === i ? "selected" : "") +
      '" data-action="day-' +
      i +
      '">' +
      i +
      "</button>";
  modal(
    "Grafik pracy",
    html +
      "</div>" +
      Object.entries(s.names)
        .filter(([, n]) => n)
        .map(([i, n]) => "<p>" + calendarDate(+i) + " · " + esc(n) + "</p>")
        .join("") +
      "<p>Uwzględnij też urlopy i dni wolne wyznaczone przez zakład.</p>" +
      btn("plan", "Dostosuj poszczególne zmiany") +
      btn("close", "Gotowe · " + s.days.length + " dni pracy", "primary"),
  );
}
function plan() {
  const { pct } = forecast();
  modal(
    "Plan do końca miesiąca",
    "<p>Wybierz dzień, aby zmienić godziny, artykuły lub postoje.</p>" +
      s.days
        .map(
          (i) =>
            "<h3>" +
            calendarDate(i) +
            " · " +
            fmt(data(i).total) +
            " min netto</h3>" +
            btn("edit-" + i, "Edytuj zmianę") +
            (pct === null ? "" : output(i, pct)),
        )
        .join("") +
      btn("calendar", "Zmień dni pracy"),
  );
}
function rates() {
  modal(
    "Normy artykułów",
    s.rates
      .map((r, j) =>
        line(
          esc(r.name) +
            "<br><small>" +
            fmt(r.qty) +
            " szt. / " +
            fmt(r.min) +
            " min · " +
            fmt((r.qty * 10) / r.min) +
            " szt./10 min</small>",
          btn("rate-" + j, "Edytuj") +
            (s.rates.length > 1 ? btn("deleteRate-" + j, "Usuń", "danger") : ""),
        ),
      )
      .join("") +
      (s.rates.length === 1 ? "<p>Dodaj inną normę, aby usunąć ostatnią.</p>" : "") +
      btn("rate-" + s.rates.length, "＋ Nowa norma") +
      "<p>Wpisz czas normy dla swojego stanowiska. Dla 12 sztuk na 10 minut wpisz 12 i 10. Jeśli dokument podaje 480 sztuk w 400 minut, wpisz 480 i 400. Obydwie normy dają 12 szt./10 min.</p>",
  );
}
let historyDraft;
function pieces() {
  modal(
    "Ze sztuk na procenty",
    "<p>Wpisz produkcję ze wszystkich przepracowanych dni. Czas netto wynosi " +
      fmt(past()) +
      " min. Uwzględnia przepracowane nadgodziny i korektę czasu.</p>" +
      historyDraft
        .map(
          ([id, n], j) =>
            '<div class="row"><select aria-label="Norma" id="hist' +
            j +
            '">' +
            options(id) +
            "</select>" +
            field("qty" + j, "", n, "szt.") +
            (j ? btn("drop-" + j, "Usuń") : "") +
            "</div>",
        )
        .join("") +
      btn("more", "＋ Dodaj artykuł") +
      '<h3 id="percent"></h3>' +
      btn("apply", "Użyj jako obecnej wydajności", "primary"),
  );
  refreshPieces();
}
function refreshPieces() {
  const val = achieved(historyDraft, s.rates, past());
  $("percent").textContent =
    past() > 0 ? fmt(val) + "%" : "Uzupełnij przepracowany czas.";
  $("body").querySelector(".primary").disabled = !(
    past() > 0 &&
    val <= 9999 &&
    !$("body").querySelector(":invalid")
  );
}
function eventForm(i) {
  const a = shift(i);
  modal(
    "Zatrzymanie czasu",
    '<label>Powód<select id="type"><option>Awaria</option><option>Postój</option><option>Przerwa</option></select></label><label>Artykuł<select id="block">' +
      a.rows
        .map(
          ([id], j) =>
            '<option value="' +
            j +
            '">' +
            (j + 1) +
            ". " +
            esc(s.rates[id].name) +
            "</option>",
        )
        .join("") +
      "</select></label><p>Nie dodawaj ponownie przerwy wpisanej w planie zmiany.</p>" +
      (i === s.d ? btn("start", "Ⅱ  Zatrzymaj czas teraz", "primary") : "") +
      "<h3>Dodaj zakończone zatrzymanie</h3>" +
      field("length", "Czas trwania", 10, "min", 0.01, 1440, "any") +
      btn("record-" + i, "Dodaj do zmiany", "primary"),
  );
}
function runningDay() {
  return s.days.find((i) => shift(i).events.some((e) => e.start));
}
function valid() {
  return [...$("body").querySelectorAll("input")].every((el) =>
    el.reportValidity(),
  );
}
function setDays(days) {
  if (runningDay() && !days.includes(runningDay())) {
    alert("Najpierw zakończ postój.");
    return;
  }
  selected = runningDay() || s.d;
  s.days = days.sort((a, b) => a - b);
  render();
}
function changeDate(date) {
  if (runningDay()) {
    alert("Najpierw zakończ postój.");
    render();
    return;
  }
  const next = initial(date);
  if (s.date.slice(0, 7) === date.slice(0, 7)) {
    const earlier = s.days.filter((i) => i < next.d);
    const extra = next.days.filter((i) => i < s.d);
    const count = s.count + earlier.length - extra.length;
    const overtimeFor = (days) => days.reduce((sum, day) =>
      sum + Math.max(0, Math.round(shift(day).hours * 60) - 480), 0);
    const overtimeMinutes = Math.max(0,
      Math.round(s.overtime * 60) + overtimeFor(earlier) - overtimeFor(extra));
    const minutes =
      past() +
      earlier.reduce((sum, i) => sum + data(i).total, 0) -
      extra.reduce((sum, i) => sum + data(i).total, 0);
    Object.assign(s, {
      date,
      d: next.d,
      count: Math.max(0, count),
      overtime: +(overtimeMinutes / 60).toFixed(2),
      adjust: Math.round(Math.max(0, minutes) - Math.max(0, count) * 480 - overtimeMinutes),
      days: [...extra, ...s.days.filter((i) => i >= next.d)],
    });
  } else if (
    confirm(
      "Rozpocząć nowy miesiąc? Bieżący plan zostanie zastąpiony. Normy zostaną zachowane.",
    )
  ) {
    next.rates = s.rates;
    s = next;
  }
  selected = s.d;
  render();
}
$("date").onclick = (e) => e.target.showPicker?.();
$("date").onchange = (e) => {
  if (e.target.value && e.target.validity.valid) changeDate(e.target.value);
};
document.addEventListener("input", (e) => {
  if (e.target.closest("#ratios")) return;
  const el = e.target,
    id = el.id,
    n = +el.value;
  if (id === "date") return;
  if (id.startsWith("qty") || id.startsWith("hist")) {
    historyDraft[+id.replace(/\D/g, "")][id.startsWith("qty") ? 1 : 0] = n;
    refreshPieces();
    return;
  }
  if (dialog.open) return;
  if (el.validity.valid) {
    if (["count", "current", "target", "adjust", "overtime"].includes(id)) s[id] = n;
    if (id === "count" || id === "overtime") $("adjust").min = -baseMinutesWorked();
    if (["hours", "pause", "delta"].includes(id)) shift(selected)[id] = n;
    if (/^(row|time)/.test(id))
      shift(selected).rows[+id.replace(/\D/g, "")][
        id.startsWith("row") ? 0 : 1
      ] = n;
  }
  update();
});
document.addEventListener("change", (e) => {
  if (e.target.id !== "remaining" || !e.target.validity.valid) return;
  const days = s.days.slice(0, +e.target.value);
  for (let i = s.d; days.length < +e.target.value; i++)
    if (!days.includes(i)) days.push(i);
  setDays(days);
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b?.dataset.action) return;
  const [action, index] = b.dataset.action.split("-"),
    j = +index,
    a = shift(selected);
  switch (action) {
    case "close":
      dialog.close();
      return;
    case "help":
      if (!$("ratios").hidden) {
        modal("Jak liczyć proporcje?", "<p>Jeśli norma to 480 sztuk w 8 godzin, w 2 godziny norma wynosi 120 sztuk. Wykonanie 90 sztuk daje 75%.</p><p>Jeśli wpisujesz czas netto, zostaw zero w polu przerw. Wynik łączny uwzględnia długość każdego pomiaru. Pomiary nie zmieniają planu miesięcznego i znikają po odświeżeniu strony.</p>");
        return;
      }
      modal(
        "Jak to działa?",
        `<p>Data wskazuje pierwszy dzień planu, także przed drugą zmianą. Zaktualizuj bieżący procent po zmianie daty. Do 8 h za każdy przepracowany dzień dodajemy łączne nadgodziny z tego miesiąca i korektę w minutach. Pół godziny to 0,5 h. Nadgodziny planowane wpisz w długości przyszłej zmiany. W grafiku zaznacz dni pracy, również soboty.</p><h3>Jak liczymy wynik?</h3><p>Wymagana wydajność = cel + (cel − obecny wynik) × minuty przepracowane / minuty pozostałe. Minimum to 0%. Każda sztuka daje czas normy podzielony przez liczbę sztuk w normie. Sumę tych minut dzielimy przez faktyczny czas pracy i mnożymy przez 100%.</p><h3>Przerwy i normy</h3><p>Ogólne przerwy dzielimy proporcjonalnie. Zdarzenie odejmujemy tylko od wskazanego artykułu. Nie wpisuj tej samej przerwy dwa razy. Nie dodajemy automatycznie czasu przezbrojenia. Sztuki zaokrąglamy w górę dla każdego artykułu. Wyniki są szacunkowe, bo zasady zakładu mogą się różnić.</p><h3>Przykłady</h3><p>Wczytanie przykładu zastępuje plan. W drugim przykładzie przyjęto normy na 8 godzin, bez przerw.</p>` +
          btn("demo-1", "Jeden artykuł") +
          btn("demo-2", "Trzy artykuły i nadgodziny"),
      );
      return;
    case "demo":
    case "reset":
      if (runningDay() || !confirm("Zastąpić bieżące dane i normy?")) return;
      s =
        action === "reset"
          ? initial()
          : initial("2025-09-15");
      if (action === "demo" && j === 1) {
        s.target = 101;
        s.rates = [{ name: "Artykuł A", qty: 480, min: 400 }];
      }
      selected = s.d;
      if (action === "demo" && j === 2) {
        Object.assign(s, {
          count: 10,
          target: 95,
          current: 85,
          days: [15, 16, 17, 18],
          rates: [480, 720, 960].map((qty, k) => ({
            name: "Artykuł " + "ABC"[k],
            qty,
            min: 480,
          })),
        });
        Object.assign(shift(), {
          hours: 12,
          rows: [
            [0, 180],
            [1, 180],
            [2, 0],
          ],
        });
      }
      break;
    case "calendar":
      calendar();
      return;
    case "day":
      setDays(
        s.days.includes(j) ? s.days.filter((i) => i !== j) : [...s.days, j],
      );
      calendar();
      return;
    case "plan":
      plan();
      return;
    case "edit":
      if (runningDay() && j !== runningDay()) {
        alert("Najpierw zakończ postój.");
        return;
      }
      selected = j;
      dialog.close();
      render();
      $("shift").scrollIntoView();
      return;
    case "rates":
      rates();
      return;
    case "deleteRate": {
      const usesRate = ([id]) => id === j;
      const used = s.history.some(usesRate) ||
        Object.values(s.shifts).some(day => day.rows.some(usesRate));
      modal(
        "Usunąć artykuł z norm?",
        "<p>Artykuł: <strong>" + esc(s.rates[j].name) + "</strong></p>" +
          (used
            ? "<p>Wybrany zamiennik zastąpi ten artykuł we wszystkich zmianach i w historii sztuk. Czasy i liczby sztuk pozostaną bez zmian. Bieżący procent nie przeliczy się automatycznie.</p>" +
              '<label>Zamiennik<select id="replacement" required><option value="">Wybierz artykuł</option>' +
              options(null, j) + "</select></label>"
            : "") +
          btn("rates", "Anuluj") + btn("confirmDelete-" + j, "Usuń", "danger"),
      );
      return;
    }
    case "confirmDelete": {
      const replacement = $("replacement");
      if (replacement && !replacement.reportValidity()) return;
      if (!removeRate(s, j, replacement ? +replacement.value : undefined)) return;
      render();
      rates();
      return;
    }
    case "rate": {
      const r = s.rates[j] || { name: "Artykuł " + (j + 1), qty: 12, min: 10 };
      modal(
        "Norma przy 100%",
        '<label>Artykuł lub maszyna<input id="name" required maxlength="45" value="' +
          esc(r.name) +
          '"></label><h3>Norma z dokumentu lub ekranu</h3><div class="fields">' +
          field(
            "units",
            "Liczba sztuk",
            r.qty,
            "szt.",
            0.001,
            10000000,
            "any",
          ) +
          field("mins", "Czas normy", r.min, "min", 0.001, 1000000, "any") +
          "</div><p>Dla wartości z komputera ustaw czas na 10 min. Zmiana normy obejmie wszystkie dni z tym artykułem.</p>" +
          btn("store-" + j, "Zapisz normę", "primary"),
      );
      return;
    }
    case "store":
      if (!valid() || !$("name").value.trim()) return;
      s.rates[j] = {
        name: $("name").value.trim(),
        qty: +$("units").value,
        min: +$("mins").value,
      };
      render();
      rates();
      return;
    case "pieces":
      historyDraft = structuredClone(s.history);
      pieces();
      return;
    case "drop":
      historyDraft.splice(j, 1);
      pieces();
      return;
    case "more":
      historyDraft.push([0, 0]);
      pieces();
      return;
    case "apply":
      s.history = historyDraft;
      s.current = +achieved(s.history, s.rates, past()).toFixed(6);
      break;
    case "copy":
      if (
        !confirm(
          "Zastąpić kolejne plany godzinami, przerwą i artykułami tej zmiany? Zdarzenia pozostaną przypisane do numerów pozycji.",
        )
      )
        return;
      if (s.days.some((i) => i > selected && shift(i).events.length)) {
        alert("Kolejne dni zawierają zatrzymania. Zmień plany pojedynczo.");
        return;
      }
      for (const i of s.days)
        if (i > selected) s.shifts[i] = structuredClone({ ...a, events: [] });
      plan();
      update();
      return;
    case "add":
      a.rows.at(-1)[1] = 60;
      a.rows.push([a.rows.length % s.rates.length, 0]);
      break;
    case "remove":
      if (a.events.some((e) => e.row === j)) {
        alert("Najpierw usuń zatrzymania tego artykułu.");
        return;
      }
      for (const e of a.events) if (e.row > j) e.row--;
      a.rows.splice(j, 1);
      break;
    case "event":
      eventForm(selected);
      return;
    case "record":
    case "start":
      if (action === "record" && !valid()) return;
      a.events.push({
        row: +$("block").value,
        type: $("type").value,
        start: action === "start" ? Date.now() : 0,
        time: +$("length").value,
      });
      break;
    case "stop": {
      const event = a.events.find((e) => e.start);
      event.time = elapsed(event);
      event.start = 0;
      break;
    }
    case "del":
      a.events.splice(j, 1);
      break;
  }
  dialog.close();
  render();
});
selected = runningDay() || s.d;
setInterval(() => {
  if (runningDay()) update();
}, 1000);
render();
