function showCalculator() {
  const ratios = location.hash === "#proporcje";
  $("monthly").hidden = ratios;
  $("ratios").hidden = !ratios;
  for (const tab of document.querySelectorAll("nav a")) {
    const active = tab.dataset.action === (ratios ? "ratios" : "home");
    tab.classList.toggle("active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
}
window.addEventListener("hashchange", () => {
  showCalculator();
  window.scrollTo(0, 0);
});
showCalculator();

$("reference").innerHTML =
  field("baseUnits", "Liczba sztuk", "", "szt.", 1) +
  field("baseHours", "Godziny", 8, "h", 0, 999) +
  field("baseMinutes", "Minuty", 0, "min", 0, 59);

function setRateMode(ten) {
  $("tenReference").hidden = !ten;
  $("reference").hidden = ten;
  $("tenMode").setAttribute("aria-pressed", String(ten));
  $("timeMode").setAttribute("aria-pressed", String(!ten));
  computeRatios();
}
$("tenMode").onclick = () => setRateMode(true);
$("timeMode").onclick = () => setRateMode(false);

let serial = 0;
function addMeasurement() {
  const id = "sample" + ++serial;
  const card = document.createElement("section");
  card.innerHTML =
    '<div class="heading"><h2></h2><button class="link">Usuń</button></div>' +
    '<div class="fields">' +
    field(id+"Done", "Wykonano", "", "szt.") +
    field(id+"Break", "Przerwy i postoje", 0, "min", 0, 59999) +
    field(id+"Hours", "Godziny", 0, "h", 0, 999) +
    field(id+"Minutes", "Minuty", 0, "min", 0, 59) +
    '</div><p class="sampleResult"></p>';
  card.querySelector("button").onclick = () => {
    card.remove();
    computeRatios();
  };
  $("measurements").append(card);
  computeRatios();
  return card;
}

function computeRatios() {
  const ten = $("reference").hidden;
  const raw = $("tenUnits").value.trim().replace(",", ".");
  const units = ten ? Number(raw) : $("baseUnits").valueAsNumber;
  const minutes = ten ? 10 : $("baseHours").valueAsNumber * 60 + $("baseMinutes").valueAsNumber;
  const valid = ten
    ? /^\d+(\.\d{1,2})?$/.test(raw) && units > 0 && units <= 1000000
    : !$("reference").querySelector(":invalid") && minutes > 0;
  $("unitRate").textContent = valid
    ? fmt(units * 60 / minutes) + " szt./h · " + fmt(units * 480 / minutes) + " szt. w 8 h" +
      (ten ? "" : " · " + fmt(units * 10 / minutes) + " szt./10 min")
    : ten && !raw ? "Wpisz normę z ekranu maszyny. Zobaczysz wynik na godzinę i na 8 godzin."
    : ten ? "Wpisz dodatnią normę do 1 000 000 szt. z maksymalnie dwoma miejscami po przecinku."
          : "Wpisz dodatnią liczbę sztuk i czas normy.";
  // Use integer hundredths so fractional rates never round an exact target up by one piece.
  const calculateRatio = (done, worked) => ten
    ? proportion(Math.round(units * 100), minutes * 100, done, worked)
    : proportion(units, minutes, done, worked);
  const cards = [...$("measurements").children];
  let total = 0, time = 0, complete = true;
  $("equations").replaceChildren();
  cards.forEach((card, index) => {
    const label = "Pomiar " + (index + 1);
    card.querySelector("h2").textContent = label;
    card.querySelector("button").hidden = cards.length === 1;
    const [done, pause, hours, mins] = [...card.querySelectorAll("input")].map(el => el.valueAsNumber);
    const worked = hours * 60 + mins - pause;
    const result = valid && !card.querySelector(":invalid") && calculateRatio(done, worked);
    const caption = card.querySelector(".sampleResult");
    if (!result) {
      complete = false;
      caption.textContent = worked <= 0 ? "Czas pracy musi być dłuższy niż przerwy." : "Uzupełnij normę i dane pomiaru.";
      return;
    }
    total += done;
    time += worked;
    caption.textContent = fmt(result.percent) + "% · " + fmt(worked) + " min netto · " +
      (result.missing ? "Do 100% brakuje " + fmt(result.missing) + " szt." : "Norma wykonana");
    const detail = document.createElement("div");
    detail.innerHTML = line(label, fmt(result.percent) + "%") +
      "<p>" + fmt(units) + " × " + worked + " ÷ " + minutes + " ≈ " + fmt(result.expected) + " szt.</p>" +
      "<p>" + fmt(done) + " ÷ (" + fmt(units) + " × " + worked + " ÷ " + minutes + ") × 100% ≈ " + fmt(result.percent) + "%</p>";
    $("equations").append(detail);
  });
  const result = complete && calculateRatio(total, time);
  $("ratioTitle").textContent = cards.length > 1 ? "Łączna wydajność" : "Wydajność";
  $("percentage").textContent = result ? fmt(result.percent) + "%" : "—";
  $("ratioStats").innerHTML = ["Wykonano", "Norma na 100%"].map((name,i) =>
    "<div><small>" + name + "</small><strong>" +
    (result ? fmt(i ? result.expected : total) + " szt." : "—") + "</strong></div>"
  ).join("");
}
$("ratios").addEventListener("input", computeRatios);
$("addMeasurement").onclick = () => addMeasurement().querySelector("input").focus();
$("clearRatios").onclick = () => {
  $("measurements").replaceChildren();
  addMeasurement().querySelector("input").focus();
};
addMeasurement();
