// Calculator: browser page behavior and helpers.
// Each input event recalculates a hypothetical plan at 7% annually.
(function () {
  const initial = document.getElementById('initial');
  const monthly = document.getElementById('monthly');
  const years = document.getElementById('years');
  const saved = Store.get('stockpie.calculator', null);
  if (saved) {
    // Clamp saved values to each slider's range in case storage was edited.
    const clamp = (slider, value) => Number.isFinite(value)
      ? Math.min(Number(slider.max), Math.max(Number(slider.min), value)) : slider.value;
    initial.value = clamp(initial, saved.start);
    monthly.value = clamp(monthly, saved.monthly);
    years.value = clamp(years, saved.years);
  }
  // Recalculate the projection from the current slider inputs.
  function update() {
    const start = Number(initial.value);
    const contribution = Number(monthly.value);
    const duration = Number(years.value);
    let balance = start;
    const values = [balance];
    // Grow the balance, add a contribution each month, and record each year end.
    for (let month = 1; month <= duration * 12; month++) {
      balance = balance * (1 + 0.07 / 12) + contribution;
      if (month % 12 === 0) values.push(balance);
    }
    const invested = start + contribution * duration * 12;
    document.getElementById('initialOut').textContent = UI.money(start);
    document.getElementById('monthlyOut').textContent = UI.money(contribution);
    document.getElementById('yearsOut').textContent = duration + (duration === 1 ? ' year' : ' years');
    document.getElementById('finalValue').textContent = UI.money(balance);
    document.getElementById('invested').textContent = UI.money(invested);
    document.getElementById('growth').textContent = UI.money(balance - invested);
    document.getElementById('calcNote').textContent = duration + (duration === 1 ? ' year' : ' years') + ' at an assumed 7% annual return';
    UI.plot(document.getElementById('calcChart'), values);
    [initial, monthly, years].forEach(function (slider) {
      slider.style.setProperty('--fill', (slider.value - slider.min) / (slider.max - slider.min) * 100 + '%');
    });
  }
  [initial, monthly, years].forEach(function (slider) { slider.addEventListener('input', update); });
  document.getElementById('savePlan').addEventListener('click', function () {
    const ok = Store.set('stockpie.calculator', { start: Number(initial.value), monthly: Number(monthly.value), years: Number(years.value) });
    document.getElementById('planStatus').textContent = ok ? 'Plan saved to this browser.' : 'Browser storage is unavailable.';
  });
  update();
})();
