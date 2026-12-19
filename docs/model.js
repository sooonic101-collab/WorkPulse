function holidays(y) {
  const dates = {
    "1-1": "Nowy Rok",
    "1-6": "Trzech Króli",
    "5-1": "Święto Pracy",
    "5-3": "Święto Konstytucji 3 Maja",
    "8-15": "Wniebowzięcie NMP",
    "11-1": "Wszystkich Świętych",
    "11-11": "Święto Niepodległości",
    "12-25": "Boże Narodzenie",
    "12-26": "Drugi dzień świąt",
  };
  if (y >= 2025) dates["12-24"] = "Wigilia";
  // Gregorian Easter, Meeus/Jones/Butcher
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100;
  const h =
    (19 * a +
      b -
      Math.floor(b / 4) -
      Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) +
      15) %
    30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const p = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  for (const [offset, name] of [
    [0, "Wielkanoc"],
    [1, "Poniedziałek Wielkanocny"],
    [49, "Zielone Świątki"],
    [60, "Boże Ciało"],
  ]) {
    const d = new Date(y, Math.floor(p / 31) - 1, (p % 31) + 1 + offset);
    dates[d.getMonth() + 1 + "-" + d.getDate()] = name;
  }
  return dates;
}
function required(current, target, past, future) {
  return future > 0
    ? Math.max(0, target + ((target - current) * past) / future)
    : null;
}
function net(s) {
  return Math.round(s.hours * 60) + s.delta - s.pause;
}
function calculate(shift, rates, percent) {
  let left = net(shift);
  return shift.rows.map(([id, minutes], i) => {
    const time = i === shift.rows.length - 1 ? left : minutes;
    left -= time;
    const rate = rates[id];
    return {
      name: rate.name,
      time,
      qty: Math.ceil((((time * rate.qty) / rate.min) * percent) / 100 - 1e-9),
    };
  });
}
function achieved(rows, rates, minutes) {
  return (
    (rows.reduce(
      (sum, [id, count]) => sum + (count * rates[id].min) / rates[id].qty,
      0,
    ) *
      100) /
    minutes
  );
}
function proportion(units, minutes, done, worked) {
  if (![units, minutes, done, worked].every(Number.isFinite) ||
      units <= 0 || minutes <= 0 || worked <= 0 || done < 0) return null;
  return {
    expected: units * worked / minutes,
    percent: done * minutes * 100 / (units * worked),
    missing: Math.max(0, Math.ceil(units * worked / minutes) - done),
  };
}
function removeRate(plan, index, replacement) {
  const { rates, shifts, history } = plan;
  if (rates.length < 2 || !rates[index]) return false;
  const rows = [...history, ...Object.values(shifts).flatMap(shift => shift.rows)];
  if (rows.some(([id]) => id === index) &&
      (!rates[replacement] || replacement === index)) return false;

  rates.splice(index, 1);
  for (const row of rows) {
    if (row[0] === index) row[0] = replacement;
    if (row[0] > index) row[0]--;
  }
  return true;
}

if (typeof module !== "undefined")
  module.exports = { holidays, required, net, calculate, achieved, proportion, removeRate };
