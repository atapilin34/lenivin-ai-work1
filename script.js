/**
 * NovaSkill landing report — interactions
 * - Mobile nav
 * - Period switch (metrics + chart highlight)
 * - Funnel switch (data + insight)
 * - Staffing calculator
 * - Recommendation modal
 */
(() => {
  'use strict';

  // -------------------- DATA --------------------
  const monthData = {
    jun: { contacts: 92,  hot: 9,  deltaContacts: 'старт периода наблюдения', deltaHot: 'старт периода', upC: false, upH: false },
    jul: { contacts: 127, hot: 14, deltaContacts: '+38% к июню', deltaHot: '+56% к июню', upC: true, upH: true },
    aug: { contacts: 176, hot: 18, deltaContacts: '+39% к июлю', deltaHot: '+29% к июлю', upC: true, upH: true }
  };

  const scenarioData = {
    avg:    { contacts: 176, hot: 18, label: 'средний поток',  hint: 'Средний дневной поток августа. Базовый сценарий для планирования.' },
    launch: { contacts: 420, hot: 86, label: 'день запуска',      hint: 'Пиковая нагрузка в дни запуска (в среднем 420 контактов, до 86 горячих заявок). Нужна подстраховка.' },
    peak:   { contacts: 690, hot: 86, label: 'абсолютный пик', hint: 'Максимум наблюдаемого потока (690 контактов). Это стресс-сценарий: покрывать целиком штатно дорого, лучше гибкая подстраховка.' }
  };

  const funnelData = {
    warm: {
      values: [100, 64, 18, 7],
      notes: ['на 100 новых контактов', '64 из 100 контактов', '18 из 100 контактов', '7 из 100 контактов'],
      drops: ['', '−36% не дождались / не вступили в диалог', '18% оформили заказ или внесли деньги', 'полностью оплатили за 14 дней — 7%'],
      widths: [100, 64, 18, 12], // last one visually >=12% so label fits
      insightTitle: 'Потеря на первом касании',
      insightText: '36% тёплых контактов не начинают диалог. При потоке 176 контактов в день это ~63 человека ежедневно, которые не получают вовремя человеческий ответ.'
    },
    hot: {
      values: [100, 82, 61, 43],
      notes: ['на 100 горячих заявок', '82 из 100 заявок', '61 из 100 заявок', '43 из 100 заявок'],
      drops: ['', '−18% не вступили в диалог даже при горячем интересе', '61% оформили заказ или внесли деньги', 'полностью оплатили за 14 дней — 43%, в 6× выше тёплых'],
      widths: [100, 82, 61, 43],
      insightTitle: 'Горячие заявки терпеть не могут ожидания',
      insightText: 'Даже среди горячих 18% не начинают диалог — это почти каждый пятый готовый купить. Быстрый первый ответ в пик (18:30–22:30) напрямую конвертируется в оплату.'
    }
  };

  // -------------------- HELPERS --------------------
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

  // -------------------- MOBILE NAV --------------------
  const navToggle = $('navToggle');
  const navMenu = $('navMenu');

  function closeNav() {
    navMenu.classList.remove('is-open');
    navToggle.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  }
  function openNav() {
    navMenu.classList.add('is-open');
    navToggle.classList.add('is-open');
    navToggle.setAttribute('aria-expanded', 'true');
  }

  navToggle.addEventListener('click', () => {
    const isOpen = navMenu.classList.contains('is-open');
    isOpen ? closeNav() : openNav();
  });

  // Close menu when clicking a link
  $$('.nav-link', navMenu).forEach((link) => {
    link.addEventListener('click', () => closeNav());
  });

  // Close on outside click
  document.addEventListener('click', (e) => {
    if (!navMenu.classList.contains('is-open')) return;
    if (navToggle.contains(e.target) || navMenu.contains(e.target)) return;
    closeNav();
  });

  // Close on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeNav();
      closeModal();
    }
  });

  // -------------------- PERIOD SWITCH --------------------
  const periodBtns = $$('.period-btn');
  const kpiContacts = $('kpiContacts');
  const kpiHot = $('kpiHot');
  const kpiContactsDelta = $('kpiContactsDelta');
  const kpiHotDelta = $('kpiHotDelta');
  const chartGroups = $$('.chart-group');

  function setDelta(el, text, isUp) {
    el.className = 'kpi-delta ' + (isUp ? 'delta-up' : 'delta-neutral');
    const icon = isUp
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12l5 5L20 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '';
    el.innerHTML = icon + '<span>' + text + '</span>';
  }

  function setPeriod(period) {
    const d = monthData[period];
    if (!d) return;

    periodBtns.forEach((btn) => {
      const active = btn.dataset.period === period;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', String(active));
    });

    kpiContacts.textContent = String(d.contacts);
    kpiHot.textContent = String(d.hot);
    setDelta(kpiContactsDelta, d.deltaContacts, d.upC);
    setDelta(kpiHotDelta, d.deltaHot, d.upH);

    chartGroups.forEach((g) => {
      g.classList.toggle('is-active', g.dataset.month === period);
    });
  }

  periodBtns.forEach((btn) => {
    btn.addEventListener('click', () => setPeriod(btn.dataset.period));
  });

  // Also allow clicking a chart group to select month
  chartGroups.forEach((g) => {
    g.style.cursor = 'pointer';
    g.addEventListener('click', () => setPeriod(g.dataset.month));
  });

  // -------------------- FUNNEL SWITCH --------------------
  const funnelBtns = $$('.funnel-btn');

  function setFunnel(type) {
    const d = funnelData[type];
    if (!d) return;

    funnelBtns.forEach((btn) => {
      const active = btn.dataset.funnel === type;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', String(active));
    });

    for (let i = 0; i < 4; i++) {
      $('funnelVal' + i).textContent = String(d.values[i]);
      $('funnelNote' + i).textContent = d.notes[i];
      $('funnelBar' + i).style.width = d.widths[i] + '%';
      if (i > 0) $('funnelDrop' + i).textContent = d.drops[i];
    }

    $('insightTitle').textContent = d.insightTitle;
    $('insightText').textContent = d.insightText;
  }

  funnelBtns.forEach((btn) => {
    btn.addEventListener('click', () => setFunnel(btn.dataset.funnel));
  });
  // -------------------- CALCULATOR --------------------
  const managersRange = $('managersRange');
  const managersValue = $('managersValue');
  const scenarioSelect = $('scenarioSelect');
  const scenarioHint = $('scenarioHint');
  const toggleReserve = $('toggleReserve');
  const togglePeak = $('togglePeak');

  const resNeeded = $('resNeeded');
  const resNeededNote = $('resNeededNote');
  const res52 = $('res52');
  const res52Reserve = $('res52Reserve');
  const res22Reserve = $('res22Reserve');

  const coverageSub = $('coverageSub');
  const coveragePercent = $('coveragePercent');
  const coverageFill = $('coverageFill');
  const verdict = $('verdict');
  const verdictIcon = $('verdictIcon');
  const verdictStatus = $('verdictStatus');
  const verdictText = $('verdictText');

  // Assumptions from the task:
  // - average current flow requires ~48 hours of useful work per day
  // - 1 manager gives ~7 useful hours per shift
  // - department works 7 days a week, employee works 6 shifts per week
  const BASE_CONTACTS = 176;
  const BASE_HOURS_PER_DAY = 48;
  const HOURS_PER_MANAGER = 7;
  const DAYS_WEEK = 7;
  const SHIFTS_52_WEEK = 5;
  const ACTIVE_HOURS_DAY = 15;   // 08:30–23:30
  const PEAK_SHARE = 0.64;       // 64% of contacts in 18:30–22:30
  const PEAK_HOURS = 4;

  function formatNum(n) {
    const rounded = Math.round(n * 10) / 10;
    return (Math.abs(rounded - Math.round(rounded)) < 0.05) ? String(Math.round(rounded)) : rounded.toFixed(1).replace('.', ',');
  }

  function setRangeFill() {
    const min = Number(managersRange.min);
    const max = Number(managersRange.max);
    const val = Number(managersRange.value);
    managersRange.style.setProperty('--range-pct', ((val - min) / (max - min)) * 100 + '%');
  }

  function calc() {
    const managers = Number(managersRange.value);
    const scenario = scenarioData[scenarioSelect.value];
    const withReserve = toggleReserve.checked;
    const withPeak = togglePeak.checked;

    managersValue.textContent = String(managers);
    setRangeFill();
    scenarioHint.textContent = scenario.hint;

    // Required daily useful hours scale linearly with contact volume.
    const requiredHours = (scenario.contacts / BASE_CONTACTS) * BASE_HOURS_PER_DAY;
    const neededExact = requiredHours / HOURS_PER_MANAGER;
    const shiftCrew = Math.ceil(neededExact);

    // Staffing for 7-day coverage:
    // 5/2: employee covers 5 days out of 7 => N*5 >= shiftCrew*7
    const headcount52 = Math.ceil(shiftCrew * DAYS_WEEK / SHIFTS_52_WEEK);
    // 2/2: two full rotating teams of shiftCrew
    const headcount22 = shiftCrew * 2;

    const reserveFactor = withReserve ? 1.2 : 1;
    const headcount52Reserve = Math.ceil(headcount52 * reserveFactor);
    const headcount22Reserve = Math.ceil(headcount22 * reserveFactor);

    resNeeded.textContent = String(shiftCrew);
    resNeededNote.textContent = 'сценарий: ' + scenario.label;
    res52.textContent = String(headcount52);
    res52Reserve.textContent = String(headcount52Reserve);
    res22Reserve.textContent = String(headcount22Reserve);

    const note52 = res52Reserve.closest('.result-card').querySelector('.result-note');
    const note22 = res22Reserve.closest('.result-card').querySelector('.result-note');
    note52.textContent = withReserve ? 'отпуска, болезни, пики (+20%)' : 'включите «резерв» для расчёта';
    note22.textContent = withReserve ? '2 смены по ' + shiftCrew + ' + подмена (+20%)' : '2 смены по ' + shiftCrew + ', без подмены';

    // Evening peak intensity: 64% of daily volume in 4 of 15 active hours
    // = (0.64/4) / (1/15) = 2.4x average hourly staffing
    const peakCrew = Math.ceil(neededExact * (PEAK_SHARE / PEAK_HOURS) * ACTIVE_HOURS_DAY);
    const peakNote = withPeak
      ? ' В окне 18:30–22:30 (64% потока за 4 часа) одновременно требуется до ' + peakCrew + ' чел. — закрывается сменным графиком и дежурным усилением.'
      : '';

    // Coverage of the selected scenario by chosen in-shift managers
    const capacity = managers * HOURS_PER_MANAGER;
    const coverage = (capacity / requiredHours) * 100;
    const coverageRounded = Math.round(coverage);
    const loadPerPerson = requiredHours / managers;

    coveragePercent.textContent = coverageRounded + '%';
    coverageSub.textContent = managers + ' менеджеров × ' + HOURS_PER_MANAGER + ' ч = ' + capacity + ' ч/день (нужно ' + formatNum(requiredHours) + ' ч). Нагрузка: ' + formatNum(loadPerPerson) + ' ч/чел.';
    coverageFill.style.width = clamp((coverage / 150) * 100, 0, 100) + '%';
    coverageFill.classList.toggle('is-over', coverage < 85);
    coverageFill.classList.toggle('is-under', coverage >= 85 && coverage < 100);
    coveragePercent.style.color = coverage < 85 ? '#d86a51'
      : coverage < 100 ? '#d89a4a'
      : coverage <= 130 ? '#2f9e7a' : '#5b93d6';

    let status, text, cls, icon;
    if (coverage < 85) {
      cls = 'is-bad';
      status = 'Дефицит';
      icon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 8v5M12 16h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/></svg>';
      text = managers + ' менеджеров в смене не хватает: покрытие ' + coverageRounded + '%. Каждому пришлось бы работать ' + formatNum(loadPerPerson) + ' ч при норме ' + HOURS_PER_MANAGER + ' ч. Нужны минимум ' + shiftCrew + ' чел. в смену (' + headcount52 + ' при 5/2, ' + headcount52Reserve + ' с резервом).' + peakNote;
    } else if (coverage < 100) {
      cls = 'is-warn';
      status = 'На грани';
      icon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 8v5M12 16h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M10.3 4.5l-7.4 12.8A2 2 0 0 0 4.6 20h14.8a2 2 0 0 0 1.7-2.7l-7.4-12.8a2 2 0 0 0-3.4 0Z" stroke="currentColor" stroke-width="1.8"/></svg>';
      text = managers + ' менеджеров почти закрывают сценарий (' + coverageRounded + '%), но запаса нет: нагрузка ' + formatNum(loadPerPerson) + ' ч/чел. при норме ' + HOURS_PER_MANAGER + ' ч. Болезнь или пик запуска сразу обрушат скорость ответа. Безопаснее ' + shiftCrew + '+ в смену (' + headcount52 + ' чел. при 5/2).' + peakNote;
    } else if (coverage <= 130) {
      cls = '';
      status = 'Баланс';
      icon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M9 12l2 2 4-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/></svg>';
      text = managers + ' менеджеров в смене закрывают сценарий «' + scenario.label + '» (' + coverageRounded + '% покрытия, нагрузка ' + formatNum(loadPerPerson) + ' ч/чел.). Рабочий баланс для планового потока; на дни запуска нужна подстраховка.' + peakNote;
    } else {
      cls = '';
      status = 'Резерв';
      icon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 12l2 2 4-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      text = managers + ' менеджеров дают запас (' + coverageRounded + '%, нагрузка ' + formatNum(loadPerPerson) + ' ч/чел.). Для среднего дня это избыточно, но оправдано на запусках и как защита от отпусков/болезней.' + peakNote;
    }

    verdict.className = 'verdict ' + cls;
    verdictStatus.textContent = status;
    verdictText.textContent = text;
    verdictIcon.innerHTML = icon;
  }

  managersRange.addEventListener('input', calc);
  scenarioSelect.addEventListener('change', calc);
  toggleReserve.addEventListener('change', calc);
  togglePeak.addEventListener('change', calc);

  // -------------------- MODAL --------------------
  const modal = $('recModal');
  const modalPanel = modal.querySelector('.modal-panel');

  function openModal() {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    $('modalClose').focus();
    closeNav();
  }
  function closeModal() {
    if (!modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  ['openRecHero', 'openRecBottom'].forEach((id) => {
    $(id).addEventListener('click', openModal);
  });
  ['modalClose', 'modalClose2', 'modalBackdrop'].forEach((id) => {
    $(id).addEventListener('click', closeModal);
  });
  $('modalGoPlan').addEventListener('click', () => {
    closeModal();
    $('plan').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Click inside panel should not close
  modalPanel.addEventListener('click', (e) => { e.stopPropagation(); });
  $('modalBackdrop').addEventListener('click', closeModal);

  // -------------------- INIT --------------------
  setPeriod('aug');
  setFunnel('warm');
  calc();

})();
