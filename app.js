// Self-paced workshop. One localStorage key, no backend, no external calls.
//
// Progress model (Phase 2):
// - TASK_REGISTRY is the single source of truth for every lab / capstone
//   task: a unique stable id, the module it belongs to, and a short label.
//   All totals and percentages are derived from this registry, never
//   hardcoded. The `data-task` ids below match the checkboxes in
//   index.html exactly; do not rename them, or saved progress breaks.
// - Saved state shape is { version, tasks: {...}, quizzes: {...} }.
//   Lab completion (tasks) and quiz completion (quizzes) are kept in
//   separate buckets so Phase 7 can add quiz state without touching labs.
//   Phase 7 fills `quizzes` with per-module assessment results, and adds
//   `knowledge` (knowledge-check answers), `portfolio` (portfolio
//   checklists) and `simulator` (simulator completions) — all separate
//   from `tasks`, so quiz progress never changes lab progress.
// - Storage is browser localStorage only (key `dba-workshop-v2`); there is
//   no multi-device sync.
(function () {
  var KEY = 'dba-workshop-v2';
  var STATE_VERSION = 3;
  document.documentElement.classList.add('js');

  // ---- Task registry: the single source of truth for progress. ----
  // module values match the section ids in index.html.
  var TASK_REGISTRY = [
    // Module 1 — RMAN & Recovery Deep Dive (14)
    { id: 'm1-sqldev', module: 'module-1', label: 'Test the SQL Developer connection' },
    { id: 'm1-full-backup', module: 'module-1', label: 'Full backup, LIST BACKUP SUMMARY and REPORT NEED BACKUP' },
    { id: 'm1-incr', module: 'module-1', label: 'Incremental level 1 backup and point-in-time table restore' },
    { id: 'm1-lost-datafile', module: 'module-1', label: 'Simulate a lost datafile: restore, recover, bring online' },
    { id: 'm1-lost-controlfile', module: 'module-1', label: 'Simulate a lost controlfile: restore from autobackup' },
    { id: 'm1-lost-spfile', module: 'module-1', label: 'Simulate a lost SPFILE: restore from autobackup (or CREATE SPFILE FROM MEMORY)' },
    { id: 'm1-corruption', module: 'module-1', label: 'Block corruption check: RMAN VALIDATE and block media recovery on a deliberately corrupted disposable test tablespace' },
    { id: 'm1-cap-backup', module: 'module-1', label: 'Capstone: backup schedule written' },
    { id: 'm1-cap-datafile', module: 'module-1', label: 'Capstone: lost datafile restore done in the lab, with timings' },
    { id: 'm1-cap-controlfile', module: 'module-1', label: 'Capstone: lost controlfile restore done in the lab, with timings' },
    { id: 'm1-cap-validate', module: 'module-1', label: 'Capstone: RESTORE VALIDATE run, proving the backup is good' },
    { id: 'm1-cap-story', module: 'module-1', label: 'Capstone: backup / recovery story in Situation, Task, Action, Result form' },
    { id: 'm1-fra-perf', module: 'module-1', label: 'FRA and backup performance: parallelism 1 vs 4 measured, FRA usage recorded' },
    { id: 'm1-rto-dr', module: 'module-1', label: 'Archived redo log recovery and disaster-recovery test timed against RTO/RPO' },
    // Module 2 — High Availability: Data Guard, RAC, ASM (11)
    { id: 'm2-lag', module: 'module-2', label: 'Data Guard lag diagnosis (simulation — no standby in the single-instance lab)' },
    { id: 'm2-decision', module: 'module-2', label: 'Switchover vs failover decision tree (planning exercise)' },
    { id: 'm2-rac-failure', module: 'module-2', label: 'RAC node failure simulation (10-step incident runbook)' },
    { id: 'm2-asm', module: 'module-2', label: 'ASM disk group design (conceptual)' },
    { id: 'm2-patching', module: 'module-2', label: 'Patching runbook (planning exercise)' },
    { id: 'm2-cap-tree', module: 'module-2', label: 'Capstone: switchover vs failover decision tree finished' },
    { id: 'm2-cap-lag', module: 'module-2', label: 'Capstone: lag diagnosis runbook finished, with verification steps for lag back to 0 seconds' },
    { id: 'm2-cap-patch', module: 'module-2', label: 'Capstone: patching runbook finished' },
    { id: 'm2-cap-stories', module: 'module-2', label: 'Capstone: two incident stories (Data Guard / failover, RAC / patching)' },
    { id: 'm2-broker-fsfo', module: 'module-2', label: 'Data Guard Broker walkthrough: standby redo logs, protection modes, Fast-Start Failover and observer plan' },
    { id: 'm2-services-asm', module: 'module-2', label: 'RAC services and Clusterware design + ASM failure-group and rebalance plan' },
    // Module 3 — Cloud DBA: AWS RDS Oracle, OCI, Migration (12)
    { id: 'm3-rds-create', module: 'module-3', label: 'Create a small RDS Oracle instance' },
    { id: 'm3-snapshot', module: 'module-3', label: 'Snapshot and restore to a new instance' },
    { id: 'm3-migrate', module: 'module-3', label: 'Migrate a schema to RDS with Data Pump' },
    { id: 'm3-multiaz', module: 'module-3', label: 'Multi-AZ failover on the RDS test instance and CloudWatch Database Insights' },
    { id: 'm3-compare', module: 'module-3', label: 'Comparison table: on-premises vs RDS vs OCI Autonomous' },
    { id: 'm3-cap-assess', module: 'module-3', label: 'Capstone: assessment checklist finished' },
    { id: 'm3-cap-migrate', module: 'module-3', label: 'Capstone: schema migrated to RDS, with matching row counts' },
    { id: 'm3-cap-cutover', module: 'module-3', label: 'Capstone: cutover plan written' },
    { id: 'm3-cap-rollback', module: 'module-3', label: 'Capstone: rollback plan written' },
    { id: 'm3-cap-lessons', module: 'module-3', label: 'Capstone: lessons learned written' },
    { id: 'm3-network-cloudwatch', module: 'module-3', label: 'AWS networking, IAM and CloudWatch: private subnets, security group, IAM role, alarms set' },
    { id: 'm3-oci-migration', module: 'module-3', label: 'OCI comparison + migration validation beyond row counts, cutover and rollback plan' },
    // Module 4 — Performance, Security & Automation (11)
    { id: 'm4-awr', module: 'module-4', label: 'AWR report generated, top 3 wait events explained' },
    { id: 'm4-slow-query', module: 'module-4', label: 'Slow query tuned, before and after recorded' },
    { id: 'm4-security', module: 'module-4', label: 'Security audit: least-privilege story' },
    { id: 'm4-plsql', module: 'module-4', label: 'PL/SQL reading practice' },
    { id: 'm4-automation', module: 'module-4', label: 'Automation: two scripts written' },
    { id: 'm4-cap-case', module: 'module-4', label: 'Capstone: performance case study finished' },
    { id: 'm4-cap-awr', module: 'module-4', label: 'Capstone: AWR before and after included' },
    { id: 'm4-cap-scripts', module: 'module-4', label: 'Capstone: 2 automation scripts finished and tested' },
    { id: 'm4-cap-stories', module: 'module-4', label: 'Capstone: 3 written stories finished' },
    { id: 'm4-plan-stats', module: 'module-4', label: 'Evidence-based performance diagnosis: plan, statistics, waits, blocking, TEMP/UNDO, TKPROF, baseline' },
    { id: 'm4-sec-auto', module: 'module-4', label: 'Security and automation depth: Unified Auditing, TDE prerequisites, credential handling, idempotent script' },
    // Final Capstone — End to End (6)
    { id: 'final-portfolio', module: 'final-capstone', label: 'Final Capstone: 4 runbooks combined into one portfolio' },
    { id: 'final-stories', module: 'final-capstone', label: 'Final Capstone: 3 written stories finished' },
    { id: 'final-mock-1', module: 'final-capstone', label: 'Mock interview — Round 1, Recruiter screen' },
    { id: 'final-mock-2', module: 'final-capstone', label: 'Mock interview — Round 2, Technical deep dive' },
    { id: 'final-mock-3', module: 'final-capstone', label: 'Mock interview — Round 3, Scenario / live lab' },
    { id: 'final-redo', module: 'final-capstone', label: 'Mock interview — weak answers re-done' }
  ];

  var MODULES = [
    { id: 'module-1', label: 'Module 1' },
    { id: 'module-2', label: 'Module 2' },
    { id: 'module-3', label: 'Module 3' },
    { id: 'module-4', label: 'Module 4' },
    { id: 'final-capstone', label: 'Final Capstone' }
  ];

  // Full display titles for the dashboard's current-module / continue link.
  var MODULE_TITLES = {
    'module-1': 'Module 1 — RMAN & Recovery',
    'module-2': 'Module 2 — High Availability',
    'module-3': 'Module 3 — Cloud DBA & Migration',
    'module-4': 'Module 4 — Performance, Security & Automation',
    'final-capstone': 'Final Capstone'
  };

  var TASK_BY_ID = {};
  TASK_REGISTRY.forEach(function (t) { TASK_BY_ID[t.id] = t; });

  // ---- Saved state: load with validation, never throw. ----
  function emptyState() {
    return { version: STATE_VERSION, tasks: {}, quizzes: {}, knowledge: {}, portfolio: {}, simulator: {} };
  }

  function load() {
    var parsed;
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return emptyState();
      parsed = JSON.parse(raw);
    } catch (e) {
      return emptyState();
    }
    // Reject non-object, array, or otherwise unusable saved values.
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return emptyState();
    }
    var state = emptyState();
    // Accept the pre-Phase-2 shape too ({ tasks: {...} } with no version
    // or quizzes key) so existing saved progress carries over.
    if (parsed.tasks && typeof parsed.tasks === 'object' && !Array.isArray(parsed.tasks)) {
      Object.keys(parsed.tasks).forEach(function (id) {
        // Ignore saved ids that are no longer in the registry: do not
        // crash, do not count them, and drop them on the next save.
        if (TASK_BY_ID[id]) state.tasks[id] = parsed.tasks[id] === true;
      });
    }
    // Quizzes are a separate bucket; Phase 7 owns its shape. Keep whatever
    // object is stored, without letting it affect lab progress.
    if (parsed.quizzes && typeof parsed.quizzes === 'object' && !Array.isArray(parsed.quizzes)) {
      state.quizzes = parsed.quizzes;
    }
    // Phase 7 buckets, same rule: keep stored objects, never let them
    // affect lab progress. Knowledge-check answers: { kcId: { qIdx: opt } }.
    // Portfolio checklists: { itemId: true/false }. Simulator results:
    // { simId: { completed, score, total, date } }.
    if (parsed.knowledge && typeof parsed.knowledge === 'object' && !Array.isArray(parsed.knowledge)) {
      Object.keys(parsed.knowledge).forEach(function (id) {
        if (parsed.knowledge[id] && typeof parsed.knowledge[id] === 'object') state.knowledge[id] = parsed.knowledge[id];
      });
    }
    if (parsed.portfolio && typeof parsed.portfolio === 'object' && !Array.isArray(parsed.portfolio)) {
      Object.keys(parsed.portfolio).forEach(function (id) {
        state.portfolio[id] = parsed.portfolio[id] === true;
      });
    }
    if (parsed.simulator && typeof parsed.simulator === 'object' && !Array.isArray(parsed.simulator)) {
      Object.keys(parsed.simulator).forEach(function (id) {
        if (parsed.simulator[id] && typeof parsed.simulator[id] === 'object') state.simulator[id] = parsed.simulator[id];
      });
    }
    return state;
  }

  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  var state = load();

  // ---- Derived counts: everything comes from the registry. ----
  function countDone() {
    var done = 0;
    TASK_REGISTRY.forEach(function (t) {
      if (state.tasks[t.id] === true) done++;
    });
    return done;
  }

  function moduleCounts(moduleId) {
    var total = 0;
    var done = 0;
    TASK_REGISTRY.forEach(function (t) {
      if (t.module === moduleId) {
        total++;
        if (state.tasks[t.id] === true) done++;
      }
    });
    return { done: done, total: total };
  }

  function updateProgress() {
    var total = TASK_REGISTRY.length;
    var done = countDone();
    var remaining = total - done;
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
    var remainingEl = document.getElementById('tasksRemaining');
    if (remainingEl) remainingEl.textContent = String(remaining);

    // Workshop complete only when every registry task is done.
    var workshopEl = document.getElementById('workshopComplete');
    if (workshopEl) workshopEl.hidden = !(total > 0 && done === total);

    // Per-module counts. A module is complete only when ALL its tasks
    // (labs and its capstone) are done.
    MODULES.forEach(function (mod) {
      var counts = moduleCounts(mod.id);
      var countEl = document.getElementById(mod.id + '-count');
      if (countEl) {
        countEl.textContent = counts.done + ' / ' + counts.total + ' done';
      }
      var badgeEl = document.getElementById(mod.id + '-complete');
      if (badgeEl) {
        badgeEl.hidden = !(counts.total > 0 && counts.done === counts.total);
      }
    });

    // ---- Dashboard (Phase 6): everything derived from the registry. ----
    // Per-module bars in the dashboard.
    MODULES.forEach(function (mod) {
      var counts = moduleCounts(mod.id);
      var pctM = counts.total ? Math.round((counts.done / counts.total) * 100) : 0;
      var barEl = document.getElementById('dash-' + mod.id + '-bar');
      if (barEl) barEl.setAttribute('aria-valuenow', String(pctM));
      var fillEl = document.getElementById('dash-' + mod.id + '-fill');
      if (fillEl) fillEl.style.width = pctM + '%';
      var dashCountEl = document.getElementById('dash-' + mod.id + '-count');
      if (dashCountEl) dashCountEl.textContent = counts.done + ' / ' + counts.total + ' done';
    });

    // Labs = all tasks in Modules 1-4 (labs plus module capstones).
    var labsTotal = 0;
    var labsDone = 0;
    TASK_REGISTRY.forEach(function (t) {
      if (t.module !== 'final-capstone') {
        labsTotal++;
        if (state.tasks[t.id] === true) labsDone++;
      }
    });
    var labsDoneEl = document.getElementById('labsDone');
    if (labsDoneEl) labsDoneEl.textContent = String(labsDone);
    var labsOutEl = document.getElementById('labsOutstanding');
    if (labsOutEl) labsOutEl.textContent = String(labsTotal - labsDone);
    var labsTotalEl = document.getElementById('labsTotal');
    if (labsTotalEl) labsTotalEl.textContent = String(labsTotal);

    // Final Capstone progress.
    var cap = moduleCounts('final-capstone');
    var capPct = cap.total ? Math.round((cap.done / cap.total) * 100) : 0;
    var capCountEl = document.getElementById('capstoneCount');
    if (capCountEl) capCountEl.textContent = cap.done + ' / ' + cap.total + ' done';
    var capFill = document.getElementById('capstoneFill');
    if (capFill) capFill.style.width = capPct + '%';
    var capBar = document.getElementById('capstoneBar');
    if (capBar) capBar.setAttribute('aria-valuenow', String(capPct));

    // Current module = first module (in order) with an incomplete task.
    var current = null;
    MODULES.forEach(function (mod) {
      var c = moduleCounts(mod.id);
      if (!current && c.done < c.total) current = mod;
    });
    var currentEl = document.getElementById('currentModule');
    var continueEl = document.getElementById('continueLink');
    if (current) {
      if (currentEl) currentEl.textContent = MODULE_TITLES[current.id];
      if (continueEl) {
        continueEl.setAttribute('href', '#' + current.id);
        continueEl.textContent = 'Continue: ' + MODULE_TITLES[current.id];
      }
    } else {
      if (currentEl) currentEl.textContent = 'Workshop complete';
      if (continueEl) {
        continueEl.setAttribute('href', '#done');
        continueEl.textContent = 'Workshop complete — review what done looks like';
      }
    }

    // Next recommended task = first incomplete task in registry order.
    var next = null;
    TASK_REGISTRY.forEach(function (t) {
      if (!next && state.tasks[t.id] !== true) next = t;
    });
    var nextEl = document.getElementById('nextTask');
    if (nextEl) {
      nextEl.textContent = '';
      if (next) {
        var link = document.createElement('a');
        link.href = '#' + next.module;
        link.textContent = next.label;
        nextEl.appendChild(link);
      } else {
        nextEl.textContent = 'All tasks complete.';
      }
    }
    updateAssessmentDashboard();
  }

  // Wire every checkbox to the shared progress state. Checkboxes whose id
  // is not in the registry are left alone (and never counted); registry
  // tasks with no matching checkbox are reported and count as not done.
  document.querySelectorAll('input[type="checkbox"][data-task]').forEach(function (box) {
    var id = box.getAttribute('data-task');
    if (!TASK_BY_ID[id]) return;
    if (state.tasks[id]) box.checked = true;
    box.addEventListener('change', function () {
      state.tasks[id] = box.checked;
      save(state);
      updateProgress();
    });
  });
  TASK_REGISTRY.forEach(function (t) {
    if (!document.querySelector('input[type="checkbox"][data-task="' + t.id + '"]')) {
      if (window.console && window.console.warn) {
        window.console.warn('Task in registry has no checkbox on the page: ' + t.id);
      }
    }
  });

  var resetBtn = document.getElementById('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (window.confirm('Reset the workshop? This clears all checkboxes, assessment results, knowledge-check answers, simulator results and portfolio checklists saved in this browser.')) {
        try { localStorage.removeItem(KEY); } catch (e) {}
        window.location.reload();
      }
    });
  }

  // ---- Code blocks: copy button + small syntax highlighter (Phase 6). ----
  // Copy always uses the original text captured before highlighting, so
  // highlighting can never change what lands on the clipboard.
  function copyText(text, btn) {
    function done() {
      btn.textContent = 'Copied';
      btn.classList.add('copied');
      btn.setAttribute('aria-label', 'Copied to clipboard');
      setTimeout(function () {
        btn.textContent = 'Copy';
        btn.classList.remove('copied');
        btn.setAttribute('aria-label', btn.getAttribute('data-copy-label') || 'Copy to clipboard');
      }, 2000);
    }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) done();
      } catch (e) {}
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  var HIGHLIGHT_KEYWORDS = ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'INSERT', 'INTO', 'UPDATE', 'DELETE', 'CREATE', 'ALTER', 'DROP', 'TABLE', 'INDEX', 'VIEW', 'BACKUP', 'RESTORE', 'RECOVER', 'CONFIGURE', 'SHOW', 'LIST', 'REPORT', 'VALIDATE', 'STARTUP', 'SHUTDOWN', 'MOUNT', 'NOMOUNT', 'OPEN', 'RESETLOGS', 'FORCE', 'IMMEDIATE', 'SET', 'UNTIL', 'SEQUENCE', 'GROUP', 'ORDER', 'BY', 'FETCH', 'FIRST', 'ROWS', 'ONLY', 'AS', 'ON', 'OFF', 'IN', 'IS', 'NULL', 'LIKE', 'BETWEEN', 'EXISTS', 'UNION', 'ALL', 'DISTINCT', 'COUNT', 'SUM', 'AVG', 'MAX', 'MIN', 'DATABASE', 'DATAFILE', 'TABLESPACE', 'CONTROLFILE', 'SPFILE', 'ARCHIVELOG', 'PLUS', 'LEVEL', 'INCREMENTAL', 'CUMULATIVE', 'DIFFERENTIAL', 'PARALLELISM', 'DEVICE', 'TYPE', 'DISK', 'CHANNEL', 'RUN', 'ALLOCATE', 'RELEASE', 'CROSSCHECK', 'OBSOLETE', 'NEED', 'SUMMARY', 'COMPLETE', 'TIME', 'CHECK', 'ADD', 'FAILGROUP', 'REBALANCE', 'POWER', 'ENABLE', 'DISABLE', 'START', 'STOP', 'EDIT', 'PROPERTY', 'MODE', 'FAILOVER', 'OBSERVER', 'SWITCHOVER'];

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Highlight keywords, comments and strings only. Prompts (RMAN&gt;,
  // SQL&gt;, DGMGRL&gt;, $) get their own colour. Operates on escaped text
  // line by line; the token regex consumes strings and comments before
  // keywords, so a keyword inside a string or comment is never coloured
  // as a keyword. Returns the highlighted HTML for the original text.
  function highlightCode(codeEl, isShell) {
    var raw = codeEl.textContent;
    var kw = '\\b(?:' + HIGHLIGHT_KEYWORDS.join('|') + ')\\b';
    var tokenRe = isShell
      ? new RegExp('("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\']|\'\')*\'|--[^\\n]*|#[^\\n]*|' + kw + ')', 'g')
      : new RegExp('(\'(?:[^\']|\'\')*\'|--[^\\n]*|' + kw + ')', 'g');
    var lines = escapeHtml(raw).split('\n');
    var out = lines.map(function (line) {
      var prompt = '';
      var m = line.match(/^(RMAN&gt;|SQL&gt;|DGMGRL&gt;|\$)(.*)$/);
      if (m) {
        prompt = '<span class="tok-prompt">' + m[1] + '</span>';
        line = m[2];
      }
      line = line.replace(tokenRe, function (tok) {
        if (tok.charAt(0) === "'" || tok.charAt(0) === '"') return '<span class="tok-str">' + tok + '</span>';
        if (tok.slice(0, 2) === '--' || tok.charAt(0) === '#') return '<span class="tok-com">' + tok + '</span>';
        return '<span class="tok-kw">' + tok + '</span>';
      });
      return prompt + line;
    });
    codeEl.innerHTML = out.join('\n');
  }

  document.querySelectorAll('figure.code-block').forEach(function (fig) {
    var codeEl = fig.querySelector('code');
    var preEl = fig.querySelector('pre');
    var btn = fig.querySelector('.copy-btn');
    if (!btn) return;
    var target = codeEl || preEl;
    if (!target) return;
    var original = target.textContent;
    btn.setAttribute('data-copy-label', btn.getAttribute('aria-label') || 'Copy to clipboard');
    btn.addEventListener('click', function () { copyText(original, btn); });
    if (codeEl && !fig.classList.contains('output-block')) {
      var env = fig.getAttribute('data-env') || '';
      var isShell = /shell|AWS CLI|ASMCMD/i.test(env);
      try {
        highlightCode(codeEl, isShell);
      } catch (e) {
        // Highlighting is cosmetic: if it ever fails, leave plain text.
        codeEl.textContent = original;
      }
    }
  });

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

  // Fallback: never leave a card invisible if the observer misfires
  // (for example an anchor jump in a browser that does not deliver
  // observer callbacks for it). Reveals any card in or near the
  // viewport; cards further down still reveal when scrolled to.
  function revealInView() {
    var vh = window.innerHeight || 0;
    cards.forEach(function (c) {
      if (c.classList.contains('visible')) return;
      var r = c.getBoundingClientRect();
      if (r.top < vh + 200 && r.bottom > -200) c.classList.add('visible');
    });
  }
  var revealTicking = false;
  function revealSoon() {
    if (revealTicking) return;
    revealTicking = true;
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () { revealTicking = false; revealInView(); });
    } else {
      revealTicking = false;
      revealInView();
    }
  }
  window.addEventListener('scroll', revealSoon, { passive: true });
  window.addEventListener('hashchange', revealSoon);
  window.addEventListener('resize', revealSoon);
  setTimeout(revealInView, 600);
  setTimeout(revealInView, 2000);

  // ---- Phase 7: interactive knowledge checks. ----
  // One entry per written knowledge-check block already on the page.
  // Every question, answer and explanation is grounded ONLY in content
  // already on the page (lesson text, lab details, expected output).
  // `whyWrong` parallels `options`; the entry at the correct index is ''.
  // Two written questions could not be turned into a fair multiple-choice
  // question (the page does not give a single unambiguous answer), so they
  // stay as written reflection prompts (type 'reflection').
  var KNOWLEDGE_CHECKS = [
    {
      id: 'kc-m1-fra', lesson: '#m1-fra', lessonLabel: 'FRA management and backup performance (Module 1)',
      questions: [
        { type: 'mcq',
          q: 'Your backup takes 3 hours with parallelism 1 and 2 hours with parallelism 4, but 1 hour 55 minutes with parallelism 8. What do you conclude, and what do you check next?',
          options: [
            'Parallelism 8 is broken — go back to parallelism 1 and never change it again.',
            'Keep raising parallelism: every extra channel always shortens the backup by the same amount.',
            'Parallelism helped up to 4 channels; past that point the disk, CPU and I/O path underneath is the limit, so measure where the time goes before raising it further.',
            'The backup is corrupt — a backup that does not scale linearly with parallelism cannot be trusted.'
          ],
          correct: 2,
          why: 'The lesson says more channels split the work across more datafiles, but only up to the limit of the disk, CPU and I/O path underneath — raising parallelism past that point adds overhead without shortening the backup, so the only honest answer is to measure it. Going from 4 to 8 channels saved only 5 minutes, which is exactly that limit showing up.',
          whyWrong: [
            'Nothing in the lesson says parallelism 8 is broken; it says the gain flattens out past the limit of the underlying I/O path, and the fix is to measure, not to retreat to 1.',
            'The numbers disprove this: 4 channels saved an hour, 8 channels saved only 5 more minutes. The lesson says more channels help only up to the limit of the disk, CPU and I/O path.',
            '',
            'Slow scaling is not corruption. The lesson treats VALIDATE / RESTORE VALIDATE as the corruption check, not the backup timing.'
          ] },
        { type: 'mcq',
          q: 'The FRA is 95% full and the alert log reports archiving errors. Which of these must you NOT do?',
          options: [
            'Run REPORT OBSOLETE in RMAN and delete the obsolete backups with DELETE OBSOLETE.',
            'Enlarge the FRA by raising DB_RECOVERY_FILE_DEST_SIZE.',
            'Delete backup files by hand from the operating system to free space quickly.',
            'Check v$recovery_file_dest to see space used against space limit.'
          ],
          correct: 2,
          why: 'The FRA lab states it twice: delete obsolete backups only with RMAN DELETE OBSOLETE, never by hand. Deleting backup files from the operating system leaves the RMAN repository believing the backups still exist, so restores then fail on files that are gone.',
          whyWrong: [
            'This is one of the safe ways the lesson names: REPORT OBSOLETE lists backups outside the retention policy and DELETE OBSOLETE removes them through RMAN.',
            'Enlarging the FRA is a safe way to reclaim headroom — the lesson names the FRA size parameter DB_RECOVERY_FILE_DEST_SIZE.',
            '',
            'This is the right diagnostic: the FRA query shows space used against space limit, which is how you confirm the FRA is the problem.'
          ] },
        { type: 'mcq',
          q: 'What does CONFIGURE RETENTION POLICY TO RECOVERY WINDOW OF 7 DAYS; mean for a backup taken 10 days ago?',
          options: [
            'The backup is kept forever because it is the oldest one.',
            'The backup is outside the recovery window, so it is obsolete and can be listed with REPORT OBSOLETE.',
            'The backup automatically becomes the level 0 backup for the next incremental.',
            'RMAN deletes it immediately, without any further command.'
          ],
          correct: 1,
          why: 'The lesson says retention (a recovery window or a redundancy count) decides which backups RMAN keeps, and backups outside the policy are obsolete and can be listed with REPORT OBSOLETE. A 10-day-old backup is outside a 7-day recovery window, so it is obsolete.',
          whyWrong: [
            'A recovery window keeps backups only as far back as the window reaches; it does not keep the oldest backup forever.',
            '',
            'Retention does not change what a backup is. A level 0 backup is a full backup; the retention policy only decides whether RMAN still needs to keep it.',
            'Obsolete and deleted are different steps. REPORT OBSOLETE lists obsolete backups; deletion is a separate DELETE OBSOLETE step, which the lab tells you not to run until you have checked what it would remove.'
          ] }
      ]
    },
    {
      id: 'kc-m1-rto', lesson: '#m1-rto', lessonLabel: 'Archived redo log recovery, RTO/RPO and disaster-recovery testing (Module 1)',
      questions: [
        { type: 'reflection',
          q: 'Recovery stops with an archived log missing. List, in order, the three things you try before you accept incomplete recovery.',
          note: 'Kept as a written prompt: the lesson gives the first step and the last resort, but does not list three ordered steps. The lesson says: if a needed log is not on disk, restore it first — RMAN can restore archived logs from backup (RESTORE ARCHIVELOG), and RECOVER DATABASE then applies them. If a log is genuinely unrecoverable, the database can only be opened up to the last available log (incomplete recovery with UNTIL), and the data after that point is lost. Write your ordered list in your recovery runbook and check it against the archived-redo lab detail.' },
        { type: 'mcq',
          q: 'Your RPO is 15 minutes and the last good archived log is 40 minutes old. How much data is lost, and what do you tell the business?',
          options: [
            'No data is lost — the RPO guarantees recovery to 15 minutes ago.',
            '15 minutes of data is lost, which is exactly the RPO, so nothing needs to be said.',
            'Up to 40 minutes of data is lost: recovery can only reach the last available log, so the RPO of 15 minutes is missed and the business must be told the recovery point is 40 minutes back.',
            'All data since the last full backup is lost, because archived logs are only used for complete recovery.'
          ],
          correct: 2,
          why: 'The lesson says that if a log is genuinely unrecoverable, the database can only be opened up to the last available log, and the data after that point is lost — and that loss is exactly what the RPO measures. The last good log is 40 minutes old, so up to 40 minutes of transactions are lost, which misses a 15-minute RPO by 25 minutes.',
          whyWrong: [
            'The RPO is a target, not a guarantee. It states how much loss is acceptable; it does not create the missing log.',
            '15 minutes is the target, not the loss. The loss is measured from the last available log, which is 40 minutes old.',
            '',
            'Only the data after the last available log is lost, not everything since the backup. The lesson says recovery stops at the last available log — everything up to that log is recoverable.'
          ] },
        { type: 'mcq',
          q: 'A disaster-recovery test restores the backup but never opens the database or runs a query. What does it prove, and what does it not prove?',
          options: [
            'It proves the DR plan works end to end, including the RTO.',
            'It proves only that the backup pieces can be read back and restored; it does not prove the database opens, is usable, or meets the RTO and RPO.',
            'It proves the RPO is met, because the restore reached the latest backup.',
            'It proves nothing at all, not even that the backup is readable.'
          ],
          correct: 1,
          why: 'The lesson defines a DR test as: restore the backup to a disposable system, recover it, open it, run the verification queries, and record every step’s timing — and adds that a DR test that restores nothing proves nothing. A test that stops after the restore has shown the pieces are readable, but has not shown the database opens, passes verification, or meets the timed RTO/RPO targets.',
          whyWrong: [
            'End to end means detect, restore, recover, open and verify, with timings. A restore-only test has not done the open, verify or timing steps.',
            '',
            'The RPO is about the recovery point — how far back the last available log reaches — which a restore alone does not measure. The RPO verdict needs the log sequence numbers and the timed test.',
            'It does prove something: the backup pieces exist and can be read back. That is the same proof RESTORE VALIDATE gives. What it does not prove is the open, the verification queries and the timings.'
          ] }
      ]
    },
    {
      id: 'kc-m2-broker', lesson: '#m2-broker', lessonLabel: 'Data Guard Broker, standby redo logs, protection modes, Fast-Start Failover and the observer (Module 2)',
      questions: [
        { type: 'mcq',
          q: 'The primary has 3 online redo log groups per thread. How many standby redo log groups do you need per thread, and why one more?',
          options: [
            '3 — the standby needs exactly the same number as the primary.',
            '4 — one more than the primary, so the standby never runs out of a log to write to while the primary keeps writing.',
            '2 — the standby writes less redo than the primary, so it needs fewer groups.',
            '6 — double the primary’s count, because the standby applies redo twice.'
          ],
          correct: 1,
          why: 'The lesson states the sizing rule exactly: one more standby redo log group per thread than the primary has online redo log groups, at the same size as the primary’s logs, so the standby never runs out of a log to write to while the primary keeps writing.',
          whyWrong: [
            'Equal counts leave the standby one log short: while the standby is writing to one group and the primary keeps writing, the standby can run out of a free group. That is why the rule is one more, not the same.',
            '',
            'The standby receives all of the primary’s redo, so it does not need fewer groups — it needs one more, for the reason in the correct answer.',
            'The standby applies each redo record once, not twice, and the sizing rule is one more per thread, not double.'
          ] },
        { type: 'mcq',
          q: 'Maximum Performance vs Maximum Availability: a failover happens at 3am. What is different about the data afterwards, and what did each mode cost you before the failure?',
          options: [
            'Nothing is different — both modes guarantee no data loss.',
            'With Maximum Performance, committed transactions can be lost in a failover, because redo is shipped asynchronously and the primary never waits; with Maximum Availability, no committed transaction is lost while a standby was available, but if the standby becomes unavailable, commits pause only until the NET_TIMEOUT threshold, after which the primary continues (temporarily operating as if in Maximum Performance) — it does not shut down.',
            'With Maximum Performance nothing is lost, but with Maximum Availability the primary shuts down on any standby outage.',
            'Maximum Availability loses data and Maximum Performance does not — the names are the other way round from what they sound like.'
          ],
          correct: 1,
          why: 'The lesson says Maximum Performance (the default) ships redo asynchronously — the primary never waits, but committed transactions can be lost in a failover — while Maximum Availability requires redo to be written to at least one standby before the primary commits, so no committed transaction is lost while a standby is available, but if the standby becomes unavailable, commits pause only until the NET_TIMEOUT threshold, after which the primary continues (temporarily operating as if in Maximum Performance) — it does not shut down.',
          whyWrong: [
            'The two modes exist precisely because they differ on data loss. Only the higher modes guarantee no committed-transaction loss.',
            '',
            'This describes Maximum Protection, not Maximum Availability: Maximum Protection is the same no-loss guarantee with a harder edge — if the primary cannot write redo to at least one standby, the primary shuts down rather than risk data loss. Maximum Availability pauses commits until NET_TIMEOUT and then continues; it does not shut the primary down.',
            'The names match the behaviour: Maximum Performance prioritises the primary never waiting, and accepts possible loss; Maximum Availability prioritises no loss while a standby is available, and accepts that commits pause until NET_TIMEOUT and the no-loss guarantee is lost while the standby is unavailable.'
          ] },
        { type: 'mcq',
          q: 'The observer host is down for maintenance and the primary host fails. Does the standby take over on its own? What do you do?',
          options: [
            'Yes — Fast-Start Failover works without the observer once it has been enabled.',
            'Yes, after a short delay, because the broker notices the primary is gone.',
            'No — without the observer there is no automatic failover: the standby waits, and a human must decide and perform the failover.',
            'No — the standby shuts itself down to protect the data, and the primary must be repaired first.'
          ],
          correct: 2,
          why: 'The lesson says the observer is a separate DGMGRL process on a host that is neither the primary nor the standby, and when the primary is gone and the conditions are met it tells the standby to take over. It then states the consequence directly: if the observer is down, there is no automatic failover — the standby waits, and a human must decide.',
          whyWrong: [
            'Fast-Start Failover is the automation, and the observer is the component that makes the decision. The lesson says the observer is what watches both databases and triggers the failover.',
            'The broker monitors the configuration, but the automatic failover decision belongs to the observer. With the observer down, nothing triggers the standby to take over.',
            '',
            'The standby does not shut itself down in this case. The lesson says the standby waits for a human decision — the data is safe on the standby, it is the automatic takeover that is missing.'
          ] }
      ]
    },
    {
      id: 'kc-m2-rac', lesson: '#m2-rac', lessonLabel: 'RAC services and workload placement, Clusterware components, OCR and voting files (Module 2)',
      questions: [
        { type: 'mcq',
          q: 'A service has preferred instances node 1 and node 2, and available instance node 3. Node 1 fails. Where does the service run, and what happens to sessions that were on node 1?',
          options: [
            'The service moves to node 3 immediately, because node 3 is the available instance.',
            'The service stops until node 1 comes back — a service cannot run on a non-preferred instance.',
            'The service keeps running on node 2, the other preferred instance; what happens to node 1’s sessions depends on the service’s failover policy — a session can only fail over if the service it connected through is configured for it.',
            'The service runs on all three nodes at once, so nothing is lost.'
          ],
          correct: 2,
          why: 'The lesson says preferred instances run a service normally and available instances take it over when a preferred instance fails. Node 2 is still a preferred instance, so the service runs there; node 3 only takes over if both preferred instances fail. For sessions, the lesson says the failover policy decides what happens, and a session can only fail over if the service is configured for it.',
          whyWrong: [
            'Node 3 is the available instance: it takes over only when a preferred instance fails and no other preferred instance can run the service. Node 2 is still up and preferred.',
            'A service does not stop because one preferred instance failed — that is the point of preferred and available instances. The surviving preferred instance keeps serving.',
            '',
            'A service runs on its preferred instances, not on every node. Node 3 is available, not preferred, so it does not run the service while node 2 is up.'
          ] },
        { type: 'mcq',
          q: 'ocrcheck reports the OCR is corrupt. Can the databases still serve users?',
          options: [
            'Yes — the OCR only stores historical statistics, so the databases are unaffected.',
            'Yes, but read-only: the cluster keeps serving while the OCR is rebuilt in the background.',
            'No — the OCR stores the cluster configuration (nodes, resources, services), and losing it means the cluster cannot start its resources.',
            'Yes — the voting files take over the OCR’s job automatically.'
          ],
          correct: 2,
          why: 'The lesson says the Oracle Cluster Registry (OCR) stores the cluster configuration — nodes, resources, services — and that losing the OCR means the cluster cannot start its resources. If the cluster cannot start its resources, the databases on it cannot serve users.',
          whyWrong: [
            'The OCR is the cluster configuration store, not a statistics store. The lesson lists what it holds: nodes, resources and services.',
            'Nothing in the lesson says a corrupt OCR degrades to read-only. Losing the OCR means the cluster cannot start its resources at all.',
            '',
            'Voting files and the OCR do different jobs: voting files record which nodes are alive so the cluster can keep a quorum; they do not store the cluster configuration, so they cannot take over the OCR’s job.'
          ] },
        { type: 'mcq',
          q: 'A node is evicted. Why do you check the Clusterware logs before the database alert log?',
          options: [
            'Because the database alert log is deleted when a node is evicted.',
            'Because node eviction is a Clusterware event first, and the database alert log only shows the consequence.',
            'Because Clusterware logs are shorter and faster to open.',
            'Because the database alert log never records evictions at all.'
          ],
          correct: 1,
          why: 'The lesson states it directly: the first checks after an eviction are Clusterware checks (crsctl check cluster, crsctl stat res -t, ocrcheck, crsctl query css votedisk), not database checks — node eviction is a Clusterware event first, and the database alert log only shows the consequence.',
          whyWrong: [
            'The alert log is not deleted on eviction. The lesson’s point is about order — Clusterware first — not about a missing log.',
            '',
            'Speed of opening is not the reason. The reason is that the eviction happened in Clusterware, so the cause is in the Clusterware logs; the database log shows what happened to the database afterwards.',
            'The alert log does show the consequence of the eviction. The lesson says it shows the consequence — which is why it is read second, not skipped.'
          ] }
      ]
    },
    {
      id: 'kc-m2-asm', lesson: '#m2-asm', lessonLabel: 'ASM redundancy, failure groups and rebalancing (Module 2)',
      questions: [
        { type: 'mcq',
          q: 'A disk group has 100 TB raw in normal redundancy. How much usable space is there, and what changes if one disk fails?',
          options: [
            '100 TB usable; a disk failure loses the data on that disk.',
            'About 50 TB usable — raw space divided by the mirror count of 2; if one disk fails, the surviving mirror still serves the data and ASM rebalances.',
            'About 33 TB usable, because normal redundancy keeps three copies.',
            '200 TB usable, because mirroring doubles the capacity.'
          ],
          correct: 1,
          why: 'The lesson says normal redundancy keeps two copies of every extent, and usable space is raw space divided by the mirror count, so a normal-redundancy group gives roughly half its raw capacity. The second copy is the point of mirroring: one disk failing leaves the other copy serving the data.',
          whyWrong: [
            'Raw capacity is not usable capacity when every extent is mirrored. The lesson says usable space is raw space divided by the mirror count.',
            '',
            'Three copies is high redundancy, not normal. Normal redundancy keeps two copies, so 100 TB raw gives about 50 TB usable.',
            'Mirroring costs space, it does not create it. Two copies of every extent means half the raw capacity is usable, not double.'
          ] },
        { type: 'mcq',
          q: 'Two disks share a controller and sit in different failure groups. A controller fails. What happens to the data, and why is the design wrong?',
          options: [
            'Nothing is lost — the two failure groups protect each other.',
            'Both copies of an extent can be lost, because ASM never places two copies of the same extent in the same failure group — and these two disks share one failure mode, so they belong in the same failure group.',
            'Only the data on the first disk is lost; the second disk’s copy is safe because it is in a different group.',
            'ASM rebuilds the lost data from the fast recovery area.'
          ],
          correct: 1,
          why: 'The lesson says a failure group is a set of disks that share a failure mode — the same controller, rack or shelf — and ASM never places two copies of the same extent in the same failure group, so one failed controller takes at most one copy. Two disks on one controller in different groups break that rule: the controller failure takes both copies.',
          whyWrong: [
            'Different group names do not help when the disks share the failure mode. The grouping is wrong precisely because the shared controller was not reflected in it.',
            '',
            'Both disks sit behind the same failed controller, so both are gone. The lesson’s rule exists so that one failed controller takes at most one copy — that only works when disks sharing a controller are in the same failure group.',
            'The fast recovery area holds archived redo logs, backups and flashback logs. It is not a source ASM uses to rebuild mirrored extents, and the lesson never says it is.'
          ] },
        { type: 'mcq',
          q: 'Rebalance power 1 vs power 11: what is faster, what does it cost the running database, and when would you pick each?',
          options: [
            'Power 1 is faster and cheaper; power 11 is only for emergencies.',
            'Power 11 finishes faster but steals I/O from the running database; power 1 is slower but gentler — so a high-power rebalance is a change to schedule outside peak hours, not a background task.',
            'Power makes no difference to speed; it only changes how much space the rebalance uses.',
            'Power 11 is always the right choice, because rebalancing never affects users.'
          ],
          correct: 1,
          why: 'The lesson says rebalancing moves extents until they are evenly spread again, at a speed set by the rebalance power — higher power finishes faster but steals I/O from the running database, so a rebalance during peak hours is a change to schedule, not a background task.',
          whyWrong: [
            'Higher power is faster, not slower. The lesson says the power setting trades speed against I/O taken from the running database.',
            '',
            'Power sets the rebalance speed directly. It does not change the space used — the extents being moved are the same either way.',
            'The lesson says the opposite: a high-power rebalance steals I/O from the running database, which is why it must be scheduled, not run blindly at peak hours.'
          ] }
      ]
    },

    {
      id: 'kc-m3-network', lesson: '#m3-network', lessonLabel: 'AWS networking — VPC, subnets and security groups — and IAM fundamentals (Module 3)',
      questions: [
        { type: 'reflection',
          q: 'An RDS instance is healthy but the app cannot connect. List, in order, the four things you check.',
          note: 'Kept as a written prompt: the lesson names three checks in order — the security group first, then the subnet placement, then the endpoint — and the written question asks for four. The fourth check to add from the same topic is the DB subnet group: a DB subnet group is a set of subnets in different Availability Zones that an RDS instance can use, and the instance must sit in subnets the application can reach. Write your four-step list in your runbook in the lesson’s order.' },
        { type: 'mcq',
          q: 'A security group allows port 1521 from 0.0.0.0/0. What is wrong with that, and what should the rule be instead?',
          options: [
            'Nothing — allowing 1521 from everywhere is the recommended setting for a production database.',
            'It blocks all traffic, because 0.0.0.0/0 means “no source”.',
            'It allows the whole internet to reach the database on the Oracle listener port; the rule should allow port 1521 from the application or lab host only, never from everywhere.',
            'It only affects outbound traffic, so inbound connections are still safe.'
          ],
          correct: 2,
          why: 'The lesson says a security group is a stateful virtual firewall whose inbound rules say which source, on which port, may connect — for Oracle, port 1521 from the application or lab host only, never from everywhere. 0.0.0.0/0 means every source on the internet, so the rule exposes the database to everyone.',
          whyWrong: [
            'The lesson says the opposite: a production database sits in private subnets with public access off, and port 1521 is allowed from the application or lab host only.',
            '0.0.0.0/0 means all sources, not no source. The rule allows everyone in; it does not block traffic.',
            '',
            'Security-group inbound rules control who may connect to the instance. A rule allowing 1521 from 0.0.0.0/0 is an inbound rule that lets the whole internet in.'
          ] },
        { type: 'mcq',
          q: 'A colleague asks for your AWS access key to run a migration. What do you do instead, and why?',
          options: [
            'Share the key, then rotate it after the migration — sharing is fine if it is temporary.',
            'Share the AWS root password instead, because the root account cannot be locked out.',
            'Do not share your key. Give the colleague their own IAM identity with only the permissions the migration needs (least privilege); services get permissions through roles, not through shared keys.',
            'Put the key in the migration script so the colleague does not need to ask again.'
          ],
          correct: 2,
          why: 'The lesson says the rule is least privilege — a DBA who provisions RDS instances needs RDS permissions, not full administrator access — never use the AWS root account for daily work, and never put access keys in code, notes or screenshots. Services get permissions through roles, not through keys, and the role that lets RDS read a dump file from S3 in the Data Pump lab is the example.',
          whyWrong: [
            'Sharing a key gives the colleague your identity and your permissions, and a rotated key does not undo what was done with it. The lesson’s rule is that each person has their own identity with only the permissions they need.',
            'The lesson says never use the AWS root account for daily work. Sharing the root password is worse than sharing a key, not an alternative to it.',
            '',
            'The lesson forbids this twice over: never put access keys in code, notes or screenshots. A key in a script is shared with everyone who can read the script.'
          ] }
      ]
    },
    {
      id: 'kc-m3-rds', lesson: '#m3-rds', lessonLabel: 'RDS architecture and limitations, backups, snapshots, restore and Multi-AZ behaviour (Module 3)',
      questions: [
        { type: 'mcq',
          q: 'A table is dropped by mistake on a Multi-AZ instance. Does Multi-AZ help? What do you restore from, and what does the restore create?',
          options: [
            'Yes — the Multi-AZ standby still has the table, so fail over and it comes back.',
            'Yes — Multi-AZ keeps a second copy of every table, so the drop is undone automatically.',
            'No — Multi-AZ protects against an Availability Zone or host failure only; a dropped table needs a backup or snapshot, and point-in-time restore creates a new instance, never overwriting the original.',
            'No — but you can restore by overwriting the original instance in place from its automated backup.'
          ],
          correct: 2,
          why: 'The lesson says Multi-AZ is high availability, not disaster recovery and not a backup, and that it does not protect against a dropped table, a bad deployment, a region-wide event or a logic error — those need backups and snapshots. Automated backups, together with the transaction logs, allow point-in-time restore — to a new instance, never by overwriting the original.',
          whyWrong: [
            'The standby is a synchronous copy of the primary, so the drop is replicated to it as well. Multi-AZ protects against host or Availability Zone failure, not against a command that deletes data.',
            'Multi-AZ keeps a standby instance, not a second copy of each table that survives a drop. A drop is a logical change, and the lesson says Multi-AZ does not protect against it.',
            '',
            'Point-in-time restore on RDS creates a new instance. The lesson states this explicitly: restore is to a new instance, never by overwriting the original.'
          ] },
        { type: 'mcq',
          q: 'Automated backup vs manual snapshot: which one do you take before a risky schema change, and why?',
          options: [
            'An automated backup — it is a point-in-time copy you keep until you delete it.',
            'A manual DB snapshot — it is a point-in-time copy you keep until you delete it, and it survives the instance it was taken from, so it is the right tool before a risky change.',
            'Neither — Multi-AZ is the backup, so no snapshot is needed before a change.',
            'A manual snapshot — because it overwrites the original instance when you restore it.'
          ],
          correct: 1,
          why: 'The lesson says a manual DB snapshot is a point-in-time copy you keep until you delete it, and it is the right tool before a risky change because it survives the instance it was taken from. Automated backups run on a schedule with a configurable retention period (up to 35 days) and are for point-in-time restore, not for holding a pre-change copy you control.',
          whyWrong: [
            'That description is the manual snapshot, not the automated backup. Automated backups run on a schedule with a retention period of up to 35 days; the copy you keep until you delete it is the manual snapshot.',
            '',
            'The lesson says the opposite: Multi-AZ is high availability, not a backup. A team that treats a Multi-AZ standby as its backup has no backup.',
            'A restore creates a new instance; it never overwrites the original. The lesson states this for point-in-time restore, and the same “new instance” rule is what the snapshot lab records.'
          ] },
        { type: 'mcq',
          q: 'An application needs a database feature that requires SYSDBA. What do you tell the app team, and what are the alternatives?',
          options: [
            'Grant SYSDBA from the RDS master user — the master user can grant anything.',
            'Tell them RDS does not offer SYSDBA, no operating-system access, and no direct file access; the alternatives are EC2 Oracle or OCI Base Database Service, where you manage the database yourself.',
            'Enable SYSDBA with a parameter group change and restart the instance.',
            'Tell them to use the RDS master user — it is SYSDBA under a different name.'
          ],
          correct: 1,
          why: 'The lesson lists what you lose on RDS compared with running Oracle yourself: no SYSDBA, no operating-system access, no direct file access, a restricted set of parameters and features. The OCI topic adds that Base Database Service is the closest OCI equivalent to running Oracle yourself and the natural target for a lift-and-shift that needs SYSDBA or features RDS does not offer.',
          whyWrong: [
            'The RDS master user is a powerful user, but it is not SYSDBA, and it cannot grant a privilege RDS does not offer. The lesson lists “no SYSDBA” as an RDS limitation.',
            '',
            'A parameter group changes database parameters; it cannot add SYSDBA, operating-system access or direct file access. Those are RDS platform limits, not parameter settings.',
            'The master user is not SYSDBA under another name. The lesson is explicit that RDS offers no SYSDBA.'
          ] }
      ]
    },
    {
      id: 'kc-m3-cloudwatch', lesson: '#m3-cloudwatch', lessonLabel: 'Monitoring and CloudWatch (Module 3)',
      questions: [
        { type: 'mcq',
          q: 'FreeStorageSpace has fallen 10% a day for five days. What do you do today, and what do you plan for next week?',
          options: [
            'Do nothing — storage autoscaling always saves the instance, so the trend does not matter.',
            'Investigate what is growing and add or free storage now: at this rate the database stops writing in about five days, and a database that runs out of storage stops writing.',
            'Restart the instance — a restart reclaims the used storage.',
            'Delete the CloudWatch alarm so it stops paging about storage.'
          ],
          correct: 1,
          why: 'The lesson says a database that runs out of storage stops writing, and CloudWatch is what tells you days in advance — if the alarm exists. FreeStorageSpace is named as one of the three alarms to set on day one. Five days at 10% a day means half the storage is gone, so the remaining half lasts about five more days: the fix belongs today, not next week.',
          whyWrong: [
            'Storage autoscaling is listed in the module as a feature to learn about, not as a guarantee that the instance can never run out. The lesson’s warning is that a database that runs out of storage stops writing.',
            '',
            'A restart does not reclaim database storage. The used space is data, backups and logs — it is freed by removing data or adding storage, not by restarting.',
            'Deleting the alarm removes the warning, not the problem. The lesson says an alarm that pages nobody is decoration — the fix is a notification action, not silence.'
          ] },
        { type: 'mcq',
          q: 'CloudWatch shows CPU at 95%. Which view tells you which query or wait is causing it?',
          options: [
            'The security group — it lists the queries running on the instance.',
            'The DB subnet group — it shows CPU per Availability Zone.',
            'CloudWatch Database Insights — it shows database load by wait event and the top SQL contributing to it.',
            'The automated backup schedule — it shows which query ran last.'
          ],
          correct: 2,
          why: 'The lesson draws the line exactly: CloudWatch tells you something is wrong and how bad it is; CloudWatch Database Insights tells you which query or wait is causing it, because it shows database load by wait event and dimension and the top SQL contributing to it. The execution plan (Module 4) then tells you why.',
          whyWrong: [
            'A security group is a firewall: it says who may connect on which port. It has no view of queries or CPU.',
            'A DB subnet group is a set of subnets an RDS instance can use. It says nothing about CPU or queries.',
            '',
            'The backup schedule says when automated backups run. It does not show load by wait event or top SQL.'
          ] },
        { type: 'mcq',
          q: 'An alarm fires at 3am and nobody is paged. Is the monitoring working? What is missing?',
          options: [
            'Yes — the alarm firing proves the monitoring works.',
            'Yes — CloudWatch pages the on-call DBA automatically when any alarm fires.',
            'No — an alarm that pages nobody is decoration. Alarms send notifications (usually through SNS to email) and need a threshold, an evaluation period and an action; the notification action is missing.',
            'No — CloudWatch only works during business hours, so a 3am alarm can never page anyone.'
          ],
          correct: 2,
          why: 'The lesson says alarms send notifications — usually through SNS to email — and are set with a threshold, an evaluation period and an action, and then adds the rule: an alarm that pages nobody is decoration. An alarm that fires with no notification action is not working monitoring.',
          whyWrong: [
            'Firing is only half the job. The lesson says an alarm is set with a threshold, an evaluation period and an action — the action is what notifies someone.',
            'CloudWatch does not page anyone by itself. The notification goes through the action configured on the alarm, usually SNS to email.',
            '',
            'CloudWatch alarms work around the clock. The problem is not the hour — it is that no notification action was configured.'
          ] }
      ]
    },
    {
      id: 'kc-m3-oci', lesson: '#m3-oci', lessonLabel: 'OCI Base Database Service and Autonomous Database (Module 3)',
      questions: [
        { type: 'mcq',
          q: 'A migration needs SYSDBA and a feature RDS does not support. Which OCI service is the better target, and why?',
          options: [
            'Autonomous Database — it gives you SYSDBA and full control over maintenance.',
            'Base Database Service — Oracle manages the infrastructure and you manage the database, patching and backups much as you would on premises, so it is the closest OCI equivalent to running Oracle yourself.',
            'Neither — RDS is the only target that supports SYSDBA.',
            'Autonomous Database — because it is serverless, it supports every feature RDS does not.'
          ],
          correct: 1,
          why: 'The lesson says Base Database Service runs Oracle Database on VM or bare-metal DB systems in OCI, Oracle manages the infrastructure and you manage the database, and it is the closest OCI equivalent to running Oracle yourself — and the natural target for a lift-and-shift that needs SYSDBA or features RDS does not offer. Autonomous Database is the opposite trade: no SYSDBA, a restricted feature set, and less say over maintenance.',
          whyWrong: [
            'Autonomous Database gives up SYSDBA and control — the lesson lists “no SYSDBA, a restricted feature set, and less say over when maintenance happens” as the Autonomous trade-off.',
            '',
            'RDS does not offer SYSDBA at all — the lesson lists “no SYSDBA” as an RDS limitation. That is why the migration needs a different target.',
            'Autonomous Database is the managed extreme, not the feature-complete one. The lesson says it removes work RDS still leaves to you, at the cost of control.'
          ] },
        { type: 'mcq',
          q: 'Autonomous Database manages backups automatically. What do you still need to check, and what would you test?',
          options: [
            'Nothing — automatic backups mean there is nothing left to check.',
            'Only the wallet — backups are the only thing Autonomous does not manage.',
            'Check the automatic backup retention, and prove a restore works: a backup that has never been validated is not a known-good backup, so the restore test is still yours to run.',
            'Only the price — backup retention is fixed and cannot be checked.'
          ],
          correct: 2,
          why: 'The lesson says Autonomous Database backs itself up automatically, with automatic backup retention — so the retention setting is what you check. And the workshop’s own rule from Module 1 applies here too: a backup that has never been validated is not a known-good backup, and the full-backup lab requires VALIDATE DATABASE and RESTORE VALIDATE before a backup is trusted. Automatic does not mean proven.',
          whyWrong: [
            'Automatic means the service takes the backups; it does not mean the retention is right for you or that a restore has ever been proven. The lesson’s own backup rule is that an unvalidated backup is not a known-good backup.',
            'The wallet is the connection method for Autonomous Database, not a backup check. The backup check is the retention setting and a restore test.',
            '',
            'Backup retention is a setting you check, not a fixed value you cannot see. The lesson names “automatic backup retention” as part of what Autonomous manages — and what you still verify.'
          ] },
        { type: 'mcq',
          q: 'Two teams share one tenancy. How do compartments help, and what goes wrong if everything lives in the root compartment?',
          options: [
            'Compartments are just folders with no access effect, so nothing goes wrong.',
            'Compartments isolate resources for teams, projects or billing, and identity and access are managed through IAM policies on groups; with everything in the root compartment the teams’ resources are not isolated from each other.',
            'Compartments replace IAM — once you use them, no policies are needed.',
            'Compartments only matter for Autonomous Database; Base Database Service ignores them.'
          ],
          correct: 1,
          why: 'The lesson says OCI organises everything under a tenancy (the account), divided into compartments that isolate resources for teams, projects or billing, and identity and access are managed through IAM policies on groups, in the same least-privilege spirit as AWS IAM. Without compartments, that isolation does not exist.',
          whyWrong: [
            'Compartments are the isolation mechanism: they divide the tenancy so teams, projects and billing are separated. They are not decorative folders.',
            '',
            'Compartments and IAM work together — IAM policies on groups are how access is managed, and compartments are what the policies apply to. Compartments do not replace policies.',
            'Compartments organise the whole tenancy, not one service. The lesson introduces them as the tenancy’s structure, before either database service.'
          ] }
      ]
    },
    {
      id: 'kc-m3-migration', lesson: '#m3-migration', lessonLabel: 'Migration assessment, dependency discovery, Data Pump, DMS/SCT, character sets and time zones (Module 3)',
      questions: [
        { type: 'mcq',
          q: 'The source uses a character set the target does not support. When do you find out, and what are the options?',
          options: [
            'During the import — the import converts the data automatically, so nothing needs deciding.',
            'In the assessment, before the migration: compare NLS_CHARACTERSET on source and target and decide the fix before moving data, because data in a character set the target cannot represent is corrupted or rejected.',
            'After cutover — character-set problems only show up in production, so there is nothing to check earlier.',
            'Never — character sets do not affect a migration.'
          ],
          correct: 1,
          why: 'The lesson says source and target NLS_CHARACTERSET values must be compatible, data in a character set the target cannot represent is corrupted or rejected, and the fix is decided before the migration, not discovered in it. The assessment step is where the comparison happens — the lesson gives the query (nls_database_parameters WHERE parameter LIKE ‘%CHARACTERSET%’) to run on source and on target and compare.',
          whyWrong: [
            'The import does not fix an incompatible character set. The lesson says the fix is decided before the migration, not discovered in it.',
            '',
            'Character-set problems are an assessment finding, not a production surprise. The lesson lists the character-set comparison among the checks to run on source and target before moving anything.',
            'Character sets are named as one of the two silent killers in this topic, alongside time zones. They decide whether the data survives the move.'
          ] },
        { type: 'mcq',
          q: 'DMS has replicated all the tables. The application still fails. Which of these does DMS NOT migrate?',
          options: [
            'Tables and their rows — DMS only copies the schema, not the data.',
            'Triggers, sequences and stored procedures — DMS moves tables and data, not the whole schema; secondary objects need the Schema Conversion Tool or manual conversion, and must be checked afterwards.',
            'Nothing — DMS moves the whole schema, so the failure must be somewhere else.',
            'The data itself — DMS only moves table definitions.'
          ],
          correct: 1,
          why: 'The lesson says DMS moves data — full load plus ongoing change-data capture for a low-downtime cutover — but it moves tables and data, not the whole schema: secondary objects such as triggers, sequences and stored procedures need the Schema Conversion Tool or manual conversion, and must be checked afterwards.',
          whyWrong: [
            'DMS does move tables and their rows — that is what it is for. The gap is the secondary objects, not the tables.',
            '',
            'DMS does not move the whole schema. The lesson is explicit: it moves tables and data, and secondary objects need SCT or manual conversion.',
            'DMS moves the data — full load plus ongoing change-data capture. The schema objects it does not move are the triggers, sequences and stored procedures.'
          ] },
        { type: 'mcq',
          q: 'A schema has 40 database links and 12 scheduler jobs. The migration plan says “migrate schema”. What is missing from the plan?',
          options: [
            'Nothing — “migrate schema” covers database links and scheduler jobs automatically.',
            'The dependencies: database links, synonyms, directory objects, scheduler jobs, external procedures and queues must be inventoried with the dictionary views before you move anything, and carried or replaced — not discovered after the import fails.',
            'Only the row counts — the plan needs row counts and nothing else.',
            'Only the indexes — database links and scheduler jobs move with the tables.'
          ],
          correct: 1,
          why: 'The lesson says assessment starts with inventory — object counts by type and size, features in use, and dependencies: database links, synonyms, directory objects, scheduler jobs, external procedures, queues, and anything the application calls that is not a table — discovered with the dictionary views before you move anything, not after the import fails. It adds the warning that migrations fail on the things nobody inventoried.',
          whyWrong: [
            '“Migrate schema” as written covers the tables, not the dependencies. The lesson lists database links and scheduler jobs among the dependencies that must be inventoried separately.',
            '',
            'Row counts are one validation check, not the plan. The missing piece is the dependency inventory — the links, jobs and other non-table objects.',
            'Database links and scheduler jobs do not move with the tables. The lesson lists them as dependencies to discover with dba_db_links and the other dictionary views.'
          ] }
      ]
    },
    {
      id: 'kc-m3-validation', lesson: '#m3-validation', lessonLabel: 'Migration validation beyond row counts, cutover planning, downtime estimation, rollback and post-migration validation (Module 3)',
      questions: [
        { type: 'mcq',
          q: 'Row counts match on every table, but the application fails on login. Which validation check would have caught it?',
          options: [
            'Row counts per table — they prove the login works.',
            'The sequence last-number check — it proves the service account can log in.',
            'Application connectivity: the service account logs in with the new connection string, and the application runs its smoke tests.',
            'The index status check — a missing index blocks logins.'
          ],
          correct: 2,
          why: 'The lesson’s validation has three layers — schema, data, application — and the application layer is exactly this: the service account logs in with the new connection string, the application runs its smoke tests, and the top business-critical queries run with before-and-after timings. Row counts are the data layer; they say nothing about whether the application can connect.',
          whyWrong: [
            'Row counts prove the rows moved. They do not prove the application can log in — that is the application layer of the checklist, not the data layer.',
            'The sequence check compares last_number on source and target. It catches sequence restarts, not login failures.',
            '',
            'A missing or invalid index affects queries, not logins. The login check is the service account connecting with the new connection string.'
          ] },
        { type: 'mcq',
          q: 'A sequence on the target restarts at 1 while the source is at 500,000. What breaks, and which validation check catches it?',
          options: [
            'Nothing breaks — sequences restart safely on every migration.',
            'Row counts catch it, because the count will be wrong by 500,000.',
            'New inserts collide with existing keys and fail; the sequences check (sequence_name and last_number compared on source and target) catches it.',
            'The trigger check catches it, because triggers own the sequences.'
          ],
          correct: 2,
          why: 'The lesson lists the sequences check among the schema layer: check sequences and their last numbers. A target sequence at 1 will hand out values the source already used, so the next inserts collide with existing keys. Row counts cannot catch it — the counts match, because the rows are all there; only the next value is wrong.',
          whyWrong: [
            'A sequence restarting at 1 is a real failure: the next insert reuses a key that already exists. The lesson lists sequences and their last numbers as a check for exactly this reason.',
            'Row counts match — the rows all moved. The problem is the next value the sequence will hand out, which a count cannot see.',
            '',
            'The trigger check looks for disabled triggers. Sequences are checked by comparing last_number on source and target, which is a separate check in the lesson.'
          ] },
        { type: 'mcq',
          q: 'The rehearsal took 40 minutes for export, 20 for transfer, 60 for import and 30 for validation. What downtime window do you promise, and why not 150 minutes exactly?',
          options: [
            'Exactly 150 minutes — the rehearsal timings are the promise.',
            '150 minutes minus the validation step, because validation happens after cutover.',
            'More than 150 minutes, stated as a range with a buffer for the step that went slowest — downtime is estimated from rehearsal, not from hope, and the window is a range, not a single number.',
            'No window at all — a rehearsed cutover is instant.'
          ],
          correct: 2,
          why: 'The lesson says downtime is estimated from rehearsal, not from hope: time the export, the transfer, the import and the validation in a rehearsal run, add a buffer for the step that went slowest, and state the window as a range. 40 + 20 + 60 + 30 is 150 minutes of rehearsal time; the promise is that plus a buffer, as a range.',
          whyWrong: [
            '150 minutes is the rehearsal total, not a promise. The lesson says to add a buffer for the slowest step and state the window as a range.',
            'Validation is part of the cutover sequence, not something to subtract. The lesson lists the rehearsal steps as export, transfer, import and validation, and the window covers all of them.',
            '',
            'A rehearsal proves the steps and their timings; it does not make the cutover instant. The window is the rehearsal total plus a buffer, stated as a range.'
          ] }
      ]
    },

    {
      id: 'kc-m4-plan', lesson: '#m4-plan', lessonLabel: 'Execution-plan analysis — estimated vs actual rows, cardinality and selectivity (Module 4)',
      questions: [
        { type: 'mcq',
          q: 'A plan step estimates 10 rows and returns 100,000. What does that tell you, and what do you check first?',
          options: [
            'The table is corrupt — a 10,000x gap always means corruption.',
            'The optimizer’s guess about the data was wrong — usually because statistics are stale or missing, or a predicate is more or less selective than assumed; check last_analyzed and the stale flag first.',
            'The index is missing — a plan gap is always fixed by adding an index.',
            'Nothing is wrong — cost alone proves the plan is good.'
          ],
          correct: 1,
          why: 'The lesson says a large gap between estimated and actual rows means the optimizer’s guess about the data was wrong — usually because statistics are stale or missing, or because a predicate is more or less selective than the optimizer assumed. The check is the statistics: last_analyzed and the stale flag, before you tune the query.',
          whyWrong: [
            'A wrong row estimate is not corruption. Corruption is found with RMAN VALIDATE, not with a plan gap — the lesson treats the gap as a statistics or selectivity problem.',
            '',
            'An index is a possible fix, not the first check. The lesson says to check the statistics first, because stale statistics are the most common cause of a plan changing for no visible reason.',
            'Cost alone never proves a plan is good: the lesson says cost is the optimizer’s internal estimate, not a measurement. The evidence is estimated vs actual rows, logical reads, and elapsed time.'
          ] },
        { type: 'mcq',
          q: 'A query returns 80% of a 5,000-row table with a full table scan. Is the scan a problem? What evidence would change your answer?',
          options: [
            'Yes — a full table scan is always a problem, and an index must be added.',
            'No — for a query that returns a large fraction of a small table, scanning is cheaper than hopping through an index row by row; judge by the evidence (estimated vs actual rows, logical reads, elapsed time before and after).',
            'No — and no evidence is ever needed, because scans on small tables are always free.',
            'Yes — the scan proves the statistics are stale.'
          ],
          correct: 1,
          why: 'The lesson says a full table scan is not inherently bad — for a query that returns a large fraction of a small table, scanning is cheaper than hopping through an index row by row. An index helps when selectivity is high and the index avoids reading most of the table. Judge the plan by the evidence: estimated vs actual rows, logical reads, and elapsed time before and after.',
          whyWrong: [
            'The lesson warns against exactly this habit: “a full table scan is bad, add an index.” Most bad tuning starts with that reflex, and the evidence frequently says the opposite.',
            '',
            'Evidence is always needed — the lesson says to judge by estimated vs actual rows, logical reads and elapsed time. “Always free” is not a measurement.',
            'A scan does not prove stale statistics. Stale statistics are checked with last_analyzed and the stale flag; a scan of 80% of a small table is the cheaper access path, not a symptom.'
          ] },
        { type: 'mcq',
          q: 'Two plans for the same query have costs 120 and 850. Which one is faster, and how do you know for sure?',
          options: [
            'The cost-120 plan, because lower cost always means faster.',
            'The cost-850 plan, because a higher cost means the optimizer worked harder.',
            'You cannot tell from cost alone — cost is the optimizer’s internal estimate, not a measurement; run both and compare elapsed time and logical reads.',
            'Neither can ever be measured, so pick the plan with the lower cost and move on.'
          ],
          correct: 2,
          why: 'The lesson says cost alone never proves a plan is good: it is the optimizer’s internal estimate, not a measurement. The honest comparison is the evidence — estimated vs actual rows, logical reads, and elapsed time before and after — which is the same before/after discipline the slow-query lab requires.',
          whyWrong: [
            'Lower cost usually correlates with faster, but cost is an estimate, not a measurement. The lesson says cost alone never proves a plan is good.',
            'Cost is not effort — it is the optimizer’s internal estimate of the work. A higher cost does not mean a better or more thorough plan.',
            '',
            'Both can be measured: run each, capture elapsed time and logical reads, and compare. The lesson’s tuning method is measurement, not guessing from the cost column.'
          ] }
      ]
    },
    {
      id: 'kc-m4-stats', lesson: '#m4-stats', lessonLabel: 'Optimizer statistics, index design and trade-offs, bind variables and bind peeking (Module 4)',
      questions: [
        { type: 'mcq',
          q: 'A table is bulk-loaded every night and a query on it is slow every morning until midday. What is the likely cause, and what is the fix?',
          options: [
            'The table is locked until midday — wait for the lock to clear.',
            'Stale statistics: the bulk load changes the data, so the plan is built on old numbers. Gather statistics after the load with DBMS_STATS and re-capture the plan.',
            'The index rebuilds itself at midday — the slowness is unavoidable.',
            'Bind peeking fixes itself by midday, so no action is needed.'
          ],
          correct: 1,
          why: 'The lesson says statistics go stale after bulk loads, large deletes or a big data change, and stale statistics are the most common cause of a plan changing for no visible reason. The check is last_analyzed and the stale flag; the fix is to gather statistics (DBMS_STATS) and re-check the plan. A nightly bulk load with a slow morning query is that pattern exactly.',
          whyWrong: [
            'Nothing in the lesson says a bulk load locks the table until midday. The timing — slow after the load, better later — matches stale statistics, which the lesson names as the most common cause.',
            '',
            'Indexes do not rebuild themselves at midday. The lesson’s mechanism is statistics: gather them after the load and the plan is built on current numbers.',
            'Bind peeking is about the first bind value a plan is built for, not about a daily cycle. The nightly-load pattern points at statistics, not binds.'
          ] },
        { type: 'mcq',
          q: 'An index exists on a column where 95% of rows have the same value. A query filtering on that column is slow. Would another index help? What would you check instead?',
          options: [
            'Yes — add a second index on the same column; two indexes are twice as selective.',
            'No — the column has low selectivity, so an index rarely helps. Check the statistics and selectivity and the plan instead of adding indexes; never create an index for every slow query.',
            'Yes — the problem is always a missing index, so keep adding them until the query is fast.',
            'Drop the table and recreate it — that is the only fix for a slow low-selectivity column.'
          ],
          correct: 1,
          why: 'The lesson says an index on a low-selectivity column (such as a flag that is the same for 95% of rows) rarely helps, and the rule is: never create an index for every slow query — measure first, create second, re-measure third. The check is the statistics and selectivity, and the plan, before any new index.',
          whyWrong: [
            'A second index on the same low-selectivity column has the same selectivity problem as the first. Selectivity is a property of the data, not of the number of indexes.',
            '',
            'The lesson warns against exactly this reflex. An index speeds up selective reads; on a column where 95% of rows share one value, the index avoids reading almost nothing.',
            'Dropping the table destroys the data to fix a slow query. The lesson’s answer is to check selectivity and the plan — not to remove the table.'
          ] },
        { type: 'mcq',
          q: 'The same query is fast for customer 1001 and slow for customer 2002. Name the likely cause and the two plan checks that would confirm it.',
          options: [
            'Stale statistics only — gather statistics and stop; no plan check is needed.',
            'Bind peeking: the optimizer looked at the first bind value it saw and built a plan for that value, which is wrong for later values when the data is skewed. Confirm by comparing the plan per value (DISPLAY_CURSOR) before changing anything else.',
            'The two customers are in different tablespaces, so the query reads different disks.',
            'Network latency to customer 2002 — the database is fine, the network is slow.'
          ],
          correct: 1,
          why: 'The lesson says bind peeking is the catch with bind variables: the optimizer looks at the first bind value it sees and builds a plan for that value — if the data is skewed, the plan can be wrong for later values. And it gives the diagnostic: if the same query is fast for one value and slow for another, suspect bind peeking and compare the plan per value before changing anything else.',
          whyWrong: [
            'Stale statistics can change a plan, but the symptom here is value-dependent: fast for one bind value, slow for another. The lesson names bind peeking for exactly that symptom, and the check is the plan per value.',
            '',
            'Tablespaces do not make the same query fast for one customer and slow for another. The lesson’s cause is the plan built for the first bind value.',
            'Network latency does not depend on which customer value is bound. The lesson’s cause is the optimizer’s plan, built by peeking at the first bind value.'
          ] }
      ]
    },
    {
      id: 'kc-m4-waits', lesson: '#m4-waits', lessonLabel: 'Wait-event classification, CPU and I/O bottlenecks, blocking sessions, TEMP/UNDO pressure and tablespace growth (Module 4)',
      questions: [
        { type: 'mcq',
          q: 'DB CPU is 80% of DB time and one SQL is 60% of DB CPU. What do you do first, and what do you not do?',
          options: [
            'Add CPU to the host first — hardware is always the fastest fix.',
            'Find the top SQL by CPU and tune it; do not start by tuning waits, because the sessions are working, not waiting.',
            'Kill the session running the top SQL — that frees the CPU immediately.',
            'Rebuild all indexes — index rebuilds always cut DB CPU.'
          ],
          correct: 1,
          why: 'The lesson says DB time is DB CPU plus all waits, and if DB CPU dominates, sessions are working — find the top SQL by CPU and tune it. If waits dominated instead, you would classify the waits; with CPU at 80% of DB time and one SQL at 60% of it, the top SQL is the first thing to tune.',
          whyWrong: [
            'Hardware first is guessing. The lesson’s method is evidence first: DB CPU dominating means the sessions are working, so the fix is the top SQL, not more CPU.',
            '',
            'Killing the session stops one execution; it does not fix the SQL. The lesson says to find the top SQL by CPU and tune it.',
            'Rebuilding all indexes is a reflex, not a diagnosis. The lesson says to tune the top SQL by CPU — an index change is one possible fix, decided after the plan and the evidence, not before.'
          ] },
        { type: 'mcq',
          q: 'Five sessions are blocked and all point at one blocker that has been idle for 40 minutes. What is the fix, and what do you check before you act?',
          options: [
            'Kill the five waiting sessions one by one until the block clears.',
            'Kill the blocker immediately, without checking anything — an idle blocker is always safe to kill.',
            'Fix the blocker, not the waiters: follow the chain to the head blocker, check what it is doing and how long it has held the lock, then deal with the blocker. Killing waiters one by one never fixes a block.',
            'Restart the database — a block with five waiters can only be cleared by a restart.'
          ],
          correct: 2,
          why: 'The lesson says a blocking session is found in v$session: a session with a non-null blocking_session is waiting, and the blocker is the session holding the lock — follow the chain to the head blocker, check what it is doing and how long it has held the lock, and fix the blocker, not the waiters. Killing waiters one by one never fixes a block.',
          whyWrong: [
            'Killing waiters removes the symptoms and leaves the blocker holding the lock. The lesson says this directly: killing waiters one by one never fixes a block.',
            '“Check what it is doing and how long it has held the lock” comes before acting. An idle blocker may be holding a lock a transaction still needs, and the lesson says to check first.',
            '',
            'A restart is not the fix for a block, and the lesson never suggests it. The fix is the head blocker, found through the v$session chain.'
          ] },
        { type: 'mcq',
          q: 'A tablespace is 90% full and growing 5% a week. What do you do this week, and what do you plan for next month?',
          options: [
            'Do nothing until it reaches 100% — tablespaces only matter when they are full.',
            'This week, confirm the trend (compare dba_data_files with dba_free_space over time), free space or add capacity before writes stop; next month, plan the capacity growth and the alert threshold so it is caught before it fills again.',
            'Drop the tablespace this week — a full tablespace is unrecoverable.',
            'Disable autoextend and hope the growth stops on its own.'
          ],
          correct: 1,
          why: 'The lesson says tablespace growth is a trend, not a single number: compare dba_data_files with dba_free_space over time, watch autoextend, and alert before a tablespace fills — a full tablespace stops writes, which is an outage, not a warning. At 5% a week, 90% full means about two weeks to full, so this week is for confirming the trend and adding or freeing space, and next month is for the capacity plan and the alert.',
          whyWrong: [
            'Waiting until 100% is waiting for the outage. The lesson says a full tablespace stops writes, which is an outage — and to alert before it fills.',
            '',
            'A 90% full tablespace is not unrecoverable and does not need dropping. The lesson’s response is to track the trend, free or add space, and alert before it fills.',
            'Disabling autoextend removes the safety net and does nothing about the growth. The lesson says to watch autoextend as part of tracking the trend, not to switch it off.'
          ] }
      ]
    },
    {
      id: 'kc-m4-trace', lesson: '#m4-trace', lessonLabel: 'SQL Trace and TKPROF, performance baselines and before/after benchmarking (Module 4)',
      questions: [
        { type: 'mcq',
          q: 'TKPROF shows a query with 1,000 executions, 2 disk reads and 5,000,000 logical reads. What is the problem, and where do you look next?',
          options: [
            'Disk I/O — 2 disk reads is the problem, so the storage is too slow.',
            'Excessive logical reads: 5,000,000 buffers for 1,000 executions means the plan reads far more than it returns. Look at the execution plan and the rows returned per execution next.',
            'Too few executions — the query should run more often to amortise the reads.',
            'The trace file is corrupt — those numbers cannot come from a real query.'
          ],
          correct: 1,
          why: 'The lesson says TKPROF formats the trace into a report with count, CPU, elapsed, disk, query (logical reads), current and rows per execution, and to read it top-down by elapsed time. 5,000,000 logical reads against 2 disk reads means the work is buffer reads, not disk reads — the plan is reading far more than it returns, so the next check is the plan and the rows per execution.',
          whyWrong: [
            '2 disk reads is almost no disk I/O at all. The problem is the 5,000,000 logical reads — the query is doing its work in the buffer cache, not on disk.',
            '',
            'More executions would make the total worse, not better. The problem is 5,000 logical reads per execution on average — the plan, not the execution count.',
            'The numbers are plausible for a bad plan: many logical reads, few disk reads, many executions. The lesson treats the TKPROF report as the evidence, not as a sign of corruption.'
          ] },
        { type: 'mcq',
          q: 'You change the index and the data in the same test, and the query gets faster. What can you claim, and what must you re-test?',
          options: [
            'The index helped — an index change is always the cause when a query gets faster.',
            'The data change helped — the index was irrelevant.',
            'Nothing about which change helped: a comparison is only honest if one thing changed. Re-test with one change at a time — an index, or fresh statistics, not both.',
            'Both helped equally — two changes always contribute equally.'
          ],
          correct: 2,
          why: 'The lesson says a comparison is only honest if one thing changed: if the data, the parameters and the index all changed at once, you cannot say what helped. The lab makes the same rule concrete — make one change only (an index, or fresh statistics, not both), re-run, and record the after numbers the same way.',
          whyWrong: [
            'The index may have helped, but the data changed too, so the test cannot say so. The lesson says you cannot claim what helped when more than one thing changed.',
            'The data may have helped, but the index changed too. Either claim is a guess until the test is re-run with one change.',
            '',
            'Two changes do not contribute equally by default, and the test as run cannot apportion the improvement at all. The lesson’s rule is one change per test.'
          ] },
        { type: 'mcq',
          q: 'Why do you trace one session instead of enabling tracing for the whole database?',
          options: [
            'Because tracing the whole database is not possible in Oracle 19c.',
            'Because one session is faster to type than the whole database.',
            'Because AWR shows the whole database and a trace shows one session doing one thing: tracing everything drowns the answer in noise and costs performance.',
            'Because the trace file would be too small to read if the whole database were traced.'
          ],
          correct: 2,
          why: 'The lesson says AWR shows the whole database; a trace shows one session doing one thing. When the question is “what is this query actually waiting on”, the trace is the answer — and you trace one session and one workload, not the whole database, because tracing everything drowns the answer in noise and costs performance.',
          whyWrong: [
            'Tracing the whole database is possible; the lesson says not to do it, because of noise and cost — not because it cannot be done.',
            'Typing speed is not the reason. The reason is signal vs noise and the performance cost of tracing everything.',
            '',
            'The trace file would be too large, not too small — that is the noise problem. Tracing everything produces far more data than the one session’s answer needs.'
          ] }
      ]
    },
    {
      id: 'kc-m4-security', lesson: '#m4-security', lessonLabel: 'Security depth — Unified Auditing, TDE concepts and prerequisites, password and credential handling (Module 4)',
      questions: [
        { type: 'mcq',
          q: 'An incident happened last week and nobody can say who changed a privilege. Which audit policy would have recorded it, and how do you check whether it was enabled?',
          options: [
            'No audit policy could have recorded it — privilege changes are never audited.',
            'The supplied ORA_ACCOUNT_MGMT policy — it audits CREATE USER, ALTER USER, DROP USER, CREATE ROLE, DROP ROLE, ALTER ROLE, SET ROLE, GRANT and REVOKE. It is not enabled by default, so check audit_unified_enabled_policies — Unified Auditing is enabled by default, so the question is which policies are enabled, not whether auditing is on.',
            'Check v$encryption_wallet — it records who changed each privilege.',
            'Check the alert log only — the audit trail is not needed.'
          ],
          correct: 1,
          why: 'The lesson says to audit what you would need after an incident — privileged logons, failed logons, changes to users and privileges, access to sensitive tables — and to check audit_unified_enabled_policies rather than assuming: the supplied policies include ORA_LOGON_FAILURES for logon failures and ORA_ACCOUNT_MGMT for user and privilege changes — ORA_ACCOUNT_MGMT is not enabled by default. It also says Unified Auditing is enabled by default, so the question is not whether auditing is on, but which audit policies are enabled and what they capture.',
          whyWrong: [
            'Privilege changes are exactly what the lesson says to audit — “changes to users and privileges” is in its list of what to audit on a production database.',
            '',
            'v$encryption_wallet shows the state of the TDE wallet. It records nothing about who changed a privilege.',
            'The alert log is not the audit trail. The audit records live in unified_audit_trail, and the enabled policies are listed in audit_unified_enabled_policies.'
          ] },
        { type: 'mcq',
          q: 'TDE is enabled and the wallet file is lost, with no backup. What happens to the encrypted data, and what should have existed?',
          options: [
            'Restore from backup and the data decrypts — the backup contains the keys.',
            'The encrypted data cannot be recovered, even from a good backup. Three things must have existed first: a keystore (wallet) configured in sqlnet.ora, a master key created and backed up, and a plan for the wallet password and the wallet file backup.',
            'Create a new wallet and the data reappears — the keys are regenerated from the database.',
            'Only the newest rows are lost; older rows decrypt with the old key.'
          ],
          correct: 1,
          why: 'The lesson says it plainly: lose the wallet and its password and the encrypted data cannot be recovered, even from a good backup. Before enabling TDE, three things must exist: a keystore (wallet) configured in sqlnet.ora, a master key created and backed up, and a plan for the wallet password and the wallet file backup.',
          whyWrong: [
            'A backup of encrypted data is still encrypted, and without the wallet the keys are gone. The lesson says the data cannot be recovered even from a good backup.',
            '',
            'A new wallet holds a new master key, which cannot decrypt data encrypted under the lost key. The lesson says the master key must be created and backed up before TDE is enabled.',
            'All encrypted data needs the same wallet and master key. Losing the wallet loses everything encrypted, not just the newest rows.'
          ] },
        { type: 'mcq',
          q: 'A script connects with a password written in the script file, and the script is in version control. What is wrong with that?',
          options: [
            'Nothing — version control is private enough for passwords.',
            'Only the file name is wrong — rename the script and the password is safe.',
            'The password is hard-coded in a script and stored in version control, where everyone with repo access can read it. Passwords live in a password manager or a wallet and are rotated; application credentials are never hard-coded in scripts or stored in version control.',
            'Passwords in scripts are fine as long as the script works.'
          ],
          correct: 2,
          why: 'The lesson’s rule is one rule everywhere: wallets, vaults and credential stores hold secrets; code, scripts, notes, screenshots and version control never do. Passwords live in a password manager or a wallet and are rotated, and application credentials are never hard-coded in scripts or stored in version control. A password in a version-controlled script breaks all three parts of that rule.',
          whyWrong: [
            'Version control is shared by design — everyone with repo access can read the file, including its history, where the password stays even after it is removed from the current version.',
            'The file name is not the problem. The problem is the password in the file and the file in version control.',
            '',
            'Whether the script works says nothing about whether the password is safe. The lesson says credentials are never hard-coded in scripts, and the automation lab lists a hard-coded password as a defect to remove.'
          ] }
      ]
    },
    {
      id: 'kc-m4-automation', lesson: '#m4-automation', lessonLabel: 'Automation depth — Shell, Python, SQL*Plus scripting, scheduled jobs, logging, error handling, Ansible, idempotency and secrets (Module 4)',
      questions: [
        { type: 'mcq',
          q: 'A health-check script prints “OK” and exits 0 even when the database is down. What is broken, and what is the smallest fix?',
          options: [
            'The log file is too small — make it bigger and the script will fail correctly.',
            'The script does not fail loudly: it ignores the check’s failure and exits 0 anyway. Make failures exit non-zero — in SQL*Plus, WHENEVER SQLERROR EXIT FAILURE; in Shell, set -euo pipefail and explicit exit codes — so the failure is visible.',
            'The script needs more checks — add ten more and the exit code will fix itself.',
            'Cron is broken — the script itself is fine.'
          ],
          correct: 1,
          why: 'The lesson’s first rule is to fail loudly: a script must exit non-zero when a check fails — in Shell, set -euo pipefail and explicit exit codes; in SQL*Plus, WHENEVER SQLERROR EXIT FAILURE so a failed statement ends the script instead of continuing. The automation lab states the same defect: a script that reports success when a check failed — check exit codes, not just output, and make each check fail loudly.',
          whyWrong: [
            'Log size has nothing to do with the exit code. The script prints “OK” and exits 0 because it never checks whether its checks failed.',
            '',
            'More checks with the same broken exit handling would print more “OK” lines and still exit 0. The fix is the exit code, not the count of checks.',
            'Cron runs the script; it does not decide the exit code. The script itself exits 0 when the database is down, which is the defect.'
          ] },
        { type: 'mcq',
          q: 'A script creates a user. It is run twice and fails the second time. Is that acceptable? What would make it safe to run twice?',
          options: [
            'Yes — failing the second time is normal and acceptable for a DBA script.',
            'Yes — just never run it twice, and the problem goes away.',
            'No — a DBA script must be idempotent: running it twice must not double-apply its effect. Check before you create, or use CREATE OR REPLACE, so the second run reports “already done”.',
            'Delete the user first every time, so the create always succeeds.'
          ],
          correct: 2,
          why: 'The lesson says to be idempotent: running a script twice must not double-apply its effect — check before you create, use CREATE OR REPLACE, and make the script report “already done” on the second run. The lab’s verification is exactly this: the second script run changes nothing and its log proves it. The automation topic also warns that a script that cannot run twice safely will be run twice unsafely.',
          whyWrong: [
            'Failing on the second run is the defect the lesson describes, not acceptable behaviour. Idempotency is one of the four rules for DBA scripting.',
            '“Never run it twice” is not a control — the lesson says a script that cannot run twice safely will be run twice unsafely. The fix is in the script, not in the operator’s memory.',
            '',
            'Deleting first makes the script destructive on every run and still fails the idempotency test — the second run would change state instead of reporting “already done”. The lesson’s fix is check-before-create or CREATE OR REPLACE.'
          ] },
        { type: 'mcq',
          q: 'Two ways to schedule a nightly tablespace check: cron and DBMS_SCHEDULER. When would you pick each?',
          options: [
            'Cron for everything — DBMS_SCHEDULER cannot run SQL.',
            'Cron for host-level checks and reports; DBMS_SCHEDULER for jobs that belong inside the database, with credentials, logging and a job log you can query.',
            'DBMS_SCHEDULER for host shell scripts; cron for database jobs.',
            'Neither — run the check by hand every night.'
          ],
          correct: 1,
          why: 'The lesson says to schedule deliberately: cron (or the system scheduler) for host-level checks and reports, DBMS_SCHEDULER for jobs that belong inside the database (with credentials, logging and a job log you can query). Either way, the schedule, the owner and the alerting on failure are part of the job, not an afterthought.',
          whyWrong: [
            'DBMS_SCHEDULER runs jobs inside the database — that is its purpose. Cron is for host-level checks; the lesson assigns each scheduler its own side.',
            'This is backwards. The lesson says cron is for host-level checks and reports, and DBMS_SCHEDULER is for jobs that belong inside the database.',
            '',
            'Running it by hand every night is not scheduling at all. The lesson’s point is that the schedule, the owner and the alerting on failure are part of the job.'
          ] }
      ]
    }
  ];

  // ---- Phase 7: module assessments. ----
  // Fresh items written from the module content — not verbatim reuse of the
  // knowledge checks. Pass mark 80% (4 out of 5). Results live ONLY in the
  // `quizzes` bucket, never in `tasks`; opening an assessment stores
  // nothing — only submitting does.
  var PASS_MARK = 4;
  var ASSESSMENTS = [
    {
      module: 'module-1', title: 'Module 1 assessment — RMAN and Recovery', lesson: '#module-1',
      questions: [
        { q: 'Which RMAN command lists the backups RMAN knows about, so you can prove a backup exists before you trust it?',
          options: [
            'SHOW ALL — it lists every backup ever taken.',
            'REPORT OBSOLETE — it lists the backups that are still valid.',
            'LIST BACKUP SUMMARY — it shows the backups with their completion times.',
            'VALIDATE DATABASE — it lists backups by checking each one.'
          ],
          correct: 2,
          why: 'The full-backup lab verifies the backup with LIST BACKUP SUMMARY, which shows the new backup with today’s completion time, and REPORT NEED BACKUP, which reports nothing outstanding. SHOW ALL reports configuration, not backups.',
          whyWrong: [
            'SHOW ALL reports the RMAN configuration (autobackup, retention, parallelism). It does not list backups.',
            'REPORT OBSOLETE lists backups outside the retention policy — the ones RMAN no longer needs. It is the opposite of a list of good backups.',
            '',
            'VALIDATE DATABASE checks for physical corruption in the datafiles. It does not list backups; LIST BACKUP SUMMARY is the listing command.'
          ] },
        { q: 'Every copy of the control file is lost and there is no recovery catalog. What must happen before RESTORE CONTROLFILE FROM AUTOBACKUP can work?',
          options: [
            'Open the database first, then restore the control file while it is open.',
            'Start the instance NOMOUNT and SET DBID: without a control file and without a catalog, RMAN has no repository and does not know the database’s DBID.',
            'Restore the database first — the control file is restored automatically afterwards.',
            'Nothing — RMAN finds the autobackup on its own in every case.'
          ],
          correct: 1,
          why: 'The control-file recovery section says it directly: no recovery catalog means SET DBID is required, because without a control file and without a catalog RMAN does not know the DBID. The command block starts STARTUP NOMOUNT, then SET DBID, then RESTORE CONTROLFILE FROM AUTOBACKUP.',
          whyWrong: [
            'The database cannot open without a control file. The recovery starts NOMOUNT — the instance is started without mounting the database.',
            'The control file must be restored first: without it the database cannot be mounted, and without a mount there is no database to restore.',
            '',
            'RMAN finds the autobackup on its own only when it knows the DBID — from a recovery catalog, or from the autobackup file name you give it. With no catalog and no DBID, it cannot.'
          ] },
        { q: 'The SPFILE is lost but the instance is still running. What is the best recovery?',
          options: [
            'Restore the SPFILE from autobackup — it is the only way, even while the instance is running.',
            'Rebuild a PFILE from the alert log — the running instance cannot help.',
            'CREATE SPFILE FROM MEMORY in SQL*Plus as SYSDBA: it re-creates the SPFILE from the running instance’s current parameter values, and no backup is needed at all.',
            'Shut the instance down and start it without any parameter file.'
          ],
          correct: 2,
          why: 'The SPFILE recovery section’s Path B says exactly this: when the instance is still running, no backup is needed at all — CREATE SPFILE FROM MEMORY re-creates the SPFILE from the running instance’s current parameter values. Restart afterwards to prove the new SPFILE loads.',
          whyWrong: [
            'The autobackup restore (Path A) is for when the instance is down. While the instance is running, Path B needs no backup at all.',
            'Rebuilding a PFILE from the alert log (Path C) is for when there is no autobackup. The running instance already holds the parameter values, so Path B is simpler and safer.',
            '',
            'The instance cannot start normally without an SPFILE or PFILE. The correct move while it is running is CREATE SPFILE FROM MEMORY, then restart to prove the new SPFILE loads.'
          ] },
        { q: 'You have restored a backup control file. What must the open be, and what must you do immediately afterwards?',
          options: [
            'ALTER DATABASE OPEN — a backup control file opens normally, and no new backup is needed.',
            'ALTER DATABASE OPEN RESETLOGS, after RECOVER DATABASE; then take a new full backup immediately, because backups taken before the RESETLOGS cannot recover the database past that point.',
            'STARTUP FORCE — it skips the recovery and the RESETLOGS.',
            'ALTER DATABASE MOUNT and stop there — the database is usable while mounted.'
          ],
          correct: 1,
          why: 'The control-file section says two steps are always required after a backup control file is restored: run RECOVER DATABASE even if no datafiles were restored, and open with RESETLOGS — recovery with a backup control file always ends in ALTER DATABASE OPEN RESETLOGS. It adds: take a new full backup immediately afterwards, because backups taken before the RESETLOGS cannot recover the database past that point.',
          whyWrong: [
            'A backup control file never opens normally. The lesson says recovery with a backup control file always ends in OPEN RESETLOGS.',
            '',
            'STARTUP FORCE restarts the instance; it does not replace the recovery or the RESETLOGS. The sequence is RECOVER DATABASE, then OPEN RESETLOGS.',
            'A mounted database is not open and not usable by applications. The recovery must finish with OPEN RESETLOGS, then a new full backup.'
          ] },
        { q: 'VALIDATE DATABASE reports a corrupt block in a disposable test tablespace. What do you do next?',
          options: [
            'Ignore it — VALIDATE only reports corruption, it never needs action.',
            'Restore the whole database from backup — block recovery cannot fix a single block.',
            'Run BLOCKRECOVER DATAFILE n BLOCK m in RMAN with the file and block numbers from the VALIDATE output, then re-run VALIDATE to confirm the database is clean.',
            'Drop the tablespace immediately — a corrupt block means the tablespace is unrecoverable.'
          ],
          correct: 2,
          why: 'The corruption lab gives the sequence: run VALIDATE, note the corrupt block number, run BLOCKRECOVER DATAFILE n BLOCK m with the file and block numbers from the VALIDATE output, then re-run VALIDATE to confirm the database is clean — and v$database_block_corruption returns no rows.',
          whyWrong: [
            'VALIDATE reporting corruption is the finding, not the end of the lab. The lab’s completion criteria are: corruption found, block recovered, VALIDATE clean, result recorded.',
            'Block media recovery exists precisely to recover one block from the backup without restoring the whole database. The lab uses BLOCKRECOVER, not a full restore.',
            '',
            'Dropping the tablespace destroys the test data instead of recovering the block. The lab’s cleanup is to drop the test tablespace after the recovery — not instead of it.'
          ] }
      ]
    },
    {
      module: 'module-2', title: 'Module 2 assessment — High Availability', lesson: '#module-2',
      questions: [
        { q: 'v$dataguard_stats shows transport lag +00 00:00:00 and apply lag +00 02:00:00. Where is the problem?',
          options: [
            'Transport: the redo has not been shipped from the primary.',
            'Apply: the redo has been shipped but the standby has not applied it yet. Transport lag is redo not yet shipped; apply lag is redo shipped but not yet applied.',
            'The primary: it has stopped generating redo.',
            'The observer: it has stopped the apply process.'
          ],
          correct: 1,
          why: 'The lag-diagnosis lab defines the two numbers: transport lag is redo not yet shipped, apply lag is redo shipped but not yet applied. Transport lag at zero with apply lag at two hours means the shipping is fine and the applying is behind — and the lab warns that confusing the two points at different fixes (shipping versus applying).',
          whyWrong: [
            'Transport lag is zero, which means the redo has been shipped. A transport problem would show as transport lag, not apply lag.',
            '',
            'If the primary had stopped generating redo, there would be no redo to lag behind on. Apply lag means redo arrived and is waiting to be applied.',
            'The observer watches the primary and standby for Fast-Start Failover; it does not apply redo. Apply lag is a standby apply problem, not an observer problem.'
          ] },
        { q: 'Planned maintenance is coming, the primary is healthy, and the standby is caught up. You need to swap the roles with no data loss. What do you do?',
          options: [
            'Fail over — it is the only way to swap roles.',
            'Switchover — it is the planned role reversal; failover is for a primary that is lost or unrecoverable.',
            'Shut both databases down and restart them in the opposite roles.',
            'Enable Fast-Start Failover and wait for it to swap the roles automatically.'
          ],
          correct: 1,
          why: 'The decision-tree lab defines the branches: planned maintenance means switchover; a primary lost or unrecoverable means failover. It also warns that choosing failover for planned work is unnecessary data-loss risk with a harder path back, and that a failover has no simple rollback — the old primary is reinstated as a standby afterwards.',
          whyWrong: [
            'Failover is for a lost primary, not for planned work. The lab says choosing failover for planned maintenance is unnecessary data-loss risk and a harder path back.',
            'Roles are swapped by switchover (planned) or failover (unplanned), not by shutting both databases down and restarting them.',
            '',
            'Fast-Start Failover automates failover when the primary is gone and the observer triggers it. It does not perform a planned switchover.'
          ] },
        { q: 'Which protection mode requires redo to be written to at least one standby before the primary commits — and pauses commits until NET_TIMEOUT, then continues rather than shutting down, if no standby is available?',
          options: [
            'Maximum Performance — it never waits for the standby.',
            'Maximum Availability — no committed transaction is lost while a standby is available, but if the standby becomes unavailable, commits pause only until the NET_TIMEOUT threshold, after which the primary continues — it does not shut down.',
            'Maximum Protection — it shuts the primary down if it cannot write redo to a standby.',
            'Maximum Performance and Maximum Availability behave the same way here.'
          ],
          correct: 1,
          why: 'The Broker section distinguishes the three modes: Maximum Availability requires redo to be written to at least one standby before the primary commits, so no committed transaction is lost while a standby is available — but if the standby becomes unavailable, commits pause only until the NET_TIMEOUT threshold, after which the primary continues (temporarily operating as if in Maximum Performance) — it does not shut down. Maximum Protection is the same guarantee with a harder edge: the primary shuts down rather than risk data loss.',
          whyWrong: [
            'Maximum Performance ships redo asynchronously and the primary never waits — which is why committed transactions can be lost in a failover under this mode.',
            '',
            'Maximum Protection is the mode that shuts the primary down. The question asks for the mode that pauses commits until NET_TIMEOUT and then continues instead, which is Maximum Availability.',
            'The modes differ exactly on this point: Performance never waits (and can lose data), Availability waits (and can stall), Protection shuts down (rather than risk loss).'
          ] },
        { q: 'An ASM disk group uses normal redundancy and one disk fails. What happens to the data?',
          options: [
            'The data on that disk is lost — normal redundancy keeps only one copy.',
            'The database stops until the disk is replaced, because ASM cannot serve data from a failed disk.',
            'The surviving mirror still serves the data: normal redundancy keeps two copies of every extent, and ASM rebalances the extents afterwards.',
            'The data is restored from the fast recovery area automatically.'
          ],
          correct: 2,
          why: 'The ASM section says normal redundancy keeps two copies of every extent, and usable space is raw space divided by the mirror count. One disk failing leaves the second copy serving the data, and when disks are added or dropped ASM rebalances — moving extents until they are evenly spread again.',
          whyWrong: [
            'Normal redundancy keeps two copies of every extent, not one. One copy survives the disk failure.',
            'The database does not stop: the mirror is the point of the redundancy. The lesson says a disk failure is a non-event when the redundancy and failure groups are designed right.',
            '',
            'The fast recovery area holds archived redo logs, backups and flashback logs. It is not where ASM finds a surviving mirror copy — the second extent copy is in the disk group itself.'
          ] },
        { q: 'A RAC node is evicted. What is the first set of checks, and why that order?',
          options: [
            'The database alert log first — the database is where the users are.',
            'The Clusterware checks first (crsctl check cluster, crsctl stat res -t, ocrcheck, crsctl query css votedisk), because node eviction is a Clusterware event first and the database alert log only shows the consequence.',
            'The interconnect first — eviction is always a network problem.',
            'Restore the OCR first — the OCR is always the cause of an eviction.'
          ],
          correct: 1,
          why: 'The RAC section says the first checks after an eviction are Clusterware checks — crsctl check cluster, crsctl stat res -t, ocrcheck, crsctl query css votedisk — not database checks, because node eviction is a Clusterware event first, and the database alert log only shows the consequence. The node-failure lab lists the same order.',
          whyWrong: [
            'The database alert log shows the consequence of the eviction, not the cause. The lesson says to read it after the Clusterware checks, not first.',
            '',
            'The interconnect is one of the checks (v$cluster_interconnects), but it is not first, and eviction is not always a network problem. The lesson puts the Clusterware checks first.',
            'The OCR is one thing ocrcheck verifies, but it is not always the cause. The lesson says to check the OCR’s health as part of the Clusterware checks — not to restore it before diagnosing.'
          ] }
      ]
    },
    {
      module: 'module-3', title: 'Module 3 assessment — Cloud DBA and Migration', lesson: '#module-3',
      questions: [
        { q: 'An application must connect to an RDS Oracle instance. Which security-group rule is correct?',
          options: [
            'Port 1521 from 0.0.0.0/0 — every source must be able to reach the database.',
            'Port 22 from 0.0.0.0/0 — SSH is the Oracle listener port.',
            'Port 1521 from the application or lab host only — never from everywhere — with the instance in private subnets and public access off for a production database.',
            'No rule at all — RDS instances accept connections from anywhere by default.'
          ],
          correct: 2,
          why: 'The networking topic says a security group is a stateful virtual firewall whose inbound rules say which source, on which port, may connect — for Oracle, port 1521 from the application or lab host only, never from everywhere. A production database sits in private subnets with public access off, so only hosts inside the VPC (or connected to it) can connect.',
          whyWrong: [
            '0.0.0.0/0 means the whole internet. The lesson says port 1521 is allowed from the application or lab host only, never from everywhere.',
            'Port 22 is SSH, not the Oracle listener. The Oracle listener port in this workshop is 1521.',
            '',
            'RDS instances do not accept connections from anywhere by default. Access is decided by the security group, the subnet placement and the endpoint — which is why the lesson says to check them in that order.'
          ] },
        { q: 'Before a risky schema change on an RDS instance, which backup action do you take, and why that one?',
          options: [
            'Rely on Multi-AZ — the standby is the backup.',
            'Take a manual DB snapshot: it is a point-in-time copy you keep until you delete it, and it survives the instance it was taken from.',
            'Wait for the next automated backup — it runs on a schedule, so it will cover the change.',
            'Take no backup — a schema change on RDS cannot be rolled back anyway.'
          ],
          correct: 1,
          why: 'The RDS topic says a manual DB snapshot is a point-in-time copy you keep until you delete it, and it is the right tool before a risky change because it survives the instance it was taken from. Automated backups run on a schedule with a retention period of up to 35 days and are for point-in-time restore, not for holding a pre-change copy you control.',
          whyWrong: [
            'Multi-AZ is high availability, not a backup. The lesson says a team that treats a Multi-AZ standby as its backup has no backup.',
            '',
            'The next scheduled automated backup may run after the change, not before it. A pre-change copy must be taken deliberately, and the manual snapshot is the tool the lesson names for it.',
            'A snapshot is the rollback for a schema change: restore from it creates a new instance with the pre-change state. The lesson’s snapshot lab exists for exactly this.'
          ] },
        { q: 'You must move an Oracle schema to RDS for Oracle, schema and data together. Which tool is the usual path in this workshop, and how does the dump file reach RDS?',
          options: [
            'DMS alone — it moves the whole schema, including triggers and sequences.',
            'Data Pump (expdp / impdp): export the schema, upload the dump file to S3, download it to the RDS DATA_PUMP_DIR with rdsadmin.rdsadmin_s3_tasks.download_from_s3, then import against the RDS endpoint as the RDS master user.',
            'RMAN — restore the on-premises backup directly onto the RDS instance.',
            'SCT alone — it moves schema and data together for Oracle to Oracle.'
          ],
          correct: 1,
          why: 'The Data Pump lab gives the exact path: expdp on the source, and on RDS Data Pump cannot use a local directory — upload the dump file to S3 first, download it to the RDS DATA_PUMP_DIR with rdsadmin.rdsadmin_s3_tasks.download_from_s3, then import against the RDS endpoint as the RDS master user. The migration topic adds that Data Pump is the usual path for Oracle to Oracle, including to RDS.',
          whyWrong: [
            'DMS moves tables and data, not the whole schema: triggers, sequences and stored procedures need SCT or manual conversion. Data Pump is the tool that moves schema and data together.',
            '',
            'RDS has no operating-system or file access, so an RMAN backup cannot be restored onto it directly. The dump file goes through S3, as the lab shows.',
            'SCT converts schema and code between engines. For Oracle to Oracle RDS it is usually unnecessary, because Data Pump already carries the Oracle schema.'
          ] },
        { q: 'What does Multi-AZ NOT protect against?',
          options: [
            'An Availability Zone failure — the standby is in a different AZ.',
            'A host failure — RDS fails over to the standby in the other AZ.',
            'A dropped table, a bad deployment or a logic error — Multi-AZ is high availability, not a backup, and it protects against an Availability Zone or host failure only.',
            'An instance failure — the DNS endpoint would have to change.'
          ],
          correct: 2,
          why: 'The RDS topic says Multi-AZ keeps a synchronous standby in a different Availability Zone, and on failure RDS fails over to the standby while the DNS endpoint stays the same. It then lists what it does not protect against: a dropped table, a bad deployment, a region-wide event or a logic error — those need backups and snapshots.',
          whyWrong: [
            'An Availability Zone failure is exactly what Multi-AZ protects against: the standby is in a different AZ.',
            'A host failure is what the failover handles: RDS fails over to the standby and the endpoint stays the same, so applications reconnect without a configuration change.',
            '',
            'An instance failure is handled by the failover, and the DNS endpoint stays the same — applications reconnect without a configuration change. The failover is not instant and there is a short interruption, but the protection exists.'
          ] },
        { q: 'After a migration, the row counts match but a sequence’s last_number on the target is far lower than on the source. What is the consequence, and which check found it?',
          options: [
            'No consequence — sequences are reset on every migration by design.',
            'The row counts will be wrong — the sequences check is really a row-count check.',
            'New inserts will collide with existing keys; the sequences check (sequence_name and last_number compared on source and target) found it.',
            'The application will fail on login — the sequences check proves connectivity.'
          ],
          correct: 2,
          why: 'The validation topic lists the sequences check among the schema layer: check sequences and their last numbers. A target sequence restarting low hands out values the source already used, so the next inserts collide with existing keys. Row counts cannot catch it — the rows all moved; only the next value is wrong.',
          whyWrong: [
            'Sequences are not reset by design. The lesson says to check sequences and their last numbers — a mismatch is a defect, not an expected reset.',
            'Row counts match in this scenario; that is the point. The sequences check is a separate schema check, not a row-count check.',
            '',
            'Login failures are caught by the application-connectivity check (the service account logging in with the new connection string), not by the sequences check.'
          ] }
      ]
    },
    {
      module: 'module-4', title: 'Module 4 assessment — Performance, Security and Automation', lesson: '#module-4',
      questions: [
        { q: 'An AWR report shows DB CPU at 62% of DB time, with one SQL taking most of it. What do you do first?',
          options: [
            'Add an index to every table the SQL touches.',
            'Find the top SQL by CPU and tune it — when DB CPU dominates, sessions are working, not waiting.',
            'Rebuild the optimizer statistics for the whole database before looking at the SQL.',
            'Buy more CPU for the host — DB CPU dominating means the host is undersized.'
          ],
          correct: 1,
          why: 'The wait-event topic says DB time is DB CPU plus all waits, and if DB CPU dominates, sessions are working — find the top SQL by CPU and tune it. The AWR lab’s method is the same: pick the top 3 wait events, explain each, and say what you would do about it — starting with the largest share of DB time.',
          whyWrong: [
            'Adding indexes before reading the plan is the reflex the lesson warns against. The first step is the top SQL by CPU and its plan, not an index on every table.',
            '',
            'Statistics are a check, not the first action. The lesson’s first move when DB CPU dominates is the top SQL by CPU; the statistics check comes when the plan’s estimated and actual rows disagree.',
            'More CPU is a guess, not a diagnosis. The lesson’s method is evidence first: the top SQL by CPU is the work to tune.'
          ] },
        { q: 'A plan step estimates 10 rows and returns 100,000. What do you check first?',
          options: [
            'The index — a plan gap is always fixed by adding one.',
            'The statistics: last_analyzed and the stale flag, then gather statistics with DBMS_STATS if they are stale. A large gap means the optimizer’s guess about the data was wrong.',
            'The SGA size — a plan gap means the shared pool is too small.',
            'The database version — plan gaps only happen on old versions.'
          ],
          correct: 1,
          why: 'The plan-analysis topic says a large gap between estimated and actual rows means the optimizer’s guess about the data was wrong — usually because statistics are stale or missing — and the statistics topic adds the check: last_analyzed and the stale flag, gathered with DBMS_STATS. Stale statistics are the most common cause of a plan changing for no visible reason.',
          whyWrong: [
            'An index is a possible fix, not the first check. The lesson says to check the statistics first when estimated and actual rows disagree by that much.',
            '',
            'The SGA size does not make the optimizer mis-estimate rows. The lesson’s cause is statistics — stale or missing — or a predicate more or less selective than assumed.',
            'Plan gaps happen on any version when the statistics are stale. The lesson names statistics, not the version, as the cause.'
          ] },
        { q: 'v$session shows five sessions blocked, all pointing at one head blocker. What do you do?',
          options: [
            'Kill the five waiting sessions — the block clears when the waiters are gone.',
            'Kill the blocker immediately, without checking what it is doing.',
            'Follow the chain to the head blocker, check what it is doing and how long it has held the lock, then fix the blocker — killing waiters one by one never fixes a block.',
            'Ignore it — blocks always clear on their own within minutes.'
          ],
          correct: 2,
          why: 'The wait-event topic says a blocking session is found in v$session, the blocker is the session holding the lock, and you follow the chain to the head blocker, check what it is doing and how long it has held the lock, and fix the blocker, not the waiters. Killing waiters one by one never fixes a block.',
          whyWrong: [
            'Killing waiters removes the symptoms and leaves the blocker holding the lock. The lesson says this directly.',
            'The lesson says to check what the blocker is doing and how long it has held the lock before acting. An idle blocker may be holding a lock a transaction still needs.',
            '',
            'A block with one head blocker and five waiters does not reliably clear on its own. The lesson’s fix is the head blocker, found through the v$session chain.'
          ] },
        { q: 'Before you enable Transparent Data Encryption, which of these must exist?',
          options: [
            'Nothing — TDE can be enabled on any database at any time.',
            'Only the wallet file — the master key and the password plan are optional.',
            'A keystore (wallet) configured in sqlnet.ora, a master key created and backed up, and a plan for the wallet password and the wallet file backup — lose the wallet and its password and the encrypted data cannot be recovered, even from a good backup.',
            'Only a backup — the wallet is created automatically when TDE is enabled.'
          ],
          correct: 2,
          why: 'The security topic lists the three prerequisites exactly: a keystore (wallet) configured in sqlnet.ora, a master key created and backed up, and a plan for the wallet password and the wallet file backup. It adds the consequence — lose the wallet and its password and the encrypted data cannot be recovered, even from a good backup — and that TDE is part of the Oracle Advanced Security option, so licensing must be verified before enabling it outside your own lab.',
          whyWrong: [
            'TDE has prerequisites and a licensing check. The lesson lists three things that must exist first, and warns against enabling it without a backed-up wallet.',
            'The wallet alone is not enough: the master key must be created and backed up, and the wallet password and wallet file backup must be planned. All three are in the lesson’s list.',
            '',
            'A backup does not create the wallet, and a backup of encrypted data is still encrypted. The lesson says the keystore must be configured and the master key backed up before TDE is enabled.'
          ] },
        { q: 'What makes a DBA script safe to run twice?',
          options: [
            'Running it only once, ever — a script that runs twice is unsafe by definition.',
            'Exiting 0 always, so the second run looks successful.',
            'Idempotency: check before you create, or use CREATE OR REPLACE, so the second run reports “already done” and changes nothing.',
            'Deleting everything first, so the second run starts from a clean state.'
          ],
          correct: 2,
          why: 'The automation topic says to be idempotent: running a script twice must not double-apply its effect — check before you create, use CREATE OR REPLACE, and make the script report “already done” on the second run. The lab’s verification is that the second script run changes nothing and its log proves it.',
          whyWrong: [
            '“Run it only once” is not a control — the lesson says a script that cannot run twice safely will be run twice unsafely. Safety belongs in the script.',
            'Exiting 0 always is the defect the lesson warns about: a script that reports success when a check failed is worse than no check at all. The second run must report “already done”, not a false success.',
            '',
            'Deleting first makes the script destructive on every run. Idempotency means the second run changes nothing — check-before-create, not delete-and-recreate.'
          ] }
      ]
    }
  ];

  // ---- Phase 7: command reference. ----
  // Every entry is a command ALREADY on the page, in the module named.
  // No new commands, no new URLs: references reuse the Official references
  // lists already on the page.
  var COMMANDS = [
    { name: 'BACKUP DATABASE PLUS ARCHIVELOG', env: 'RMAN', module: 'Module 1',
      syntax: 'BACKUP DATABASE PLUS ARCHIVELOG;',
      purpose: 'Take a full backup of the database plus the archived redo logs, so the backup can be recovered to a point in time.',
      priv: 'SYSDBA (RMAN target connection).',
      example: 'RMAN> BACKUP DATABASE PLUS ARCHIVELOG;',
      expected: '“backup set complete” and “backup completed” in the RMAN log; the backup is listed by LIST BACKUP SUMMARY.',
      errors: 'Backup fails because the fast recovery area is full — clear obsolete backups with REPORT OBSOLETE and DELETE OBSOLETE in RMAN, or enlarge the FRA, then re-run.',
      ref: { label: 'Oracle Database Backup and Recovery Advanced User’s Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/' } },
    { name: 'BACKUP INCREMENTAL LEVEL 1 DATABASE', env: 'RMAN', module: 'Module 1',
      syntax: 'BACKUP INCREMENTAL LEVEL 1 DATABASE;',
      purpose: 'Take a level 1 incremental backup: only the blocks changed since the last level 0 or level 1 backup. Level 0 is the full backup.',
      priv: 'SYSDBA (RMAN target connection).',
      example: 'RMAN> BACKUP INCREMENTAL LEVEL 1 DATABASE;',
      expected: 'Incremental backup completes; the backup set is listed by LIST BACKUP SUMMARY.',
      errors: 'Running a level 1 without a level 0 first — take the full (level 0) backup first, then the incremental.',
      ref: { label: 'Oracle Database Backup and Recovery Advanced User’s Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/' } },
    { name: 'LIST BACKUP SUMMARY', env: 'RMAN', module: 'Module 1',
      syntax: 'LIST BACKUP SUMMARY;',
      purpose: 'List the backups RMAN knows about, with type, device and completion time — the check that a backup exists before you trust it.',
      priv: 'SYSDBA (RMAN target connection).',
      example: 'RMAN> LIST BACKUP SUMMARY;',
      expected: 'A table of backups (“List of Backups”, Key, TY, LV, Device Type, Completion Time) showing the new backup with today’s completion time.',
      errors: 'A backup that cannot be listed afterwards was not written where RMAN expects — check the channel and destination in SHOW ALL.',
      ref: { label: 'Oracle Database Backup and Recovery Reference, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/rcmrf/' } },
    { name: 'REPORT NEED BACKUP', env: 'RMAN', module: 'Module 1',
      syntax: 'REPORT NEED BACKUP;',
      purpose: 'Report which files still need a backup under the current retention policy — the proof that a backup round is complete.',
      priv: 'SYSDBA (RMAN target connection).',
      example: 'RMAN> REPORT NEED BACKUP;',
      expected: 'Nothing outstanding after a full backup: no files needing backup are reported.',
      errors: 'Files still listed after a backup — the backup did not cover them, or the retention policy expects more; check the backup scope and the policy in SHOW ALL.',
      ref: { label: 'Oracle Database Backup and Recovery Reference, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/rcmrf/' } },
    { name: 'VALIDATE DATABASE', env: 'RMAN', module: 'Module 1',
      syntax: 'VALIDATE DATABASE;',
      purpose: 'Check the datafiles for physical corruption without restoring anything — the first check in the corruption lab.',
      priv: 'SYSDBA (RMAN target connection).',
      example: 'RMAN> VALIDATE DATABASE;',
      expected: 'VALIDATE reports the corrupt block (file and block number) if there is one; a clean database validates with no corruption reported.',
      errors: 'VALIDATE reports a corrupt block — note the file and block numbers and use BLOCKRECOVER; do not ignore the report.',
      ref: { label: 'Oracle Database Backup and Recovery Reference, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/rcmrf/' } },
    { name: 'RESTORE DATAFILE / RECOVER DATAFILE / ALTER DATABASE DATAFILE … ONLINE (PDB)', env: 'RMAN / SQL*Plus', module: 'Module 1',
      syntax: 'RESTORE DATAFILE n; RECOVER DATAFILE n; (RMAN, CDB root) then ALTER DATABASE DATAFILE n ONLINE; (SQL*Plus, PDB service)',
      purpose: 'Restore a lost datafile from backup, recover it by applying redo, and bring it back online — the lost-datafile lab sequence. RESTORE and RECOVER run in RMAN connected to the CDB root; the ONLINE step runs in the PDB itself, in SQL*Plus connected to the PDB service. RMAN’s documented SQL command takes only a single quoted statement (SQL \'statement\'), so there is no two-string form that runs a statement in a named PDB.',
      priv: 'SYSDBA.',
      example: 'RMAN> RESTORE DATAFILE 5;\nRMAN> RECOVER DATAFILE 5;\nSQL> ALTER DATABASE DATAFILE 5 ONLINE;',
      expected: '“restoring datafile”, “media recovery complete”, then “Database altered.” from the SQL*Plus ONLINE step; v$datafile shows the file ONLINE afterwards.',
      errors: 'RESTORE fails with no usable backup — take a fresh full backup first and retry. RECOVER reports missing archived logs — the backup chain is incomplete; check ARCHIVELOG mode and the FRA, take a fresh full backup, and retry. The ONLINE step run in the CDB root instead of the PDB does not bring a PDB datafile online — run it in SQL*Plus connected to the PDB service. Run only on a disposable lab database with a known-good backup first.',
      ref: { label: 'Oracle Database Backup and Recovery Advanced User’s Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/' } },
    { name: 'RESTORE CONTROLFILE FROM AUTOBACKUP', env: 'RMAN', module: 'Module 1',
      syntax: 'STARTUP NOMOUNT; SET DBID n; RESTORE CONTROLFILE FROM AUTOBACKUP; ALTER DATABASE MOUNT; RECOVER DATABASE; ALTER DATABASE OPEN RESETLOGS;',
      purpose: 'Restore the control file from its autobackup when every copy is lost, then mount, recover and open the database.',
      priv: 'SYSDBA.',
      example: 'RMAN> STARTUP NOMOUNT;\nRMAN> SET DBID 1234567890;\nRMAN> RESTORE CONTROLFILE FROM AUTOBACKUP;\nRMAN> ALTER DATABASE MOUNT;\nRMAN> RECOVER DATABASE;\nRMAN> ALTER DATABASE OPEN RESETLOGS;',
      expected: '“control file restore from AUTOBACKUP complete”, “database mounted”, “media recovery complete”, “database opened”. Replace 1234567890 with your own DBID.',
      errors: 'SET DBID forgotten with no recovery catalog — RMAN cannot find the autobackup; set the DBID and retry from NOMOUNT. Opening without RESETLOGS after a backup control file — recovery with a backup control file always ends in OPEN RESETLOGS. Take a new full backup immediately afterwards.',
      ref: { label: 'Oracle Database Backup and Recovery Advanced User’s Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/' } },
    { name: 'RESTORE SPFILE FROM AUTOBACKUP', env: 'RMAN', module: 'Module 1',
      syntax: 'SET DBID n; STARTUP FORCE NOMOUNT; RESTORE SPFILE FROM AUTOBACKUP; SHUTDOWN IMMEDIATE; STARTUP;',
      purpose: 'Restore the SPFILE from autobackup when the instance is down (Path A). If the instance is still running, use CREATE SPFILE FROM MEMORY instead (Path B).',
      priv: 'SYSDBA.',
      example: 'RMAN> SET DBID 1234567890;\nRMAN> STARTUP FORCE NOMOUNT;\nRMAN> RESTORE SPFILE FROM AUTOBACKUP;\nRMAN> SHUTDOWN IMMEDIATE;\nRMAN> STARTUP;',
      expected: '“restoring spfile from AUTOBACKUP”, then shutdown and a clean startup with the database mounted and opened. The restart is required so the instance reads the restored SPFILE.',
      errors: 'DBID not set — the autobackup is not found; set the DBID and retry. Restoring the SPFILE but not restarting — the instance keeps running on the dummy parameter file; restart it. Autobackups not in the default format — set the format first inside a RUN block.',
      ref: { label: 'Oracle Database Backup and Recovery Advanced User’s Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/' } },
    { name: 'RESTORE ARCHIVELOG / RECOVER DATABASE', env: 'RMAN', module: 'Module 1',
      syntax: 'RESTORE ARCHIVELOG FROM SEQUENCE n UNTIL SEQUENCE m; RECOVER DATABASE;',
      purpose: 'Restore missing archived redo logs from backup, then apply them with media recovery — the archived-redo recovery step.',
      priv: 'SYSDBA (RMAN target connection).',
      example: 'RMAN> RESTORE ARCHIVELOG FROM SEQUENCE 120 UNTIL SEQUENCE 135;\nRMAN> RECOVER DATABASE;',
      expected: 'The restore reports the archived logs restored; recovery reports “media recovery complete”. Use your own sequence numbers — 120 to 135 are examples only.',
      errors: 'The restore reports a log not found in backup — the backup chain is incomplete; take a fresh full backup plus archivelog backup and retry. Recovery stops at a genuinely unrecoverable log — only incomplete recovery to the last available log is possible, and the data after that point is lost.',
      ref: { label: 'Oracle Database Backup and Recovery Advanced User’s Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/' } },
    { name: 'CONFIGURE CONTROLFILE AUTOBACKUP ON', env: 'RMAN', module: 'Module 1',
      syntax: 'CONFIGURE CONTROLFILE AUTOBACKUP ON;',
      purpose: 'Make RMAN back up the control file (and the SPFILE) automatically with every backup, so control-file and SPFILE recovery from autobackup is possible.',
      priv: 'SYSDBA (RMAN target connection).',
      example: 'RMAN> CONFIGURE CONTROLFILE AUTOBACKUP ON;',
      expected: 'SHOW ALL reports control-file autobackup ON. The DBID is part of the default autobackup file name (c-DBID-date-sequence) and the alert log records the location of every autobackup.',
      errors: 'Autobackup left OFF — control-file and SPFILE recovery from autobackup is not possible until it is turned on and a backup has run.',
      ref: { label: 'Oracle Database Backup and Recovery Reference, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/rcmrf/' } },
    { name: 'CONFIGURE DEVICE TYPE DISK PARALLELISM', env: 'RMAN', module: 'Module 1',
      syntax: 'CONFIGURE DEVICE TYPE DISK PARALLELISM n;',
      purpose: 'Set how many RMAN channels (parallel backup streams) are used at once. More channels split the work across more datafiles, up to the limit of the disk, CPU and I/O path.',
      priv: 'SYSDBA (RMAN target connection).',
      example: 'RMAN> CONFIGURE DEVICE TYPE DISK PARALLELISM 4;\nRMAN> BACKUP DATABASE PLUS ARCHIVELOG;',
      expected: 'SHOW ALL reports the parallelism setting; the backup log shows four channels (ORA_DISK_1 to ORA_DISK_4) working in parallel.',
      errors: 'Raising parallelism and seeing no improvement — the limit is the disk or I/O path, not the channel count; check where the time goes before raising it further. Record the original setting so you can restore it.',
      ref: { label: 'Oracle Database Backup and Recovery Reference, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/rcmrf/' } },
    { name: 'REPORT OBSOLETE', env: 'RMAN', module: 'Module 1',
      syntax: 'REPORT OBSOLETE;',
      purpose: 'List the backups that are outside the retention policy and no longer needed — the safe way to find what can be reclaimed from the FRA.',
      priv: 'SYSDBA (RMAN target connection).',
      example: 'RMAN> REPORT OBSOLETE;',
      expected: 'A list of obsolete backup pieces under the current retention policy. Deletion is a separate step: DELETE OBSOLETE in RMAN.',
      errors: 'Deleting backup files by hand from the operating system instead — never do this; delete obsolete backups only with RMAN DELETE OBSOLETE, after checking what REPORT OBSOLETE would remove.',
      ref: { label: 'Oracle Database Backup and Recovery Reference, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/rcmrf/' } },
    { name: 'BLOCKRECOVER DATAFILE n BLOCK m', env: 'RMAN', module: 'Module 1',
      syntax: 'BLOCKRECOVER DATAFILE n BLOCK m;',
      purpose: 'Recover a single corrupt block from backup (block media recovery) without restoring the whole datafile.',
      priv: 'SYSDBA (RMAN target connection).',
      example: 'RMAN> BLOCKRECOVER DATAFILE 5 BLOCK 123;',
      expected: 'BLOCKRECOVER reports media recovery complete; a second VALIDATE reports no corruption and v$database_block_corruption returns no rows. Use the file and block numbers from the VALIDATE output — 5 and 123 are examples only.',
      errors: 'BLOCKRECOVER with the wrong block number — re-check the VALIDATE output and the corruption view. No usable backup — block media recovery needs the backup; take one first and retry. Corrupt a block only in a disposable test tablespace.',
      ref: { label: 'Oracle Database Backup and Recovery Advanced User’s Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/' } },
    { name: 'SELECT file#, name, status FROM v$datafile', env: 'SQL*Plus', module: 'Module 1',
      syntax: "SELECT file#, name, status FROM v$datafile WHERE status != 'ONLINE';",
      purpose: 'Find datafiles that are not online — the check before and after a lost-datafile recovery.',
      priv: 'A database login that can read the v$ views (SYSDBA in the lab).',
      example: "SQL> SELECT file#, name, status FROM v$datafile WHERE file# = 5;",
      expected: '“no rows selected” when every file is online; otherwise the file number, name and status of each offline file.',
      errors: 'Using the wrong file number — record the file number and name from v$datafile before taking a file offline, and use your own number (5 is the lab example).',
      ref: { label: 'Oracle Database Reference, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/refrn/' } },
    { name: 'SELECT … FROM v$recovery_file_dest', env: 'SQL*Plus', module: 'Module 1',
      syntax: 'SELECT name, space_limit, space_used, space_reclaimable, number_of_files FROM v$recovery_file_dest;',
      purpose: 'Show FRA space used against space limit — the daily check that the FRA is not about to fill and stall archiving.',
      priv: 'A database login that can read the v$ views (SYSDBA in the lab).',
      example: 'SQL> SELECT name, space_limit, space_used, space_reclaimable, number_of_files FROM v$recovery_file_dest;',
      expected: 'One row per FRA location with space limit, space used, reclaimable space and file count. Compare used against limit before every backup.',
      errors: 'FRA nearly full after a backup — check REPORT OBSOLETE and the retention policy before deleting anything, and never delete backup files by hand from the operating system.',
      ref: { label: 'Oracle Database Reference, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/refrn/' } },
    { name: 'SELECT … FROM v$dataguard_stats', env: 'SQL*Plus', module: 'Module 2',
      syntax: 'SELECT * FROM v$dataguard_stats;',
      purpose: 'Read transport lag (redo not yet shipped) versus apply lag (redo shipped but not yet applied) on a Data Guard pair.',
      priv: 'A database login that can read v$dataguard_stats.',
      example: 'SQL> SELECT * FROM v$dataguard_stats;',
      expected: 'Rows including transport lag, apply lag and apply rate (for example apply rate 1.20 MByte/s). On the single-instance lab there is no standby, so this returns no standby rows — it is a walkthrough, not a live diagnosis.',
      errors: 'Confusing transport lag with apply lag — they point at different fixes (shipping versus applying). Read both numbers before deciding which one to fix.',
      ref: { label: 'Oracle Data Guard Concepts and Administration, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/' } },
    { name: 'SELECT … FROM v$asm_diskgroup', env: 'SQL*Plus', module: 'Module 2',
      syntax: 'SELECT group_number, name, type, total_mb, free_mb FROM v$asm_diskgroup;',
      purpose: 'Show each ASM disk group’s redundancy type (NORMAL / HIGH / EXTERNAL) and its total and free space.',
      priv: 'SYSASM / SYSDBA as applicable on a real ASM environment.',
      example: 'SQL> SELECT group_number, name, type, total_mb, free_mb FROM v$asm_diskgroup;',
      expected: 'One row per disk group (for example group 1, DATA, NORMAL, 102400 total, 51200 free). On the single-instance lab there is no ASM, so the query returns no rows.',
      errors: 'Sizing on raw capacity and forgetting mirroring reduces usable space (normal redundancy gives roughly half the raw capacity). Ignoring failure groups — mirrored copies on the same failure group protect nothing.',
      ref: { label: 'Oracle Automatic Storage Management Administrator’s Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/ostmg/' } },
    { name: 'SELECT … FROM v$session WHERE blocking_session IS NOT NULL', env: 'SQL*Plus', module: 'Module 4',
      syntax: 'SELECT sid, serial#, blocking_session, event, seconds_in_wait FROM v$session WHERE blocking_session IS NOT NULL;',
      purpose: 'Find blocked sessions and the session blocking each one — the start of a blocking-chain diagnosis.',
      priv: 'A database login that can read the v$ views (SYSDBA in the lab).',
      example: 'SQL> SELECT sid, serial#, blocking_session, event, seconds_in_wait FROM v$session WHERE blocking_session IS NOT NULL;',
      expected: 'One row per blocked session with its blocker. Follow the chain to the head blocker, check what it is doing and how long it has held the lock, and fix the blocker, not the waiters.',
      errors: 'Killing waiters one by one — it never fixes a block. Killing the blocker without checking what it is doing and how long it has held the lock.',
      ref: { label: 'Oracle Database Reference, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/refrn/' } },
    { name: 'SELECT … FROM v$system_event (top non-idle waits)', env: 'SQL*Plus', module: 'Module 4',
      syntax: "SELECT event, total_waits, time_waited FROM v$system_event WHERE wait_class != 'Idle' ORDER BY time_waited DESC FETCH FIRST 5 ROWS ONLY;",
      purpose: 'List the top non-idle wait events by time waited — the first step in telling a CPU bottleneck from an I/O bottleneck.',
      priv: 'A database login that can read the v$ views (SYSDBA in the lab).',
      example: "SQL> SELECT event, total_waits, time_waited FROM v$system_event WHERE wait_class != 'Idle' ORDER BY time_waited DESC FETCH FIRST 5 ROWS ONLY;",
      expected: 'The top wait events with wait counts and times (for example db file sequential read, db file scattered read). DB time is DB CPU plus all waits: if DB CPU dominates, find the top SQL by CPU; if waits dominate, classify them.',
      errors: 'Treating every wait as a problem — idle waits are excluded here for a reason. Judging a bottleneck from one snapshot instead of the top events and their share of DB time.',
      ref: { label: 'Oracle Database Reference, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/refrn/' } },
    { name: 'DBMS_XPLAN.DISPLAY_CURSOR', env: 'SQL*Plus', module: 'Module 4',
      syntax: "SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR('sql_id', 0, 'ALLSTATS LAST'));",
      purpose: 'Show the execution plan for a SQL ID with estimated rows (E-Rows) and actual rows (A-Rows) side by side, after the query has run.',
      priv: 'A database login that can read the v$ views (SYSDBA in the lab).',
      example: "SQL> SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR('abc123def456', 0, 'ALLSTATS LAST'));",
      expected: 'The plan with E-Rows and A-Rows per step, plus buffers (logical reads). Use your own SQL ID — abc123def456 is the example from the module.',
      errors: 'Judging a plan by cost alone — cost is the optimizer’s internal estimate, not a measurement. A large E-Rows vs A-Rows gap means the optimizer’s guess was wrong: check last_analyzed and the stale flag first.',
      ref: { label: 'Oracle Database SQL Tuning Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/tgsql/' } },
    { name: 'SELECT … FROM dba_objects WHERE status = \'INVALID\'', env: 'SQL*Plus', module: 'Module 3',
      syntax: "SELECT owner, object_name, object_type FROM dba_objects WHERE status = 'INVALID';",
      purpose: 'List invalid objects after a migration — one of the schema-layer validation checks that row counts cannot replace.',
      priv: 'A database login that can read the DBA_ views.',
      example: "SQL> SELECT owner, object_name, object_type FROM dba_objects WHERE status = 'INVALID';",
      expected: 'No rows on a clean target; otherwise the invalid objects to recompile, with their owners and types. Run on source and target and compare.',
      errors: 'Proving a migration with row counts alone — an index can be missing, a sequence restarted, a grant gone, or a trigger disabled while every count matches. Run the full validation checklist.',
      ref: { label: 'Oracle Database Reference, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/refrn/' } },
    { name: 'SELECT … FROM nls_database_parameters (character set)', env: 'SQL*Plus', module: 'Module 3',
      syntax: "SELECT parameter, value FROM nls_database_parameters WHERE parameter LIKE '%CHARACTERSET%';",
      purpose: 'Compare the character set on source and target before a migration — data in a character set the target cannot represent is corrupted or rejected.',
      priv: 'A database login that can read the NLS views.',
      example: "SQL> SELECT parameter, value FROM nls_database_parameters WHERE parameter LIKE '%CHARACTERSET%';",
      expected: 'The character-set values for source and target side by side. The fix is decided before the migration, not discovered in it.',
      errors: 'Discovering a character-set mismatch during the import — the assessment comparison is the step that prevents it. Also check DBTIMEZONE for TIMESTAMP WITH LOCAL TIME ZONE data.',
      ref: { label: 'Oracle Database Globalization Support Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/nlspg/' } },
    { name: 'SHOW CONFIGURATION', env: 'Data Guard Broker (DGMGRL)', module: 'Module 2',
      syntax: "SHOW CONFIGURATION;",
      purpose: 'Show the Data Guard Broker configuration: protection mode, members, Fast-Start Failover state and overall status.',
      priv: 'DGMGRL access where a broker is in place.',
      example: 'DGMGRL> SHOW CONFIGURATION;',
      expected: 'Configuration name, Protection Mode (for example MaxPerformance), members (primary and physical standby), Fast-Start Failover state, and Configuration Status: SUCCESS. “Ready for Switchover” is NOT in this output — it comes from VALIDATE DATABASE.',
      errors: 'Reading SHOW CONFIGURATION for “Ready for Switchover” — that line comes from VALIDATE DATABASE, not from SHOW CONFIGURATION.',
      ref: { label: 'Oracle Data Guard Broker, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/dgbkr/' } },
    { name: 'SHOW DATABASE VERBOSE', env: 'Data Guard Broker (DGMGRL)', module: 'Module 2',
      syntax: "SHOW DATABASE VERBOSE 'dbname';",
      purpose: 'Show the longer property list for one database in the broker configuration — read its Role and state lines first.',
      priv: 'DGMGRL access where a broker is in place.',
      example: "DGMGRL> SHOW DATABASE VERBOSE 'labdb';",
      expected: 'The database’s properties, role and state. Use your own database name — labdb is the lab example.',
      errors: 'Running DGMGRL commands where no broker is in place — on the single-instance lab there is no standby, so this is a walkthrough of what each command reports on a real configuration.',
      ref: { label: 'Oracle Data Guard Broker, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/dgbkr/' } },
    { name: 'VALIDATE DATABASE (DGMGRL)', env: 'Data Guard Broker (DGMGRL)', module: 'Module 2',
      syntax: "VALIDATE DATABASE 'dbname';",
      purpose: 'Validate one database in the broker configuration — this is where “Ready for Switchover: Yes” and “Ready for Failover” come from.',
      priv: 'DGMGRL access where a broker is in place.',
      example: "DGMGRL> VALIDATE DATABASE 'labdb';",
      expected: 'Database Role (for example Physical standby database), Primary Database, Ready for Switchover: Yes, Ready for Failover: Yes (Primary Running).',
      errors: 'Assuming a database is ready for switchover because SHOW CONFIGURATION says SUCCESS — readiness is what VALIDATE DATABASE reports.',
      ref: { label: 'Oracle Data Guard Broker, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/dgbkr/' } },
    { name: 'aws rds describe-db-instances', env: 'AWS CLI', module: 'Module 3',
      syntax: 'aws rds describe-db-instances --query "DBInstances[].{ID:DBInstanceIdentifier,Class:DBInstanceClass,Engine:Engine,Status:DBInstanceStatus,MultiAZ:MultiAZ}"',
      purpose: 'List the RDS instances in the account with class, engine, status and Multi-AZ — the check for what the console created.',
      priv: 'An IAM identity with RDS read permissions (least privilege — RDS permissions, not full administrator access).',
      example: 'aws rds describe-db-instances --query "DBInstances[].{ID:DBInstanceIdentifier,Class:DBInstanceClass,Engine:Engine,Status:DBInstanceStatus,MultiAZ:MultiAZ}"',
      expected: 'A table of instances (for example labdb-rds, db.t3.medium, oracle-se2, available, MultiAZ True).',
      errors: 'Running AWS commands with the root account or a shared access key — use your own IAM identity with only the permissions needed, and never put access keys in code, notes or screenshots.',
      ref: { label: 'Amazon RDS for Oracle — User Guide', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_Oracle.html' } },
    { name: 'aws rds create-db-snapshot', env: 'AWS CLI', module: 'Module 3',
      syntax: 'aws rds create-db-snapshot --db-instance-identifier <id> --db-snapshot-identifier <snap-id>',
      purpose: 'Take a manual DB snapshot: a point-in-time copy you keep until you delete it, and the right tool before a risky change because it survives the instance.',
      priv: 'An IAM identity with RDS snapshot permissions.',
      example: 'aws rds create-db-snapshot --db-instance-identifier labdb-rds --db-snapshot-identifier labdb-rds-snap-01',
      expected: 'DBSnapshotIdentifier and Status: creating; the snapshot becomes available. Remember the restored instance is a second billable instance, and snapshots keep billing until deleted.',
      errors: 'Forgetting the snapshot is billable storage — delete snapshots you no longer need when the lab is done. Relying on Multi-AZ instead of a snapshot before a change.',
      ref: { label: 'Amazon RDS for Oracle — User Guide', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_Oracle.html' } },
    { name: 'aws rds restore-db-instance-from-db-snapshot', env: 'AWS CLI', module: 'Module 3',
      syntax: 'aws rds restore-db-instance-from-db-snapshot --db-instance-identifier <new-id> --db-snapshot-identifier <snap-id>',
      purpose: 'Restore a snapshot to a new RDS instance — point-in-time restore creates a new instance, never overwriting the original.',
      priv: 'An IAM identity with RDS restore permissions.',
      example: 'aws rds restore-db-instance-from-db-snapshot --db-instance-identifier labdb-rds-restored --db-snapshot-identifier labdb-rds-snap-01',
      expected: 'DBInstanceIdentifier and Status: creating for the new instance. The endpoint changes — record the new endpoint, parameter group and status.',
      errors: 'Expecting the restore to overwrite the original instance — it creates a new, second billable instance. Forgetting to delete the restored instance when the lab is done.',
      ref: { label: 'Amazon RDS for Oracle — User Guide', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_Oracle.html' } },
    { name: 'aws cloudwatch describe-alarms', env: 'AWS CLI', module: 'Module 3',
      syntax: 'aws cloudwatch describe-alarms --query "MetricAlarms[].{Name:AlarmName,Metric:MetricName,State:StateValue}"',
      purpose: 'List the CloudWatch alarms that exist, with their metric and state — the check that the storage, CPU and replica-lag alarms were actually created.',
      priv: 'An IAM identity with CloudWatch read permissions.',
      example: 'aws cloudwatch describe-alarms --query "MetricAlarms[].{Name:AlarmName,Metric:MetricName,State:StateValue}"',
      expected: 'The alarms with their names, metrics (for example FreeStorageSpace, CPUUtilization, ReplicaLag) and states. Alarms and detailed monitoring are billable — delete alarms you no longer need when the lab is done.',
      errors: 'An alarm with no notification action — an alarm that pages nobody is decoration. Alarms need a threshold, an evaluation period and an action (usually SNS to email).',
      ref: { label: 'Amazon RDS User Guide — Monitoring overview', url: 'https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/MonitoringOverview.html' } },
    { name: 'expdp / impdp (Data Pump)', env: 'Linux shell — Data Pump', module: 'Module 3',
      syntax: 'expdp user@service schemas=SCHEMA directory=DATA_PUMP_DIR dumpfile=file.dmp logfile=file.log',
      purpose: 'Export a schema (Data Pump) and import it — the usual path for Oracle to Oracle migration, including to RDS.',
      priv: 'A database user that can export/import the schema; on RDS, the RDS master user and an IAM role that lets RDS read the dump file from S3.',
      example: 'expdp LAB_USERNAME@oracle19c-pdb-lab schemas=APP_SCHEMA directory=DATA_PUMP_DIR dumpfile=app_schema.dmp logfile=app_schema.log\n-- On RDS, Data Pump cannot use a local directory. Upload the dump file to S3 first, download it to the RDS DATA_PUMP_DIR with rdsadmin.rdsadmin_s3_tasks.download_from_s3, then import against the RDS endpoint as the RDS master user:\nimpdp admin@rds-endpoint schemas=APP_SCHEMA directory=DATA_PUMP_DIR dumpfile=app_schema.dmp logfile=app_import.log',
      expected: 'Export and import jobs complete (“Job … completed”); row counts on source and target match — but prove the migration with the full validation checklist, not row counts alone.',
      errors: 'Trying to use a local directory on RDS — Data Pump on RDS works through S3. Privileges, directory objects or unsupported features failing on import — list what failed and what had to change.',
      ref: { label: 'Oracle Database Utilities, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/sutil/' } },
    { name: 'tkprof', env: 'Linux shell', module: 'Module 4',
      syntax: 'tkprof tracefile.trc tkprof-output.txt sys=no sort=fchela',
      purpose: 'Format a raw SQL Trace file into a readable report sorted by the resource you choose (here, fetch elapsed time).',
      priv: 'Operating-system access to the trace file on the lab host.',
      example: '$ tkprof tracefile.trc tkprof-output.txt sys=no sort=fchela',
      expected: 'A report listing the traced statements with count, CPU, elapsed, disk, query (logical reads), current and rows per execution. Find the trace file from v$diag_info (the “Default Trace File” row) and replace tracefile.trc with its real path.',
      errors: 'Tracing the whole database instead of one session — trace one session and one workload, or the answer drowns in noise and costs performance. Changing more than one thing between the before and after runs — the comparison then proves nothing.',
      ref: { label: 'Oracle Database SQL Tuning Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/tgsql/' } },
    { name: 'asmcmd lsdg', env: 'ASMCMD', module: 'Module 2',
      syntax: 'asmcmd lsdg',
      purpose: 'List the ASM disk groups from the ASM command line, with their redundancy type and free space — the quick ASM status check.',
      priv: 'Operating-system access on a host with Grid Infrastructure / ASM (SYSASM as applicable).',
      example: '$ asmcmd lsdg',
      expected: 'The disk groups with type and free space. On the single-instance lab there is no ASM, so there is nothing to list — this is a walkthrough, not a live check.',
      errors: 'Running asmcmd where no ASM exists — the lab has no Grid Infrastructure and no ASM disk groups, so the command has nothing to report here.',
      ref: { label: 'Oracle Automatic Storage Management Administrator’s Guide, 19c', url: 'https://docs.oracle.com/en/database/oracle/oracle-database/19/ostmg/' } }
  ];

  // ---- Phase 7: incident simulator. ----
  // SIMULATED scenarios: no live database is touched. Every step, option
  // and piece of evidence comes from diagnostic content already on the
  // page (lab details, expected output, troubleshooting). The learner picks
  // the next diagnostic step in order; wrong picks get feedback and a
  // retry, and the debrief states what the simulation did and did not prove.
  var SIMULATOR = [
    { id: 'sim-backup-fail', title: 'RMAN backup failure', lesson: '#module-1',
      setup: 'SIMULATED — not a live database. The nightly backup failed. The RMAN log ends with the backup failing, and the alert log reports archiving errors. The FRA is the prime suspect: the lesson says an FRA that fills up stops archiving, which can stall the database.',
      stages: [
        { evidence: 'RMAN log: the backup failed part-way through. Alert log: archiving errors. You have not yet looked at the FRA.',
          q: 'What do you check first?',
          options: [
            { t: 'Query v$recovery_file_dest to see FRA space used against space limit.', correct: true, fb: 'Correct. The FRA query shows space used against space limit — the check that confirms whether the FRA is the problem before you change anything.' },
            { t: 'Delete backup files by hand from the operating system to free space quickly.', correct: false, fb: 'Wrong — and dangerous. The FRA lab states it twice: delete obsolete backups only with RMAN DELETE OBSOLETE, never by hand. Hand-deleted files leave the RMAN repository believing the backups still exist, so restores then fail.' },
            { t: 'Re-run the backup immediately and hope it works this time.', correct: false, fb: 'Wrong. Re-running without diagnosing repeats the failure: if the FRA is full, the second backup fails the same way. Check the FRA first, then act on what it shows.' }
          ] },
        { evidence: 'v$recovery_file_dest: the FRA is 95% full. REPORT OBSOLETE lists several backups outside the retention policy.',
          q: 'How do you reclaim space safely?',
          options: [
            { t: 'Run REPORT OBSOLETE, then DELETE OBSOLETE in RMAN to remove the obsolete backups through RMAN.', correct: true, fb: 'Correct. Retention decides which backups RMAN keeps, backups outside the policy are obsolete and can be listed with REPORT OBSOLETE, and deletion is done with DELETE OBSOLETE in RMAN — never by hand.' },
            { t: 'Raise the backup parallelism to 8 so the backup finishes before the FRA fills.', correct: false, fb: 'Wrong. Parallelism changes how fast the backup runs, not how much space it needs. The FRA is full now; a faster backup still has nowhere to write.' },
            { t: 'Restart the database to clear the FRA.', correct: false, fb: 'Wrong. A restart does not free FRA space — the backups and archived logs are still there. Reclaim space through RMAN, or enlarge the FRA.' }
          ] },
        { evidence: 'DELETE OBSOLETE has run. The FRA now has free space. The backup has not been re-run yet.',
          q: 'How do you prove the backup is good now?',
          options: [
            { t: 'Assume it is fixed — the space is free, so the backup will work.', correct: false, fb: 'Wrong. Free space is not proof. The workshop’s rule is that a backup that has never been validated is not a known-good backup.' },
            { t: 'Re-run the backup, then check LIST BACKUP SUMMARY and REPORT NEED BACKUP, and run VALIDATE DATABASE (RESTORE VALIDATE for the capstone) to prove the backup is good.', correct: true, fb: 'Correct. The full-backup lab verifies with LIST BACKUP SUMMARY (the backup with today’s completion time) and REPORT NEED BACKUP (nothing outstanding), and the validation step is VALIDATE DATABASE — with RESTORE VALIDATE proving the backup pieces can be read back.' },
            { t: 'Delete the failed backup’s log so nobody sees the failure.', correct: false, fb: 'Wrong. Deleting the log hides the evidence. The workshop’s method is to keep a “what broke” log — a recovery story that includes a failure is the one an interviewer trusts.' }
          ] }
      ],
      debrief: 'Debrief: a failed backup is usually a space problem before it is a command problem. The order was: confirm the FRA is full (v$recovery_file_dest), reclaim space safely through RMAN (REPORT OBSOLETE + DELETE OBSOLETE — never by hand), then re-run and prove the backup with LIST BACKUP SUMMARY, REPORT NEED BACKUP and VALIDATE. This was a simulation: no backup was taken and no FRA was filled. The real version is the Module 1 full-backup and FRA labs (Class A).' },
    { id: 'sim-db-down', title: 'Database unavailable', lesson: '#module-1',
      setup: 'SIMULATED — not a live database. SQL Developer cannot connect to the lab. The database was up yesterday. No error has been read yet — only “connection failed”.',
      stages: [
        { evidence: 'SQL Developer: connection failed. No listener or service information has been checked yet.',
          q: 'What do you check first?',
          options: [
            { t: 'Restore the database from backup — a failed connection means the data is lost.', correct: false, fb: 'Wrong. A failed connection is usually a listener, network or service-name problem, not data loss. The SQL Developer lab says: if the connection fails, fix the listener, the network link and the service name before anything else.' },
            { t: 'Check the listener on the lab host (is it running, and does it list the service oracle19c-pdb-lab on port 1521?).', correct: true, fb: 'Correct. The lab’s troubleshooting order is: listener not running (start the listener on the lab host and re-test), then the service name, then the host or port.' },
            { t: 'Reboot the lab host — that fixes most connection problems.', correct: false, fb: 'Wrong. A reboot is a guess, not a diagnosis. The lab names the checks in order: listener, service name, host/port. Check them before restarting anything.' }
          ] },
        { evidence: 'The listener is running, but its status output does not list the service oracle19c-pdb-lab.',
          q: 'What does that tell you, and what do you check next?',
          options: [
            { t: 'The service name is wrong or the database has not registered with the listener — check the service name against the listener status output, and check the database is open and registered.', correct: true, fb: 'Correct. The lab says a wrong service name is checked against the listener status output. A running listener with no service listed means the service name is wrong or the database has not registered.' },
            { t: 'The listener is broken and must be reinstalled.', correct: false, fb: 'Wrong. The listener is running — it answered the status query. The problem is the service registration, not the listener software.' },
            { t: 'The password is wrong — change it and reconnect.', correct: false, fb: 'Wrong. A wrong password gives an authentication error, not a missing service. The evidence here is the service missing from the listener output.' }
          ] },
        { evidence: 'The service name is corrected in the SQL Developer connection. The listener now lists oracle19c-pdb-lab.',
          q: 'How do you prove the connection works?',
          options: [
            { t: 'Assume it works — the listener lists the service, so the database must be up.', correct: false, fb: 'Wrong. The listener listing the service is not proof of a working connection. The lab’s verification is the connection test succeeding and a query returning a row.' },
            { t: 'Use the Test button in SQL Developer, connect, and run SELECT SYSDATE FROM DUAL — the test must say “Success” and the query must return one row.', correct: true, fb: 'Correct. That is the lab’s verification exactly: the connection test succeeds and a query returns a row. Record the result — never the password.' },
            { t: 'Ping the host — if it answers, the database is available.', correct: false, fb: 'Wrong. A ping proves the host is reachable on the network. It says nothing about the listener, the service or the database.' }
          ] }
      ],
      debrief: 'Debrief: a failed connection is a listener / service / network problem until proven otherwise — never a restore problem. The order was: listener running, service name against the listener output, host and port, then the Test button and SELECT SYSDATE FROM DUAL as proof. This was a simulation: no connection was tested. The real version is the Module 1 SQL Developer connection lab (Class A).' },
    { id: 'sim-dg-transport', title: 'Data Guard transport lag', lesson: '#module-2',
      setup: 'SIMULATED — not a live database. The standby is behind the primary. v$dataguard_stats shows transport lag growing and apply lag at +00 00:00:00. There is no standby in the single-instance lab — this scenario walks through the diagnostic queries and the example output, as the lag lab does.',
      stages: [
        { evidence: 'v$dataguard_stats: transport lag growing, apply lag +00 00:00:00.',
          q: 'What does that combination tell you?',
          options: [
            { t: 'The standby is not applying redo — the apply process is the problem.', correct: false, fb: 'Wrong. Apply lag is zero, so the standby is applying everything it has received. The problem is upstream: the redo is not reaching the standby.' },
            { t: 'Transport lag is redo not yet shipped; apply lag is redo shipped but not yet applied. Growing transport lag with zero apply lag means the shipping is behind, not the applying.', correct: true, fb: 'Correct. The lag lab defines the two numbers exactly that way, and warns that confusing them points at different fixes — shipping versus applying.' },
            { t: 'The primary has stopped generating redo.', correct: false, fb: 'Wrong. If the primary had stopped generating redo, there would be no redo to lag behind on. Transport lag growing means redo exists and is not being shipped.' }
          ] },
        { evidence: 'Transport lag is the problem. You need the per-destination picture.',
          q: 'Which view do you read next, and what does it show?',
          options: [
            { t: 'v$archive_dest_status — per-destination status and error for each redo destination.', correct: true, fb: 'Correct. The lag lab’s step 2 is v$archive_dest_status: per-destination status and error. That is where a failed or erroring destination shows up.' },
            { t: 'v$asm_diskgroup — it shows whether the standby disk group is full.', correct: false, fb: 'Wrong. v$asm_diskgroup shows ASM disk-group space and redundancy. It says nothing about redo transport to a standby.' },
            { t: 'SHOW CONFIGURATION — it shows the transport lag per destination.', correct: false, fb: 'Wrong. SHOW CONFIGURATION shows the broker configuration, protection mode, members and overall status. The per-destination status and error live in v$archive_dest_status.' }
          ] },
        { evidence: 'v$archive_dest_status shows the standby destination in error. The transport problem is confirmed, and the fix is a shipping fix, not an apply fix.',
          q: 'What do you do before deciding the standby has caught up?',
          options: [
            { t: 'Fail over to the standby immediately — the primary cannot be trusted.', correct: false, fb: 'Wrong. A transport problem is not a failover case. The decision-tree lab says failover is for a primary that is lost or unrecoverable; a shipping problem is fixed, then the lag is watched back to zero.' },
            { t: 'Fix the shipping problem, then watch transport lag in v$dataguard_stats until it is back to 0 seconds, with the verification steps that prove it.', correct: true, fb: 'Correct. The lag capstone requires exactly this: the lag diagnosis runbook finished, with verification steps for lag back to 0 seconds. Transport lag at zero is the proof the shipping is fixed.' },
            { t: 'Restart the apply process — the standby will catch up faster.', correct: false, fb: 'Wrong. Apply lag is zero: the apply process is not the problem. Restarting it fixes nothing and confuses the diagnosis — shipping versus applying point at different fixes.' }
          ] }
      ],
      debrief: 'Debrief: the whole diagnosis turned on one distinction — transport lag is redo not yet shipped, apply lag is redo shipped but not yet applied. The order was: read both numbers in v$dataguard_stats, read the per-destination status and error in v$archive_dest_status, fix the shipping, and prove transport lag is back to 0 seconds. This was a simulation: there is no standby in the single-instance lab. The real version is the Module 2 lag-diagnosis lab (Class C).' },
    { id: 'sim-dg-apply', title: 'Data Guard apply lag', lesson: '#module-2',
      setup: 'SIMULATED — not a live database. The standby is 2 hours behind the primary and a maintenance window starts in 3 hours — the Module 2 scenario. v$dataguard_stats shows transport lag +00 00:00:00 and apply lag +00 02:00:00.',
      stages: [
        { evidence: 'v$dataguard_stats: transport lag +00 00:00:00, apply lag +00 02:00:00. The maintenance window opens in 3 hours.',
          q: 'Where is the problem, and what do you fix first?',
          options: [
            { t: 'Transport — the redo is not reaching the standby, so fix the network first.', correct: false, fb: 'Wrong. Transport lag is zero, so the redo has arrived. The lag lab warns that confusing transport lag with apply lag points at the wrong fix.' },
            { t: 'Apply — the redo has been shipped but the standby has not applied it. The fix is on the applying side, and the first job is to confirm it with the apply rate in v$dataguard_stats before the window opens.', correct: true, fb: 'Correct. Transport lag zero with apply lag at two hours means the shipping is fine and the applying is behind. The module scenario gives you 3 hours to find why apply is lagging and fix it without data loss.' },
            { t: 'The observer — it has stopped the standby from applying redo.', correct: false, fb: 'Wrong. The observer watches the primary and standby for Fast-Start Failover; it does not apply redo. Apply lag is a standby apply problem.' }
          ] },
        { evidence: 'Apply lag confirmed. You check the standby’s apply rate and whether real-time apply is possible. The lesson says standby redo logs are required for real-time apply.',
          q: 'What do you check about the standby redo logs?',
          options: [
            { t: 'Whether standby redo logs exist on the standby, and whether the count follows the rule: one more standby redo log group per thread than the primary has online redo log groups, at the same size.', correct: true, fb: 'Correct. Standby redo logs live on the standby and receive redo as it arrives, so the standby can apply it in real time instead of waiting for archived logs — and they are required for real-time apply and for the higher protection modes. Without them, the standby waits for archived logs.' },
            { t: 'Whether the primary has standby redo logs — the primary is where real-time apply happens.', correct: false, fb: 'Wrong. Standby redo logs live on the standby, not the primary. They receive redo as it arrives so the standby can apply it in real time.' },
            { t: 'Nothing — standby redo logs are only needed for switchover, not for apply lag.', correct: false, fb: 'Wrong. The lesson says standby redo logs are required for real-time apply. A standby without them cannot apply in real time, which is an apply-lag cause, not a switchover detail.' }
          ] },
        { evidence: 'The apply problem is understood and being fixed. The maintenance window is still 3 hours away, and the standby must be caught up before it opens.',
          q: 'How do you prove the standby has caught up, and what must you decide before the window?',
          options: [
            { t: 'Assume it has caught up — the fix was applied, so the lag must be gone.', correct: false, fb: 'Wrong. The lag capstone requires verification steps that prove lag is back to 0 seconds. Assuming it is fixed is not proof.' },
            { t: 'Watch apply lag in v$dataguard_stats until it reads 0 seconds, then decide — switchover or failover — with a clear reason and a rollback plan, before the window opens.', correct: true, fb: 'Correct. The lag capstone’s completion criteria are the runbook with verification steps for lag back to 0 seconds, and the module scenario requires the switchover-vs-failover decision with a reason and a rollback plan before the window opens.' },
            { t: 'Fail over now — a 2-hour lag means the standby can never catch up.', correct: false, fb: 'Wrong. A 2-hour apply lag is a problem to fix, not a failover trigger. The decision-tree lab says failover is for a primary that is lost or unrecoverable, and failing over without checking whether the standby has all the redo is listed as a common error.' }
          ] }
      ],
      debrief: 'Debrief: apply lag is a standby-side problem, and the diagnosis stayed on the applying side — transport lag zero, apply rate and real-time apply (standby redo logs), then proof that apply lag is back to 0 seconds before the window. The switchover-vs-failover decision comes after the lag is understood, with a reason and a rollback plan. This was a simulation: there is no standby in the single-instance lab. The real version is the Module 2 lag-diagnosis lab (Class C).' },
    { id: 'sim-blocking', title: 'Blocking session', lesson: '#module-4',
      setup: 'SIMULATED — not a live database. Users report the app is hanging. Five sessions are waiting, and all of them point at one session. The blocker has been idle for 40 minutes.',
      stages: [
        { evidence: 'Five sessions are waiting. You have not yet found the blocker.',
          q: 'What do you run first?',
          options: [
            { t: 'Kill the five waiting sessions — that clears the wait immediately.', correct: false, fb: 'Wrong. Killing waiters one by one never fixes a block: the blocker still holds the lock, and the next sessions to touch it will wait too.' },
            { t: 'SELECT sid, serial#, blocking_session, event, seconds_in_wait FROM v$session WHERE blocking_session IS NOT NULL — to find the blocked sessions and follow the chain to the head blocker.', correct: true, fb: 'Correct. A session with a non-null blocking_session is waiting, and the blocker is the session holding the lock. The v$session query is how you find the chain.' },
            { t: 'Restart the database — five waiters means the database is hung.', correct: false, fb: 'Wrong. A block is a lock problem, not a hung database. The lesson’s fix is the head blocker, found through the v$session chain — not a restart.' }
          ] },
        { evidence: 'The chain leads to one head blocker, idle for 40 minutes, holding the lock the five sessions need.',
          q: 'What do you check before you act on the blocker?',
          options: [
            { t: 'Nothing — an idle blocker is always safe to kill.', correct: false, fb: 'Wrong. The lesson says to check what the blocker is doing and how long it has held the lock before acting. An idle blocker may be holding a lock a transaction still needs.' },
            { t: 'What the blocker is doing and how long it has held the lock — then deal with the blocker, not the waiters.', correct: true, fb: 'Correct. Follow the chain to the head blocker, check what it is doing and how long it has held the lock, and fix the blocker, not the waiters.' },
            { t: 'The waiters’ SQL — the waiters’ queries are the problem, not the blocker.', correct: false, fb: 'Wrong. The waiters are waiting on the lock; their SQL is not the cause. The cause is the head blocker holding the lock.' }
          ] },
        { evidence: 'The blocker has been dealt with. The five sessions were waiting on its lock.',
          q: 'How do you prove the block is cleared?',
          options: [
            { t: 'Assume it is cleared — the blocker is gone, so the waiters must be running.', correct: false, fb: 'Wrong. The workshop’s method is verification, not assumption. Re-run the check and confirm the evidence.' },
            { t: 'Re-run the v$session query: no sessions should show a non-null blocking_session, and the previously waiting sessions should be running again.', correct: true, fb: 'Correct. The same query that found the block proves it is gone: no blocked sessions, and the waiters are running. That is the before-and-after evidence the tuning method requires.' },
            { t: 'Check the AWR report — it will show the block is cleared.', correct: false, fb: 'Wrong. AWR shows the whole database over a snapshot interval; the immediate proof that a block is cleared is the v$session query showing no blocked sessions.' }
          ] }
      ],
      debrief: 'Debrief: a block is a chain, not a crowd. The order was: find the chain in v$session, follow it to the head blocker, check what the blocker is doing and how long it has held the lock, fix the blocker — never the waiters — and prove it with the same query. This was a simulation: no session was killed and no lock was held. The real version is the Module 4 wait-event and blocking analysis (Class A).' },
    { id: 'sim-tablespace', title: 'Tablespace exhaustion', lesson: '#module-4',
      setup: 'SIMULATED — not a live database. A tablespace is 90% full and growing 5% a week. Writes have not failed yet. At this rate it fills in about two weeks.',
      stages: [
        { evidence: 'One tablespace reads 90% full. A single reading is not a trend.',
          q: 'What do you check first?',
          options: [
            { t: 'Add a datafile immediately — 90% full means it is already an emergency.', correct: false, fb: 'Wrong as a first step. The lesson says tablespace growth is a trend, not a single number: compare dba_data_files with dba_free_space over time, and watch autoextend. Confirm the trend before spending the fix.' },
            { t: 'Compare dba_data_files with dba_free_space over time to confirm the trend, and check autoextend — tablespace growth is a trend, not a single number.', correct: true, fb: 'Correct. The lesson says to compare dba_data_files with dba_free_space over time, watch autoextend, and alert before a tablespace fills. One reading at 90% is the start of the diagnosis, not the end.' },
            { t: 'Drop the tablespace — 90% full is unrecoverable.', correct: false, fb: 'Wrong. A 90% full tablespace is not unrecoverable and does not need dropping. The lesson’s response is to track the trend, free or add space, and alert before it fills.' }
          ] },
        { evidence: 'The trend is confirmed: 5% a week, about two weeks to full. A full tablespace stops writes, which is an outage, not a warning.',
          q: 'What do you do this week?',
          options: [
            { t: 'Do nothing until it reaches 100% — tablespaces only matter when they are full.', correct: false, fb: 'Wrong. Waiting until 100% is waiting for the outage: a full tablespace stops writes. The lesson says to alert before a tablespace fills.' },
            { t: 'Free space or add capacity now, before writes stop — and set the alert threshold so the next tablespace is caught before it fills.', correct: true, fb: 'Correct. The lesson says to alert before a tablespace fills, because a full tablespace stops writes. With two weeks of headroom, this week is for freeing or adding space; next month is for the capacity plan.' },
            { t: 'Disable autoextend so the growth stops.', correct: false, fb: 'Wrong. Disabling autoextend removes the safety net and does nothing about the growth. The lesson says to watch autoextend as part of tracking the trend, not to switch it off.' }
          ] },
        { evidence: 'Space has been freed or added. The tablespace is no longer about to fill.',
          q: 'How do you prove it, and what do you plan for next month?',
          options: [
            { t: 'Assume it is fixed — space was added, so the problem is gone.', correct: false, fb: 'Wrong. The workshop’s method is verification: re-run the free-space comparison and confirm the trend has changed.' },
            { t: 'Re-run the dba_data_files vs dba_free_space comparison to confirm the free space, and plan the capacity growth and alert threshold for next month so it is caught before it fills again.', correct: true, fb: 'Correct. The same comparison that found the trend proves the fix, and the lesson’s planning step is the capacity growth plan and the alert threshold — caught before it fills, not after.' },
            { t: 'Delete the alert — the tablespace is fixed, so monitoring is no longer needed.', correct: false, fb: 'Wrong. Monitoring is what caught this tablespace at 90% instead of 100%. The lesson says to alert before a tablespace fills — that alert stays.' }
          ] }
      ],
      debrief: 'Debrief: tablespace growth is a trend, not a single number. The order was: confirm the trend (dba_data_files vs dba_free_space over time, autoextend), free or add space before writes stop, and prove it with the same comparison — then plan capacity and the alert threshold. This was a simulation: no tablespace filled and no datafile was added. The real version is the Module 4 tablespace and TEMP/UNDO checks (Class A).' },
    { id: 'sim-slow-sql', title: 'Slow SQL', lesson: '#module-4',
      setup: 'SIMULATED — not a live database. Users report the app is slow. One query went from 2 seconds to 2 minutes. The app team blames the database, the database team blames the app. The Module 4 scenario.',
      stages: [
        { evidence: 'One query went from 2 seconds to 2 minutes. Nobody has yet shown which query is the expensive one.',
          q: 'What do you do first?',
          options: [
            { t: 'Add an index to the tables the query touches — a slow query always needs an index.', correct: false, fb: 'Wrong. Adding an index before reading the plan is the reflex the lesson warns against: most bad tuning starts with “a full table scan is bad, add an index.” Find the culprit query with evidence first.' },
            { t: 'Blame the app team — the database was fast yesterday.', correct: false, fb: 'Wrong. Blame is not a diagnosis. The module scenario says the job is to find the culprit query with evidence — AWR, execution plan, wait events — fix it, and prove the fix with before and after numbers.' },
            { t: 'Find the top SQL by elapsed time in v$sql (ORDER BY elapsed_time DESC) and confirm this query is the expensive one before tuning it.', correct: true, fb: 'Correct. The slow-query lab warns about tuning the wrong query: check v$sql elapsed time first and confirm this query is the expensive one. The AWR lab’s method is the same — start with the largest share of DB time.' }
          ] },
        { evidence: 'v$sql confirms it: one SQL ID holds most of the elapsed time. The plan has not been read yet.',
          q: 'What do you capture next, and what are you looking for?',
          options: [
            { t: 'The plan cost — the cost column proves whether the plan is good.', correct: false, fb: 'Wrong. Cost alone never proves a plan is good: it is the optimizer’s internal estimate, not a measurement. The evidence is estimated vs actual rows, logical reads, and elapsed time.' },
            { t: 'The plan with DBMS_XPLAN.DISPLAY_CURSOR using ALLSTATS LAST, and compare estimated rows (E-Rows) with actual rows (A-Rows) per step — a large gap means the optimizer’s guess about the data was wrong.', correct: true, fb: 'Correct. The plan-analysis topic says to read the plan with ALLSTATS LAST after the query has run, and a large gap between estimated and actual rows means the optimizer’s guess was wrong — usually because statistics are stale or missing.' },
            { t: 'The alert log — a slow query always leaves an error there.', correct: false, fb: 'Wrong. A slow query is not an error and leaves no alert-log entry. The evidence is the plan (E-Rows vs A-Rows), the logical reads and the elapsed time.' }
          ] },
        { evidence: 'The plan shows E-Rows 10 against A-Rows 100,000 on one step. The statistics for the table have not been checked.',
          q: 'What do you check, and how do you prove the fix?',
          options: [
            { t: 'Change the index and gather statistics at the same time, then re-run — two fixes are better than one.', correct: false, fb: 'Wrong. A comparison is only honest if one thing changed. The lab says to make one change only (an index, or fresh statistics — not both), re-run, and record the after numbers the same way.' },
            { t: 'Check last_analyzed and the stale flag; if the statistics are stale, gather them with DBMS_STATS, then make one change only and record the before and after numbers (elapsed time, logical reads, plan) the same way.', correct: true, fb: 'Correct. Stale statistics are the most common cause of a plan changing for no visible reason, and the check is last_analyzed and the stale flag. The tuning proof is the before/after baseline: the same query, the same data, one change, median of more than one run.' },
            { t: 'Accept the plan — a 10,000x row gap is normal and needs no fix.', correct: false, fb: 'Wrong. A 10 vs 100,000 gap is the optimizer’s guess being wrong by four orders of magnitude. The lesson says that gap means the statistics or the selectivity assumption is wrong — and the check is the statistics.' }
          ] }
      ],
      debrief: 'Debrief: slow-SQL diagnosis is evidence in order — top SQL by elapsed time in v$sql, the plan with E-Rows vs A-Rows (DISPLAY_CURSOR, ALLSTATS LAST), the statistics check (last_analyzed, stale flag), one change only, and a before/after baseline recorded the same way. A tuning claim without a before and after is an opinion. This was a simulation: no query was tuned. The real version is the Module 4 slow-query and evidence-based diagnosis labs (Class A).' }
  ];

  // ---- Phase 7: interactive learning. ----
  // All Phase 7 state lives in the same localStorage key (dba-workshop-v2)
  // in separate buckets, so lab progress (`tasks`) is never mixed with
  // quiz progress: `quizzes` (assessments), `knowledge` (knowledge-check
  // answers), `portfolio` (portfolio checklists), `simulator` (simulator
  // completions). Nothing here claims multi-device sync.

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined && html !== null) n.innerHTML = html;
    return n;
  }

  // ---------- Knowledge checks ----------
  function kcFeedbackHTML(check, q, selected) {
    var out = '';
    var correctText = esc(q.options[q.correct]);
    if (selected === q.correct) {
      out += '<p class="quiz-verdict quiz-correct"><strong>Correct.</strong> ' + correctText + '</p>';
    } else {
      out += '<p class="quiz-verdict quiz-wrong"><strong>Not correct.</strong> The correct answer is: <strong>' + correctText + '</strong></p>';
    }
    out += '<p><strong>Why this is correct:</strong> ' + esc(q.why) + '</p>';
    out += '<p><strong>Why the other answers are wrong:</strong></p><ul class="quiz-why-wrong">';
    q.options.forEach(function (opt, i) {
      if (i === q.correct) return;
      out += '<li><strong>' + esc(opt) + '</strong> — ' + esc(q.whyWrong[i] || '') + '</li>';
    });
    out += '</ul>';
    out += '<p><a href="' + check.lesson + '">Back to the lesson: ' + esc(check.lessonLabel) + '</a></p>';
    return out;
  }

  function kcAnsweredCount(check) {
    var saved = (state.knowledge && state.knowledge[check.id]) || {};
    var n = 0;
    check.questions.forEach(function (q, i) {
      if (q.type === 'mcq' && saved[String(i)] !== undefined) n++;
    });
    return n;
  }

  function kcTotalMcq(check) {
    return check.questions.filter(function (q) { return q.type === 'mcq'; }).length;
  }

  function renderKnowledgeChecks() {
    if (!state.knowledge || typeof state.knowledge !== 'object') state.knowledge = {};
    KNOWLEDGE_CHECKS.forEach(function (check) {
      var box = document.querySelector('[data-kc="' + check.id + '"]');
      if (!box) {
        if (window.console && window.console.warn) window.console.warn('Knowledge check has no container on the page: ' + check.id);
        return;
      }
      var wrap = el('div', 'kc-interactive');
      wrap.appendChild(el('p', 'check-title', '<strong>Knowledge check — interactive.</strong> Choose one answer per question, then check it. Your answers are saved in this browser only.'));
      check.questions.forEach(function (q, qi) {
        if (q.type === 'reflection') {
          var ref = el('div', 'quiz-reflection');
          ref.appendChild(el('p', null, '<strong>Written reflection (not multiple choice).</strong> ' + esc(q.q)));
          ref.appendChild(el('p', 'hint', esc(q.note)));
          ref.appendChild(el('p', null, '<a href="' + check.lesson + '">Back to the lesson: ' + esc(check.lessonLabel) + '</a>'));
          wrap.appendChild(ref);
          return;
        }
        var fs = el('fieldset', 'quiz-q');
        fs.setAttribute('data-q', String(qi));
        var legend = el('legend', null, '<span class="q-num">Question ' + (qi + 1) + '.</span> ' + esc(q.q));
        fs.appendChild(legend);
        var groupName = 'kc-' + check.id + '-q' + qi;
        q.options.forEach(function (opt, oi) {
          var lab = el('label', 'quiz-opt');
          var input = document.createElement('input');
          input.type = 'radio';
          input.name = groupName;
          input.value = String(oi);
          lab.appendChild(input);
          lab.appendChild(el('span', null, esc(opt)));
          fs.appendChild(lab);
        });
        var btn = el('button', 'quiz-btn', 'Check answer');
        btn.type = 'button';
        var fb = el('div', 'quiz-feedback');
        fb.hidden = true;
        fb.setAttribute('aria-live', 'polite');
        btn.addEventListener('click', function () {
          var picked = fs.querySelector('input[type="radio"]:checked');
          if (!picked) {
            fb.hidden = false;
            fb.innerHTML = '<p class="quiz-verdict quiz-wrong"><strong>Choose an answer first.</strong></p>';
            return;
          }
          var selected = parseInt(picked.value, 10);
          if (!state.knowledge[check.id]) state.knowledge[check.id] = {};
          state.knowledge[check.id][String(qi)] = selected;
          save(state);
          fb.hidden = false;
          fb.innerHTML = kcFeedbackHTML(check, q, selected);
          updateKcProgress(box, check);
          updateAssessmentDashboard();
        });
        fs.appendChild(btn);
        fs.appendChild(fb);
        // Restore a saved answer, with its feedback.
        var saved = state.knowledge[check.id] && state.knowledge[check.id][String(qi)];
        if (saved !== undefined && saved !== null) {
          var savedInput = fs.querySelector('input[type="radio"][value="' + saved + '"]');
          if (savedInput) {
            savedInput.checked = true;
            fb.hidden = false;
            fb.innerHTML = kcFeedbackHTML(check, q, parseInt(saved, 10));
          }
        }
        wrap.appendChild(fs);
      });
      var prog = el('p', 'quiz-progress hint');
      prog.setAttribute('aria-live', 'polite');
      wrap.appendChild(prog);
      box.appendChild(wrap);
      box.classList.add('kc-rendered');
      updateKcProgress(box, check);
    });
  }

  function updateKcProgress(box, check) {
    var prog = box.querySelector('.quiz-progress');
    if (!prog) return;
    prog.textContent = 'Answered ' + kcAnsweredCount(check) + ' of ' + kcTotalMcq(check) + ' multiple-choice questions in this check.';
  }

  // ---------- Module assessments ----------
  function validQuizResult(r) {
    if (!r || typeof r !== 'object') return false;
    if (typeof r.score !== 'number' || typeof r.total !== 'number') return false;
    if (!r.answers || typeof r.answers !== 'object') return false;
    return true;
  }

  function renderAssessments() {
    ASSESSMENTS.forEach(function (a) {
      var box = document.querySelector('[data-assessment="' + a.module + '"]');
      if (!box) {
        if (window.console && window.console.warn) window.console.warn('Assessment has no container on the page: ' + a.module);
        return;
      }
      box.classList.add('assess-rendered');
      var saved = state.quizzes && state.quizzes[a.module];
      if (validQuizResult(saved)) {
        renderAssessmentReview(box, a, saved);
      } else {
        renderAssessmentForm(box, a);
      }
    });
  }

  function renderAssessmentForm(box, a) {
    box.querySelectorAll('.assess-body').forEach(function (n) { n.parentNode.removeChild(n); });
    var body = el('div', 'assess-body');
    body.appendChild(el('p', null, 'Five fresh questions from this module — not the knowledge checks above. Pass mark: <strong>' + PASS_MARK + ' out of 5 (80%)</strong>. Your result is saved in this browser only, under the same key as your lab progress, but in the separate <code>quizzes</code> bucket — it never changes your lab progress. Opening this assessment saves nothing; only submitting does.'));
    var form = el('div', 'assess-form');
    a.questions.forEach(function (q, qi) {
      var fs = el('fieldset', 'quiz-q');
      fs.setAttribute('data-q', String(qi));
      fs.appendChild(el('legend', null, '<span class="q-num">Question ' + (qi + 1) + '.</span> ' + esc(q.q)));
      var groupName = 'as-' + a.module + '-q' + qi;
      q.options.forEach(function (opt, oi) {
        var lab = el('label', 'quiz-opt');
        var input = document.createElement('input');
        input.type = 'radio';
        input.name = groupName;
        input.value = String(oi);
        lab.appendChild(input);
        lab.appendChild(el('span', null, esc(opt)));
        fs.appendChild(lab);
      });
      form.appendChild(fs);
    });
    var msg = el('p', 'assess-msg');
    msg.setAttribute('aria-live', 'polite');
    var submit = el('button', 'quiz-btn', 'Submit assessment');
    submit.type = 'button';
    submit.addEventListener('click', function () {
      var answers = {};
      var missing = [];
      a.questions.forEach(function (q, qi) {
        var picked = form.querySelector('input[name="as-' + a.module + '-q' + qi + '"]:checked');
        if (!picked) missing.push(qi + 1);
        else answers[String(qi)] = parseInt(picked.value, 10);
      });
      if (missing.length) {
        msg.textContent = 'Answer all 5 questions before submitting. Still unanswered: question ' + missing.join(', ') + '.';
        return;
      }
      var score = 0;
      a.questions.forEach(function (q, qi) {
        if (answers[String(qi)] === q.correct) score++;
      });
      var result = { score: score, total: a.questions.length, passed: score >= PASS_MARK, answers: answers, date: new Date().toISOString() };
      if (!state.quizzes || typeof state.quizzes !== 'object') state.quizzes = {};
      state.quizzes[a.module] = result;
      save(state);
      renderAssessmentReview(box, a, result);
      updateAssessmentDashboard();
    });
    form.appendChild(msg);
    form.appendChild(submit);
    body.appendChild(form);
    box.appendChild(body);
  }

  function renderAssessmentReview(box, a, result) {
    box.querySelectorAll('.assess-body').forEach(function (n) { n.parentNode.removeChild(n); });
    var body = el('div', 'assess-body');
    var pct = Math.round((result.score / result.total) * 100);
    var verdict = result.passed
      ? '<p class="quiz-verdict quiz-correct"><strong>Passed — ' + result.score + ' / ' + result.total + ' (' + pct + '%).</strong> Pass mark is ' + PASS_MARK + ' out of 5 (80%).</p>'
      : '<p class="quiz-verdict quiz-wrong"><strong>Not passed — ' + result.score + ' / ' + result.total + ' (' + pct + '%).</strong> Pass mark is ' + PASS_MARK + ' out of 5 (80%). Review the explanations below, re-read the lessons, and retake it.</p>';
    body.innerHTML = verdict;
    if (result.date) body.appendChild(el('p', 'hint', 'Submitted ' + esc(result.date.slice(0, 10)) + '. Saved in this browser only.'));
    a.questions.forEach(function (q, qi) {
      var chosen = result.answers[String(qi)];
      var div = el('div', 'quiz-q assess-review-q');
      div.appendChild(el('p', null, '<span class="q-num">Question ' + (qi + 1) + '.</span> ' + esc(q.q)));
      var your = (chosen === undefined || chosen === null) ? 'Not answered.' : esc(q.options[chosen]);
      div.appendChild(el('p', null, '<strong>Your answer:</strong> ' + your));
      div.innerHTML += kcFeedbackHTML({ lesson: a.lesson, lessonLabel: a.title }, q, (chosen === undefined || chosen === null) ? -1 : chosen);
      body.appendChild(div);
    });
    var retake = el('button', 'quiz-btn', 'Retake assessment');
    retake.type = 'button';
    retake.addEventListener('click', function () { renderAssessmentForm(box, a); });
    body.appendChild(retake);
    box.appendChild(body);
  }

  function updateAssessmentDashboard() {
    var passedCount = 0;
    ASSESSMENTS.forEach(function (a) {
      var span = document.getElementById('dash-quiz-' + a.module);
      var r = state.quizzes && state.quizzes[a.module];
      if (!span) return;
      if (validQuizResult(r)) {
        var pct = Math.round((r.score / r.total) * 100);
        span.textContent = r.passed ? 'Passed — ' + r.score + '/' + r.total + ' (' + pct + '%)' : 'Not passed — ' + r.score + '/' + r.total + ' (' + pct + '%) — retake to pass';
        span.className = r.passed ? 'quiz-status quiz-pass' : 'quiz-status quiz-fail';
        if (r.passed) passedCount++;
      } else {
        span.textContent = 'Not attempted';
        span.className = 'quiz-status';
      }
    });
    var summary = document.getElementById('dash-quiz-summary');
    if (summary) summary.textContent = passedCount + ' of ' + ASSESSMENTS.length + ' assessments passed.';
    var kcTotal = 0;
    var kcAnswered = 0;
    KNOWLEDGE_CHECKS.forEach(function (c) {
      kcTotal += kcTotalMcq(c);
      kcAnswered += kcAnsweredCount(c);
    });
    var kcEl = document.getElementById('dash-kc-count');
    if (kcEl) kcEl.textContent = 'Knowledge checks answered: ' + kcAnswered + ' / ' + kcTotal + ' multiple-choice questions.';
  }

  // ---------- Glossary search ----------
  function initGlossaryFilter() {
    var input = document.getElementById('glossary-filter');
    var list = document.querySelector('.glossary-list');
    var empty = document.getElementById('glossary-empty');
    var count = document.getElementById('glossary-count');
    if (!input || !list) return;
    var terms = Array.prototype.slice.call(list.querySelectorAll('dt'));
    function apply() {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      terms.forEach(function (dt) {
        var dd = dt.nextElementSibling;
        var text = (dt.textContent + ' ' + (dd ? dd.textContent : '')).toLowerCase();
        var match = !q || text.indexOf(q) !== -1;
        dt.hidden = !match;
        if (dd) dd.hidden = !match;
        if (match) shown++;
      });
      if (empty) empty.hidden = shown > 0;
      if (count) count.textContent = q ? ('Showing ' + shown + ' of ' + terms.length + ' terms') : (terms.length + ' terms');
    }
    input.addEventListener('input', apply);
    apply();
  }

  // ---------- Command reference ----------
  function renderCommandReference() {
    var list = document.getElementById('command-list');
    var input = document.getElementById('command-filter');
    var empty = document.getElementById('command-empty');
    var count = document.getElementById('command-count');
    if (!list) return;
    list.innerHTML = '';
    COMMANDS.forEach(function (c) {
      var art = el('article', 'cmd-entry');
      var search = (c.name + ' ' + c.syntax + ' ' + c.env + ' ' + c.purpose + ' ' + c.module + ' ' + c.example).toLowerCase();
      art.setAttribute('data-search', search);
      var html = '<h4>' + esc(c.name) + '</h4>';
      html += '<p class="cmd-meta">' + esc(c.env) + ' · ' + esc(c.module) + '</p>';
      html += '<dl class="cmd-fields">';
      html += '<dt>Purpose</dt><dd>' + esc(c.purpose) + '</dd>';
      html += '<dt>Syntax</dt><dd><code>' + esc(c.syntax) + '</code></dd>';
      html += '<dt>Execution environment</dt><dd>' + esc(c.env) + '</dd>';
      html += '<dt>Prerequisites and privileges</dt><dd>' + esc(c.priv) + '</dd>';
      html += '<dt>Safe example</dt><dd><pre><code>' + esc(c.example) + '</code></pre></dd>';
      html += '<dt>Expected behaviour</dt><dd>' + esc(c.expected) + '</dd>';
      html += '<dt>Common errors</dt><dd>' + esc(c.errors) + '</dd>';
      html += '<dt>Official reference</dt><dd><a href="' + esc(c.ref.url) + '">' + esc(c.ref.label) + '</a></dd>';
      html += '</dl>';
      art.innerHTML = html;
      // Copy control for the safe example, like the static code blocks:
      // copy uses the original example text, never the displayed HTML.
      var exPre = art.querySelector('.cmd-fields pre');
      if (exPre) {
        var cmdCopy = el('button', 'copy-btn', 'Copy');
        cmdCopy.type = 'button';
        cmdCopy.setAttribute('aria-label', 'Copy example to clipboard');
        cmdCopy.setAttribute('data-copy-label', 'Copy example to clipboard');
        cmdCopy.addEventListener('click', function () { copyText(c.example, cmdCopy); });
        exPre.parentNode.insertBefore(cmdCopy, exPre);
      }
      list.appendChild(art);
    });
    function apply() {
      if (!input) return;
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      Array.prototype.slice.call(list.querySelectorAll('.cmd-entry')).forEach(function (art) {
        var match = !q || art.getAttribute('data-search').indexOf(q) !== -1;
        art.hidden = !match;
        if (match) shown++;
      });
      if (empty) empty.hidden = shown > 0;
      if (count) count.textContent = q ? ('Showing ' + shown + ' of ' + COMMANDS.length + ' commands') : (COMMANDS.length + ' commands');
    }
    if (input) input.addEventListener('input', apply);
    apply();
  }

  // ---------- Incident simulator ----------
  var simRuntime = {};

  function renderSimulator() {
    var list = document.getElementById('simulator-list');
    if (!list) return;
    if (!state.simulator || typeof state.simulator !== 'object') state.simulator = {};
    list.innerHTML = '';
    SIMULATOR.forEach(function (sc) {
      var art = el('article', 'sim-scenario');
      art.setAttribute('data-sim', sc.id);
      art.appendChild(el('h3', null, esc(sc.title) + ' <span class="sim-badge">SIMULATOR — not a live database</span>'));
      art.appendChild(el('p', null, esc(sc.setup)));
      var status = el('p', 'sim-status hint');
      status.setAttribute('aria-live', 'polite');
      art.appendChild(status);
      var body = el('div', 'sim-body');
      art.appendChild(body);
      var start = el('button', 'quiz-btn sim-start', 'Start simulation');
      start.type = 'button';
      start.addEventListener('click', function () { startSim(sc, art, body, status, start); });
      art.appendChild(start);
      list.appendChild(art);
      updateSimStatus(sc, status);
    });
    updateSimSummary();
  }

  function updateSimStatus(sc, statusEl) {
    if (!statusEl) return;
    var r = state.simulator && state.simulator[sc.id];
    statusEl.textContent = (r && r.completed)
      ? ('Completed — best score ' + r.score + ' / ' + r.total + ' steps correct on the first try' + (r.date ? ' (' + r.date.slice(0, 10) + ')' : '') + '.')
      : 'Not completed yet.';
  }

  function updateSimSummary() {
    var n = 0;
    SIMULATOR.forEach(function (sc) {
      if (state.simulator && state.simulator[sc.id] && state.simulator[sc.id].completed) n++;
    });
    var s = document.getElementById('simulator-summary');
    if (s) s.textContent = n + ' of ' + SIMULATOR.length + ' scenarios completed.';
  }

  function startSim(sc, art, body, statusEl, startBtn) {
    simRuntime[sc.id] = { stage: 0, firstTry: 0, stageTried: false, stageDone: false };
    startBtn.hidden = true;
    renderSimStage(sc, art, body, statusEl, startBtn);
  }

  function renderSimStage(sc, art, body, statusEl, startBtn) {
    var rt = simRuntime[sc.id];
    body.innerHTML = '';
    if (rt.stage >= sc.stages.length) return;
    var st = sc.stages[rt.stage];
    var stageEl = el('div', 'sim-stage');
    stageEl.appendChild(el('p', 'sim-step', '<strong>Step ' + (rt.stage + 1) + ' of ' + sc.stages.length + '.</strong>'));
    stageEl.appendChild(el('p', 'sim-evidence', '<strong>Evidence:</strong> ' + esc(st.evidence)));
    stageEl.appendChild(el('p', 'sim-q', '<strong>' + esc(st.q) + '</strong>'));
    var fb = el('div', 'sim-feedback');
    fb.setAttribute('aria-live', 'polite');
    var optsBox = el('div', 'sim-options');
    st.options.forEach(function (opt) {
      var b = el('button', 'quiz-btn sim-opt', esc(opt.t));
      b.type = 'button';
      b.addEventListener('click', function () {
        if (rt.stageDone) return;
        if (opt.correct) {
          if (!rt.stageTried) rt.firstTry++;
          rt.stageDone = true;
          fb.innerHTML = '<p class="quiz-verdict quiz-correct"><strong>Correct.</strong> ' + esc(opt.fb) + '</p>';
          Array.prototype.slice.call(optsBox.querySelectorAll('button')).forEach(function (x) { x.disabled = true; });
          var next = el('button', 'quiz-btn sim-next', rt.stage + 1 >= sc.stages.length ? 'Finish — see the debrief' : 'Continue to step ' + (rt.stage + 2));
          next.type = 'button';
          next.addEventListener('click', function () {
            rt.stage++;
            rt.stageTried = false;
            rt.stageDone = false;
            if (rt.stage >= sc.stages.length) finishSim(sc, art, body, statusEl, startBtn);
            else renderSimStage(sc, art, body, statusEl, startBtn);
          });
          stageEl.appendChild(next);
        } else {
          rt.stageTried = true;
          fb.innerHTML = '<p class="quiz-verdict quiz-wrong"><strong>Not the right step.</strong> ' + esc(opt.fb) + ' Try another step.</p>';
          b.disabled = true;
        }
      });
      optsBox.appendChild(b);
    });
    stageEl.appendChild(optsBox);
    stageEl.appendChild(fb);
    body.appendChild(stageEl);
  }

  function finishSim(sc, art, body, statusEl, startBtn) {
    var rt = simRuntime[sc.id];
    body.innerHTML = '';
    var deb = el('div', 'sim-debrief');
    deb.appendChild(el('p', 'quiz-verdict quiz-correct', '<strong>Scenario complete — ' + rt.firstTry + ' / ' + sc.stages.length + ' steps correct on the first try.</strong>'));
    deb.appendChild(el('p', null, esc(sc.debrief)));
    deb.appendChild(el('p', null, '<a href="' + sc.lesson + '">Back to the module this scenario is based on</a>'));
    body.appendChild(deb);
    if (!state.simulator) state.simulator = {};
    var prev = state.simulator[sc.id];
    var best = prev && prev.completed ? Math.max(prev.score, rt.firstTry) : rt.firstTry;
    state.simulator[sc.id] = { completed: true, score: best, total: sc.stages.length, date: new Date().toISOString() };
    save(state);
    updateSimStatus(sc, statusEl);
    updateSimSummary();
    startBtn.hidden = false;
    startBtn.textContent = 'Run this scenario again';
  }

  // ---------- Portfolio builder ----------
  function initPortfolio() {
    if (!state.portfolio || typeof state.portfolio !== 'object') state.portfolio = {};
    document.querySelectorAll('input[type="checkbox"][data-portfolio]').forEach(function (box) {
      var id = box.getAttribute('data-portfolio');
      if (state.portfolio[id] === true) box.checked = true;
      box.addEventListener('change', function () {
        state.portfolio[id] = box.checked;
        save(state);
        updatePortfolioCounts();
      });
    });
    updatePortfolioCounts();
  }

  function updatePortfolioCounts() {
    var total = 0;
    var done = 0;
    document.querySelectorAll('[data-portfolio-count]').forEach(function (span) {
      var prefix = span.getAttribute('data-portfolio-count');
      var boxes = document.querySelectorAll('input[type="checkbox"][data-portfolio^="' + prefix + '-"]');
      var d = 0;
      boxes.forEach(function (b) { if (b.checked) d++; });
      span.textContent = d + ' / ' + boxes.length + ' done';
    });
    document.querySelectorAll('input[type="checkbox"][data-portfolio]').forEach(function (b) {
      total++;
      if (b.checked) done++;
    });
    var s = document.getElementById('portfolio-summary');
    if (s) s.textContent = done + ' of ' + total + ' portfolio items done.';
  }

  // ---- Phase 7 init (runs after the existing wiring, before updateProgress). ----
  renderKnowledgeChecks();
  renderAssessments();
  initGlossaryFilter();
  renderCommandReference();
  renderSimulator();
  initPortfolio();

  updateProgress();
})();
