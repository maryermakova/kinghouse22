// Видео-фон — только на компьютере (на телефоне статичная картинка, видео не грузится)
(function () {
  var v = document.querySelector('.hero__media video');
  if (!v) return;
  var mq = window.matchMedia('(min-width: 1100px)');
  v.muted = true; v.defaultMuted = true; v.playsInline = true;
  var once = v.hasAttribute('data-once'); // «стройка»: играет 1 раз, потом картинка из макета
  var media = v.parentNode;
  function finish() {
    if (v.dataset.done) return;
    v.dataset.done = '1';
    media.classList.add('is-final');
  }
  if (once) {
    v.addEventListener('timeupdate', function () {
      if (v.duration && v.duration - v.currentTime < 1.2) finish(); // смена начинается за 1,2 с до конца
    });
  }
  function kick() {
    if (!v.dataset.loaded || !v.paused || document.hidden || v.ended || v.dataset.done) return;
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  function start() {
    if (!mq.matches || v.dataset.loaded) return;
    v.src = v.dataset.src;
    v.dataset.loaded = '1';
    v.load();
    kick();
  }
  start();
  if (mq.addEventListener) mq.addEventListener('change', start);
  // подстраховка: некоторые браузеры (Яндекс, энергосбережение) ставят фоновое видео на паузу —
  // запускаем снова при готовности, возврате на вкладку, любом действии пользователя и раз в 1,5 с
  v.addEventListener('canplay', kick);
  v.addEventListener('pause', function () { setTimeout(kick, 300); });
  v.addEventListener('ended', function () {
    if (once) { finish(); return; }
    v.currentTime = 0; kick();
  });
  document.addEventListener('visibilitychange', kick);
  ['pointermove', 'pointerdown', 'scroll', 'keydown', 'touchstart', 'wheel'].forEach(function (e) {
    window.addEventListener(e, kick, { passive: true });
  });
  // страховка повтора: если зацикленное видео «застряло» на последних кадрах — вернуть в начало
  var lastT = -1;
  setInterval(function () {
    if (!once && v.dataset.loaded && !v.paused && v.duration &&
        v.currentTime === lastT && v.currentTime > v.duration - 0.6) {
      v.currentTime = 0; kick();
    }
    lastT = v.currentTime;
    kick();
  }, 1500);
})();

// Калькулятор — формула с текущего сайта:
// площадь × (фундамент + сруб/каркас с крышей + тёплый контур), округление до 10 000 ₽
(function () {
  var form = document.querySelector('.calc');
  if (!form) return;
  var TECH = [
    { name: 'Оцилиндрованное бревно', shellName: 'Сруб с крышей', foundation: 10000, shell: 40000, warm: 20000 },
    { name: 'Брус естественной влажности', shellName: 'Сруб с крышей', foundation: 10000, shell: 40000, warm: 20000 },
    { name: 'Брус камерной сушки', shellName: 'Сруб с крышей', foundation: 10000, shell: 55000, warm: 20000 },
    { name: 'Клеёный брус', shellName: 'Сруб с крышей', foundation: 10000, shell: 70000, warm: 20000 },
    { name: 'Каркасная технология', shellName: 'Каркас с крышей', foundation: 10000, shell: 35000, warm: 20000 }
  ];
  var MIN = 20, MAX = 300, ROUND = 10000;
  var tech = TECH[0];
  var select = form.querySelector('.calc__select');
  var btnValue = form.querySelector('[data-select-value]');
  var list = form.querySelector('.calc__list');
  var area = form.querySelector('#calc-area');
  var range = form.querySelector('.calc__range');
  var total = form.querySelector('[data-total]');
  var shellLabel = form.querySelector('[data-shell-label]');

  TECH.forEach(function (t, i) {
    var li = document.createElement('li');
    li.textContent = t.name;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    li.addEventListener('click', function () {
      tech = t;
      btnValue.textContent = t.name;
      shellLabel.textContent = t.shellName;
      list.querySelectorAll('li').forEach(function (x) { x.setAttribute('aria-selected', x === li ? 'true' : 'false'); });
      select.classList.remove('open');
      calc();
    });
    list.appendChild(li);
  });
  select.querySelector('.calc__select-btn').addEventListener('click', function (e) {
    e.stopPropagation();
    select.classList.toggle('open');
  });
  document.addEventListener('click', function () { select.classList.remove('open'); });

  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function paintRange() { range.style.setProperty('--p', ((range.value - MIN) / (MAX - MIN) * 100) + '%'); }
  function calc() {
    var a = Math.min(MAX, Math.max(MIN, parseInt(area.value, 10) || 0));
    var per = 0;
    form.querySelectorAll('[data-part]').forEach(function (cb) {
      var st = cb.parentNode.querySelector('.toggle__state');
      st.textContent = cb.checked ? 'Да' : 'Нет';
      if (cb.checked) per += tech[cb.dataset.part];
    });
    var sum = Math.round(a * per / ROUND) * ROUND;
    total.innerHTML = '≈ ' + fmt(sum) + '<span> ₽</span>';
  }
  area.addEventListener('input', function () {
    var a = parseInt(area.value, 10);
    if (a >= MIN && a <= MAX) { range.value = a; paintRange(); }
    calc();
  });
  area.addEventListener('blur', function () {
    var a = Math.min(MAX, Math.max(MIN, parseInt(area.value, 10) || MIN));
    area.value = a; range.value = a; paintRange(); calc();
  });
  range.addEventListener('input', function () { area.value = range.value; paintRange(); calc(); });
  form.querySelectorAll('[data-part]').forEach(function (cb) { cb.addEventListener('change', calc); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  paintRange();
  calc();
})();

// Кнопка «Перейти в каталог» — на одной высоте с кнопкой калькулятора (только компьютер)
(function () {
  var btn = document.querySelector('.hero__btn');
  var target = document.querySelector('.calc__btn');
  if (!btn || !target) return;
  var mq = window.matchMedia('(min-width: 1100px)');
  function align() {
    btn.style.marginTop = '';
    if (!mq.matches) return;
    var delta = target.getBoundingClientRect().top - btn.getBoundingClientRect().top;
    var base = parseFloat(getComputedStyle(btn).marginTop) || 0;
    btn.style.marginTop = Math.max(16, base + delta) + 'px';
  }
  align();
  window.addEventListener('load', align);
  window.addEventListener('resize', align);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(align);
})();

// Меню на телефоне
(function () {
  var b = document.querySelector('.burger');
  if (b) b.addEventListener('click', function () { document.body.classList.toggle('menu-open'); });
})();
