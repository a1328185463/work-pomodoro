(function () {
  'use strict';

  const KEY_TASKS = 'cloud-pomodoro-tasks-v1';
  const KEY_DONE = 'cloud-pomodoro-done-v1';
  const FOCUS_SEC = 25 * 60;
  const REST_SEC = 5 * 60;

  let phase = 'focus';            // 'focus' | 'rest'
  let remain = FOCUS_SEC;
  let running = false;
  let ticker = null;
  let tasks = loadTasks();
  let doneToday = loadDone();

  const $ = (id) => document.getElementById(id);
  const timeEl = $('time');
  const phaseEl = $('phase');
  const ring = $('ring-fg');
  const startBtn = $('start');
  const resetBtn = $('reset');
  const switchBtn = $('switch');
  const doneEl = $('done-count');
  const listEl = $('task-list');
  const emptyEl = $('list-empty');
  const form = $('task-form');
  const input = $('task-input');

  const CIRC = 603; // 2 * PI * 96, rounded

  function loadTasks() {
    try {
      const raw = localStorage.getItem(KEY_TASKS);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveTasks() {
    try { localStorage.setItem(KEY_TASKS, JSON.stringify(tasks)); } catch (e) {}
  }
  function loadDone() {
    try {
      const raw = localStorage.getItem(KEY_DONE);
      const obj = raw ? JSON.parse(raw) : null;
      const today = new Date().toDateString();
      if (obj && obj.day === today && typeof obj.count === 'number') return obj.count;
      return 0;
    } catch (e) { return 0; }
  }
  function saveDone() {
    try { localStorage.setItem(KEY_DONE, JSON.stringify({ day: new Date().toDateString(), count: doneToday })); } catch (e) {}
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function renderTimer() {
    const m = Math.floor(remain / 60);
    const s = remain % 60;
    timeEl.textContent = pad(m) + ':' + pad(s);
    phaseEl.textContent = phase === 'focus' ? '专注' : '休息';
    const total = phase === 'focus' ? FOCUS_SEC : REST_SEC;
    const progress = 1 - remain / total;
    ring.style.strokeDasharray = String(CIRC);
    ring.style.strokeDashoffset = String(CIRC * (1 - progress));
    ring.style.stroke = phase === 'focus' ? 'var(--focus)' : 'var(--rest)';
    startBtn.textContent = running ? '暂停' : '开始';
    doneEl.textContent = String(doneToday);
  }

  function tick() {
    if (remain > 0) { remain -= 1; renderTimer(); return; }
    // finished a phase
    if (phase === 'focus') {
      doneToday += 1;
      saveDone();
      phase = 'rest';
      remain = REST_SEC;
    } else {
      phase = 'focus';
      remain = FOCUS_SEC;
    }
    renderTimer();
    try {
      if (window.Notification && Notification.permission === 'granted') {
        new Notification(phase === 'focus' ? '休息结束，继续专注' : '专注完成，休息一下');
      }
    } catch (e) {}
  }

  function start() {
    if (running) {
      running = false;
      clearInterval(ticker);
      ticker = null;
      renderTimer();
      return;
    }
    running = true;
    ticker = setInterval(tick, 1000);
    renderTimer();
  }

  function reset() {
    running = false;
    if (ticker) { clearInterval(ticker); ticker = null; }
    remain = phase === 'focus' ? FOCUS_SEC : REST_SEC;
    renderTimer();
  }

  function switchPhase() {
    running = false;
    if (ticker) { clearInterval(ticker); ticker = null; }
    phase = phase === 'focus' ? 'rest' : 'focus';
    remain = phase === 'focus' ? FOCUS_SEC : REST_SEC;
    renderTimer();
  }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function renderTasks() {
    listEl.innerHTML = '';
    for (const t of tasks) {
      const li = document.createElement('li');
      li.className = 'item' + (t.done ? ' done' : '');
      li.dataset.id = t.id;

      const check = document.createElement('button');
      check.type = 'button';
      check.className = 'item__check';
      check.setAttribute('aria-label', t.done ? '标记未完成' : '标记完成');
      check.addEventListener('click', () => { t.done = !t.done; saveTasks(); renderTasks(); });

      const span = document.createElement('span');
      span.className = 'item__text';
      span.textContent = t.text;

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'item__del';
      del.setAttribute('aria-label', '删除');
      del.textContent = '×';
      del.addEventListener('click', () => {
        tasks = tasks.filter((x) => x.id !== t.id);
        saveTasks();
        renderTasks();
      });

      li.append(check, span, del);
      listEl.appendChild(li);
    }
    emptyEl.hidden = tasks.length > 0;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) return;
    tasks.unshift({ id: uid(), text: v, done: false });
    saveTasks();
    renderTasks();
    input.value = '';
    input.focus();
  });

  $('clear-done').addEventListener('click', () => {
    tasks = tasks.filter((t) => !t.done);
    saveTasks();
    renderTasks();
  });

  startBtn.addEventListener('click', start);
  resetBtn.addEventListener('click', reset);
  switchBtn.addEventListener('click', switchPhase);

  renderTimer();
  renderTasks();
})();
