// Naga — DBA Job Tracker. Single localStorage key, no backend, no external calls.
(function () {
  var KEY = 'naga-dba-tracker-v1';

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked: progress still works in-session */ }
  }

  var state = load();
  state.tasks = state.tasks || {};
  state.roles = state.roles || {};
  state.notes = state.notes || {};
  state.extraApps = typeof state.extraApps === 'number' ? state.extraApps : 0;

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

    // Roles: Applied / Screen / Interview / Offer count as submitted.
    var selects = document.querySelectorAll('select[data-role]');
    var submitted = 0, screens = 0, interviews = 0;
    selects.forEach(function (s) {
      var v = s.value;
      if (v === 'Applied' || v === 'Screen' || v === 'Interview' || v === 'Offer') submitted++;
      if (v === 'Screen' || v === 'Interview' || v === 'Offer') screens++;
      if (v === 'Interview' || v === 'Offer') interviews++;
    });
    var extra = state.extraApps || 0;
    var appsEl = document.getElementById('appsCount');
    if (appsEl) appsEl.textContent = String(submitted + extra);
    var screensEl = document.getElementById('screensCount');
    if (screensEl) screensEl.textContent = String(screens);
    var interviewsEl = document.getElementById('interviewsCount');
    if (interviewsEl) interviewsEl.textContent = String(interviews);

    var recruiters = document.querySelectorAll('#recruiters input[type="checkbox"][data-task]');
    var recDone = 0;
    recruiters.forEach(function (b) { if (b.checked) recDone++; });
    var recEl = document.getElementById('recruitersCount');
    if (recEl) recEl.textContent = String(recDone);
  }

  // Restore checkboxes
  document.querySelectorAll('input[type="checkbox"][data-task]').forEach(function (box) {
    var id = box.getAttribute('data-task');
    if (state.tasks[id]) box.checked = true;
    box.addEventListener('change', function () {
      state.tasks[id] = box.checked;
      save(state);
      updateProgress();
    });
  });

  // Restore role statuses
  document.querySelectorAll('select[data-role]').forEach(function (sel) {
    var id = sel.getAttribute('data-role');
    if (state.roles[id]) sel.value = state.roles[id];
    sel.addEventListener('change', function () {
      state.roles[id] = sel.value;
      save(state);
      updateProgress();
    });
  });

  // Restore notes
  document.querySelectorAll('input[type="text"][data-note]').forEach(function (inp) {
    var id = inp.getAttribute('data-note');
    if (state.notes[id]) inp.value = state.notes[id];
    inp.addEventListener('input', function () {
      state.notes[id] = inp.value;
      save(state);
    });
  });

  // Extra applications
  var extraInput = document.getElementById('extraApps');
  if (extraInput) {
    extraInput.value = String(state.extraApps || 0);
    extraInput.addEventListener('input', function () {
      var n = parseInt(extraInput.value, 10);
      state.extraApps = isNaN(n) || n < 0 ? 0 : n;
      save(state);
      updateProgress();
    });
  }

  // Reset
  var resetBtn = document.getElementById('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (window.confirm('Reset the tracker? This clears all checkboxes, role statuses, notes, and the extra-applications count.')) {
        try { localStorage.removeItem(KEY); } catch (e) {}
        window.location.reload();
      }
    });
  }

  updateProgress();
})();
