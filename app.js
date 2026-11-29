// Self-paced workshop. One localStorage key, no backend, no external calls.
(function () {
  var KEY = 'dba-workshop-v2';
  document.documentElement.classList.add('js');

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  var state = load();
  state.tasks = state.tasks || {};

  function updateProgress() {
    var boxes = document.querySelectorAll('input[type="checkbox"][data-task]');
    var done = 0;
    boxes.forEach(function (b) { if (b.checked) done++; });
    var total = boxes.length;
    var pct = total ? Math.round((done / total) * 100) : 0;
    var fill = document.getElementById('progressFill');
    var wrap = document.getElementById('progressBarWrap');
    if (fill) fill.style.width = pct + '%';
    if (wrap) wrap.setAttribute('aria-valuenow', String(pct));
    var pctEl = document.getElementById('progressPct');
    if (pctEl) pctEl.textContent = pct + '%';
    var doneEl = document.getElementById('tasksDone');
    if (doneEl) doneEl.textContent = String(done);
    var totalEl = document.getElementById('tasksTotal');
    if (totalEl) totalEl.textContent = String(total);
  }

  document.querySelectorAll('input[type="checkbox"][data-task]').forEach(function (box) {
    var id = box.getAttribute('data-task');
    if (state.tasks[id]) box.checked = true;
    box.addEventListener('change', function () {
      state.tasks[id] = box.checked;
      save(state);
      updateProgress();
    });
  });

  var resetBtn = document.getElementById('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (window.confirm('Reset the workshop? This clears all checkboxes saved in this browser.')) {
        try { localStorage.removeItem(KEY); } catch (e) {}
        window.location.reload();
      }
    });
  }

  // Reading progress bar at the top.
  var readBar = document.getElementById('readProgress');
  function updateRead() {
    if (!readBar) return;
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var pct = max > 0 ? Math.round((h.scrollTop / max) * 100) : 0;
    readBar.style.width = pct + '%';
    readBar.setAttribute('aria-valuenow', String(pct));
  }
  window.addEventListener('scroll', updateRead, { passive: true });
  updateRead();

  // Scroll reveals. Content stays visible when JS is off, because the
  // reveal class is added here only, after JS runs.
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cards = document.querySelectorAll('main .card');
  cards.forEach(function (c) { c.classList.add('reveal'); });
  if (reduced || !('IntersectionObserver' in window)) {
    cards.forEach(function (c) { c.classList.add('visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.intersectionRatio > 0) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    cards.forEach(function (c) { io.observe(c); });
  }

  updateProgress();
})();
