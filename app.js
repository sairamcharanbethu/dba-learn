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

  /* === WORKSTREAM C (2026-11-29): Lab Notebook + Skills Matrix + Revision ===
     Data, defaults and validation for the three new top-level state keys
     (notebook, skills, revision). These are defined BEFORE load() runs so
     load() can validate saved values against them. Nothing here touches
     the existing tasks/quizzes/knowledge/portfolio/simulator buckets. */

  // Lab notebook statuses (brief §6). A status is set by the learner only
  // — nothing in the app ever auto-marks a lab demonstrated/verified.
  var NOTEBOOK_STATUSES = [
    { id: 'planned', label: 'Planned' },
    { id: 'in-progress', label: 'In progress' },
    { id: 'simulated', label: 'Simulated' },
    { id: 'executed', label: 'Executed' },
    { id: 'evidence', label: 'Evidence recorded' },
    { id: 'verified', label: 'Verified' }
  ];
  var NOTEBOOK_STATUS_IDS = {};
  NOTEBOOK_STATUSES.forEach(function (s) { NOTEBOOK_STATUS_IDS[s.id] = true; });

  // Free-text fields on a notebook entry, in display order.
  var NOTEBOOK_FIELDS = [
    { key: 'commands', label: 'Commands executed', rows: 5, mono: true },
    { key: 'output', label: 'Actual command output', rows: 5, mono: true },
    { key: 'observations', label: 'Observations', rows: 3 },
    { key: 'errors', label: 'Errors encountered', rows: 3 },
    { key: 'troubleshooting', label: 'Troubleshooting steps', rows: 3 },
    { key: 'resolution', label: 'Resolution', rows: 3 },
    { key: 'lessons', label: 'Lessons learned', rows: 3 }
  ];

  // Structured lab completion checklist (brief §6) — the same five steps
  // for every lab, so evidence is comparable across labs.
  var NOTEBOOK_CHECKLIST = [
    { key: 'prep', label: 'Prerequisites checked (environment, backup, disposable target)' },
    { key: 'ran', label: 'Commands run and recorded above' },
    { key: 'output', label: 'Actual output recorded (not retyped from memory)' },
    { key: 'verified', label: 'Verification steps run (query, LIST, report — the lab says what proves it)' },
    { key: 'cleanup', label: 'Cleanup done (test instance / files removed or kept deliberately)' }
  ];

  // Capstone deliverables a notebook entry can link to: every task whose
  // id contains '-cap-' plus all Final Capstone tasks.
  var CAPSTONE_TASKS = TASK_REGISTRY.filter(function (t) {
    return t.module === 'final-capstone' || t.id.indexOf('-cap-') !== -1;
  });

  // Cloud DBA skills matrix (brief §7): the 12 categories from the brief.
  // `suggested` lists workshop tasks that practise the skill — offered as
  // one-click links the learner may add, never auto-linked. Statuses are
  // learner-set only; completing a lesson never changes a skill status.
  var SKILL_STATUSES = [
    { id: 'not-started', label: 'Not started' },
    { id: 'learning', label: 'Learning' },
    { id: 'practiced', label: 'Practiced' },
    { id: 'demonstrated', label: 'Demonstrated' }
  ];
  var SKILL_STATUS_IDS = {};
  SKILL_STATUSES.forEach(function (s) { SKILL_STATUS_IDS[s.id] = true; });

  var SKILLS = [
    { id: 'oracle-dba', name: 'Oracle database administration', blurb: 'Day-to-day administration of Oracle 19c: instance, storage, users, upgrades, cloning.', suggested: ['m1-sqldev', 'm4-plsql'] },
    { id: 'rman-recovery', name: 'RMAN and recovery', blurb: 'Backups, restore, point-in-time recovery, corruption handling, FRA management.', suggested: ['m1-full-backup', 'm1-incr', 'm1-lost-datafile', 'm1-lost-controlfile', 'm1-lost-spfile', 'm1-corruption', 'm1-cap-validate'] },
    { id: 'dataguard-ha', name: 'Data Guard and high availability', blurb: 'Standby lag, switchover vs failover, Broker, protection modes, Fast-Start Failover.', suggested: ['m2-lag', 'm2-decision', 'm2-broker-fsfo', 'm2-cap-lag', 'm2-cap-tree'] },
    { id: 'rac-asm', name: 'RAC and ASM', blurb: 'Clusterware, node failure, services, ASM disk groups, failure groups, rebalancing.', suggested: ['m2-rac-failure', 'm2-asm', 'm2-services-asm'] },
    { id: 'aws-rds', name: 'AWS RDS for Oracle', blurb: 'Provisioning, snapshots, Multi-AZ, CloudWatch Database Insights, cost guardrails.', suggested: ['m3-rds-create', 'm3-snapshot', 'm3-multiaz', 'm3-network-cloudwatch'] },
    { id: 'oci', name: 'OCI database services', blurb: 'OCI Base Database Service and Autonomous Database concepts, provisioning, backup.', suggested: ['m3-compare', 'm3-oci-migration'] },
    { id: 'migration', name: 'Database migration', blurb: 'Assessment, Data Pump, DMS/SCT, character sets, validation, cutover and rollback.', suggested: ['m3-migrate', 'm3-cap-migrate', 'm3-cap-cutover', 'm3-cap-rollback', 'm3-oci-migration'] },
    { id: 'performance', name: 'Performance tuning', blurb: 'Execution plans, statistics, wait events, AWR, SQL Trace/TKPROF, baselines.', suggested: ['m4-awr', 'm4-slow-query', 'm4-plan-stats', 'm4-cap-case', 'm4-cap-awr'] },
    { id: 'security', name: 'Security and auditing', blurb: 'Least privilege, Unified Auditing, TDE prerequisites, credential handling.', suggested: ['m4-security', 'm4-sec-auto'] },
    { id: 'monitoring', name: 'Monitoring and alerting', blurb: 'CloudWatch alarms, Database Insights, AWR baselines, FRA and lag monitoring.', suggested: ['m3-network-cloudwatch', 'm3-multiaz', 'm4-awr'] },
    { id: 'automation', name: 'Automation and scripting', blurb: 'Shell, Python, SQL*Plus scripting, DBMS_SCHEDULER, idempotent scripts, Ansible.', suggested: ['m4-automation', 'm4-cap-scripts', 'm4-sec-auto'] },
    { id: 'incident', name: 'Incident management', blurb: 'Diagnosing failures, runbooks, recovery under pressure, post-incident review.', suggested: ['m2-rac-failure', 'm1-lost-datafile', 'm1-corruption', 'm2-cap-stories', 'final-mock-3'] }
  ];
  var SKILL_BY_ID = {};
  SKILLS.forEach(function (s) { SKILL_BY_ID[s.id] = s; });

  // ---- Workstream C validation helpers (defensive, never throw). ----
  function clampStr(v, max) {
    if (v === undefined || v === null) return '';
    return String(v).slice(0, max || 20000);
  }

  function defaultNotebookEntry() {
    var checklist = {};
    NOTEBOOK_CHECKLIST.forEach(function (c) { checklist[c.key] = false; });
    return { status: 'planned', date: '', env: '', commands: '', output: '', observations: '', errors: '', troubleshooting: '', resolution: '', lessons: '', checklist: checklist, capstone: [], evidence: null };
  }

  // Validate a saved notebook entry; returns a clean copy or null.
  function validNotebookEntry(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var e = defaultNotebookEntry();
    if (NOTEBOOK_STATUS_IDS[raw.status]) e.status = raw.status;
    if (typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)) e.date = raw.date;
    e.env = clampStr(raw.env, 500);
    NOTEBOOK_FIELDS.forEach(function (f) { e[f.key] = clampStr(raw[f.key]); });
    if (raw.checklist && typeof raw.checklist === 'object') {
      NOTEBOOK_CHECKLIST.forEach(function (c) { e.checklist[c.key] = raw.checklist[c.key] === true; });
    }
    if (Array.isArray(raw.capstone)) {
      raw.capstone.forEach(function (id) {
        if (typeof id === 'string' && TASK_BY_ID[id] && CAPSTONE_TASKS.some(function (t) { return t.id === id; }) && e.capstone.indexOf(id) === -1) e.capstone.push(id);
      });
    }
    // Evidence: a small data URL captured locally, never uploaded. Only
    // image or plain-text evidence is kept, and only up to 200 KB.
    if (raw.evidence && typeof raw.evidence === 'object') {
      var ev = raw.evidence;
      if (typeof ev.dataUrl === 'string' && ev.dataUrl.indexOf('data:') === 0 && ev.dataUrl.length <= 200 * 1024 &&
          typeof ev.type === 'string' && (/^image\//.test(ev.type) || ev.type === 'text/plain')) {
        e.evidence = { name: clampStr(ev.name, 200), type: ev.type, size: (typeof ev.size === 'number' ? ev.size : 0), dataUrl: ev.dataUrl };
      }
    }
    return e;
  }

  // Validate a saved skill entry; returns a clean copy or null.
  function validSkillEntry(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var s = { status: 'not-started', links: [] };
    if (SKILL_STATUS_IDS[raw.status]) s.status = raw.status;
    if (Array.isArray(raw.links)) {
      raw.links.forEach(function (ref) {
        if (typeof ref === 'string' && validSkillLink(ref) && s.links.indexOf(ref) === -1) s.links.push(ref);
      });
    }
    return s;
  }

  // A skill link is 'task:<taskId>', 'notebook:<taskId>' or 'sim:<simId>'.
  // Note: this runs inside load(), before the SIMULATOR array is defined
  // later in this file, so 'sim:' refs are accepted on shape alone and
  // resolved to a label at render time (unknown ids show as unknown).
  function validSkillLink(ref) {
    if (typeof ref !== 'string') return false;
    var parts = ref.split(':');
    if (parts.length !== 2 || !/^[a-z0-9-]+$/.test(parts[1])) return false;
    if (parts[0] === 'task' || parts[0] === 'notebook') return !!TASK_BY_ID[parts[1]];
    if (parts[0] === 'sim') return true;
    return false;
  }

  // ---- Saved state: load with validation, never throw. ----
  // Workstream D (2026-11-29): three new top-level buckets — playground,
  // missions, interview — added ONLY as new keys. The existing keys
  // (tasks, quizzes, knowledge, portfolio, simulator) are untouched, so
  // saved progress carries over. Each new bucket is validated the same
  // way: a stored object is kept, anything else falls back to {}.
  function emptyState() {
    return { version: STATE_VERSION, tasks: {}, quizzes: {}, knowledge: {}, portfolio: {}, simulator: {}, notebook: {}, skills: {}, revision: { flash: { seen: {}, known: {} } }, playground: {}, missions: {}, interview: {}, lessons: {} };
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
    return cleanState(parsed);
  }

  // Validate a parsed saved-state object — from local storage or an
  // imported file — and return a clean state. Bad buckets fall back to
  // defaults; it never throws and never resets the rest of the state.
  // (Workstream E, 2026-11-29: load() and progress import share this.)
  function cleanState(parsed) {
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
    // Workstream C buckets (2026-11-29). New top-level keys only — the
    // existing buckets above are untouched, so saved progress carries
    // over. Bad data falls back to defaults; it never throws and never
    // resets the rest of the state.
    if (parsed.notebook && typeof parsed.notebook === 'object' && !Array.isArray(parsed.notebook)) {
      Object.keys(parsed.notebook).forEach(function (id) {
        if (TASK_BY_ID[id]) {
          var e = validNotebookEntry(parsed.notebook[id]);
          if (e) state.notebook[id] = e;
        }
      });
    }
    if (parsed.skills && typeof parsed.skills === 'object' && !Array.isArray(parsed.skills)) {
      Object.keys(parsed.skills).forEach(function (id) {
        if (SKILL_BY_ID[id]) {
          var s = validSkillEntry(parsed.skills[id]);
          if (s) state.skills[id] = s;
        }
      });
    }
    if (parsed.revision && typeof parsed.revision === 'object' && !Array.isArray(parsed.revision)) {
      var rev = { flash: { seen: {}, known: {} } };
      var fl = parsed.revision.flash;
      if (fl && typeof fl === 'object') {
        ['seen', 'known'].forEach(function (k) {
          if (fl[k] && typeof fl[k] === 'object' && !Array.isArray(fl[k])) {
            Object.keys(fl[k]).forEach(function (id) { if (fl[k][id] === true) rev.flash[k][id] = true; });
          }
        });
      }
      state.revision = rev;
    }
    // Workstream D buckets (2026-11-29): playground exercise progress
    // { exId: { solved, attempts, code } }, mission results
    // { missionId: { completed, score, breakdown, dangerous, date } },
    // interview confidence { qid: { confident } }. Same rule as above:
    // keep stored objects, never let them affect lab progress.
    if (parsed.playground && typeof parsed.playground === 'object' && !Array.isArray(parsed.playground)) {
      Object.keys(parsed.playground).forEach(function (id) {
        if (parsed.playground[id] && typeof parsed.playground[id] === 'object') state.playground[id] = parsed.playground[id];
      });
    }
    if (parsed.missions && typeof parsed.missions === 'object' && !Array.isArray(parsed.missions)) {
      Object.keys(parsed.missions).forEach(function (id) {
        if (parsed.missions[id] && typeof parsed.missions[id] === 'object') state.missions[id] = parsed.missions[id];
      });
    }
    if (parsed.interview && typeof parsed.interview === 'object' && !Array.isArray(parsed.interview)) {
      Object.keys(parsed.interview).forEach(function (id) {
        if (parsed.interview[id] && typeof parsed.interview[id] === 'object') state.interview[id] = parsed.interview[id];
      });
    }
    // Lesson Phase 1 bucket (2026-11-30): per-lesson progress detail
    // { taskId: { read, video, procedure, exercise, kc, evidence,
    // objectives[], kcAnswers{}, scenario, scenarioAnswers{}, updated } }.
    // Additive detail only — it never writes to `tasks` and never changes
    // the 54-task counts. Bad data falls back to defaults.
    if (parsed.lessons && typeof parsed.lessons === 'object' && !Array.isArray(parsed.lessons)) {
      Object.keys(parsed.lessons).forEach(function (id) {
        if (TASK_BY_ID[id]) {
          var lp = validLessonProgress(parsed.lessons[id]);
          if (lp) state.lessons[id] = lp;
        }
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

    // Sidebar overview count (same numbers as the dashboard, no new data).
    var sideOverview = document.getElementById('side-overview-count');
    if (sideOverview) sideOverview.textContent = done + ' / ' + total;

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
      // Sidebar completion indicator for this module (count + done dot).
      var sideCountEl = document.getElementById('side-' + mod.id + '-count');
      if (sideCountEl) sideCountEl.textContent = counts.done + ' / ' + counts.total;
      var sideLink = document.querySelector('.sidebar-list a[data-section="' + mod.id + '"]');
      if (sideLink) sideLink.classList.toggle('is-complete', counts.total > 0 && counts.done === counts.total);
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
      // Dashboard module-card status label + state class (text + border,
      // never colour alone). Same completion rule as the badges above.
      var statusEl = document.getElementById('dash-' + mod.id + '-status');
      var statusText = counts.done === 0 ? 'Not started' : (counts.done === counts.total ? '✓ Complete' : 'In progress');
      if (statusEl) statusEl.textContent = statusText;
      var cardEl = document.getElementById('dash-' + mod.id + '-card');
      if (cardEl) {
        cardEl.classList.toggle('is-complete', counts.total > 0 && counts.done === counts.total);
        cardEl.classList.toggle('is-started', counts.done > 0 && counts.done < counts.total);
      }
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
    updateLastLessonNav();
  }

  /* === LESSON PHASE 1 (2026-11-30): full A–M lessons from lessons.js ===
     LESSON_CONTENT (window.LESSON_CONTENT, loaded from lessons.js BEFORE
     app.js) is one object per task. renderLessons() builds each lesson
     article into its .lesson-page shell. Per-lesson progress lives in the
     `lessons` bucket (see LESSON-STRUCTURE.md): additive detail only —
     overall completion REMAINS the task checkbox in state.tasks, video
     watched NEVER blocks completion, and the evidence row links to the
     existing Lab Notebook instead of duplicating it. */
  var LESSON_POINTS = { accuracy: 40, safety: 30, troubleshooting: 20, verification: 10 };
  var LESSON_SECTIONS = [
    { key: 'objectives', title: 'Learning objectives' },
    { key: 'why', title: 'Why this matters in production' },
    { key: 'theory', title: 'Technical theory and concepts' },
    { key: 'diagram', title: 'Architecture' },
    { key: 'watch', title: 'Watch: instructor demonstration' },
    { key: 'procedure', title: 'Guided hands-on procedure' },
    { key: 'exercise', title: 'Your turn: practical exercise' },
    { key: 'validation', title: 'Validation and verification' },
    { key: 'troubleshooting', title: 'Troubleshooting' },
    { key: 'scenario', title: 'Production DBA scenario' },
    { key: 'kc', title: 'Knowledge check' },
    { key: 'completion', title: 'Lesson completion' }
  ];

  // Lab-UX sections (2026-12-01): the step-by-step lab layout. Only
  // lessons with labUX: true render these; the rest keep LESSON_SECTIONS
  // until their content is converted (see LAB-STRUCTURE.md).
  var LAB_SECTIONS = [
    { key: 'outcome', title: 'What you will accomplish' },
    { key: 'understand', title: 'Understand this first' },
    { key: 'diagram', title: 'Architecture' },
    { key: 'watch', title: 'Watch: instructor demonstration (optional)' },
    { key: 'lab', title: 'Hands-on lab' },
    { key: 'exercise', title: 'Practical task' },
    { key: 'verify', title: 'Verify your work' },
    { key: 'evidence', title: 'Record evidence' },
    { key: 'scenario', title: 'Production DBA scenario' },
    { key: 'kc', title: 'Knowledge check' },
    { key: 'completion', title: 'Complete the lab' }
  ];

  // Lab-UX state (2026-12-01): per-lesson lab progress, additive to the
  // Phase 1 bucket. `steps` = indices of guided-procedure steps the
  // learner ticked; `evidence` = the lab evidence form (see
  // LAB-STRUCTURE.md); `verified` = the Verify checklist is fully
  // ticked; `labComplete` = the learner's explicit confirmation in the
  // Complete-the-lab section. `notebook` is the legacy notebook-derived
  // evidence flag: the old boolean `evidence` field migrates to it in
  // validLessonProgress(), so pre-lab-UX exports keep their meaning.
  function defaultEvidence() {
    return { command: '', output: '', notes: '', timeTaken: '', evidenceRef: '', problems: '', noOutput: false };
  }

  function defaultLessonProgress() {
    return { read: false, video: false, procedure: false, exercise: false, kc: false, evidence: defaultEvidence(), notebook: false, steps: [], verifyChecks: [], verified: false, labComplete: false, objectives: [], kcAnswers: {}, scenario: null, scenarioAnswers: {}, updated: '' };
  }

  function validLessonProgress(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var p = defaultLessonProgress();
    ['read', 'video', 'procedure', 'exercise', 'kc', 'verified', 'labComplete', 'notebook'].forEach(function (k) {
      if (raw[k] === true) p[k] = true;
    });
    // Legacy evidence was a boolean (notebook-derived). It migrates to
    // `notebook`; the `evidence` name now holds the lab evidence form.
    if (raw.evidence === true) p.notebook = true;
    if (raw.evidence && typeof raw.evidence === 'object' && !Array.isArray(raw.evidence)) {
      ['command', 'output', 'notes', 'timeTaken', 'evidenceRef', 'problems'].forEach(function (k) {
        if (typeof raw.evidence[k] === 'string') p.evidence[k] = raw.evidence[k].slice(0, 4000);
      });
      if (raw.evidence.noOutput === true) p.evidence.noOutput = true;
    }
    if (Array.isArray(raw.steps)) {
      raw.steps.forEach(function (i) {
        if (typeof i === 'number' && i >= 0 && i < 50 && p.steps.indexOf(i) === -1) p.steps.push(i);
      });
    }
    if (Array.isArray(raw.verifyChecks)) {
      raw.verifyChecks.forEach(function (i) {
        if (typeof i === 'number' && i >= 0 && i < 50 && p.verifyChecks.indexOf(i) === -1) p.verifyChecks.push(i);
      });
    }
    if (Array.isArray(raw.objectives)) {
      raw.objectives.forEach(function (i) {
        if (typeof i === 'number' && i >= 0 && i < 20 && p.objectives.indexOf(i) === -1) p.objectives.push(i);
      });
    }
    [['kcAnswers', 'kc'], ['scenarioAnswers', 'scenario']].forEach(function (pair) {
      var src = raw[pair[0]];
      if (src && typeof src === 'object' && !Array.isArray(src)) {
        Object.keys(src).forEach(function (k) {
          if (/^\d+$/.test(k) && typeof src[k] === 'number') p[pair[0]][k] = src[k];
        });
      }
    });
    if (raw.scenario && typeof raw.scenario === 'object' && typeof raw.scenario.score === 'number' && typeof raw.scenario.total === 'number') {
      p.scenario = { score: raw.scenario.score, total: raw.scenario.total };
    }
    if (typeof raw.updated === 'string') p.updated = raw.updated.slice(0, 10);
    return p;
  }

  // Read-only: returns the stored entry, or a fresh default WITHOUT
  // storing it — a lesson the learner has not touched must not create
  // state (the notebook's init save would persist the entry otherwise).
  function getLessonProgress(taskId) {
    return state.lessons[taskId] || defaultLessonProgress();
  }

  // Write path: create the entry, then mutate it.
  function ensureLessonProgress(taskId) {
    if (!state.lessons[taskId]) state.lessons[taskId] = defaultLessonProgress();
    return state.lessons[taskId];
  }

  function touchLesson(taskId) {
    var p = ensureLessonProgress(taskId);
    p.updated = new Date().toISOString().slice(0, 10);
    save(state);
    return p;
  }

  // Lesson Phase 2 (2026-12-01): module titles for the lesson breadcrumb
  // and meta line. Keys are the section ids in index.html; TASK_REGISTRY
  // module values match them. The renderer must not hardcode Module 1.
  // Named LESSON_MODULE_TITLES on purpose: the dashboard already has a
  // MODULE_TITLES (strings); this one holds {short, full} objects and
  // must not collide with it.
  var LESSON_MODULE_TITLES = {
    'module-1': { short: 'Module 1', full: 'Module 1 — RMAN & Recovery Deep Dive' },
    'module-2': { short: 'Module 2', full: 'Module 2 — High Availability: Data Guard, RAC, ASM' },
    'module-3': { short: 'Module 3', full: 'Module 3 — Cloud DBA: AWS RDS Oracle, OCI, Migration' },
    'module-4': { short: 'Module 4', full: 'Module 4 — Performance, Security & Automation' },
    'final-capstone': { short: 'Final Capstone', full: 'Final Capstone — End to End' }
  };
  function moduleTitle(mod, which) {
    var t = LESSON_MODULE_TITLES[mod];
    if (!t) return which === 'full' ? mod : mod;
    return which === 'full' ? t.full : t.short;
  }

  // The sidebar completion dot for a lesson mirrors the task checkbox; it
  // is not a second source of truth. Generalised in Phase 2: one dot per
  // lesson, id side-lesson-<taskId>-dot.
  function updateLessonDot() {
    if (!window.LESSON_CONTENT) return;
    window.LESSON_CONTENT.forEach(function (l) {
      var dot = document.getElementById('side-lesson-' + l.id + '-dot');
      if (dot) dot.hidden = !(state.tasks && state.tasks[l.id] === true);
    });
  }
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t && t.matches && t.matches('input[type="checkbox"][data-task]')) updateLessonDot();
  });

  // Full 54-lesson sidebar list (Phase 2 deferred Phase 1 item). Renders
  // one link per lesson from LESSON_CONTENT, grouped under its module in
  // TASK_REGISTRY order, each with the same ✓ dot updateLessonDot() drives.
  // Called once at init, BEFORE renderLessons(), so the dots exist before
  // the first updateLessonDot() call. If lessons.js fails to load, the
  // per-module lists stay empty and the sidebar falls back to the module
  // links alone (the lessons themselves still show their fallback text).
  function renderSidebarLessons() {
    if (!window.LESSON_CONTENT || !window.LESSON_CONTENT.length) return;
    var ordered = TASK_REGISTRY.map(function (t) {
      for (var k = 0; k < window.LESSON_CONTENT.length; k++) {
        if (window.LESSON_CONTENT[k].id === t.id) return window.LESSON_CONTENT[k];
      }
      return null;
    }).filter(function (l) { return !!l; });
    ordered.forEach(function (lesson) {
      var list = document.querySelector('.sidebar-lessons[data-module="' + lesson.module + '"]');
      if (!list || list.querySelector('[data-section="lesson-' + lesson.id + '"]')) return;
      var li = el('li', '', '');
      var a = el('a', '', '');
      a.href = '#lesson-' + lesson.id;
      a.setAttribute('data-section', 'lesson-' + lesson.id);
      a.appendChild(document.createTextNode(lesson.title));
      a.appendChild(document.createTextNode(' '));
      var dot = el('span', 'side-dot', '✓');
      dot.id = 'side-lesson-' + lesson.id + '-dot';
      dot.hidden = true;
      a.appendChild(dot);
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function lessonCodeFigure(env, label, codeText, isOutput) {
    var fig = el('figure', 'code-block' + (isOutput ? ' output-block' : ''));
    if (env) fig.setAttribute('data-env', env);
    var cap = el('figcaption', 'code-head', '');
    var lab = el('span', 'code-label', '');
    lab.textContent = label;
    var btn = el('button', 'copy-btn', 'Copy');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Copy ' + label + ' to clipboard');
    cap.appendChild(lab);
    cap.appendChild(btn);
    fig.appendChild(cap);
    var pre = el('pre', isOutput ? 'output' : '', '');
    if (isOutput) {
      pre.textContent = codeText;
    } else {
      var code = el('code', '', '');
      code.textContent = codeText;
      pre.appendChild(code);
    }
    fig.appendChild(pre);
    return fig;
  }

  function lessonSectionHeading(lesson, key, title) {
    var h = el('h3', '', '');
    h.id = 'lesson-' + lesson.id + '-' + key;
    h.textContent = title;
    return h;
  }

  // One multiple-choice question with feedback. kind is 'kc' (lesson
  // knowledge check) or 'scenario' (production scenario). Answers are
  // stored in the lessons bucket; the 49 existing knowledge checks and
  // the assessments are untouched. Re-answering is allowed.
  function renderLessonMcq(parent, lesson, q, qIdx, kind) {
    var wrap = el('div', 'lesson-q', '');
    var qt = el('p', 'lesson-q-text', '');
    qt.textContent = (qIdx + 1) + '. ' + q.q;
    wrap.appendChild(qt);
    var opts = el('div', 'lesson-opts', '');
    var prog = getLessonProgress(lesson.id);
    var answers = kind === 'kc' ? prog.kcAnswers : prog.scenarioAnswers;
    var feedback = el('div', 'lesson-feedback', '');
    feedback.hidden = true;
    q.options.forEach(function (opt, oIdx) {
      var b = el('button', 'lesson-opt', '');
      b.type = 'button';
      b.textContent = opt;
      if (answers[qIdx] === oIdx) b.classList.add('is-selected');
      b.addEventListener('click', function () {
        var p = ensureLessonProgress(lesson.id);
        var a = kind === 'kc' ? p.kcAnswers : p.scenarioAnswers;
        a[qIdx] = oIdx;
        var isRight = oIdx === q.correct;
        var isDanger = kind === 'scenario' && q.dangerous && q.dangerous.indexOf(oIdx) !== -1;
        feedback.hidden = false;
        feedback.className = 'lesson-feedback' + (isRight ? ' is-correct' : ' is-wrong');
        var head = isRight ? 'Correct.' : (isDanger ? 'Dangerous action — incorrect.' : 'Incorrect.');
        var expl = isRight ? q.why : (q.whyWrong && q.whyWrong[oIdx] ? q.whyWrong[oIdx] : q.why);
        feedback.textContent = head + ' ' + expl;
        opts.querySelectorAll('.lesson-opt').forEach(function (o) { o.classList.remove('is-selected'); });
        b.classList.add('is-selected');
        if (kind === 'kc') {
          var answered = Object.keys(p.kcAnswers).length;
          p.kc = answered >= lesson.kc.length;
        } else {
          p.scenario = lessonScenarioScore(lesson);
        }
        touchLesson(lesson.id);
        updateLessonCompletion(lesson);
      });
      opts.appendChild(b);
    });
    wrap.appendChild(opts);
    wrap.appendChild(feedback);
    // Restore feedback for an already-answered question on load.
    if (typeof answers[qIdx] === 'number') {
      var prev = answers[qIdx];
      var wasRight = prev === q.correct;
      var wasDanger = kind === 'scenario' && q.dangerous && q.dangerous.indexOf(prev) !== -1;
      feedback.hidden = false;
      feedback.className = 'lesson-feedback' + (wasRight ? ' is-correct' : ' is-wrong');
      feedback.textContent = (wasRight ? 'Correct.' : (wasDanger ? 'Dangerous action — incorrect.' : 'Incorrect.')) + ' ' + (wasRight ? q.why : (q.whyWrong && q.whyWrong[prev] ? q.whyWrong[prev] : q.why));
    }
    parent.appendChild(wrap);
  }

  function lessonScenarioScore(lesson) {
    var p = getLessonProgress(lesson.id);
    var perCat = { accuracy: 0, safety: 0, troubleshooting: 0, verification: 0 };
    var dangerousPicked = false;
    lesson.scenario.questions.forEach(function (q, i) {
      var a = p.scenarioAnswers[i];
      if (typeof a !== 'number') return;
      if (q.dangerous && q.dangerous.indexOf(a) !== -1) dangerousPicked = true;
      if (a === q.correct && q.cat && LESSON_POINTS[q.cat]) perCat[q.cat] += LESSON_POINTS[q.cat];
    });
    // A dangerous pick zeroes Safety no matter what else was answered right.
    if (dangerousPicked) perCat.safety = 0;
    var total = perCat.accuracy + perCat.safety + perCat.troubleshooting + perCat.verification;
    return { score: total, total: 100, breakdown: perCat, dangerous: dangerousPicked };
  }

  // NOTE: a different notebookHasContent(entry) already exists in this
  // file (Workstream C); this one takes a task id and is named differently
  // on purpose — two function declarations with the same name would
  // collide (the later one wins at hoist time).
  function lessonNotebookHasContent(taskId) {
    var e = state.notebook && state.notebook[taskId];
    if (!e || typeof e !== 'object') return false;
    var fields = ['commands', 'output', 'observations', 'errors', 'troubleshooting', 'resolution', 'lessons'];
    for (var i = 0; i < fields.length; i++) {
      if (e[fields[i]] && String(e[fields[i]]).trim()) return true;
    }
    if (e.evidence) return true;
    if (e.status && e.status !== 'planned') return true;
    return false;
  }

  function syncLessonEvidence(lesson) {
    var has = lessonNotebookHasContent(lesson.id);
    var p = state.lessons[lesson.id];
    if (has) {
      if (!p) p = ensureLessonProgress(lesson.id);
      if (p.notebook !== true) {
        p.notebook = true;
        save(state);
      }
    } else if (p && p.notebook) {
      p.notebook = false;
      save(state);
    }
    return has;
  }

  // Lab-UX helpers (2026-12-01). Evidence counts as recorded when the
  // learner filled in the actual command AND the actual output, or
  // explicitly chose "no output to record".
  function lessonEvidenceRecorded(p) {
    if (!p || !p.evidence || typeof p.evidence !== 'object') return false;
    if (p.evidence.noOutput === true) return true;
    return (p.evidence.command || '').trim() !== '' && (p.evidence.output || '').trim() !== '';
  }

  function lessonStepsDone(p, lesson) {
    if (!p || !lesson || !lesson.procedure) return false;
    return lesson.procedure.length > 0 && p.steps.length >= lesson.procedure.length;
  }

  // The lab completion gate: every condition plus what is still missing.
  // The task checkbox is enabled only when missing.length === 0 (or the
  // task is already ticked, so the learner can always untick it).
  function labGateStatus(lesson) {
    var p = getLessonProgress(lesson.id);
    var missing = [];
    if (!lessonStepsDone(p, lesson)) missing.push('guided steps (' + p.steps.length + ' of ' + lesson.procedure.length + ' ticked)');
    if (p.exercise !== true) missing.push('practical exercise');
    if (p.verified !== true) missing.push('verification checklist');
    if (!lessonEvidenceRecorded(p)) missing.push('evidence (actual command + actual output, or "no output to record")');
    if (p.labComplete !== true) missing.push('your confirmation below');
    return { missing: missing, stepsDone: lessonStepsDone(p, lesson), evidenceDone: lessonEvidenceRecorded(p) };
  }

  function updateLessonCompletion(lesson) {
    if (lesson.labUX) { refreshLabLesson(lesson); return; }
    var p = getLessonProgress(lesson.id);
    var status = document.getElementById('lesson-' + lesson.id + '-status');
    if (status) {
      var parts = [p.read, p.video, p.procedure, p.exercise, p.kc, p.notebook];
      var done = parts.filter(function (x) { return x; }).length;
      status.textContent = 'Lesson progress: ' + done + ' of 6 parts done (reading, video, guided procedure, practical exercise, knowledge check, evidence). Overall completion is the checkbox below — watching the video never blocks it.';
    }
    var kcLine = document.getElementById('lesson-' + lesson.id + '-kc-line');
    if (kcLine) kcLine.textContent = 'Knowledge check: ' + Object.keys(p.kcAnswers).length + ' of ' + lesson.kc.length + ' answered.';
    var scLine = document.getElementById('lesson-' + lesson.id + '-scenario-line');
    if (scLine) {
      var sc = p.scenario;
      scLine.textContent = sc ? ('Production scenario: ' + sc.score + ' / ' + sc.total + (sc.dangerous ? ' — includes a dangerous action (Safety 0).' : '')) : 'Production scenario: not scored yet.';
    }
    var evLine = document.getElementById('lesson-' + lesson.id + '-evidence-line');
    if (evLine) evLine.textContent = syncLessonEvidence(lesson) ? 'Evidence: recorded in the Lab Notebook for this lab.' : 'Evidence: nothing recorded yet — use the Lab Notebook for this lab.';
  }

  function renderLessonCompletion(lesson, article) {
    article.appendChild(lessonSectionHeading(lesson, 'completion', 'Lesson completion'));
    var intro = el('p', '', 'Mark each part as you finish it. These are your own notes on progress — the only thing that counts toward the 54-task workshop total is the checkbox at the bottom.');
    article.appendChild(intro);
    var p = getLessonProgress(lesson.id);
    var list = el('div', 'lesson-complete-list', '');
    function toggleRow(label, key, note) {
      var row = el('div', 'lesson-complete-row', '');
      var b = el('button', 'lesson-toggle' + (p[key] ? ' is-done' : ''), '');
      b.type = 'button';
      b.textContent = (p[key] ? '✓ ' : '') + label;
      b.setAttribute('aria-pressed', p[key] ? 'true' : 'false');
      b.addEventListener('click', function () {
        var pr = ensureLessonProgress(lesson.id);
        pr[key] = !pr[key];
        b.classList.toggle('is-done', pr[key]);
        b.textContent = (pr[key] ? '✓ ' : '') + label;
        b.setAttribute('aria-pressed', pr[key] ? 'true' : 'false');
        touchLesson(lesson.id);
        updateLessonCompletion(lesson);
      });
      row.appendChild(b);
      if (note) {
        var n = el('span', 'lesson-complete-note', '');
        n.textContent = note;
        row.appendChild(n);
      }
      list.appendChild(row);
      return b;
    }
    toggleRow('Mark lesson read', 'read');
    if (lesson.video) toggleRow('Mark video watched (optional — never required)', 'video');
    toggleRow('Mark guided procedure done', 'procedure');
    toggleRow('Mark practical exercise done', 'exercise');
    var kcRow = el('div', 'lesson-complete-row', '');
    var kcLine = el('span', 'lesson-complete-note', '');
    kcLine.id = 'lesson-' + lesson.id + '-kc-line';
    kcRow.appendChild(kcLine);
    var kcClear = el('button', 'lesson-toggle', 'Clear knowledge-check answers');
    kcClear.type = 'button';
    kcClear.addEventListener('click', function () {
      var pr = ensureLessonProgress(lesson.id);
      pr.kcAnswers = {};
      pr.kc = false;
      touchLesson(lesson.id);
      var shell = document.querySelector('.lesson-page[data-lesson="' + lesson.id + '"]');
      if (shell) delete shell.dataset.rendered;
      renderLessons();
    });
    kcRow.appendChild(kcClear);
    list.appendChild(kcRow);
    var scRow = el('div', 'lesson-complete-row', '');
    var scLine = el('span', 'lesson-complete-note', '');
    scLine.id = 'lesson-' + lesson.id + '-scenario-line';
    scRow.appendChild(scLine);
    list.appendChild(scRow);
    var evRow = el('div', 'lesson-complete-row', '');
    var evLine = el('span', 'lesson-complete-note', '');
    evLine.id = 'lesson-' + lesson.id + '-evidence-line';
    evRow.appendChild(evLine);
    var evLink = el('a', '', 'Open the Lab Notebook for this lab →');
    evLink.href = '#lab-notebook';
    evRow.appendChild(evLink);
    list.appendChild(evRow);
    article.appendChild(list);
    var status = el('p', 'lesson-status', '');
    status.id = 'lesson-' + lesson.id + '-status';
    article.appendChild(status);
    var boxRow = el('div', 'lesson-complete-row lesson-final', '');
    var label = el('label', '', '');
    var box = el('input', '', '');
    box.type = 'checkbox';
    box.setAttribute('data-task', lesson.taskId);
    if (state.tasks[lesson.taskId]) box.checked = true;
    label.appendChild(box);
    var boxText = document.createTextNode(' Mark lesson complete — counts toward workshop progress (this is the task checkbox).');
    label.appendChild(boxText);
    boxRow.appendChild(label);
    article.appendChild(boxRow);
    updateLessonCompletion(lesson);
  }

  // ---- Lab-UX shared lesson pieces (2026-12-01) ----
  // The article renderer (old A–M layout) and the lab renderer (new
  // step-by-step layout) share the header, the production scenario, the
  // knowledge check, the prev/next navigation and the right panel, so a
  // fix in one layout cannot drift from the other.

  function renderLessonHeader(article, lesson, mod) {
    var crumbs = el('p', 'crumbs', '');
    var crumbA = el('a', '', 'Dashboard');
    crumbA.href = '#overview';
    crumbs.appendChild(crumbA);
    crumbs.appendChild(document.createTextNode(' / '));
    var crumbM = el('a', '', moduleTitle(mod, 'full'));
    crumbM.href = '#' + mod;
    crumbs.appendChild(crumbM);
    crumbs.appendChild(document.createTextNode(' / '));
    var crumbHere = el('span', 'crumbs-here', '');
    crumbHere.textContent = lesson.title;
    crumbs.appendChild(crumbHere);
    article.appendChild(crumbs);
    var h = el('h3', '', '');
    h.textContent = 'Lesson: ' + lesson.title;
    article.appendChild(h);
    var meta = el('p', 'lesson-meta', '');
    var modTasks = TASK_REGISTRY.filter(function (t) { return t.module === mod; });
    var taskNo = modTasks.findIndex(function (t) { return t.id === lesson.id; }) + 1;
    meta.textContent = moduleTitle(mod, 'short') + ' · Task ' + taskNo + ' of ' + modTasks.length + ' · Class ' + lesson.labClass + ' — ' + (lesson.labClass === 'A' ? 'Executable in the existing lab' : lesson.labClass === 'B' ? 'Requires additional infrastructure' : lesson.labClass === 'C' ? 'Simulation or conceptual exercise' : 'Video demonstration only') + ' · Reading ~' + lesson.meta.readingMinutes + ' min · Hands-on ~' + lesson.meta.handsOnMinutes + ' min · ' + lesson.meta.difficulty;
    article.appendChild(meta);
    if (lesson.meta.safety) {
      var saf = el('p', 'warning safety-warning', '');
      saf.innerHTML = '<strong>⚠ Safety.</strong> ';
      saf.appendChild(document.createTextNode(lesson.meta.safety));
      article.appendChild(saf);
    }
  }

  function renderLessonScenario(article, lesson) {
    article.appendChild(lessonSectionHeading(lesson, 'scenario', 'Production DBA scenario'));
    var sc = lesson.scenario;
    var scTitle = el('p', '', '');
    var scTitleStrong = el('strong', '', sc.title);
    scTitle.appendChild(scTitleStrong);
    article.appendChild(scTitle);
    var scStory = el('p', '', '');
    scStory.textContent = sc.story;
    article.appendChild(scStory);
    var rubric = el('p', 'lesson-rubric', '');
    rubric.textContent = sc.rubric;
    article.appendChild(rubric);
    var scScore = el('p', 'lesson-scenario-score', '');
    scScore.id = 'lesson-' + lesson.id + '-scenario-score';
    article.appendChild(scScore);
    sc.questions.forEach(function (q, i) { renderLessonMcq(article, lesson, q, i, 'scenario'); });
    var scProg = getLessonProgress(lesson.id);
    if (scProg.scenario) {
      var sc0 = scProg.scenario;
      scScore.textContent = 'Scenario score: ' + sc0.score + ' / ' + sc0.total + (sc0.dangerous ? ' — includes a dangerous action (Safety 0).' : '');
    }
  }

  function renderLessonKc(article, lesson) {
    article.appendChild(lessonSectionHeading(lesson, 'kc', 'Knowledge check'));
    var kcNote = el('p', 'note', 'Lesson-level check — separate from the workshop\'s 49 knowledge checks. Answer all questions to mark this part done.');
    article.appendChild(kcNote);
    lesson.kc.forEach(function (q, i) { renderLessonMcq(article, lesson, q, i, 'kc'); });
  }

  // The last lesson's next link must never claim the workshop is complete
  // unless it is: at 0/54 it said "Workshop complete" (2026-12-01 bug).
  // Its text is owned by updateLastLessonNav(), called from
  // updateProgress() on every progress change.
  function updateLastLessonNav() {
    var link = document.getElementById('last-lesson-nav');
    if (!link) return;
    var done = countDone();
    link.textContent = (TASK_REGISTRY.length > 0 && done === TASK_REGISTRY.length)
      ? 'Workshop complete — back to Dashboard →'
      : 'Back to Dashboard →';
  }

  function renderLessonNav(article, lesson, mod) {
    var nav = el('nav', 'lesson-nav', '');
    nav.setAttribute('aria-label', 'Lesson navigation');
    var orderedLessons = TASK_REGISTRY.map(function (t) {
      for (var k = 0; k < window.LESSON_CONTENT.length; k++) {
        if (window.LESSON_CONTENT[k].id === t.id) return window.LESSON_CONTENT[k];
      }
      return null;
    }).filter(function (l) { return !!l; });
    var lessonIdx = orderedLessons.indexOf(lesson);
    var prev = el('a', 'lesson-nav-prev', '');
    if (lessonIdx > 0) {
      prev.textContent = '← Previous: ' + orderedLessons[lessonIdx - 1].title;
      prev.href = '#lesson-' + orderedLessons[lessonIdx - 1].id;
    } else {
      prev.textContent = '← Back to ' + moduleTitle(mod, 'short');
      prev.href = '#' + mod;
    }
    var next = el('a', 'lesson-nav-next', '');
    if (lessonIdx >= 0 && lessonIdx < orderedLessons.length - 1) {
      next.textContent = 'Next: ' + orderedLessons[lessonIdx + 1].title + ' →';
      next.href = '#lesson-' + orderedLessons[lessonIdx + 1].id;
    } else {
      next.id = 'last-lesson-nav';
      next.textContent = 'Back to Dashboard →';
      next.href = '#overview';
    }
    nav.appendChild(prev);
    nav.appendChild(next);
    article.appendChild(nav);
    updateLastLessonNav();
  }

  function renderLessonPanel(layout, lesson, sections, progressBlock) {
    var panel = el('aside', 'lesson-panel', '');
    panel.setAttribute('aria-label', 'Lesson guide');
    var det = el('details', '', '');
    det.setAttribute('open', '');
    if (window.innerWidth && window.innerWidth <= 1024) det.removeAttribute('open');
    var sum = el('summary', '', 'Lesson guide');
    det.appendChild(sum);
    if (progressBlock) det.appendChild(progressBlock);
    var tocH = el('h4', '', 'Contents');
    det.appendChild(tocH);
    var toc = el('ul', 'lesson-toc', '');
    sections.forEach(function (sec) {
      var has = false;
      if (sec.key === 'diagram') has = !!lesson.diagram;
      else if (sec.key === 'watch') has = !!lesson.video;
      else has = true;
      if (!has) return;
      var li = el('li', '', '');
      var a = el('a', '', sec.title);
      a.href = '#lesson-' + lesson.id + '-' + sec.key;
      li.appendChild(a);
      toc.appendChild(li);
    });
    det.appendChild(toc);
    var objH = el('h4', '', 'Learning objectives');
    det.appendChild(objH);
    var objCheck = el('ul', 'lesson-panel-objectives', '');
    var lp = getLessonProgress(lesson.id);
    lesson.objectives.forEach(function (o, i) {
      var li = el('li', '', '');
      var lab = el('label', '', '');
      var cb = el('input', '', '');
      cb.type = 'checkbox';
      cb.checked = lp.objectives.indexOf(i) !== -1;
      cb.addEventListener('change', function () {
        var pr = ensureLessonProgress(lesson.id);
        var at = pr.objectives.indexOf(i);
        if (cb.checked && at === -1) pr.objectives.push(i);
        if (!cb.checked && at !== -1) pr.objectives.splice(at, 1);
        touchLesson(lesson.id);
      });
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(' ' + o));
      li.appendChild(lab);
      objCheck.appendChild(li);
    });
    det.appendChild(objCheck);
    var labH = el('h4', '', 'Lab status');
    det.appendChild(labH);
    var labP = el('p', '', '');
    var labBadge = el('span', 'lab-class lab-class-' + lesson.labClass.toLowerCase(), 'Class ' + lesson.labClass);
    labP.appendChild(labBadge);
    labP.appendChild(document.createTextNode(' ' + lesson.meta.environment));
    det.appendChild(labP);
    var prereq = el('p', '', '');
    var prereqStrong = el('strong', '', 'Prerequisites: ');
    prereq.appendChild(prereqStrong);
    prereq.appendChild(document.createTextNode(lesson.meta.prerequisites.join('; ')));
    det.appendChild(prereq);
    var refH = el('h4', '', 'Important references');
    det.appendChild(refH);
    var refList = el('ul', 'lesson-refs', '');
    lesson.references.forEach(function (r) {
      var li = el('li', '', '');
      var a = el('a', '', r.label);
      a.href = r.href;
      li.appendChild(a);
      refList.appendChild(li);
    });
    det.appendChild(refList);
    panel.appendChild(det);
    layout.appendChild(panel);
    return panel;
  }

  // ---- Lab-UX renderer (2026-12-01) ----
  // One step at a time, not one long article. The current step index is
  // UI-only (not persisted); per-step ticks, verification ticks, evidence
  // and the completion confirmation live in the lessons bucket and
  // survive a reload. Nothing here executes a command or claims one ran:
  // the learner runs commands in their own lab and records the result.
  var labCurrentStep = {};

  function labFirstIncomplete(lesson) {
    var p = getLessonProgress(lesson.id);
    for (var i = 0; i < lesson.procedure.length; i++) {
      if (p.steps.indexOf(i) === -1) return i;
    }
    return 0;
  }

  function showLabStep(lessonId, idx) {
    var lesson = null;
    for (var k = 0; k < window.LESSON_CONTENT.length; k++) {
      if (window.LESSON_CONTENT[k].id === lessonId) lesson = window.LESSON_CONTENT[k];
    }
    if (!lesson) return;
    if (idx < 0) idx = 0;
    if (idx > lesson.procedure.length - 1) idx = lesson.procedure.length - 1;
    labCurrentStep[lessonId] = idx;
    for (var i = 0; i < lesson.procedure.length; i++) {
      var stepEl = document.getElementById('lab-' + lessonId + '-step-' + i);
      if (stepEl) stepEl.hidden = (i !== idx);
    }
    refreshLabLesson(lesson);
  }

  function refreshLabLesson(lesson) {
    var p = getLessonProgress(lesson.id);
    var total = lesson.procedure.length;
    var cur = labCurrentStep[lesson.id];
    if (typeof cur !== 'number' || cur < 0 || cur >= total) cur = labFirstIncomplete(lesson);
    var gate = labGateStatus(lesson);
    var label = document.getElementById('lab-' + lesson.id + '-step-label');
    if (label) label.textContent = 'Step ' + (cur + 1) + ' of ' + total + ' — ' + lesson.procedure[cur].objective;
    var fill = document.getElementById('lab-' + lesson.id + '-step-fill');
    if (fill) fill.style.width = Math.round((p.steps.length / total) * 100) + '%';
    var barWrap = document.getElementById('lab-' + lesson.id + '-step-bar');
    if (barWrap) barWrap.setAttribute('aria-valuenow', String(Math.round((p.steps.length / total) * 100)));
    var panelLine = document.getElementById('lab-' + lesson.id + '-panel-line');
    if (panelLine) panelLine.textContent = p.steps.length + ' of ' + total + ' steps done' + (p.verified ? ' · verification done' : ' · verification not done') + (lessonEvidenceRecorded(p) ? ' · evidence recorded' : ' · evidence not recorded');
    var panelBtns = document.querySelectorAll('#lesson-' + lesson.id + ' .lab-panel-step');
    panelBtns.forEach(function (b, i) {
      b.classList.toggle('is-done', p.steps.indexOf(i) !== -1);
      b.classList.toggle('is-current', i === cur);
    });
    var prevBtn = document.getElementById('lab-' + lesson.id + '-prev');
    if (prevBtn) prevBtn.disabled = cur === 0;
    var nextBtn = document.getElementById('lab-' + lesson.id + '-next');
    if (nextBtn) nextBtn.disabled = cur === total - 1;
    var gateList = document.getElementById('lab-' + lesson.id + '-gate-list');
    if (gateList) {
      gateList.innerHTML = '';
      if (gate.missing.length === 0) {
        gateList.appendChild(el('li', 'lab-gate-ok', 'All requirements met — you can mark the lesson complete below.'));
      } else {
        gate.missing.forEach(function (m) {
          gateList.appendChild(el('li', '', 'Still to do: ' + m));
        });
      }
    }
    var box = document.getElementById('lab-' + lesson.id + '-task-box');
    if (box) box.disabled = !(state.tasks[lesson.taskId] === true || gate.missing.length === 0);
    var st = document.getElementById('lesson-' + lesson.id + '-status');
    if (st) st.textContent = 'Lab progress: ' + p.steps.length + ' of ' + total + ' steps · exercise ' + (p.exercise ? 'done' : 'not done') + ' · verification ' + (p.verified ? 'done' : 'not done') + ' · evidence ' + (lessonEvidenceRecorded(p) ? 'recorded' : 'not recorded') + '. The task checkbox below unlocks when everything above is done and you have confirmed.';
    var kcLine = document.getElementById('lesson-' + lesson.id + '-kc-line');
    if (kcLine) kcLine.textContent = 'Knowledge check: ' + Object.keys(p.kcAnswers).length + ' of ' + lesson.kc.length + ' answered.';
    var scLine = document.getElementById('lesson-' + lesson.id + '-scenario-line');
    if (scLine) {
      var sc = p.scenario;
      scLine.textContent = sc ? ('Production scenario: ' + sc.score + ' / ' + sc.total + (sc.dangerous ? ' — includes a dangerous action (Safety 0).' : '')) : 'Production scenario: not scored yet.';
    }
    var evLine = document.getElementById('lesson-' + lesson.id + '-evidence-line');
    if (evLine) evLine.textContent = lessonEvidenceRecorded(p) ? 'Evidence: recorded in the form below.' : 'Evidence: nothing recorded yet — fill in the form below.';
  }

  function renderLabLesson(lesson, shell, layout, article, mod) {
    renderLessonHeader(article, lesson, mod);
    var prog = getLessonProgress(lesson.id);
    // Class C lessons are guided simulations / written deliverables, not
    // live-infrastructure labs: the step checkbox, Verify intro and
    // evidence intro say "worked through / decided" instead of "ran".
    var isSim = lesson.labClass === 'C';
    var total = lesson.procedure.length;
    labCurrentStep[lesson.id] = labFirstIncomplete(lesson);

    // A. What you will accomplish — one short outcome + this lab's own
    // prerequisites only. Shared setup lives in the Lab section.
    article.appendChild(lessonSectionHeading(lesson, 'outcome', 'What you will accomplish'));
    var out = el('p', '', '');
    out.textContent = lesson.outcome || (lesson.objectives[0] || '');
    article.appendChild(out);
    var preH = el('p', '', '');
    preH.appendChild(el('strong', '', 'Prerequisites for this lab: '));
    preH.appendChild(document.createTextNode(lesson.meta.prerequisites.join('; ')));
    article.appendChild(preH);
    var setupNote = el('p', 'note', '');
    setupNote.appendChild(document.createTextNode('Lab setup, environment prerequisites and global safety rules live in the '));
    var setupA = el('a', '', 'Lab section');
    setupA.href = '#lab';
    setupNote.appendChild(setupA);
    setupNote.appendChild(document.createTextNode(' — this lesson lists only what this exercise needs.'));
    article.appendChild(setupNote);

    // B. Understand this first — concise theory, diagram, optional video.
    article.appendChild(lessonSectionHeading(lesson, 'understand', 'Understand this first'));
    article.appendChild(el('div', 'lesson-prose', lesson.whyItMatters));
    article.appendChild(el('div', 'lesson-prose', lesson.theory));
    if (lesson.diagram) {
      article.appendChild(lessonSectionHeading(lesson, 'diagram', 'Architecture'));
      var dg = el('figure', 'lesson-diagram', lesson.diagram);
      var cap = el('figcaption', '', '');
      cap.textContent = lesson.diagramCaption || '';
      dg.appendChild(cap);
      article.appendChild(dg);
    }
    if (lesson.video) {
      article.appendChild(lessonSectionHeading(lesson, 'watch', 'Watch: instructor demonstration (optional)'));
      var vIntro = el('p', '', '');
      vIntro.textContent = 'Video: ' + lesson.video.title + ' — ' + lesson.video.creator + ' (' + lesson.video.duration + '). Watching is optional and never blocks lesson completion.';
      article.appendChild(vIntro);
      var vWrap = el('div', 'video', '');
      var vTitle = el('p', '', '');
      var vStrong = el('strong', '', '');
      vStrong.textContent = 'Video — ' + lesson.video.title;
      vTitle.appendChild(vStrong);
      vWrap.appendChild(vTitle);
      var frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + lesson.video.id;
      frame.title = lesson.video.title;
      frame.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
      frame.setAttribute('allowfullscreen', '');
      frame.setAttribute('loading', 'lazy');
      vWrap.appendChild(frame);
      var vLink = el('p', '', '');
      var vA = el('a', '', 'Watch on YouTube');
      vA.href = 'https://www.youtube.com/watch?v=' + lesson.video.id;
      vLink.appendChild(vA);
      vWrap.appendChild(vLink);
      var vWatch = el('p', '', '');
      var vWatchStrong = el('strong', '', 'What to watch for: ');
      vWatch.appendChild(vWatchStrong);
      vWatch.appendChild(document.createTextNode(lesson.video.whatToWatch));
      vWrap.appendChild(vWatch);
      if (lesson.video.note) {
        var vNote = el('p', 'note', '');
        vNote.textContent = lesson.video.note;
        vWrap.appendChild(vNote);
      }
      article.appendChild(vWrap);
    }

    // C. Hands-on lab — one step visible at a time.
    article.appendChild(lessonSectionHeading(lesson, 'lab', 'Hands-on lab'));
    var labIntro = el('p', '', 'One step at a time. Run each command in your own lab — this site has no connection to your database and never claims a command ran. Tick a step only after you ran it and saw the expected result.');
    article.appendChild(labIntro);
    var companion = el('div', 'lab-companion', '');
    companion.id = 'lab-' + lesson.id + '-companion';
    var progLine = el('p', 'lab-progress-line', '');
    var progText = el('strong', '', '');
    progText.id = 'lab-' + lesson.id + '-step-label';
    progLine.appendChild(progText);
    companion.appendChild(progLine);
    var barWrap = el('div', 'progress-bar lab-progress-bar', '');
    barWrap.id = 'lab-' + lesson.id + '-step-bar';
    barWrap.setAttribute('role', 'progressbar');
    barWrap.setAttribute('aria-valuemin', '0');
    barWrap.setAttribute('aria-valuemax', '100');
    barWrap.setAttribute('aria-valuenow', '0');
    var barFill = el('div', 'progress-fill', '');
    barFill.id = 'lab-' + lesson.id + '-step-fill';
    barWrap.appendChild(barFill);
    companion.appendChild(barWrap);
    var stepsWrap = el('div', 'lab-steps', '');
    lesson.procedure.forEach(function (s, i) {
      var step = el('div', 'lab-step', '');
      step.id = 'lab-' + lesson.id + '-step-' + i;
      step.hidden = (i !== labCurrentStep[lesson.id]);
      var title = el('h4', 'lab-step-title', '');
      title.textContent = 'Step ' + (i + 1) + ' — ' + s.objective;
      step.appendChild(title);
      var envP = el('p', '', '');
      envP.appendChild(el('span', 'lab-env', s.env));
      step.appendChild(envP);
      step.appendChild(lessonCodeFigure(s.env, s.env, s.command, false));
      var expl = el('p', '', '');
      expl.textContent = s.explanation;
      step.appendChild(expl);
      var expH = el('p', '', '');
      expH.appendChild(el('strong', '', 'Expected output'));
      step.appendChild(expH);
      step.appendChild(lessonCodeFigure('', 'Example output', s.expected, true));
      var obs = el('p', '', '');
      obs.appendChild(el('strong', '', 'What to check: '));
      obs.appendChild(document.createTextNode(s.observe));
      step.appendChild(obs);
      if (s.errors) {
        var hint = el('details', 'lab-hint', '');
        hint.appendChild(el('summary', '', 'If this goes wrong'));
        var hintP = el('p', '', '');
        hintP.textContent = s.errors;
        hint.appendChild(hintP);
        step.appendChild(hint);
      }
      var checkRow = el('label', 'lab-step-check', '');
      var cb = el('input', '', '');
      cb.type = 'checkbox';
      cb.checked = prog.steps.indexOf(i) !== -1;
      cb.addEventListener('change', function () {
        var pr = ensureLessonProgress(lesson.id);
        var at = pr.steps.indexOf(i);
        if (cb.checked && at === -1) pr.steps.push(i);
        if (!cb.checked && at !== -1) pr.steps.splice(at, 1);
        pr.procedure = lessonStepsDone(pr, lesson);
        touchLesson(lesson.id);
        refreshLabLesson(lesson);
      });
      checkRow.appendChild(cb);
      checkRow.appendChild(document.createTextNode(isSim
        ? ' Step complete — I worked through this step and recorded the decision'
        : ' Step complete — I ran this and saw the expected result'));
      step.appendChild(checkRow);
      stepsWrap.appendChild(step);
    });
    companion.appendChild(stepsWrap);
    var stepNav = el('div', 'lab-step-nav', '');
    var prevBtn = el('button', 'quiz-btn', '← Previous step');
    prevBtn.type = 'button';
    prevBtn.id = 'lab-' + lesson.id + '-prev';
    prevBtn.addEventListener('click', function () { showLabStep(lesson.id, labCurrentStep[lesson.id] - 1); });
    var nextBtn = el('button', 'quiz-btn', 'Next step →');
    nextBtn.type = 'button';
    nextBtn.id = 'lab-' + lesson.id + '-next';
    nextBtn.addEventListener('click', function () { showLabStep(lesson.id, labCurrentStep[lesson.id] + 1); });
    stepNav.appendChild(prevBtn);
    stepNav.appendChild(nextBtn);
    companion.appendChild(stepNav);
    article.appendChild(companion);

    // Right-panel lab progress block (step list with jump-to-step).
    var progressBlock = el('div', 'lab-panel-progress', '');
    progressBlock.appendChild(el('h4', '', 'Lab progress'));
    var pbLine = el('p', '', '');
    pbLine.id = 'lab-' + lesson.id + '-panel-line';
    progressBlock.appendChild(pbLine);
    var stepList = el('ol', 'lab-panel-steps', '');
    lesson.procedure.forEach(function (s, i) {
      var li = el('li', '', '');
      var b = el('button', 'lab-panel-step', '');
      b.type = 'button';
      b.textContent = (i + 1) + '. ' + s.objective;
      b.addEventListener('click', function () { showLabStep(lesson.id, i); });
      li.appendChild(b);
      stepList.appendChild(li);
    });
    progressBlock.appendChild(stepList);

    // D. Practical task — independent exercise, different from the guided
    // procedure (its own commands and its own decision to make).
    article.appendChild(lessonSectionHeading(lesson, 'exercise', 'Practical task'));
    var ex = lesson.exercise;
    var exSc = el('p', '', '');
    exSc.textContent = ex.scenario;
    article.appendChild(exSc);
    var exReq = el('p', '', '');
    exReq.appendChild(el('strong', '', 'Requirements: '));
    exReq.appendChild(document.createTextNode(ex.requirements.join(' ')));
    article.appendChild(exReq);
    var exStart = el('p', '', '');
    exStart.appendChild(el('strong', '', 'Starting conditions: '));
    exStart.appendChild(document.createTextNode(ex.starting));
    article.appendChild(exStart);
    var exTasks = el('ol', '', '');
    ex.tasks.forEach(function (t) {
      var li = el('li', '', '');
      li.textContent = t;
      exTasks.appendChild(li);
    });
    article.appendChild(exTasks);
    var exExp = el('p', '', '');
    exExp.appendChild(el('strong', '', 'Expected result: '));
    exExp.appendChild(document.createTextNode(ex.expected));
    article.appendChild(exExp);
    var exVer = el('p', '', '');
    exVer.appendChild(el('strong', '', 'How to tell it worked: '));
    exVer.appendChild(document.createTextNode(ex.verification));
    article.appendChild(exVer);
    var exComp = el('p', '', '');
    exComp.appendChild(el('strong', '', 'Completion criteria: '));
    exComp.appendChild(document.createTextNode(ex.completion.join(' · ')));
    article.appendChild(exComp);
    if (ex.hints && ex.hints.length) {
      var hints = el('details', 'lesson-hints', '');
      hints.appendChild(el('summary', '', 'Hints (reveal one at a time)'));
      var hintsList = el('ol', '', '');
      ex.hints.forEach(function (hint) {
        var li = el('li', '', '');
        li.textContent = hint;
        hintsList.appendChild(li);
      });
      hints.appendChild(hintsList);
      article.appendChild(hints);
    }
    var exToggle = el('button', 'lesson-toggle' + (prog.exercise ? ' is-done' : ''), '');
    exToggle.type = 'button';
    exToggle.textContent = (prog.exercise ? '✓ ' : '') + 'Mark practical exercise done';
    exToggle.setAttribute('aria-pressed', prog.exercise ? 'true' : 'false');
    exToggle.addEventListener('click', function () {
      var pr = ensureLessonProgress(lesson.id);
      pr.exercise = !pr.exercise;
      exToggle.classList.toggle('is-done', pr.exercise);
      exToggle.textContent = (pr.exercise ? '✓ ' : '') + 'Mark practical exercise done';
      exToggle.setAttribute('aria-pressed', pr.exercise ? 'true' : 'false');
      touchLesson(lesson.id);
      refreshLabLesson(lesson);
    });
    article.appendChild(exToggle);

    // E. Verify your work — the single validation checklist. Read-only
    // re-runs of checks the guided steps already ran once; this section
    // is the only place validation lives (not duplicated into the
    // exercise or troubleshooting).
    article.appendChild(lessonSectionHeading(lesson, 'verify', 'Verify your work'));
    var verIntro = el('p', '', isSim
      ? 'Work through this checklist to confirm your analysis and deliverable hold together. Tick each item as you confirm it.'
      : 'The guided steps already ran these checks once. Re-run them here to confirm the result still holds, and tick each one as you confirm it. These are read-only checks — nothing here changes data.');
    article.appendChild(verIntro);
    var verList = el('div', 'lab-verify', '');
    lesson.validation.forEach(function (v, i) {
      var row = el('div', 'lab-verify-row', '');
      var checkRow = el('label', 'lab-verify-check', '');
      var vcb = el('input', '', '');
      vcb.type = 'checkbox';
      vcb.checked = prog.verifyChecks.indexOf(i) !== -1;
      vcb.addEventListener('change', function () {
        var pr = ensureLessonProgress(lesson.id);
        var at = pr.verifyChecks.indexOf(i);
        if (vcb.checked && at === -1) pr.verifyChecks.push(i);
        if (!vcb.checked && at !== -1) pr.verifyChecks.splice(at, 1);
        pr.verified = pr.verifyChecks.length >= lesson.validation.length;
        touchLesson(lesson.id);
        refreshLabLesson(lesson);
      });
      checkRow.appendChild(vcb);
      checkRow.appendChild(document.createTextNode(' ' + v.check));
      row.appendChild(checkRow);
      var good = el('p', '', '');
      good.appendChild(el('strong', '', 'Good: '));
      good.appendChild(document.createTextNode(v.good));
      row.appendChild(good);
      row.appendChild(lessonCodeFigure(v.env, v.env, v.command, false));
      var bad = el('p', '', '');
      bad.appendChild(el('strong', '', 'If it differs: '));
      bad.appendChild(document.createTextNode(v.bad));
      row.appendChild(bad);
      verList.appendChild(row);
    });
    article.appendChild(verList);

    // F. Record evidence — what actually happened in the learner's lab.
    article.appendChild(lessonSectionHeading(lesson, 'evidence', 'Record evidence'));
    var evIntro = el('p', '', isSim
      ? 'Record what you decided and why — the reasoning and the deliverable are your evidence for the capstone and for an interviewer who asks "prove it".'
      : 'Record what actually happened in your lab — not what the lesson says should happen. This is your evidence for the capstone and for an interviewer who asks "prove it".');
    article.appendChild(evIntro);
    var evLine = el('p', 'lesson-complete-note', '');
    evLine.id = 'lesson-' + lesson.id + '-evidence-line';
    article.appendChild(evLine);
    var evForm = el('div', 'lab-evidence', '');
    var ev = prog.evidence && typeof prog.evidence === 'object' ? prog.evidence : defaultEvidence();
    function evField(key, label, multiline) {
      var wrap = el('div', 'lab-ev-field', '');
      var lab = el('label', '', '');
      lab.textContent = label;
      var input = multiline ? el('textarea', '', '') : el('input', '', '');
      if (!multiline) input.type = 'text';
      input.id = 'lab-' + lesson.id + '-ev-' + key;
      input.value = ev[key] || '';
      input.addEventListener('input', function () {
        var pr = ensureLessonProgress(lesson.id);
        pr.evidence[key] = input.value;
        touchLesson(lesson.id);
        refreshLabLesson(lesson);
      });
      lab.appendChild(input);
      wrap.appendChild(lab);
      evForm.appendChild(wrap);
      return input;
    }
    evField('command', 'Actual command executed', true);
    evField('output', 'Actual output or result', true);
    evField('notes', 'Notes', true);
    evField('timeTaken', 'Time taken', false);
    evField('evidenceRef', 'Screenshot or evidence reference (file name or link)', false);
    evField('problems', 'Problems encountered and how you resolved them', true);
    var noOutRow = el('label', 'lab-ev-nooutput', '');
    var noOutCb = el('input', '', '');
    noOutCb.type = 'checkbox';
    noOutCb.id = 'lab-' + lesson.id + '-ev-nooutput';
    noOutCb.checked = ev.noOutput === true;
    noOutCb.addEventListener('change', function () {
      var pr = ensureLessonProgress(lesson.id);
      pr.evidence.noOutput = noOutCb.checked;
      touchLesson(lesson.id);
      refreshLabLesson(lesson);
    });
    noOutRow.appendChild(noOutCb);
    noOutRow.appendChild(document.createTextNode(' No output to record for this lab'));
    evForm.appendChild(noOutRow);
    article.appendChild(evForm);
    var evNb = el('p', '', '');
    evNb.appendChild(document.createTextNode('Longer notes live in the '));
    var evNbA = el('a', '', 'Lab Notebook for this lab');
    evNbA.href = '#lab-notebook';
    evNb.appendChild(evNbA);
    evNb.appendChild(document.createTextNode('.'));
    article.appendChild(evNb);

    // G. Production scenario + knowledge check (shared renderers).
    renderLessonScenario(article, lesson);
    var scLine = el('p', 'lesson-complete-note', '');
    scLine.id = 'lesson-' + lesson.id + '-scenario-line';
    article.appendChild(scLine);
    renderLessonKc(article, lesson);
    var kcRow = el('div', 'lesson-complete-row', '');
    var kcLine = el('span', 'lesson-complete-note', '');
    kcLine.id = 'lesson-' + lesson.id + '-kc-line';
    kcRow.appendChild(kcLine);
    var kcClear = el('button', 'lesson-toggle', 'Clear knowledge-check answers');
    kcClear.type = 'button';
    kcClear.addEventListener('click', function () {
      var pr = ensureLessonProgress(lesson.id);
      pr.kcAnswers = {};
      pr.kc = false;
      touchLesson(lesson.id);
      var sh = document.querySelector('.lesson-page[data-lesson="' + lesson.id + '"]');
      if (sh) delete sh.dataset.rendered;
      renderLessons();
    });
    kcRow.appendChild(kcClear);
    article.appendChild(kcRow);

    // H. Complete the lab — gated on steps + exercise + verification +
    // evidence + the learner's explicit confirmation. Never auto-ticked.
    article.appendChild(lessonSectionHeading(lesson, 'completion', 'Complete the lab'));
    var gateIntro = el('p', '', 'The checkbox below unlocks when the lab is genuinely done. Nothing here is automatic:');
    article.appendChild(gateIntro);
    var gateList = el('ul', 'lab-gate-list', '');
    gateList.id = 'lab-' + lesson.id + '-gate-list';
    article.appendChild(gateList);
    var confirmRow = el('label', 'lab-confirm', '');
    var confirmCb = el('input', '', '');
    confirmCb.type = 'checkbox';
    confirmCb.id = 'lab-' + lesson.id + '-confirm';
    confirmCb.checked = prog.labComplete === true;
    confirmCb.addEventListener('change', function () {
      var pr = ensureLessonProgress(lesson.id);
      pr.labComplete = confirmCb.checked;
      touchLesson(lesson.id);
      refreshLabLesson(lesson);
    });
    confirmRow.appendChild(confirmCb);
    confirmRow.appendChild(document.createTextNode(' I confirm I completed this lab and recorded the evidence above.'));
    article.appendChild(confirmRow);
    function labToggle(label, key) {
      var b = el('button', 'lesson-toggle' + (prog[key] ? ' is-done' : ''), '');
      b.type = 'button';
      b.textContent = (prog[key] ? '✓ ' : '') + label;
      b.setAttribute('aria-pressed', prog[key] ? 'true' : 'false');
      b.addEventListener('click', function () {
        var pr = ensureLessonProgress(lesson.id);
        pr[key] = !pr[key];
        b.classList.toggle('is-done', pr[key]);
        b.textContent = (pr[key] ? '✓ ' : '') + label;
        b.setAttribute('aria-pressed', pr[key] ? 'true' : 'false');
        touchLesson(lesson.id);
        refreshLabLesson(lesson);
      });
      article.appendChild(b);
      return b;
    }
    labToggle('Mark lesson read', 'read');
    if (lesson.video) labToggle('Mark video watched (optional — never required)', 'video');
    var status = el('p', 'lesson-status', '');
    status.id = 'lesson-' + lesson.id + '-status';
    article.appendChild(status);
    var boxRow = el('div', 'lesson-complete-row lesson-final', '');
    var label = el('label', '', '');
    var box = el('input', '', '');
    box.type = 'checkbox';
    box.id = 'lab-' + lesson.id + '-task-box';
    box.setAttribute('data-task', lesson.taskId);
    if (state.tasks[lesson.taskId]) box.checked = true;
    label.appendChild(box);
    label.appendChild(document.createTextNode(' Mark lesson complete — counts toward workshop progress (this is the task checkbox).'));
    boxRow.appendChild(label);
    article.appendChild(boxRow);
    renderLessonNav(article, lesson, mod);
    layout.appendChild(article);
    renderLessonPanel(layout, lesson, LAB_SECTIONS, progressBlock);
    shell.appendChild(layout);
    updateLessonDot();
    syncLessonEvidence(lesson);
    refreshLabLesson(lesson);
  }

  function renderLessons() {
    if (!window.LESSON_CONTENT || !window.LESSON_CONTENT.length) return;
    window.LESSON_CONTENT.forEach(function (lesson) {
      var shell = document.querySelector('.lesson-page[data-lesson="' + lesson.id + '"]');
      if (!shell || shell.dataset.rendered) return;
      shell.dataset.rendered = '1';
      shell.innerHTML = '';
      var layout = el('div', 'lesson-layout', '');
      var article = el('article', 'lesson-main', '');
      var mod = TASK_BY_ID[lesson.id] ? TASK_BY_ID[lesson.id].module : lesson.module;
      if (lesson.labUX) { renderLabLesson(lesson, shell, layout, article, mod); return; }
      // Header: title, meta line, safety warning.
      renderLessonHeader(article, lesson, mod);
      // Objectives.
      article.appendChild(lessonSectionHeading(lesson, 'objectives', 'Learning objectives'));
      var objIntro = el('p', '', 'By the end of this lesson, you should be able to:');
      article.appendChild(objIntro);
      var objList = el('ol', 'lesson-objectives-list', '');
      lesson.objectives.forEach(function (o) {
        var li = el('li', '', '');
        li.textContent = o;
        objList.appendChild(li);
      });
      article.appendChild(objList);
      // Why it matters.
      article.appendChild(lessonSectionHeading(lesson, 'why', 'Why this matters in production'));
      var why = el('div', 'lesson-prose', lesson.whyItMatters);
      article.appendChild(why);
      // Theory.
      article.appendChild(lessonSectionHeading(lesson, 'theory', 'Technical theory and concepts'));
      var theory = el('div', 'lesson-prose', lesson.theory);
      article.appendChild(theory);
      // Diagram.
      if (lesson.diagram) {
        article.appendChild(lessonSectionHeading(lesson, 'diagram', 'Architecture'));
        var dg = el('figure', 'lesson-diagram', lesson.diagram);
        var cap = el('figcaption', '', '');
        cap.textContent = lesson.diagramCaption || '';
        dg.appendChild(cap);
        article.appendChild(dg);
      }
      // Watch.
      if (lesson.video) {
        article.appendChild(lessonSectionHeading(lesson, 'watch', 'Watch: instructor demonstration'));
        var vIntro = el('p', '', '');
        vIntro.textContent = 'Video: ' + lesson.video.title + ' — ' + lesson.video.creator + ' (' + lesson.video.duration + '). Watching is optional and never blocks lesson completion.';
        article.appendChild(vIntro);
        var vWrap = el('div', 'video', '');
        var vTitle = el('p', '', '');
        var vStrong = el('strong', '', '');
        vStrong.textContent = 'Video — ' + lesson.video.title;
        vTitle.appendChild(vStrong);
        vWrap.appendChild(vTitle);
        var frame = document.createElement('iframe');
        frame.src = 'https://www.youtube-nocookie.com/embed/' + lesson.video.id;
        frame.title = lesson.video.title;
        frame.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
        frame.setAttribute('allowfullscreen', '');
        frame.setAttribute('loading', 'lazy');
        vWrap.appendChild(frame);
        var vLink = el('p', '', '');
        var vA = el('a', '', 'Watch on YouTube');
        vA.href = 'https://www.youtube.com/watch?v=' + lesson.video.id;
        vLink.appendChild(vA);
        vWrap.appendChild(vLink);
        var vWatch = el('p', '', '');
        var vWatchStrong = el('strong', '', 'What to watch for: ');
        vWatch.appendChild(vWatchStrong);
        vWatch.appendChild(document.createTextNode(lesson.video.whatToWatch));
        vWrap.appendChild(vWatch);
        if (lesson.video.note) {
          var vNote = el('p', 'note', '');
          vNote.textContent = lesson.video.note;
          vWrap.appendChild(vNote);
        }
        article.appendChild(vWrap);
      }
      // Guided procedure.
      article.appendChild(lessonSectionHeading(lesson, 'procedure', 'Guided hands-on procedure'));
      var procIntro = el('p', '', 'Follow the steps in order. Each step states where it runs — the environment is named on every step — and the environment changes are called out, not silently switched. Expected outputs are examples: your times, IDs and paths will differ.');
      article.appendChild(procIntro);
      var steps = el('ol', 'lesson-steps', '');
      lesson.procedure.forEach(function (s, i) {
        var li = el('li', 'lesson-step', '');
        var obj = el('p', 'lesson-step-objective', '');
        obj.textContent = 'Step ' + (i + 1) + ' — ' + s.objective;
        li.appendChild(obj);
        li.appendChild(lessonCodeFigure(s.env, s.env, s.command, false));
        var expl = el('p', '', '');
        expl.textContent = s.explanation;
        li.appendChild(expl);
        var expH = el('p', '', '');
        var expStrong = el('strong', '', 'Expected output');
        expH.appendChild(expStrong);
        li.appendChild(expH);
        li.appendChild(lessonCodeFigure('', 'Example output', s.expected, true));
        var obs = el('p', '', '');
        var obsStrong = el('strong', '', 'What to observe: ');
        obs.appendChild(obsStrong);
        obs.appendChild(document.createTextNode(s.observe));
        li.appendChild(obs);
        if (s.errors) {
          var err = el('p', '', '');
          var errStrong = el('strong', '', 'Common errors: ');
          err.appendChild(errStrong);
          err.appendChild(document.createTextNode(s.errors));
          li.appendChild(err);
        }
        steps.appendChild(li);
      });
      article.appendChild(steps);
      // Your turn.
      article.appendChild(lessonSectionHeading(lesson, 'exercise', 'Your turn: practical exercise'));
      var ex = lesson.exercise;
      var exSc = el('p', '', '');
      exSc.textContent = ex.scenario;
      article.appendChild(exSc);
      var exReq = el('p', '', '');
      var exReqStrong = el('strong', '', 'Requirements: ');
      exReq.appendChild(exReqStrong);
      exReq.appendChild(document.createTextNode(ex.requirements.join(' ')));
      article.appendChild(exReq);
      var exStart = el('p', '', '');
      var exStartStrong = el('strong', '', 'Starting conditions: ');
      exStart.appendChild(exStartStrong);
      exStart.appendChild(document.createTextNode(ex.starting));
      article.appendChild(exStart);
      var exTasks = el('ol', '', '');
      ex.tasks.forEach(function (t) {
        var li = el('li', '', '');
        li.textContent = t;
        exTasks.appendChild(li);
      });
      article.appendChild(exTasks);
      var exExp = el('p', '', '');
      var exExpStrong = el('strong', '', 'Expected result: ');
      exExp.appendChild(exExpStrong);
      exExp.appendChild(document.createTextNode(ex.expected));
      article.appendChild(exExp);
      var exVer = el('p', '', '');
      var exVerStrong = el('strong', '', 'Verification: ');
      exVer.appendChild(exVerStrong);
      exVer.appendChild(document.createTextNode(ex.verification));
      article.appendChild(exVer);
      var exComp = el('p', '', '');
      var exCompStrong = el('strong', '', 'Completion criteria: ');
      exComp.appendChild(exCompStrong);
      exComp.appendChild(document.createTextNode(ex.completion.join(' · ')));
      article.appendChild(exComp);
      if (ex.hints && ex.hints.length) {
        var hints = el('details', 'lesson-hints', '');
        var hintsSum = el('summary', '', 'Hints (reveal one at a time)');
        hints.appendChild(hintsSum);
        var hintsList = el('ol', '', '');
        ex.hints.forEach(function (hint) {
          var li = el('li', '', '');
          li.textContent = hint;
          hintsList.appendChild(li);
        });
        hints.appendChild(hintsList);
        article.appendChild(hints);
      }
      // Validation.
      article.appendChild(lessonSectionHeading(lesson, 'validation', 'Validation and verification'));
      var valList = el('div', 'lesson-validation', '');
      lesson.validation.forEach(function (v) {
        var row = el('div', 'lesson-validation-row', '');
        var check = el('p', '', '');
        var checkStrong = el('strong', '', v.check + ': ');
        check.appendChild(checkStrong);
        check.appendChild(document.createTextNode(v.good));
        row.appendChild(check);
        row.appendChild(lessonCodeFigure(v.env, v.env, v.command, false));
        var bad = el('p', '', '');
        var badStrong = el('strong', '', 'If it differs: ');
        bad.appendChild(badStrong);
        bad.appendChild(document.createTextNode(v.bad));
        row.appendChild(bad);
        valList.appendChild(row);
      });
      article.appendChild(valList);
      // Troubleshooting.
      article.appendChild(lessonSectionHeading(lesson, 'troubleshooting', 'Troubleshooting'));
      lesson.troubleshooting.forEach(function (t) {
        var box = el('div', 'lesson-trouble', '');
        var sym = el('p', '', '');
        var symStrong = el('strong', '', 'Symptom: ');
        sym.appendChild(symStrong);
        sym.appendChild(document.createTextNode(t.symptom));
        box.appendChild(sym);
        [['Possible cause', t.cause], ['Diagnostic procedure', t.diagnosis], ['Corrective action', t.fix], ['Post-fix verification', t.verify]].forEach(function (pair) {
          var p2 = el('p', '', '');
          var s2 = el('strong', '', pair[0] + ': ');
          p2.appendChild(s2);
          p2.appendChild(document.createTextNode(pair[1]));
          box.appendChild(p2);
        });
        article.appendChild(box);
      });
      // Production scenario.
      renderLessonScenario(article, lesson);
      // Knowledge check (lesson-level; separate from the 49).
      renderLessonKc(article, lesson);
      // Completion panel.
      renderLessonCompletion(lesson, article);
      // Prev / next lesson navigation.
      renderLessonNav(article, lesson, mod);
      // Right panel: TOC, objectives checklist, lab status, references.
      layout.appendChild(article);
      renderLessonPanel(layout, lesson, LESSON_SECTIONS, null);
      shell.appendChild(layout);
      updateLessonDot();
      syncLessonEvidence(lesson);
    });
  }

  // Render lessons BEFORE the checkbox wiring below, so the lesson's task
  // checkbox is wired like every other checkbox, and before the copy-button
  // loop, so rendered code blocks get copy buttons and highlighting.
  // The sidebar lesson list renders first, so its ✓ dots exist before the
  // first updateLessonDot() call inside renderLessons().
  renderSidebarLessons();
  renderLessons();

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
      if (window.confirm('Reset the workshop? This clears all checkboxes, assessment results, knowledge-check answers, simulator results, portfolio checklists, lab notebook entries, skills matrix, revision and flashcard progress, playground exercises, mission results, interview-practice marks and lesson progress saved in this browser.')) {
        try { localStorage.removeItem(KEY); } catch (e) {}
        window.location.reload();
      }
    });
  }

  /* === WORKSTREAM E (2026-11-29): progress export / import (brief Bug 4) ===
     Export downloads the FULL state (all 11 buckets) as one JSON file.
     Import validates with the same cleanState() load() uses: invalid JSON
     or an unrecognised shape is rejected with a plain-language message and
     the saved progress is left untouched; a valid import asks for explicit
     confirmation before it overwrites anything, then reloads. */
  var STATE_KEYS = ['tasks', 'quizzes', 'knowledge', 'portfolio', 'simulator', 'notebook', 'skills', 'revision', 'playground', 'missions', 'interview', 'lessons'];

  function downloadJSON(data, filename) {
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function exportProgress() {
    var today = new Date().toISOString().slice(0, 10);
    var data = {
      exported: new Date().toISOString(),
      app: 'learn.ssmedia.ca workshop progress',
      version: STATE_VERSION,
      tasks: state.tasks || {},
      quizzes: state.quizzes || {},
      knowledge: state.knowledge || {},
      portfolio: state.portfolio || {},
      simulator: state.simulator || {},
      notebook: state.notebook || {},
      skills: state.skills || {},
      revision: state.revision || { flash: { seen: {}, known: {} } },
      playground: state.playground || {},
      missions: state.missions || {},
      interview: state.interview || {},
      lessons: state.lessons || {}
    };
    downloadJSON(data, 'dba-workshop-progress-' + today + '.json');
    setImportStatus('Progress exported — check your downloads for dba-workshop-progress-' + today + '.json.', false);
  }

  function countTasksDone(st) {
    var done = 0;
    TASK_REGISTRY.forEach(function (t) { if (st.tasks && st.tasks[t.id] === true) done++; });
    return done;
  }

  function setImportStatus(msg, isError) {
    var el = document.getElementById('importStatus');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-error', !!isError);
    el.classList.toggle('is-ok', !isError && !!msg);
  }

  // Validate a raw imported payload. Returns { ok: true, state } or
  // { ok: false, error } with a plain-language reason. Never throws.
  function validateImportedState(raw) {
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return { ok: false, error: 'That is not valid JSON, so nothing was imported. Your current progress is unchanged.' };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'That file is not a workshop progress file (it must be a JSON object). Nothing was imported.' };
    }
    var hasKnown = STATE_KEYS.some(function (k) { return Object.prototype.hasOwnProperty.call(parsed, k); });
    if (!hasKnown) {
      return { ok: false, error: 'This does not look like a workshop progress file — it has none of the expected sections (tasks, notebook, skills, playground, missions, …). Nothing was imported.' };
    }
    if (parsed.version !== undefined && typeof parsed.version !== 'number') {
      return { ok: false, error: 'This file has an unrecognised version field. Nothing was imported.' };
    }
    return { ok: true, state: cleanState(parsed) };
  }

  function importProgress(raw) {
    var res = validateImportedState(raw);
    if (!res.ok) { setImportStatus(res.error, true); return; }
    var curDone = countDone();
    var impDone = countTasksDone(res.state);
    var msg = 'Import this backup? It will replace your current progress (' + curDone + ' of 54 tasks done) with the imported progress (' + impDone + ' of 54 tasks done), including notebook, skills, playground, mission and interview data. This cannot be undone except by re-importing your own export.';
    if (!window.confirm(msg)) {
      setImportStatus('Import cancelled — your current progress is unchanged.', false);
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(res.state));
    } catch (e) {
      setImportStatus('The backup is valid, but this browser could not save it (storage may be full or unavailable). Your current progress is unchanged.', true);
      return;
    }
    window.location.reload();
  }

  var exportBtn = document.getElementById('exportBtn');
  if (exportBtn) exportBtn.addEventListener('click', exportProgress);
  var importFile = document.getElementById('importFile');
  if (importFile) {
    importFile.addEventListener('change', function () {
      var f = importFile.files && importFile.files[0];
      if (!f) return;
      if (typeof FileReader === 'undefined') {
        setImportStatus('This browser cannot read files. Use the "paste exported JSON" option below instead.', true);
        return;
      }
      var reader = new FileReader();
      reader.onload = function () { importProgress(String(reader.result || '')); };
      reader.onerror = function () { setImportStatus('Could not read that file. Your current progress is unchanged.', true); };
      reader.readAsText(f);
      importFile.value = '';
    });
  }
  var importTextBtn = document.getElementById('importTextBtn');
  if (importTextBtn) {
    importTextBtn.addEventListener('click', function () {
      var ta = document.getElementById('importText');
      var raw = ta ? ta.value : '';
      if (!raw || !raw.trim()) {
        setImportStatus('Paste the exported JSON into the box first — nothing was imported.', true);
        return;
      }
      importProgress(raw);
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
    // Lesson Phase 2: when a full lesson is on screen, the bar tracks
    // progress through that lesson instead of the whole page. Whichever
    // .lesson-page intersects the viewport is the current lesson.
    var vh = window.innerHeight || h.clientHeight;
    var lessonPages = document.querySelectorAll('.lesson-page');
    var lessonEl = null;
    for (var li = 0; li < lessonPages.length; li++) {
      var lr = lessonPages[li].getBoundingClientRect();
      if (lr.top < vh && lr.bottom > 0) { lessonEl = lessonPages[li]; break; }
    }
    if (lessonEl) {
      var r = lessonEl.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        var total = r.height - vh;
        if (total > 0) {
          var done = Math.min(Math.max(-r.top, 0), total);
          pct = Math.round((done / total) * 100);
        } else {
          pct = 100;
        }
      }
    }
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

  // ---- UI refinement: sidebar navigation (drawer, collapse, active link). ----
  // Mobile (<=1024px, same breakpoint as the CSS): the sidebar is a drawer
  // opened from the top bar. Desktop: the collapse button hides the sidebar
  // and the top-bar menu button brings it back. Active-section highlighting
  // comes from the hash first, with an IntersectionObserver scroll-spy
  // second; if the observer is unavailable the hash alone still works.
  var shell = document.getElementById('appShell');
  var sidebar = document.getElementById('sidebar');
  var menuBtn = document.getElementById('menuBtn');
  var backdrop = document.getElementById('sidebarBackdrop');
  var collapseBtn = document.getElementById('sidebarCollapse');
  function isMobileNav() { return window.innerWidth <= 1024; }
  function closeDrawer() {
    if (!shell) return;
    shell.classList.remove('sidebar-open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }
  function openDrawer() {
    if (!shell) return;
    shell.classList.add('sidebar-open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      if (isMobileNav()) {
        if (shell && shell.classList.contains('sidebar-open')) closeDrawer(); else openDrawer();
      } else if (shell) {
        shell.classList.remove('sidebar-collapsed');
      }
    });
  }
  if (backdrop) backdrop.addEventListener('click', closeDrawer);
  if (collapseBtn && shell) {
    collapseBtn.addEventListener('click', function () {
      shell.classList.add('sidebar-collapsed');
      closeDrawer();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDrawer();
  });
  if (sidebar) {
    sidebar.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        // Update the active link immediately: do not rely only on the
        // hashchange event (it does not fire when re-clicking the section
        // you are already on).
        markActive(a.getAttribute('data-section'));
        if (isMobileNav()) closeDrawer();
      });
    });
  }
  var sideLinks = sidebar ? sidebar.querySelectorAll('a[data-section]') : [];
  function markActive(id) {
    sideLinks.forEach(function (a) {
      if (a.getAttribute('data-section') === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  function activeFromHash() {
    var id = (window.location.hash || '#overview').slice(1);
    if (document.getElementById(id)) markActive(id);
  }
  window.addEventListener('hashchange', activeFromHash);
  activeFromHash();
  if ('IntersectionObserver' in window && sideLinks.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) markActive(entry.target.id);
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    sideLinks.forEach(function (a) {
      var sec = document.getElementById(a.getAttribute('data-section'));
      if (sec) spy.observe(sec);
    });
  }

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
            'This swaps the lesson’s assignment: cron is the host-level scheduler for host checks and reports, and DBMS_SCHEDULER is for jobs that belong inside the database. The lesson assigns each scheduler its own side — it does not put database jobs on cron.',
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
            'The control file must be restored first: without it the database cannot be mounted, and without a mount there is no database to restore. Restoring the database does not restore the control file automatically.',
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
            'Run RECOVER DATAFILE n BLOCK m in RMAN with the file and block numbers from the VALIDATE output, then re-run VALIDATE to confirm the database is clean.',
            'Drop the tablespace immediately — a corrupt block means the tablespace is unrecoverable.'
          ],
          correct: 2,
          why: 'The corruption lab gives the sequence: run VALIDATE, note the corrupt block number, run RECOVER DATAFILE n BLOCK m with the file and block numbers from the VALIDATE output, then re-run VALIDATE to confirm the database is clean — and v$database_block_corruption returns no rows.',
          whyWrong: [
            'VALIDATE reporting corruption is the finding, not the end of the lab. The lab’s completion criteria are: corruption found, block recovered, VALIDATE clean, result recorded.',
            'Block media recovery exists precisely to recover one block from the backup without restoring the whole database. The lab uses RECOVER … BLOCK (BLOCKRECOVER is the older spelling, deprecated since Oracle 12c), not a full restore.',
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
            '',
            'Roles are swapped by switchover (planned) or failover (unplanned), not by shutting both databases down and restarting them.',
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
      errors: 'VALIDATE reports a corrupt block — note the file and block numbers and use RECOVER DATAFILE n BLOCK m (block media recovery); do not ignore the report.',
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
    { name: 'RECOVER DATAFILE n BLOCK m', env: 'RMAN', module: 'Module 1',
      syntax: 'RECOVER DATAFILE n BLOCK m;',
      purpose: 'Recover a single corrupt block from backup (block media recovery) without restoring the whole datafile. The older spelling BLOCKRECOVER is deprecated since Oracle 12c — use RECOVER … BLOCK.',
      priv: 'SYSDBA (RMAN target connection).',
      example: 'RMAN> RECOVER DATAFILE 5 BLOCK 123;',
      expected: 'RECOVER reports media recovery complete; a second VALIDATE reports no corruption and v$database_block_corruption returns no rows. Use the file and block numbers from the VALIDATE output — 5 and 123 are examples only.',
      errors: 'RECOVER with the wrong block number — re-check the VALIDATE output and the corruption view. No usable backup — block media recovery needs the backup; take one first and retry. Corrupt a block only in a disposable test tablespace.',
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

  /* === WORKSTREAM C (2026-11-29): Lab Notebook + Skills Matrix ===
     Rendering and wiring. Everything here is new: it only reads the
     existing TASK_REGISTRY / SIMULATOR / COMMANDS data and the new
     notebook/skills/revision state keys. Existing render functions and
     progress logic are untouched. */

  function getNotebook(id) {
    if (!state.notebook || typeof state.notebook !== 'object') state.notebook = {};
    if (!state.notebook[id]) state.notebook[id] = defaultNotebookEntry();
    return state.notebook[id];
  }

  function notebookHasContent(e) {
    if (!e) return false;
    if (e.status !== 'planned' || e.date || e.env || e.evidence) return true;
    var hasText = false;
    NOTEBOOK_FIELDS.forEach(function (f) { if (e[f.key]) hasText = true; });
    if (hasText) return true;
    var ticked = false;
    NOTEBOOK_CHECKLIST.forEach(function (c) { if (e.checklist && e.checklist[c.key]) ticked = true; });
    if (ticked) return true;
    return !!(e.capstone && e.capstone.length);
  }

  function notebookStatusLabel(id) {
    var found = null;
    NOTEBOOK_STATUSES.forEach(function (s) { if (s.id === id) found = s.label; });
    return found || id;
  }

  function updateNotebookSummary() {
    var s = document.getElementById('notebook-summary');
    if (!s) return;
    var withNotes = 0, withEvidence = 0, verified = 0, active = 0;
    TASK_REGISTRY.forEach(function (t) {
      var e = state.notebook && state.notebook[t.id];
      if (!e) return;
      if (notebookHasContent(e)) withNotes++;
      if (e.evidence) withEvidence++;
      if (e.status === 'verified') verified++;
      if (e.status !== 'planned') active++;
    });
    s.textContent = withNotes + ' of ' + TASK_REGISTRY.length + ' labs have notebook notes · ' + withEvidence + ' with evidence attached · ' + verified + ' verified · ' + active + ' started (not just planned).';
  }

  // The task-tick hint ("✓ task done" / "task not ticked yet") is read from
  // state.tasks at render time; a delegated listener below keeps it fresh
  // when a task checkbox changes without re-rendering the notebook.
  function updateNotebookHints() {
    document.querySelectorAll('[data-nb-hint]').forEach(function (span) {
      var id = span.getAttribute('data-nb-hint');
      var done = !!(state.tasks && state.tasks[id]);
      span.textContent = done ? '✓ workshop task done' : 'workshop task not ticked yet';
      span.className = done ? 'nb-lab-hint nb-hint-done' : 'nb-lab-hint';
    });
  }

  function nbSavedStamp(det) {
    var s = det.querySelector('.nb-saved');
    if (s) s.textContent = 'Saved ' + new Date().toLocaleTimeString();
  }

  function nbStatusBadge(status) {
    var b = el('span', 'nb-status nb-status-' + status, esc(notebookStatusLabel(status)));
    return b;
  }

  function renderEvidence(det, t, e) {
    var box = det.querySelector('.nb-evidence-preview');
    if (!box) return;
    box.innerHTML = '';
    if (!e.evidence) {
      box.appendChild(el('p', 'hint', 'No evidence attached yet. Attach a screenshot or a log (200 KB or smaller). The file is stored in this browser only — it is never uploaded anywhere.'));
      return;
    }
    var ev = e.evidence;
    box.appendChild(el('p', null, '<strong>Attached:</strong> ' + esc(ev.name) + ' (' + Math.round(ev.size / 1024) + ' KB)'));
    if (ev.type && ev.type.indexOf('image/') === 0) {
      var img = document.createElement('img');
      img.className = 'nb-evidence-img';
      img.src = ev.dataUrl;
      img.alt = 'Lab evidence: ' + ev.name;
      box.appendChild(img);
    } else {
      var a = el('a', null, 'Download ' + esc(ev.name));
      a.href = ev.dataUrl;
      a.setAttribute('download', ev.name);
      box.appendChild(a);
    }
    var rm = el('button', 'quiz-btn', 'Remove evidence');
    rm.type = 'button';
    rm.addEventListener('click', function () {
      e.evidence = null;
      save(state);
      renderEvidence(det, t, e);
      updateNotebookSummary();
      var badge = det.querySelector('.nb-lab-ev');
      if (badge) badge.parentNode.removeChild(badge);
      nbSavedStamp(det);
    });
    box.appendChild(el('p', null, ''));
    box.appendChild(rm);
  }

  function buildNotebookForm(t, e) {
    var form = el('div', 'nb-form');
    // Row 1: status, date, environment.
    var row = el('div', 'nb-row');
    var statusLab = el('label', 'nb-field', '<span class="nb-label">Status — set by you, never automatic</span>');
    var statusSel = document.createElement('select');
    statusSel.setAttribute('aria-label', 'Lab status for ' + t.label);
    NOTEBOOK_STATUSES.forEach(function (s) {
      var o = document.createElement('option');
      o.value = s.id;
      o.textContent = s.label;
      if (s.id === e.status) o.selected = true;
      statusSel.appendChild(o);
    });
    statusSel.addEventListener('change', function () {
      e.status = statusSel.value;
      save(state);
      var badge = document.getElementById('nb-badge-' + t.id);
      if (badge) { badge.textContent = notebookStatusLabel(e.status); badge.className = 'nb-status nb-status-' + e.status; }
      updateNotebookSummary();
      nbSavedStamp(form.closest('details'));
    });
    statusLab.appendChild(statusSel);
    row.appendChild(statusLab);
    var dateLab = el('label', 'nb-field', '<span class="nb-label">Date performed</span>');
    var dateIn = document.createElement('input');
    dateIn.type = 'date';
    dateIn.value = e.date || '';
    dateIn.setAttribute('aria-label', 'Date performed for ' + t.label);
    dateIn.addEventListener('change', function () { e.date = dateIn.value; save(state); nbSavedStamp(form.closest('details')); });
    dateLab.appendChild(dateIn);
    row.appendChild(dateLab);
    var envLab = el('label', 'nb-field', '<span class="nb-label">Environment used</span>');
    var envIn = document.createElement('input');
    envIn.type = 'text';
    envIn.value = e.env || '';
    envIn.placeholder = 'e.g. Oracle 19c lab, RDS db.t3.micro, simulator';
    envIn.setAttribute('aria-label', 'Environment used for ' + t.label);
    envIn.addEventListener('change', function () { e.env = envIn.value; save(state); nbSavedStamp(form.closest('details')); });
    envLab.appendChild(envIn);
    row.appendChild(envLab);
    form.appendChild(row);
    // Free-text fields.
    NOTEBOOK_FIELDS.forEach(function (f) {
      var lab = el('label', 'nb-field', '<span class="nb-label">' + esc(f.label) + '</span>');
      var ta = document.createElement('textarea');
      ta.rows = f.rows;
      ta.value = e[f.key] || '';
      if (f.mono) ta.className = 'nb-mono';
      ta.setAttribute('aria-label', f.label + ' for ' + t.label);
      ta.addEventListener('change', function () { e[f.key] = ta.value; save(state); nbSavedStamp(form.closest('details')); });
      lab.appendChild(ta);
      form.appendChild(lab);
    });
    // Structured completion checklist.
    var chkTitle = el('p', null, '<strong>Lab completion checklist</strong> — the same five steps for every lab.');
    form.appendChild(chkTitle);
    var chkList = el('ul', 'checklist nb-checklist');
    NOTEBOOK_CHECKLIST.forEach(function (c) {
      var li = document.createElement('li');
      var lab = document.createElement('label');
      var box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = !!(e.checklist && e.checklist[c.key]);
      box.addEventListener('change', function () {
        e.checklist[c.key] = box.checked;
        save(state);
        nbSavedStamp(form.closest('details'));
      });
      lab.appendChild(box);
      lab.appendChild(document.createTextNode(' ' + c.label));
      li.appendChild(lab);
      chkList.appendChild(li);
    });
    form.appendChild(chkList);
    // Capstone links.
    form.appendChild(el('p', null, '<strong>Linked capstone deliverables</strong> — which capstone work does this lab evidence feed?'));
    var capWrap = el('div', 'nb-capstone');
    var capSel = document.createElement('select');
    capSel.setAttribute('aria-label', 'Add a linked capstone deliverable for ' + t.label);
    var capChips = el('div', 'nb-chips');
    function renderCapChips() {
      capChips.innerHTML = '';
      capSel.innerHTML = '';
      var placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = 'Choose a capstone deliverable…';
      capSel.appendChild(placeholder);
      CAPSTONE_TASKS.forEach(function (ct) {
        if (e.capstone.indexOf(ct.id) !== -1) return;
        var o = document.createElement('option');
        o.value = ct.id;
        o.textContent = MODULE_TITLES[ct.module] + ': ' + ct.label;
        capSel.appendChild(o);
      });
      e.capstone.forEach(function (id) {
        var task = TASK_BY_ID[id];
        if (!task) return;
        var chip = el('span', 'nb-chip', esc(task.label));
        var x = el('button', 'nb-chip-x', '×');
        x.type = 'button';
        x.setAttribute('aria-label', 'Remove link to ' + task.label);
        x.addEventListener('click', function () {
          e.capstone = e.capstone.filter(function (c) { return c !== id; });
          save(state);
          renderCapChips();
          nbSavedStamp(form.closest('details'));
        });
        chip.appendChild(x);
        capChips.appendChild(chip);
      });
    }
    var capAdd = el('button', 'quiz-btn', 'Link deliverable');
    capAdd.type = 'button';
    capAdd.addEventListener('click', function () {
      if (!capSel.value) return;
      e.capstone.push(capSel.value);
      save(state);
      renderCapChips();
      nbSavedStamp(form.closest('details'));
    });
    renderCapChips();
    capWrap.appendChild(capSel);
    capWrap.appendChild(capAdd);
    capWrap.appendChild(capChips);
    form.appendChild(capWrap);
    // Evidence.
    form.appendChild(el('p', null, '<strong>Evidence</strong> — a screenshot or log from this lab run. Stored in this browser only, never uploaded.'));
    var evBox = el('div', 'nb-evidence');
    var fileIn = document.createElement('input');
    fileIn.type = 'file';
    fileIn.accept = 'image/*,.txt,.log';
    fileIn.setAttribute('aria-label', 'Attach evidence for ' + t.label);
    var evErr = el('p', 'nb-error', '');
    evErr.setAttribute('aria-live', 'polite');
    fileIn.addEventListener('change', function () {
      var f = fileIn.files && fileIn.files[0];
      if (!f) return;
      var okType = f.type.indexOf('image/') === 0 || f.type === 'text/plain' || /\.txt$/i.test(f.name) || /\.log$/i.test(f.name);
      if (!okType) {
        evErr.textContent = 'That file type is not kept as evidence — attach an image, a .txt or a .log file.';
        fileIn.value = '';
        return;
      }
      if (f.size > 200 * 1024) {
        evErr.textContent = 'That file is ' + Math.round(f.size / 1024) + ' KB — evidence must be 200 KB or smaller. Take a smaller screenshot, or paste the text into the output field instead.';
        fileIn.value = '';
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        e.evidence = { name: f.name, type: f.type || 'text/plain', size: f.size, dataUrl: String(reader.result) };
        save(state);
        renderEvidence(form.closest('details'), t, e);
        updateNotebookSummary();
        var det = form.closest('details');
        var head = det.querySelector('summary');
        if (head && !head.querySelector('.nb-lab-ev')) head.appendChild(el('span', 'nb-lab-ev', 'Evidence attached'));
        evErr.textContent = '';
        fileIn.value = '';
        nbSavedStamp(det);
      };
      reader.onerror = function () { evErr.textContent = 'That file could not be read. Try a different file.'; fileIn.value = ''; };
      reader.readAsDataURL(f);
    });
    evBox.appendChild(fileIn);
    evBox.appendChild(evErr);
    var preview = el('div', 'nb-evidence-preview');
    evBox.appendChild(preview);
    form.appendChild(evBox);
    form.appendChild(el('p', 'nb-saved hint', 'Changes save when you leave a field.'));
    // Render the evidence preview now that the form is built.
    renderEvidence(form, t, e);
    return form;
  }

  function applyNotebookFilter() {
    var statusF = document.getElementById('notebook-filter-status');
    var textF = document.getElementById('notebook-filter-text');
    var list = document.getElementById('notebook-list');
    if (!list) return;
    var wantStatus = statusF ? statusF.value : 'all';
    var wantText = textF ? textF.value.trim().toLowerCase() : '';
    var currentH3 = null;
    var h3Visible = false;
    Array.prototype.slice.call(list.children).forEach(function (node) {
      if (node.tagName === 'H3') {
        if (currentH3) currentH3.style.display = h3Visible ? '' : 'none';
        currentH3 = node;
        h3Visible = false;
        return;
      }
      if (node.tagName !== 'DETAILS') return;
      var id = node.id.replace(/^nb-/, '');
      var e = state.notebook && state.notebook[id];
      var label = (TASK_BY_ID[id] && TASK_BY_ID[id].label || '').toLowerCase();
      var ok = (wantStatus === 'all' || (e && e.status === wantStatus)) &&
               (!wantText || label.indexOf(wantText) !== -1);
      node.style.display = ok ? '' : 'none';
      if (ok) h3Visible = true;
    });
    if (currentH3) currentH3.style.display = h3Visible ? '' : 'none';
  }

  function renderNotebook() {
    var list = document.getElementById('notebook-list');
    if (!list) return;
    list.innerHTML = '';
    MODULES.forEach(function (mod) {
      list.appendChild(el('h3', null, esc(MODULE_TITLES[mod.id])));
      TASK_REGISTRY.forEach(function (t) {
        if (t.module !== mod.id) return;
        var e = getNotebook(t.id);
        var det = el('details', 'nb-lab');
        det.id = 'nb-' + t.id;
        var sum = el('summary', 'nb-lab-head');
        var badge = nbStatusBadge(e.status);
        badge.id = 'nb-badge-' + t.id;
        sum.appendChild(badge);
        sum.appendChild(el('span', 'nb-lab-name', esc(t.label)));
        var hint = el('span', 'nb-lab-hint', '');
        hint.setAttribute('data-nb-hint', t.id);
        sum.appendChild(hint);
        if (e.evidence) sum.appendChild(el('span', 'nb-lab-ev', 'Evidence attached'));
        det.appendChild(sum);
        det.appendChild(buildNotebookForm(t, e));
        list.appendChild(det);
      });
    });
    updateNotebookHints();
    updateNotebookSummary();
  }

  /* === WORKSTREAM C: Cloud DBA Skills Matrix === */
  function getSkill(id) {
    if (!state.skills || typeof state.skills !== 'object') state.skills = {};
    if (!state.skills[id]) state.skills[id] = { status: 'not-started', links: [] };
    return state.skills[id];
  }

  function skillLinkLabel(ref) {
    var parts = ref.split(':');
    if (parts.length !== 2) return ref;
    if (parts[0] === 'task') {
      var t = TASK_BY_ID[parts[1]];
      return t ? 'Lab: ' + t.label : 'Unknown lab';
    }
    if (parts[0] === 'notebook') {
      var t2 = TASK_BY_ID[parts[1]];
      return t2 ? 'Notebook: ' + t2.label : 'Unknown notebook entry';
    }
    if (parts[0] === 'sim') {
      var found = null;
      SIMULATOR.forEach(function (sc) { if (sc.id === parts[1]) found = sc; });
      if (found) return 'Simulator: ' + found.title;
      // Workstream E (2026-11-29): a sim: ref can also be a Mission Center
      // scenario (Workstream D's MISSIONS array) — resolve those too.
      var mFound = null;
      if (typeof MISSIONS !== 'undefined') MISSIONS.forEach(function (m) { if (m.id === parts[1]) mFound = m; });
      return mFound ? 'Mission: ' + mFound.title : 'Unknown scenario';
    }
    return ref;
  }

  function skillStatusLabel(id) {
    var found = null;
    SKILL_STATUSES.forEach(function (s) { if (s.id === id) found = s.label; });
    return found || id;
  }

  function updateSkillsSummary() {
    var s = document.getElementById('skills-summary');
    var bar = document.getElementById('skills-bar');
    if (!s) return;
    var counts = {};
    SKILL_STATUSES.forEach(function (st) { counts[st.id] = 0; });
    SKILLS.forEach(function (sk) {
      var entry = state.skills && state.skills[sk.id];
      counts[entry && SKILL_STATUS_IDS[entry.status] ? entry.status : 'not-started']++;
    });
    s.textContent = SKILL_STATUSES.map(function (st) { return counts[st.id] + ' ' + st.label; }).join(' · ') + ' — ' + SKILLS.length + ' skills. A skill is Demonstrated only when you set it; finishing a lesson never changes this.';
    if (bar) {
      bar.innerHTML = '';
      SKILL_STATUSES.forEach(function (st) {
        var seg = el('span', 'skills-bar-seg skills-bar-' + st.id, '');
        seg.style.width = (counts[st.id] / SKILLS.length * 100) + '%';
        seg.title = st.label + ': ' + counts[st.id];
        seg.setAttribute('aria-label', st.label + ': ' + counts[st.id] + ' of ' + SKILLS.length);
        bar.appendChild(seg);
      });
    }
  }

  function renderSkillsMatrix() {
    var list = document.getElementById('skills-list');
    if (!list) return;
    list.innerHTML = '';
    SKILLS.forEach(function (sk) {
      var entry = getSkill(sk.id);
      var card = el('article', 'skill-card');
      card.appendChild(el('h3', null, esc(sk.name)));
      card.appendChild(el('p', 'skill-blurb', esc(sk.blurb)));
      // Status select.
      var statusLab = el('label', 'skill-status-lab', '<span class="nb-label">Your status — set by you</span>');
      var statusSel = document.createElement('select');
      statusSel.setAttribute('aria-label', 'Status for ' + sk.name);
      SKILL_STATUSES.forEach(function (st) {
        var o = document.createElement('option');
        o.value = st.id;
        o.textContent = st.label;
        if (st.id === entry.status) o.selected = true;
        statusSel.appendChild(o);
      });
      statusSel.addEventListener('change', function () {
        entry.status = statusSel.value;
        save(state);
        updateSkillsSummary();
      });
      statusLab.appendChild(statusSel);
      card.appendChild(statusLab);
      // Suggested links.
      var sugg = el('p', 'skill-suggested', '<strong>Workshop work that practises this:</strong> ');
      sk.suggested.forEach(function (taskId) {
        var t = TASK_BY_ID[taskId];
        if (!t) return;
        var b = el('button', 'skill-suggest-btn', '+ ' + esc(t.label));
        b.type = 'button';
        b.addEventListener('click', function () {
          var ref = 'task:' + taskId;
          if (entry.links.indexOf(ref) === -1) {
            entry.links.push(ref);
            save(state);
            renderSkillLinks(card, sk, entry);
          }
        });
        sugg.appendChild(b);
      });
      card.appendChild(sugg);
      // Linked items: chips + add select.
      var linksWrap = el('div', 'skill-links');
      linksWrap.appendChild(el('p', null, '<strong>Linked lessons, labs and evidence</strong>'));
      var chips = el('div', 'nb-chips');
      var addSel = document.createElement('select');
      addSel.setAttribute('aria-label', 'Add a linked item for ' + sk.name);
      var addBtn = el('button', 'quiz-btn', 'Link item');
      addBtn.type = 'button';
      addBtn.addEventListener('click', function () {
        if (!addSel.value) return;
        entry.links.push(addSel.value);
        save(state);
        renderSkillLinks(card, sk, entry);
      });
      linksWrap.appendChild(addSel);
      linksWrap.appendChild(addBtn);
      linksWrap.appendChild(chips);
      card.appendChild(linksWrap);
      card._skillChips = chips;
      card._skillAddSel = addSel;
      renderSkillLinks(card, sk, entry);
      list.appendChild(card);
    });
    updateSkillsSummary();
  }

  function renderSkillLinks(card, sk, entry) {
    var chips = card._skillChips;
    var addSel = card._skillAddSel;
    if (!chips || !addSel) return;
    chips.innerHTML = '';
    entry.links.forEach(function (ref) {
      var chip = el('span', 'nb-chip', esc(skillLinkLabel(ref)));
      var x = el('button', 'nb-chip-x', '×');
      x.type = 'button';
      x.setAttribute('aria-label', 'Remove link ' + skillLinkLabel(ref));
      x.addEventListener('click', function () {
        entry.links = entry.links.filter(function (r) { return r !== ref; });
        save(state);
        renderSkillLinks(card, sk, entry);
      });
      chip.appendChild(x);
      chips.appendChild(chip);
    });
    addSel.innerHTML = '';
    var placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Choose a lesson, lab or scenario…';
    addSel.appendChild(placeholder);
    function addGroup(label, refs) {
      var g = document.createElement('optgroup');
      g.label = label;
      refs.forEach(function (ref) {
        if (entry.links.indexOf(ref) !== -1) return;
        var o = document.createElement('option');
        o.value = ref;
        o.textContent = skillLinkLabel(ref);
        g.appendChild(o);
      });
      if (g.children.length) addSel.appendChild(g);
    }
    addGroup('Workshop labs', TASK_REGISTRY.map(function (t) { return 'task:' + t.id; }));
    addGroup('Notebook entries', TASK_REGISTRY.map(function (t) { return 'notebook:' + t.id; }));
    addGroup('Incident simulator', SIMULATOR.map(function (sc) { return 'sim:' + sc.id; }));
    // Workstream E (2026-11-29): Mission Center scenarios are linkable too.
    if (typeof MISSIONS !== 'undefined') addGroup('Mission Center', MISSIONS.map(function (m) { return 'sim:' + m.id; }));
  }

  /* === WORKSTREAM C: Revision hub ===
     Weak-topic identification, review-incorrect mode and flashcards.
     Everything here is DERIVED from existing answers (state.knowledge and
     state.quizzes) — no new answer data is stored except flashcard
     seen/known marks in state.revision.flash. Explanations shown here are
     the existing per-question `why` / `whyWrong` texts, audited complete
     2026-11-29 (49 KC MCQs + 20 assessment questions, 3 empty slots
     filled: kc-m4-automation Q3, module-1 Q2, module-2 Q2). */

  function computeWeakTopics() {
    var topics = [];
    KNOWLEDGE_CHECKS.forEach(function (c) {
      var saved = (state.knowledge && state.knowledge[c.id]) || {};
      var wrong = [], correctList = [], total = 0;
      c.questions.forEach(function (q, qi) {
        if (q.type !== 'mcq') return;
        total++;
        var s = saved[String(qi)];
        if (s === undefined || s === null) return;
        if (s !== q.correct) wrong.push({ qi: qi, q: q, chosen: s });
        else correctList.push({ qi: qi, q: q, chosen: s });
      });
      if (wrong.length) topics.push({ kind: 'kc', id: c.id, title: c.lessonLabel, lesson: c.lesson, wrong: wrong, correctList: correctList, total: total });
      else if (correctList.length) topics.push({ kind: 'kc', id: c.id, title: c.lessonLabel, lesson: c.lesson, wrong: [], correctList: correctList, total: total, clean: true });
    });
    ASSESSMENTS.forEach(function (a) {
      var r = state.quizzes && state.quizzes[a.module];
      if (!validQuizResult(r)) return;
      var wrong = [], correctList = [];
      a.questions.forEach(function (q, qi) {
        var chosen = r.answers[String(qi)];
        if (chosen === undefined || chosen === null) return;
        if (chosen !== q.correct) wrong.push({ qi: qi, q: q, chosen: chosen });
        else correctList.push({ qi: qi, q: q, chosen: chosen });
      });
      if (wrong.length) topics.push({ kind: 'assessment', id: a.module, title: a.title, lesson: a.lesson, wrong: wrong, correctList: correctList, total: a.questions.length });
      else if (correctList.length) topics.push({ kind: 'assessment', id: a.module, title: a.title, lesson: a.lesson, wrong: [], correctList: correctList, total: a.questions.length, clean: true });
    });
    return topics;
  }

  // Review-incorrect: forget one saved knowledge-check answer so the
  // learner can retry it. This only touches that one answer; it does not
  // reset anything else. The question is restored in place (radio
  // unchecked, feedback hidden) without re-rendering the whole check.
  function clearKcAnswer(checkId, qi) {
    if (state.knowledge && state.knowledge[checkId]) {
      delete state.knowledge[checkId][String(qi)];
      if (Object.keys(state.knowledge[checkId]).length === 0) delete state.knowledge[checkId];
    }
    save(state);
    var box = document.querySelector('[data-kc="' + checkId + '"]');
    if (box) {
      var fs = box.querySelector('fieldset[data-q="' + qi + '"]');
      if (fs) {
        fs.querySelectorAll('input[type="radio"]').forEach(function (r) { r.checked = false; });
        var fb = fs.querySelector('.quiz-feedback');
        if (fb) { fb.hidden = true; fb.innerHTML = ''; }
      }
      var check = null;
      KNOWLEDGE_CHECKS.forEach(function (c) { if (c.id === checkId) check = c; });
      if (check) updateKcProgress(box, check);
    }
    updateAssessmentDashboard();
    renderRevision();
  }

  function weakTopicCard(topic, showCorrect) {
    var card = el('article', 'rev-topic');
    var head = topic.wrong.length
      ? '<strong>' + topic.wrong.length + ' of ' + topic.total + ' wrong</strong> — ' + esc(topic.title)
      : '<strong>All correct</strong> (' + topic.total + ' answered) — ' + esc(topic.title);
    card.appendChild(el('h3', null, head));
    card.appendChild(el('p', null, 'Recommendation: re-read <a href="' + topic.lesson + '">' + esc(topic.title) + '</a> and re-run the linked lab, then retry the questions below.'));
    var list = el('div', 'rev-questions');
    var shown = topic.wrong.slice();
    if (showCorrect) shown = shown.concat(topic.correctList);
    shown.forEach(function (item) {
      var isWrong = item.q.correct !== item.chosen;
      var div = el('div', 'rev-q' + (isWrong ? ' rev-q-wrong' : ' rev-q-right'));
      div.appendChild(el('p', null, '<strong>' + (isWrong ? 'Incorrect' : 'Correct') + ':</strong> ' + esc(item.q.q)));
      div.appendChild(el('p', null, '<strong>Your answer:</strong> ' + esc(item.q.options[item.chosen])));
      if (isWrong) div.appendChild(el('p', null, '<strong>Correct answer:</strong> ' + esc(item.q.options[item.q.correct])));
      div.innerHTML += kcFeedbackHTML({ lesson: topic.lesson, lessonLabel: topic.title }, item.q, item.chosen);
      if (isWrong && topic.kind === 'kc') {
        var retry = el('button', 'quiz-btn', 'Clear this answer & retry');
        retry.type = 'button';
        retry.addEventListener('click', function () { clearKcAnswer(topic.id, item.qi); });
        div.appendChild(retry);
      }
      if (isWrong && topic.kind === 'assessment') {
        div.appendChild(el('p', null, '<a href="' + topic.lesson + '">Retake the ' + esc(topic.title) + '</a> — the assessment box is in that module section.'));
      }
      list.appendChild(div);
    });
    card.appendChild(list);
    return card;
  }

  // ---- Flashcards (brief §10) ----
  // Built ONLY from existing content: the 32-entry command reference and
  // the 27-term glossary. No new entries invented. Order is a seeded
  // shuffle: the same order all day (seed = today's date), reshuffled on
  // demand with the Shuffle button.
  var flashDeck = null;
  var flashFilter = 'all';
  var flashIndex = 0;
  var flashFlipped = false;

  function buildFlashDeck() {
    if (flashDeck) return flashDeck;
    var deck = [];
    COMMANDS.forEach(function (c, i) {
      deck.push({
        id: 'cmd:' + i, kind: 'Command', front: c.name, frontSub: c.env + ' · ' + c.module,
        backHtml: '<p><strong>Syntax</strong></p><pre class="flash-code">' + esc(c.syntax) + '</pre>' +
          '<p>' + esc(c.purpose) + '</p>' +
          '<p><strong>Expected:</strong> ' + esc(c.expected) + '</p>' +
          '<p><strong>Common error:</strong> ' + esc(c.errors) + '</p>'
      });
    });
    document.querySelectorAll('.glossary-list dt').forEach(function (dt, i) {
      var dd = dt.nextElementSibling;
      deck.push({
        id: 'glo:' + i, kind: 'Concept', front: dt.textContent.trim(), frontSub: 'Glossary',
        backHtml: dd ? dd.innerHTML : ''
      });
    });
    flashDeck = seededShuffle(deck, flashDaySeed());
    return flashDeck;
  }

  function flashDaySeed() {
    var d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  function seededShuffle(arr, seed) {
    var a = arr.slice();
    var s = seed >>> 0;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function flashFilteredDeck() {
    var deck = buildFlashDeck();
    if (flashFilter === 'commands') return deck.filter(function (c) { return c.kind === 'Command'; });
    if (flashFilter === 'glossary') return deck.filter(function (c) { return c.kind === 'Concept'; });
    if (flashFilter === 'needs-review') return deck.filter(function (c) { return !(state.revision && state.revision.flash && state.revision.flash.known && state.revision.flash.known[c.id]); });
    return deck;
  }

  function flashEnsure() {
    if (!state.revision) state.revision = { flash: { seen: {}, known: {} } };
    if (!state.revision.flash) state.revision.flash = { seen: {}, known: {} };
    if (!state.revision.flash.seen) state.revision.flash.seen = {};
    if (!state.revision.flash.known) state.revision.flash.known = {};
  }

  // Viewing a card marks it seen. It never un-marks "known": that only
  // happens when the learner presses "Still learning".
  function flashMarkSeen(id) {
    flashEnsure();
    if (!state.revision.flash.seen[id]) {
      state.revision.flash.seen[id] = true;
      save(state);
    }
  }

  function flashMark(id, known) {
    flashEnsure();
    state.revision.flash.seen[id] = true;
    if (known) state.revision.flash.known[id] = true;
    else delete state.revision.flash.known[id];
    save(state);
  }

  function updateFlashCard() {
    var deck = flashFilteredDeck();
    var cardEl = document.getElementById('flash-card');
    var prog = document.getElementById('flash-progress');
    if (!cardEl) return;
    if (!deck.length) {
      cardEl.innerHTML = '<p class="flash-front">No cards match this filter. Try “All cards”.</p>';
      if (prog) prog.textContent = '';
      return;
    }
    if (flashIndex >= deck.length) flashIndex = 0;
    var card = deck[flashIndex];
    flashMarkSeen(card.id);
    var seen = 0, known = 0;
    buildFlashDeck().forEach(function (c) {
      if (state.revision.flash.seen[c.id]) seen++;
      if (state.revision.flash.known[c.id]) known++;
    });
    cardEl.classList.toggle('flash-flipped', flashFlipped);
    cardEl.innerHTML =
      '<p class="flash-kind">' + esc(card.kind) + ' · card ' + (flashIndex + 1) + ' of ' + deck.length + '</p>' +
      '<p class="flash-front">' + esc(card.front) + '</p>' +
      '<p class="flash-sub">' + esc(card.frontSub) + '</p>' +
      '<div class="flash-back">' + card.backHtml + '</div>' +
      '<p class="hint">' + (flashFlipped ? 'Answer shown — flip back to the question.' : 'Tap the card or Flip to reveal the answer.') + '</p>';
    if (prog) prog.textContent = 'Seen ' + seen + ' of ' + buildFlashDeck().length + ' cards · ' + known + ' marked known.';
  }

  function renderRevision() {
    var weakBox = document.getElementById('revision-weak');
    if (weakBox) {
      weakBox.innerHTML = '';
      var showCorrect = false;
      var toggle = document.getElementById('revision-show-correct');
      if (toggle) showCorrect = toggle.checked;
      var topics = computeWeakTopics();
      var weak = topics.filter(function (t) { return t.wrong.length > 0; });
      if (!weak.length) {
        weakBox.appendChild(el('p', null, 'No incorrect answers yet. Answer a knowledge check or submit a module assessment and this hub will show the topics to revise, with the explanations and a retry for each question.'));
      } else {
        var worst = weak.slice().sort(function (a, b) { return b.wrong.length - a.wrong.length; })[0];
        weakBox.appendChild(el('p', null, '<strong>Start here:</strong> ' + esc(worst.title) + ' — ' + worst.wrong.length + ' incorrect. ' + weak.length + ' topic' + (weak.length === 1 ? '' : 's') + ' need' + (weak.length === 1 ? 's' : '') + ' revision.'));
        weak.forEach(function (t) { weakBox.appendChild(weakTopicCard(t, showCorrect)); });
        if (showCorrect) {
          topics.filter(function (t) { return t.clean; }).forEach(function (t) { weakBox.appendChild(weakTopicCard(t, true)); });
        }
      }
    }
    updateFlashCard();
  }

  // ---- Workstream C export / print ----
  function exportLearningJSON() {
    var data = {
      exported: new Date().toISOString(),
      app: 'learn.ssmedia.ca lab notebook + skills matrix',
      notebook: state.notebook || {},
      skills: state.skills || {},
      revision: state.revision || { flash: { seen: {}, known: {} } }
    };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'lab-notebook-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function printNotebook() {
    if (typeof window.print !== 'function') return;
    // Closed <details> do not print their contents, so open every entry
    // first; the print stylesheet hides everything but the notebook.
    document.querySelectorAll('#notebook-list details').forEach(function (d) { d.open = true; });
    window.print();
  }

  function initWorkstreamC() {
    renderNotebook();
    renderSkillsMatrix();
    renderRevision();
    var statusF = document.getElementById('notebook-filter-status');
    var textF = document.getElementById('notebook-filter-text');
    if (statusF) statusF.addEventListener('change', applyNotebookFilter);
    if (textF) textF.addEventListener('input', applyNotebookFilter);
    var expBtn = document.getElementById('notebook-export');
    if (expBtn) expBtn.addEventListener('click', exportLearningJSON);
    var printBtn = document.getElementById('notebook-print');
    if (printBtn) printBtn.addEventListener('click', printNotebook);
    var refreshBtn = document.getElementById('revision-refresh');
    if (refreshBtn) refreshBtn.addEventListener('click', function () { renderRevision(); });
    var showCorrect = document.getElementById('revision-show-correct');
    if (showCorrect) showCorrect.addEventListener('change', function () { renderRevision(); });
    // Flashcards controls.
    var flipBtn = document.getElementById('flash-flip');
    if (flipBtn) flipBtn.addEventListener('click', function () { flashFlipped = !flashFlipped; updateFlashCard(); });
    var cardEl = document.getElementById('flash-card');
    if (cardEl) {
      cardEl.addEventListener('click', function () { flashFlipped = !flashFlipped; updateFlashCard(); });
      cardEl.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); flashFlipped = !flashFlipped; updateFlashCard(); }
      });
    }
    var prevBtn = document.getElementById('flash-prev');
    if (prevBtn) prevBtn.addEventListener('click', function () {
      var deck = flashFilteredDeck();
      if (!deck.length) return;
      flashIndex = (flashIndex - 1 + deck.length) % deck.length;
      flashFlipped = false;
      updateFlashCard();
    });
    var nextBtn = document.getElementById('flash-next');
    if (nextBtn) nextBtn.addEventListener('click', function () {
      var deck = flashFilteredDeck();
      if (!deck.length) return;
      flashIndex = (flashIndex + 1) % deck.length;
      flashFlipped = false;
      updateFlashCard();
    });
    var knownBtn = document.getElementById('flash-known');
    if (knownBtn) knownBtn.addEventListener('click', function () {
      var deck = flashFilteredDeck();
      if (!deck.length) return;
      flashMark(deck[flashIndex].id, true);
      flashIndex = (flashIndex + 1) % deck.length;
      flashFlipped = false;
      updateFlashCard();
    });
    var unknownBtn = document.getElementById('flash-unknown');
    if (unknownBtn) unknownBtn.addEventListener('click', function () {
      var deck = flashFilteredDeck();
      if (!deck.length) return;
      flashMark(deck[flashIndex].id, false);
      updateFlashCard();
    });
    var shuffleBtn = document.getElementById('flash-shuffle');
    if (shuffleBtn) shuffleBtn.addEventListener('click', function () {
      flashDeck = seededShuffle(buildFlashDeck(), (Date.now() % 100000) + 1);
      flashIndex = 0;
      flashFlipped = false;
      updateFlashCard();
    });
    var filterSel = document.getElementById('flash-filter');
    if (filterSel) filterSel.addEventListener('change', function () {
      flashFilter = filterSel.value;
      flashIndex = 0;
      flashFlipped = false;
      updateFlashCard();
    });
    // Keep notebook task hints fresh when a workshop checkbox changes.
    document.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t && t.matches && t.matches('input[type="checkbox"][data-task]')) updateNotebookHints();
    });
    // Refresh the revision hub when the learner navigates to it, so it
    // reflects answers given since the page loaded.
    window.addEventListener('hashchange', function () {
      if (window.location.hash === '#revision') renderRevision();
    });
  }
  // ==========================================================================
  // === WORKSTREAM D — SQL / RMAN PLAYGROUND (2026-11-29) ===
  // Simulated only: there is no database behind this page. pgExecute() is
  // the single execution adapter — it matches the learner's text against
  // the preloaded exercises and returns the lesson's own expected output,
  // labelled as simulated. A real Oracle connection would replace that
  // one function's body; nothing else here talks to a database.
  // Every command and expected output below comes from the lessons or the
  // command reference already on this page. No credentials exist or are
  // used. State lives in state.playground (new top-level key only):
  // { exId: { solved, attempts, code } }.
  // ==========================================================================

  var PG_EXAMPLES = [
    { id: 'ex-fra', lang: 'SQL', title: 'FRA usage — v$recovery_file_dest',
      code: "SELECT name, space_limit, space_used, space_reclaimable, number_of_files\nFROM v$recovery_file_dest;",
      note: 'Module 1, FRA management. The daily FRA check: space used against space limit.' },
    { id: 'ex-list-backup', lang: 'RMAN', title: 'List backups — LIST BACKUP SUMMARY',
      code: 'LIST BACKUP SUMMARY;',
      note: 'Module 1, full-backup lab. Shows each backup with its completion time.' },
    { id: 'ex-report-obsolete', lang: 'RMAN', title: 'List obsolete backups — REPORT OBSOLETE',
      code: 'REPORT OBSOLETE;',
      note: 'Module 1, FRA management. Retention decides which backups RMAN keeps; the rest are obsolete.' },
    { id: 'ex-dg-lag', lang: 'SQL', title: 'Data Guard lag — v$dataguard_stats',
      code: 'SELECT * FROM v$dataguard_stats;',
      note: 'Module 2, lag-diagnosis lab. Transport lag is redo not yet shipped; apply lag is redo shipped but not yet applied.' },
    { id: 'ex-blocking', lang: 'SQL', title: 'Blocking sessions — v$session',
      code: "SELECT sid, serial#, blocking_session, event, seconds_in_wait\nFROM v$session WHERE blocking_session IS NOT NULL;",
      note: 'Module 4, wait events. A session with a non-null blocking_session is waiting; follow the chain to the head blocker.' },
    { id: 'ex-tablespace', lang: 'SQL', title: 'Tablespace free space — dba_data_files vs dba_free_space',
      code: "SELECT tablespace_name, SUM(bytes) total_bytes, SUM(bytes) - SUM(free) used_bytes\nFROM (SELECT tablespace_name, bytes, 0 free FROM dba_data_files\n      UNION ALL SELECT tablespace_name, 0, bytes FROM dba_free_space)\nGROUP BY tablespace_name;",
      note: 'Module 4, tablespace growth. Growth is a trend, not a single number — compare over time.' },
    { id: 'ex-backup', lang: 'RMAN', title: 'Full backup — BACKUP DATABASE PLUS ARCHIVELOG',
      code: 'BACKUP DATABASE PLUS ARCHIVELOG;',
      note: 'Module 1, full-backup lab. Full backup plus archivelogs, with control-file autobackup on.' },
    { id: 'ex-plan', lang: 'SQL', title: 'Execution plan — DBMS_XPLAN.DISPLAY_CURSOR',
      code: "SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY_CURSOR('sql_id', 0, 'ALLSTATS LAST'));",
      note: 'Module 4, execution-plan analysis. Use your own SQL ID — compare estimated rows (E-Rows) with actual rows (A-Rows) per step.' }
  ];

  var PG_EXERCISES = [
    { id: 'pg-fra', lang: 'SQL', title: 'Check the fast recovery area',
      task: 'The alert log reports archiving errors and the backup failed. Write the query that shows FRA space used against space limit.',
      solution: "SELECT name, space_limit, space_used, space_reclaimable, number_of_files\nFROM v$recovery_file_dest;",
      accept: ['V$RECOVERY_FILE_DEST', 'SELECT'],
      expected: 'The FRA query returns one row per recovery area: NAME, SPACE_LIMIT, SPACE_USED, SPACE_RECLAIMABLE, NUMBER_OF_FILES — space used against space limit. Compare SPACE_USED with SPACE_LIMIT: at 95% full the FRA is the prime suspect for the archiving errors. (Your numbers will differ on a real database.)',
      hint: 'The view is V$RECOVERY_FILE_DEST — the lesson corrected it from the obsolete name. Select the space columns from it.',
      errors: [
        { match: 'DEST_INFO', text: 'The view name you typed does not exist in Oracle 19c — the lesson corrected it: use V$RECOVERY_FILE_DEST.' }
      ] },
    { id: 'pg-list-backup', lang: 'RMAN', title: 'Prove the last backup is good',
      task: 'After a backup, which command lists the backups with their completion times? Type it.',
      solution: 'LIST BACKUP SUMMARY;',
      accept: ['LIST BACKUP SUMMARY'],
      expected: 'The list shows each backup with its completion time — the backup with today’s completion time is the one to check — and REPORT NEED BACKUP reports nothing outstanding. A backup that has never been validated is not a known-good backup: run VALIDATE DATABASE as well. (Your times and backup IDs will differ on a real database.)',
      hint: 'Two words after LIST: the summary form is the one the full-backup lab verifies with.',
      errors: [
        { match: 'LIST BACKUP;', text: 'Close — LIST BACKUP lists backup sets in detail. The lab verifies with LIST BACKUP SUMMARY.' }
      ] },
    { id: 'pg-obsolete', lang: 'RMAN', title: 'Reclaim FRA space safely',
      task: 'The FRA is 95% full and backups outside the retention policy are listed as obsolete. Which command lists the obsolete backups?',
      solution: 'REPORT OBSOLETE;',
      accept: ['REPORT OBSOLETE'],
      expected: 'REPORT OBSOLETE lists the backups outside the retention policy — the ones that can be removed. Reclaim the space with DELETE OBSOLETE in RMAN. Never delete backup files by hand from the operating system: hand-deleted files leave the RMAN repository believing the backups still exist, so restores then fail.',
      hint: 'REPORT, then the word for backups outside the retention policy.',
      errors: [
        { match: 'DELETE OBSOLETE', text: 'DELETE OBSOLETE removes them — but first list them with REPORT OBSOLETE so you know what you are removing.' },
        { match: 'REPORT NEED BACKUP', text: 'REPORT NEED BACKUP lists the backups the retention policy still requires. REPORT OBSOLETE lists the ones outside the policy.' }
      ] },
    { id: 'pg-dg-lag', lang: 'SQL', title: 'Read the Data Guard lag',
      task: 'The standby is behind the primary. Write the query that reports transport lag and apply lag.',
      solution: 'SELECT * FROM v$dataguard_stats;',
      accept: ['V$DATAGUARD_STATS'],
      expected: 'Transport lag is redo not yet shipped; apply lag is redo shipped but not yet applied. In the module’s example the numbers are transport lag +00 00:00:00 and apply lag +00 02:00:00 — the shipping is fine and the applying is two hours behind. Read both numbers before deciding which side to fix. (Your lag values will differ on a real standby.)',
      hint: 'The view is named for Data Guard statistics — select everything from it.',
      errors: [
        { match: 'V$ARCHIVE_DEST_STATUS', text: 'That view gives the per-destination status and error — the second step, after v$dataguard_stats tells you which lag is growing.' }
      ] },
    { id: 'pg-blocking', lang: 'SQL', title: 'Find the blocking session',
      task: 'Five sessions are waiting and all point at one session. Write the query that finds the blocked sessions and the chain to the head blocker.',
      solution: "SELECT sid, serial#, blocking_session, event, seconds_in_wait\nFROM v$session WHERE blocking_session IS NOT NULL;",
      accept: ['V$SESSION', 'BLOCKING_SESSION'],
      expected: 'One row per blocked session, with its blocker. Follow the chain to the head blocker, check what it is doing and how long it has held the lock, and fix the blocker — never the waiters. Prove it with the same query afterwards: no sessions with a non-null blocking_session, and the waiters running again. (Session IDs and wait times will differ on a real database.)',
      hint: 'A session with a non-null blocking_session is waiting. Select the session columns from v$session and filter on that column.',
      errors: [
        { match: 'V$SYSTEM_EVENT', text: 'v$system_event shows the top waits for the whole database — useful for classification, but the blocking chain lives in v$session.' }
      ] },
    { id: 'pg-tablespace', lang: 'SQL', title: 'Check tablespace free space',
      task: 'A tablespace reads 90% full. Write the query that compares total bytes with used bytes per tablespace.',
      solution: "SELECT tablespace_name, SUM(bytes) total_bytes, SUM(bytes) - SUM(free) used_bytes\nFROM (SELECT tablespace_name, bytes, 0 free FROM dba_data_files\n      UNION ALL SELECT tablespace_name, 0, bytes FROM dba_free_space)\nGROUP BY tablespace_name;",
      accept: ['DBA_DATA_FILES', 'DBA_FREE_SPACE'],
      expected: 'Per-tablespace total vs used bytes. One reading is not a trend: compare it over time, watch autoextend, and alert before a tablespace fills — a full tablespace stops writes. With the example trend of 5% a week, a tablespace at 90% fills in about two weeks. (Your tablespace names and sizes will differ on a real database.)',
      hint: 'Compare the two dictionary views: dba_data_files for total bytes, dba_free_space for free bytes.',
      errors: [
        { match: 'DBA_TABLESPACES', text: 'dba_tablespaces lists the tablespaces and their settings — the free-space comparison needs dba_data_files against dba_free_space.' }
      ] }
  ];

  var PG_BY_ID = {};
  PG_EXERCISES.forEach(function (e) { PG_BY_ID[e.id] = e; });
  var PG_EXAMPLE_BY_ID = {};
  PG_EXAMPLES.forEach(function (e) { PG_EXAMPLE_BY_ID[e.id] = e; });

  // Language detection: RMAN if the text starts (after an optional RMAN>
  // prompt) with an RMAN command word; otherwise SQL.
  function pgDetectLanguage(code) {
    var t = code.replace(/^\s*(RMAN>|SQL>)\s*/i, '').trim().toUpperCase();
    return /^(BACKUP|RESTORE|RECOVER|CONFIGURE|SHOW\s+ALL|LIST\s+BACKUP|REPORT|VALIDATE|CROSSCHECK|DELETE\s+OBSOLETE|ALLOCATE|RUN\s*\{)/.test(t) ? 'RMAN' : 'SQL';
  }

  // Normalise learner input for matching: strip prompts, collapse
  // whitespace, drop the trailing semicolon, uppercase.
  function pgNormalize(code) {
    return code.replace(/^\s*(RMAN>|SQL>)\s*/gim, ' ')
      .replace(/\s+/g, ' ').replace(/;\s*$/, '').trim().toUpperCase();
  }

  // Highlight a code string with the same tokenizer the lesson code
  // blocks use (HIGHLIGHT_KEYWORDS). Returns HTML; the editor keeps the
  // plain text, so highlighting can never change what is copied or run.
  function pgHighlight(code) {
    var kw = '\\b(?:' + HIGHLIGHT_KEYWORDS.join('|') + ')\\b';
    var tokenRe = new RegExp("('(?:[^']|'')*'|--[^\\n]*|" + kw + ')', 'g');
    return escapeHtml(code).split('\n').map(function (line) {
      var prompt = '';
      var m = line.match(/^(RMAN&gt;|SQL&gt;)(.*)$/);
      if (m) { prompt = '<span class="tok-prompt">' + m[1] + '</span>'; line = m[2]; }
      line = line.replace(tokenRe, function (tok) {
        if (tok.charAt(0) === "'") return '<span class="tok-str">' + tok + '</span>';
        if (tok.slice(0, 2) === '--') return '<span class="tok-com">' + tok + '</span>';
        return '<span class="tok-kw">' + tok + '</span>';
      });
      return prompt + line;
    }).join('\n');
  }

  // === SQL PLAYGROUND: execution adapter (2026-11-29) ===
  // THE ONLY PLACE EXECUTION HAPPENS. Today this is a simulator: it
  // matches the learner's text against one preloaded exercise and returns
  // that exercise's expected output from the lesson, labelled simulated.
  // A real Oracle connection would replace this function's body — the
  // rest of the playground only calls pgExecute() and displays its result.
  // It never touches a database, a network, or a credential.
  function pgExecute(code, exercise) {
    var norm = pgNormalize(code);
    if (!norm) return { matched: false, output: null, error: 'Type a command first, then run it.' };
    if (!exercise) return { matched: false, output: null, error: 'Choose an exercise first — the simulator only answers the preloaded exercises.' };
    // Known-error patterns first: a substring accept check would otherwise
    // call the obsolete _INFO view name "correct", because it contains
    // V$RECOVERY_FILE_DEST as a prefix. Specific feedback beats a false
    // "correct".
    var hit = null;
    exercise.errors.forEach(function (e) {
      if (!hit && norm.indexOf(e.match) !== -1) hit = e;
    });
    if (hit) return { matched: false, output: null, error: hit.text };
    var ok = exercise.accept.every(function (need) { return norm.indexOf(need) !== -1; });
    if (ok) return { matched: true, output: exercise.expected, error: null };
    return { matched: false, output: null, error: 'That command does not answer this exercise. Read the hint, or load the example and compare it with what you typed.' };
  }

  var pgRuntime = { active: 'pg-fra' };

  function pgUpdateSummary() {
    var n = 0;
    PG_EXERCISES.forEach(function (e) {
      if (state.playground && state.playground[e.id] && state.playground[e.id].solved) n++;
    });
    var s = document.getElementById('playground-summary');
    if (s) s.textContent = n + ' of ' + PG_EXERCISES.length + ' exercises solved.';
  }

  function pgUpdateGutter(editor, gutter) {
    var n = editor.value.split('\n').length;
    var lines = [];
    for (var i = 1; i <= n; i++) lines.push(String(i));
    gutter.textContent = lines.join('\n');
  }

  function pgLoadExercise(id, editor, gutter, langBadge, out) {
    var ex = PG_BY_ID[id];
    if (!ex) return;
    pgRuntime.active = id;
    var saved = (state.playground && state.playground[id]) || {};
    // Fresh exercise: start with an empty editor (the placeholder guides).
    // Never pre-fill the solution — the learner must type the command.
    editor.value = (saved.code !== undefined && saved.code !== null) ? saved.code : '';
    editor.setAttribute('data-lang', ex.lang);
    if (langBadge) langBadge.textContent = 'Language: ' + ex.lang + ' (detected)';
    pgUpdateGutter(editor, gutter);
    var prev = document.getElementById('pgHighlight');
    if (prev) prev.innerHTML = pgHighlight(editor.value);
    document.querySelectorAll('#pgExerciseList .pg-exercise').forEach(function (art) {
      art.classList.toggle('pg-active', art.getAttribute('data-ex') === id);
    });
    if (out) out.innerHTML = '';
  }

  function initPlayground() {
    var body = document.getElementById('playground-body');
    if (!body) return;
    if (!state.playground || typeof state.playground !== 'object') state.playground = {};
    body.innerHTML = '';

    var toolbar = el('div', 'pg-toolbar');
    var langBadge = el('span', 'pg-lang', 'Language: SQL (detected)');
    langBadge.id = 'pgLang';
    toolbar.appendChild(langBadge);
    var exSel = el('select', 'pg-example-select');
    exSel.id = 'pgExample';
    exSel.setAttribute('aria-label', 'Load an example command');
    exSel.appendChild(el('option', null, 'Load an example…'));
    PG_EXAMPLES.forEach(function (ex) {
      var opt = document.createElement('option');
      opt.value = ex.id;
      opt.textContent = ex.title + ' (' + ex.lang + ')';
      exSel.appendChild(opt);
    });
    toolbar.appendChild(exSel);
    var runBtn = el('button', 'quiz-btn pg-run', 'Run (simulated)');
    runBtn.type = 'button';
    runBtn.id = 'pgRun';
    toolbar.appendChild(runBtn);
    var copyBtn = el('button', 'copy-btn pg-copy', 'Copy');
    copyBtn.type = 'button';
    copyBtn.id = 'pgCopy';
    copyBtn.setAttribute('aria-label', 'Copy editor contents to clipboard');
    copyBtn.setAttribute('data-copy-label', 'Copy editor contents to clipboard');
    toolbar.appendChild(copyBtn);
    var resetBtn = el('button', 'pg-reset', 'Reset exercise');
    resetBtn.type = 'button';
    resetBtn.id = 'pgReset';
    toolbar.appendChild(resetBtn);
    body.appendChild(toolbar);

    var wrap = el('div', 'pg-editor-wrap');
    var gutter = el('pre', 'pg-gutter', '1');
    gutter.id = 'pgGutter';
    gutter.setAttribute('aria-hidden', 'true');
    wrap.appendChild(gutter);
    var editor = document.createElement('textarea');
    editor.id = 'pgEditor';
    editor.className = 'pg-editor';
    editor.setAttribute('rows', '6');
    editor.setAttribute('spellcheck', 'false');
    editor.setAttribute('aria-label', 'SQL or RMAN command editor');
    editor.setAttribute('placeholder', 'Type a SQL or RMAN command…');
    wrap.appendChild(editor);
    body.appendChild(wrap);

    var preview = el('div', 'pg-preview');
    preview.appendChild(el('p', 'hint', 'Highlighted preview — what you typed, with keywords, strings and comments coloured. The editor keeps the plain text.'));
    var pre = el('pre', null, '');
    var codeEl = document.createElement('code');
    codeEl.id = 'pgHighlight';
    pre.appendChild(codeEl);
    preview.appendChild(pre);
    body.appendChild(preview);

    var out = el('div', 'pg-output');
    out.id = 'pgOutput';
    out.setAttribute('aria-live', 'polite');
    body.appendChild(out);

    var lib = el('div', 'pg-library');
    lib.appendChild(el('h3', null, 'Example command library'));
    lib.appendChild(el('p', null, 'Commands already on this page — pick one from the dropdown above, or load one here. Every example links to the lesson it comes from.'));
    PG_EXAMPLES.forEach(function (ex) {
      var art = el('article', 'pg-example');
      art.appendChild(el('h4', null, esc(ex.title) + ' <span class="cmd-meta">' + esc(ex.lang) + '</span>'));
      art.appendChild(el('p', null, esc(ex.note)));
      var b = el('button', 'quiz-btn pg-load-example', 'Load into editor');
      b.type = 'button';
      b.addEventListener('click', function () {
        editor.value = ex.code;
        editor.setAttribute('data-lang', ex.lang);
        langBadge.textContent = 'Language: ' + ex.lang + ' (example)';
        pgUpdateGutter(editor, gutter);
        codeEl.innerHTML = pgHighlight(editor.value);
        exSel.value = ex.id;
        editor.focus();
      });
      art.appendChild(b);
      lib.appendChild(art);
    });
    body.appendChild(lib);

    var exWrap = el('div', 'pg-exercises');
    exWrap.appendChild(el('h3', null, 'Preloaded exercises'));
    exWrap.appendChild(el('p', null, 'Each exercise gives you a task from the lessons. Type the command in the editor and press “Run (simulated)”. The simulator only answers these exercises — it never runs anything against a real database.'));
    var list = el('div', null, '');
    list.id = 'pgExerciseList';
    PG_EXERCISES.forEach(function (ex) {
      var art = el('article', 'pg-exercise');
      art.setAttribute('data-ex', ex.id);
      art.appendChild(el('h4', null, esc(ex.title) + ' <span class="cmd-meta">' + esc(ex.lang) + '</span>'));
      art.appendChild(el('p', null, esc(ex.task)));
      var status = el('p', 'pg-ex-status hint');
      status.id = 'pg-status-' + ex.id;
      art.appendChild(status);
      var hintBtn = el('button', 'pg-hint-btn', 'Show hint');
      hintBtn.type = 'button';
      var hint = el('p', 'pg-hint hint');
      hint.hidden = true;
      hint.textContent = ex.hint;
      hintBtn.addEventListener('click', function () {
        hint.hidden = !hint.hidden;
        hintBtn.textContent = hint.hidden ? 'Show hint' : 'Hide hint';
      });
      art.appendChild(hintBtn);
      art.appendChild(hint);
      var solBtn = el('button', 'pg-solution-btn', 'Show solution');
      solBtn.type = 'button';
      var sol = el('pre', 'pg-solution');
      sol.hidden = true;
      var solCode = document.createElement('code');
      solCode.textContent = ex.solution;
      sol.appendChild(solCode);
      solBtn.addEventListener('click', function () {
        sol.hidden = !sol.hidden;
        solBtn.textContent = sol.hidden ? 'Show solution' : 'Hide solution';
      });
      art.appendChild(solBtn);
      art.appendChild(sol);
      var loadBtn = el('button', 'quiz-btn pg-practise', 'Practise this exercise');
      loadBtn.type = 'button';
      loadBtn.addEventListener('click', function () {
        pgLoadExercise(ex.id, editor, gutter, langBadge, out);
        editor.focus();
      });
      art.appendChild(loadBtn);
      list.appendChild(art);
    });
    exWrap.appendChild(list);
    body.appendChild(exWrap);

    function refreshStatus() {
      PG_EXERCISES.forEach(function (ex) {
        var st = document.getElementById('pg-status-' + ex.id);
        var saved = state.playground[ex.id];
        if (st) st.textContent = (saved && saved.solved) ? 'Solved ✓' : ((saved && saved.attempts) ? (saved.attempts + ' attempt' + (saved.attempts === 1 ? '' : 's') + ' — not solved yet') : 'Not attempted yet.');
      });
      pgUpdateSummary();
    }

    var saveTimer = null;
    editor.addEventListener('input', function () {
      pgUpdateGutter(editor, gutter);
      codeEl.innerHTML = pgHighlight(editor.value);
      langBadge.textContent = 'Language: ' + pgDetectLanguage(editor.value) + ' (detected)';
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        var id = pgRuntime.active;
        if (!state.playground[id]) state.playground[id] = {};
        state.playground[id].code = editor.value;
        save(state);
      }, 500);
    });
    editor.addEventListener('scroll', function () { gutter.scrollTop = editor.scrollTop; });
    exSel.addEventListener('change', function () {
      var ex = PG_EXAMPLE_BY_ID[exSel.value];
      if (!ex) return;
      editor.value = ex.code;
      editor.setAttribute('data-lang', ex.lang);
      langBadge.textContent = 'Language: ' + ex.lang + ' (example)';
      pgUpdateGutter(editor, gutter);
      codeEl.innerHTML = pgHighlight(editor.value);
      editor.focus();
    });
    copyBtn.addEventListener('click', function () { copyText(editor.value, copyBtn); });
    resetBtn.addEventListener('click', function () {
      var ex = PG_BY_ID[pgRuntime.active];
      if (!ex) return;
      if (!window.confirm('Reset this exercise? It clears your saved code and attempts for “' + ex.title + '”.')) return;
      if (state.playground) delete state.playground[ex.id];
      save(state);
      pgLoadExercise(ex.id, editor, gutter, langBadge, out);
      refreshStatus();
    });
    runBtn.addEventListener('click', function () {
      var ex = PG_BY_ID[pgRuntime.active];
      var res = pgExecute(editor.value, ex);
      var saved = state.playground[ex.id] || {};
      saved.attempts = (saved.attempts || 0) + 1;
      saved.code = editor.value;
      if (res.matched) saved.solved = true;
      state.playground[ex.id] = saved;
      save(state);
      out.innerHTML = '';
      var simNote = el('p', 'sim-badge', 'SIMULATED OUTPUT — not executed against a real database');
      out.appendChild(simNote);
      if (res.matched) {
        out.appendChild(el('p', 'quiz-verdict quiz-correct', '<strong>Correct — that command answers the exercise.</strong>'));
        out.appendChild(el('p', null, esc(res.output)));
      } else {
        out.appendChild(el('p', 'quiz-verdict quiz-wrong', '<strong>Not yet.</strong> ' + esc(res.error)));
        out.appendChild(el('p', 'hint', 'Exercise: ' + esc(ex.title) + '. Use “Show hint” or “Show solution” in the exercise below.'));
      }
      refreshStatus();
    });

    pgLoadExercise(pgRuntime.active, editor, gutter, langBadge, out);
    refreshStatus();
  }

  // ==========================================================================
  // === WORKSTREAM D — PRODUCTION DBA MISSION CENTER (2026-11-29) ===
  // Deeper than the incident simulator: each mission is a full incident
  // with description, environment, symptoms, diagnostic commands, four
  // decision points, verification and a post-incident review. Scoring is
  // transparent: technical accuracy 40, safe recovery decisions 30,
  // troubleshooting process 20, verification 10 — 100 in total. A
  // dangerous option costs 15 points and is flagged in the feedback.
  // Every mission is labelled a simulation. State lives in
  // state.missions (new top-level key only):
  // { missionId: { completed, score, breakdown, dangerous, date } }.
  // All facts come from the lessons and the simulator already on the
  // page. Nothing here runs against a real database.
  // ==========================================================================

  var MISSION_POINTS = { process: 20, accuracy: 40, safety: 30, verification: 10 };
  var MISSION_DANGER_PENALTY = 15;

  var MISSIONS = [
    { id: 'ms-ora00257', title: 'ORA-00257 — archiver error', severity: 'Sev 1 — database stalling', lesson: '#m1-fra',
      description: 'The alert log reports archiving errors and the database is stalling. The archiver cannot archive the next redo log — ORA-00257, archiver error — and a database in ARCHIVELOG mode will eventually stall when it cannot archive.',
      environment: 'Single-instance Oracle 19c lab database (LABCDB / oracle19c-pdb-lab) in ARCHIVELOG mode, with a fast recovery area. Nightly RMAN backups run; the FRA also holds archived redo logs and backups.',
      symptoms: ['Alert log reports archiving errors.', 'The database is stalling — sessions hang waiting for redo to be archived.', 'The last RMAN backup failed part-way through.'],
      diagnostics: ['SELECT name, space_limit, space_used, space_reclaimable, number_of_files FROM v$recovery_file_dest;', 'SHOW PARAMETER db_recovery_file_dest;', 'Read the alert log for the archiving errors and the time they started.'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'Archiving errors in the alert log; the database is stalling.',
          q: 'What do you check first?',
          options: [
            { t: 'Query v$recovery_file_dest to see FRA space used against space limit — the FRA is where archived logs live, and a full FRA stops archiving.', correct: true, fb: 'Correct. The FRA lesson states it plainly: when the FRA fills, Oracle cannot archive the next redo log, and a database in ARCHIVELOG mode will eventually stall. The FRA query is the check that confirms it.' },
            { t: 'Restart the database to clear the archiver error.', correct: false, fb: 'Wrong. A restart does not free FRA space — the archived logs and backups are still there. The archiver will fail again as soon as the next log needs archiving.' },
            { t: 'Delete the oldest archived redo logs by hand from the operating system to make room.', correct: false, dangerous: true, fb: 'Dangerous. Deleting recovery files by hand is exactly what the FRA lab forbids twice: RMAN’s repository still believes the files exist, so restores then fail, and deleting archived logs you still need for recovery destroys the recovery chain. Space is reclaimed through RMAN, never by hand.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'v$recovery_file_dest: the FRA is 98% full. REPORT OBSOLETE lists several backups outside the retention policy.',
          q: 'What does that combination mean?',
          options: [
            { t: 'The FRA is full of obsolete backups and archived logs. The retention policy decides which backups RMAN keeps; the ones outside it are obsolete and can be listed with REPORT OBSOLETE.', correct: true, fb: 'Correct. Retention decides what RMAN keeps, obsolete backups are listed with REPORT OBSOLETE, and the FRA filling up is what stops archiving.' },
            { t: 'The database needs more redo log groups — archiving fails when there are too few.', correct: false, fb: 'Wrong. The number of redo log groups does not cause archiving errors. The FRA is 98% full — that is the cause, and the evidence is the query result, not the log configuration.' },
            { t: 'The archiver process is broken and must be restarted with ALTER SYSTEM.', correct: false, fb: 'Wrong. The archiver is failing because it has nowhere to write, not because the process is broken. Fix the space, and archiving resumes.' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'The cause is confirmed: the FRA is full. The database is stalling.',
          q: 'How do you reclaim space safely?',
          options: [
            { t: 'Run REPORT OBSOLETE, then DELETE OBSOLETE in RMAN to remove the obsolete backups through RMAN — then enlarge the FRA if the policy still needs more room.', correct: true, fb: 'Correct. Deletion goes through RMAN so the repository stays consistent, and enlarging the FRA is the other safe lever. Never by hand.' },
            { t: 'Delete backup files by hand from the operating system — it is faster than waiting for RMAN.', correct: false, dangerous: true, fb: 'Dangerous. Hand-deleted files leave the RMAN repository believing the backups still exist, so restores fail. The FRA lab states it twice: delete obsolete backups only with RMAN DELETE OBSOLETE, never by hand.' },
            { t: 'Raise the backup parallelism to 8 so the next backup finishes before the FRA fills.', correct: false, fb: 'Wrong. Parallelism changes how fast a backup runs, not how much space it needs. The FRA is full now; a faster backup still has nowhere to write.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'DELETE OBSOLETE has run. The FRA has free space and archiving has resumed.',
          q: 'How do you prove the incident is over?',
          options: [
            { t: 'Re-query v$recovery_file_dest (space used well below space limit), confirm the alert log shows no new archiving errors, and re-run the backup — then check LIST BACKUP SUMMARY and REPORT NEED BACKUP.', correct: true, fb: 'Correct. The same query that found the problem proves it is fixed, the alert log confirms archiving is healthy, and the backup re-run with its verification proves the recovery chain is good again.' },
            { t: 'Assume it is fixed — the space is free, so archiving must be working.', correct: false, fb: 'Wrong. Free space is not proof. The workshop’s rule is verification, not assumption: re-run the query and the backup.' },
            { t: 'Delete the alert log so nobody sees the archiving errors.', correct: false, fb: 'Wrong. Deleting the log hides the evidence. Keep a “what broke” log — a recovery story that includes a failure is the one an interviewer trusts.' }
          ] }
      ],
      verification: 'v$recovery_file_dest shows space used well below space limit; the alert log has no new archiving errors; the re-run backup completes and LIST BACKUP SUMMARY shows it with today’s completion time, REPORT NEED BACKUP reports nothing outstanding, and VALIDATE DATABASE passes.',
      review: 'The archiver error was a space problem before it was a database problem. The order was: confirm the FRA is full, reclaim space safely through RMAN, then prove archiving and the backup are healthy again. The dangerous shortcut — deleting files by hand — would have traded a stalled database for an unrecoverable one.' },
    { id: 'ms-fra-full', title: 'FRA full — nightly backup failed', severity: 'Sev 1 — no known-good backup', lesson: '#m1-fra',
      description: 'The nightly backup failed part-way through. The RMAN log ends with the backup failing, and the alert log reports archiving errors. The FRA is the prime suspect: the lesson says an FRA that fills up stops archiving, which can stall the database.',
      environment: 'Single-instance Oracle 19c lab. Nightly full backup plus archivelogs, retention policy set to a recovery window of 7 days, control-file autobackup on.',
      symptoms: ['RMAN log: the backup failed part-way through.', 'Alert log: archiving errors.', 'No FRA check has been run yet.'],
      diagnostics: ['SELECT name, space_limit, space_used, space_reclaimable, number_of_files FROM v$recovery_file_dest;', 'REPORT OBSOLETE;', 'SHOW PARAMETER db_recovery_file_dest_size;'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'RMAN log: the backup failed part-way through. Alert log: archiving errors. You have not yet looked at the FRA.',
          q: 'What do you check first?',
          options: [
            { t: 'Query v$recovery_file_dest to see FRA space used against space limit.', correct: true, fb: 'Correct. The FRA query shows space used against space limit — the check that confirms whether the FRA is the problem before you change anything.' },
            { t: 'Re-run the backup immediately and hope it works this time.', correct: false, fb: 'Wrong. Re-running without diagnosing repeats the failure: if the FRA is full, the second backup fails the same way. Check the FRA first, then act on what it shows.' },
            { t: 'Delete backup files by hand from the operating system to free space quickly.', correct: false, dangerous: true, fb: 'Dangerous. The FRA lab states it twice: delete obsolete backups only with RMAN DELETE OBSOLETE, never by hand. Hand-deleted files leave the RMAN repository believing the backups still exist, so restores then fail.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'v$recovery_file_dest: the FRA is 95% full. REPORT OBSOLETE lists several backups outside the retention policy.',
          q: 'What does the retention policy have to do with this failure?',
          options: [
            { t: 'Retention decides which backups RMAN keeps; backups outside the policy are obsolete and can be listed with REPORT OBSOLETE — that is the space to reclaim.', correct: true, fb: 'Correct. A recovery window of 7 days means a backup taken 10 days ago is obsolete. REPORT OBSOLETE lists exactly those backups.' },
            { t: 'The retention policy caused the backup to fail — a 7-day window is too short.', correct: false, fb: 'Wrong. The policy did not cause the failure; the FRA being full did. The policy is the mechanism that tells you which backups are safe to remove.' },
            { t: 'The backup failed because parallelism was set too low.', correct: false, fb: 'Wrong. Parallelism changes how fast a backup runs, not how much space it needs. The FRA is 95% full — that is the cause.' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'The cause is confirmed: the FRA is 95% full with obsolete backups to remove.',
          q: 'How do you reclaim space safely?',
          options: [
            { t: 'Run REPORT OBSOLETE, then DELETE OBSOLETE in RMAN to remove the obsolete backups through RMAN.', correct: true, fb: 'Correct. Retention decides which backups RMAN keeps, backups outside the policy are obsolete and can be listed with REPORT OBSOLETE, and deletion is done with DELETE OBSOLETE in RMAN — never by hand.' },
            { t: 'Restart the database to clear the FRA.', correct: false, fb: 'Wrong. A restart does not free FRA space — the backups and archived logs are still there. Reclaim space through RMAN, or enlarge the FRA.' },
            { t: 'Delete the failed backup’s pieces by hand so the next backup has room.', correct: false, dangerous: true, fb: 'Dangerous. Hand-deleted backup pieces leave the repository believing the backups still exist, so the next restore fails. Deletion goes through RMAN.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'DELETE OBSOLETE has run. The FRA now has free space. The backup has not been re-run yet.',
          q: 'How do you prove the backup is good now?',
          options: [
            { t: 'Re-run the backup, then check LIST BACKUP SUMMARY and REPORT NEED BACKUP, and run VALIDATE DATABASE (RESTORE VALIDATE for the capstone) to prove the backup is good.', correct: true, fb: 'Correct. The full-backup lab verifies with LIST BACKUP SUMMARY (the backup with today’s completion time) and REPORT NEED BACKUP (nothing outstanding), and the validation step is VALIDATE DATABASE — with RESTORE VALIDATE proving the backup pieces can be read back.' },
            { t: 'Assume it is fixed — the space is free, so the backup will work.', correct: false, fb: 'Wrong. Free space is not proof. The workshop’s rule is that a backup that has never been validated is not a known-good backup.' },
            { t: 'Delete the failed backup’s log so nobody sees the failure.', correct: false, fb: 'Wrong. Deleting the log hides the evidence. The workshop’s method is to keep a “what broke” log — a recovery story that includes a failure is the one an interviewer trusts.' }
          ] }
      ],
      verification: 'The re-run backup completes; LIST BACKUP SUMMARY shows it with today’s completion time; REPORT NEED BACKUP reports nothing outstanding; VALIDATE DATABASE passes; the FRA shows free space in v$recovery_file_dest.',
      review: 'A failed backup is usually a space problem before it is a command problem. The order was: confirm the FRA is full (v$recovery_file_dest), reclaim space safely through RMAN (REPORT OBSOLETE + DELETE OBSOLETE — never by hand), then re-run and prove the backup with LIST BACKUP SUMMARY, REPORT NEED BACKUP and VALIDATE. Until the backup is validated, there is no known-good backup — and that is the real risk of this incident.' },
    { id: 'ms-datafile-lost', title: 'Missing datafile — database still up', severity: 'Sev 1 — data unavailable', lesson: '#module-1',
      description: 'The database is up, but a datafile is missing. A query against a table in that tablespace fails, and v$datafile shows the file’s status. The database stays up — this is a restore-and-recover, not a rebuild.',
      environment: 'Single-instance Oracle 19c lab (LABCDB / oracle19c-pdb-lab). The lost file belongs to a user tablespace in the PDB. A known-good backup was taken and validated before the lab.',
      symptoms: ['A query against a table in the affected tablespace fails.', 'v$datafile shows the file with a status other than ONLINE.', 'The database instance itself is still up.'],
      diagnostics: ['SELECT file#, name, status FROM v$datafile;', 'LIST BACKUP SUMMARY; — prove the last backup is good.', 'REPORT NEED BACKUP;'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'A query against a table in the affected tablespace fails. The database is up.',
          q: 'What do you do first?',
          options: [
            { t: 'Keep the database safe and prove the last backup is good — LIST BACKUP SUMMARY, REPORT NEED BACKUP, and the validation result.', correct: true, fb: 'Correct. The interview answer for this exact incident starts here: prove the last backup is good before you touch the file. A restore from a backup you have not verified is a second incident waiting to happen.' },
            { t: 'Restore the file immediately — speed matters more than checking the backup.', correct: false, fb: 'Wrong. Restoring from an unverified backup is how a bad day becomes a data-loss day. Prove the backup first; the restore takes minutes either way.' },
            { t: 'Drop the tablespace — the file is gone, so the tablespace is gone.', correct: false, dangerous: true, fb: 'Dangerous. Dropping the tablespace destroys the data it held and the objects in it. The file is restorable from backup — dropping the tablespace throws away what the backup could have saved.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'The backup is good. v$datafile shows the file number and its status.',
          q: 'Where does each step of the recovery run?',
          options: [
            { t: 'Find the file in v$datafile; RMAN connects to the CDB root for RESTORE and RECOVER; SQL*Plus connected to the PDB service takes the file offline and brings it online.', correct: true, fb: 'Correct. That is the verified 7-step workflow from the lesson: RMAN at the CDB root for RESTORE / RECOVER, SQL*Plus connected to the PDB service for OFFLINE / ONLINE.' },
            { t: 'Do everything in RMAN with the two-string form SQL \'pdb\' \'ALTER DATABASE …\'.', correct: false, fb: 'Wrong. That two-string form does not exist in Oracle 19c — the lesson corrected it. RMAN’s SQL command takes a single string; the OFFLINE / ONLINE steps run in SQL*Plus connected to the PDB service.' },
            { t: 'Take the whole database down first — a datafile recovery needs the database down.', correct: false, fb: 'Wrong. The database stays up for a single-file restore: only the affected file goes offline. Taking the whole database down turns a file outage into a database outage.' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'The file is identified and the backup is good. Time to recover it.',
          q: 'What is the safe sequence?',
          options: [
            { t: 'Take the file offline in the PDB (SQL*Plus), then in RMAN at the CDB root RESTORE DATAFILE n and RECOVER DATAFILE n, then bring it online in the PDB with ALTER DATABASE DATAFILE n ONLINE (SQL*Plus).', correct: true, fb: 'Correct. Offline first, restore and recover through RMAN, online last — and SQL*Plus prints “Database altered.” for the ONLINE step. Only a disposable lab database, with a known-good backup taken first.' },
            { t: 'Bring the file online before recovering it — the database will recover it on its own.', correct: false, dangerous: true, fb: 'Dangerous. An unrecovered file brought online risks inconsistency and further damage. Recover first, then bring it online — the order is the safety.' },
            { t: 'Restore the file from an operating-system copy of the datafile.', correct: false, fb: 'Wrong. Restore through RMAN so the recovery applies the archived logs and the file comes back consistent. An OS copy bypasses the recovery that makes the file usable.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'RESTORE and RECOVER completed. The file has been brought online.',
          q: 'How do you prove the recovery worked?',
          options: [
            { t: 'Check v$datafile shows the file ONLINE, run a query against a table in that tablespace and confirm it succeeds, and record the timing of every step.', correct: true, fb: 'Correct. The file ONLINE in v$datafile, a query that succeeds, and the timings recorded — that is the lab’s verification exactly.' },
            { t: 'Assume it worked — RMAN printed no error.', correct: false, fb: 'Wrong. No error is not proof. The verification is the file’s status and a query that returns rows.' },
            { t: 'Restart the database to be sure the file is really back.', correct: false, fb: 'Wrong. A restart proves nothing about the file — and it is an outage for no reason. Verify with the status and the query.' }
          ] }
      ],
      verification: 'v$datafile shows the file ONLINE; a query against a table in that tablespace succeeds; the timing of every step is recorded.',
      review: 'A missing datafile is a restore-and-recover, not a rebuild — and the database stays up while you do it. The order was: prove the backup, take the file offline in the PDB, restore and recover in RMAN at the CDB root, bring it online in the PDB, then verify with the file status and a query. The two-string RMAN form does not exist in 19c — the OFFLINE / ONLINE steps belong in SQL*Plus.' },
    { id: 'ms-controlfile-lost', title: 'Control file loss — all copies gone', severity: 'Sev 1 — database will not mount', lesson: '#module-1',
      description: 'Every copy of the control file is lost. The database will not mount. This is the one case where RMAN cannot find the backup on its own unless you tell it which database to look for: without a control file and without a recovery catalog, RMAN does not know the DBID.',
      environment: 'Single-instance Oracle 19c lab. Control-file autobackup is ON. The DBID is in your records — RMAN prints it on every connect, and it is in the default autobackup file name. No recovery catalog.',
      symptoms: ['STARTUP fails: the database cannot mount — no control file found.', 'All multiplexed copies are gone (if one copy survived, this would be a file copy instead).', 'The datafiles and archived logs are intact.'],
      diagnostics: ['Check that no multiplexed copy survives (the control-file locations from the parameter file).', 'Find the DBID from your records — RMAN prints it on every connect.', 'Check the autobackup location (the default autobackup file name carries the DBID).'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'STARTUP fails — no control file found. You have not yet checked whether any copy survives.',
          q: 'What do you check first?',
          options: [
            { t: 'Confirm all copies are really gone — if one multiplexed copy survives, copy it over the lost ones instead of restoring.', correct: true, fb: 'Correct. The lesson says it first: if only some copies are lost and one multiplexed copy survives, copy the surviving file over the lost ones. A restore is the last resort, not the first step.' },
            { t: 'Restore the control file from autobackup immediately, without checking for a surviving copy.', correct: false, fb: 'Wrong. A restore is slower and riskier than a file copy. Check the multiplexed copies first — a surviving copy turns this incident into a copy command.' },
            { t: 'Restore the datafiles first — the control file can wait.', correct: false, fb: 'Wrong. Without a control file the database cannot mount, and RMAN cannot restore datafiles without knowing where they are. The control file comes first.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'All copies are gone. The DBID is in your records. Control-file autobackup is on.',
          q: 'How does the restore start?',
          options: [
            { t: 'STARTUP NOMOUNT, then SET DBID, then RESTORE CONTROLFILE FROM AUTOBACKUP.', correct: true, fb: 'Correct. NOMOUNT first — the database cannot mount without a control file. SET DBID is needed because, without a control file and without a catalog, RMAN does not know the DBID.' },
            { t: 'STARTUP MOUNT first — RMAN needs the database mounted to restore the control file.', correct: false, fb: 'Wrong. You cannot mount without a control file — MOUNT is what fails. NOMOUNT is the state the restore starts from.' },
            { t: 'SET DBID is unnecessary without a recovery catalog.', correct: false, fb: 'Wrong — backwards. It is exactly without a catalog that SET DBID is needed. With a recovery catalog you can skip it (unless the database name is not unique in the catalog).' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'The control file is restored from autobackup. The database still needs to be recovered and opened.',
          q: 'What is the safe sequence to open the database?',
          options: [
            { t: 'ALTER DATABASE MOUNT, RECOVER DATABASE, ALTER DATABASE OPEN RESETLOGS — then take a new full backup immediately.', correct: true, fb: 'Correct. Mount, recover, open with RESETLOGS, and a new full backup immediately afterwards — the lesson’s sequence exactly.' },
            { t: 'Open with RESETLOGS and skip the new full backup — the database is open, so it is fine.', correct: false, dangerous: true, fb: 'Dangerous. After RESETLOGS the old backups are unusable for recovery past the reset. Skipping the new full backup leaves the database with no usable recovery path. The lesson requires a new full backup immediately.' },
            { t: 'Recover the database before mounting it.', correct: false, fb: 'Wrong. Recovery needs the database mounted — the control file must be in place and the database mounted before RECOVER DATABASE can run.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'The database is open after RESETLOGS.',
          q: 'How do you prove the recovery is complete?',
          options: [
            { t: 'Confirm the database is open, the control file is multiplexed again, and a new full backup has been taken and validated.', correct: true, fb: 'Correct. Open is not enough: the control file must be multiplexed again (or the same incident repeats), and the new backup is what makes the database recoverable again.' },
            { t: 'The database opened — that is enough.', correct: false, fb: 'Wrong. An open database with a single control file and no new backup is one failure away from the same incident with no recovery path.' },
            { t: 'Check the alert log only.', correct: false, fb: 'Wrong. The alert log alone does not prove the backup chain is good. Verify the multiplexing and the new backup.' }
          ] }
      ],
      verification: 'The database is open; the control file is multiplexed again; a new full backup has been taken and validated.',
      review: 'Losing every control file is the one case where RMAN cannot find the backup on its own: without a control file and without a catalog, RMAN does not know the DBID. The order was: check for a surviving copy, STARTUP NOMOUNT, SET DBID, RESTORE CONTROLFILE FROM AUTOBACKUP, mount, recover, open with RESETLOGS — then a new full backup immediately. The new backup is part of the recovery, not an afterthought.' },
    { id: 'ms-spfile-lost', title: 'SPFILE loss — which recovery path?', severity: 'Sev 2 — database will not start', lesson: '#module-1',
      description: 'The SPFILE is gone. Whether you can recover it from autobackup depends on the state of the instance — and if the instance is still running, you do not need a backup at all.',
      environment: 'Single-instance Oracle 19c lab. Control-file autobackup is ON (the SPFILE autobackup rides with it). The instance may be down or still running — the mission gives you one state.',
      symptoms: ['STARTUP fails: the SPFILE cannot be found (instance down) — or the instance is still running, but the SPFILE file itself is gone from disk.', 'The alert log holds the non-default parameter values.', 'No parameter file exists on disk.'],
      diagnostics: ['Is the instance running? (That decides the recovery path.)', 'Is control-file autobackup on, and is there an autobackup?', 'SHOW PARAMETER spfile — after recovery, to verify.'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'The SPFILE file is gone from disk. You do not yet know whether the instance is running.',
          q: 'What do you check first?',
          options: [
            { t: 'Check whether the instance is still running — that decides the recovery path.', correct: true, fb: 'Correct. The lesson gives three paths and the instance state picks one: running means CREATE SPFILE FROM MEMORY with no backup needed; down means the autobackup path; no autobackup means rebuilding from the alert log.' },
            { t: 'Restore the SPFILE from autobackup immediately, whatever the state.', correct: false, fb: 'Wrong. If the instance is still running, CREATE SPFILE FROM MEMORY needs no backup at all — a restore is slower and unnecessary.' },
            { t: 'Rebuild the parameter file from memory.', correct: false, fb: 'Wrong — there is no such path. The memory path is CREATE SPFILE FROM MEMORY, and it only works while the instance is running.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'The instance is down. Control-file autobackup is on and an autobackup exists.',
          q: 'What is the recovery sequence for a down instance?',
          options: [
            { t: 'SET DBID, STARTUP FORCE NOMOUNT, RESTORE SPFILE FROM AUTOBACKUP, SHUTDOWN IMMEDIATE, STARTUP.', correct: true, fb: 'Correct. That is Path A from the lesson exactly — and the restart is required so the instance reads the restored SPFILE.' },
            { t: 'Restore the SPFILE and open the database without restarting.', correct: false, fb: 'Wrong. The restart is required: the instance only reads the SPFILE at startup. Without it, the restored file sits on disk unused.' },
            { t: 'STARTUP PFILE with a file that does not exist.', correct: false, fb: 'Wrong. There is no PFILE to start from — that is the problem. The autobackup path (or the alert-log rebuild) is the way in.' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'Suppose instead the instance is still running, or there is no autobackup at all.',
          q: 'Which of these is a safe path?',
          options: [
            { t: 'Instance still running: CREATE SPFILE FROM MEMORY, no backup needed. No autobackup: rebuild a text parameter file from the alert log’s non-default parameter values, STARTUP PFILE, then CREATE SPFILE FROM PFILE.', correct: true, fb: 'Correct. Those are Paths B and C from the lesson. Both keep the parameter values the database was actually running with.' },
            { t: 'If there is no autobackup, guess the parameters and start the database.', correct: false, dangerous: true, fb: 'Dangerous. Guessed parameters can start the database in a state that loses data or will not open — and a wrong memory or processes setting can take the database down again. Rebuild from the alert log’s non-default values instead.' },
            { t: 'Delete the alert log — it is only noise.', correct: false, fb: 'Wrong. The alert log is the source for the rebuilt parameter file when there is no autobackup. Deleting it destroys the recovery path.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'The SPFILE is restored (or recreated) and the instance has been restarted.',
          q: 'How do you prove the SPFILE recovery worked?',
          options: [
            { t: 'SHOW PARAMETER spfile confirms the SPFILE is in use, and a restart proves the instance reads it.', correct: true, fb: 'Correct. That is the lesson’s verification exactly: the parameter shows the SPFILE in use, and the restart proves the instance reads it.' },
            { t: 'The database started once — that is enough.', correct: false, fb: 'Wrong. A database can start from a PFILE and look fine while the SPFILE is still missing. Verify the instance is using the SPFILE.' },
            { t: 'Check the parameter file exists on disk only.', correct: false, fb: 'Wrong. The file existing does not prove the instance is using it. SHOW PARAMETER spfile is the check.' }
          ] }
      ],
      verification: 'SHOW PARAMETER spfile confirms the SPFILE is in use, and a restart proves the instance reads it.',
      review: 'SPFILE recovery has three paths and the instance state picks one: down with an autobackup (SET DBID, NOMOUNT, RESTORE, shutdown, STARTUP), still running (CREATE SPFILE FROM MEMORY, no backup), or no autobackup (rebuild a PFILE from the alert log’s non-default values). The restart after a restore is not optional — the instance only reads the SPFILE at startup.' },
    { id: 'ms-archdest-full', title: 'Archive log destination full', severity: 'Sev 1 — database stalling', lesson: '#m1-fra',
      description: 'The archive log destination is full. The archiver cannot write the next archived log, and a database in ARCHIVELOG mode will eventually stall. The destination is a file-system location, not the FRA — but the stall mechanism is the same, and so is the rule about deleting files by hand.',
      environment: 'Single-instance Oracle 19c lab in ARCHIVELOG mode. Archived logs go to a file-system destination (LOG_ARCHIVE_DEST). The FRA holds the backups; the archived logs also live in the destination.',
      symptoms: ['Alert log reports archiving errors.', 'The destination file system is at 100%.', 'The database is stalling — sessions hang waiting for redo to be archived.'],
      diagnostics: ['Check the destination usage (operating-system disk check on the destination).', 'SHOW PARAMETER log_archive_dest; — which destination is full.', 'REPORT OBSOLETE; in RMAN — what is obsolete and can go.'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'Archiving errors in the alert log; the destination file system is at 100%.',
          q: 'What do you check first?',
          options: [
            { t: 'Confirm which destination is full and how much space the archived logs need.', correct: true, fb: 'Correct. The destination is configured — confirm which one is full before you act. The FRA lesson’s mechanism is the same (a full area stops archiving), but the area here is the log destination.' },
            { t: 'Delete the oldest archived logs by hand to make room fast.', correct: false, dangerous: true, fb: 'Dangerous. Deleting archived logs by hand destroys the recovery chain for any log still needed for recovery, and RMAN’s repository still believes the files exist. Space is reclaimed through RMAN, never by hand.' },
            { t: 'Add more redo log groups.', correct: false, fb: 'Wrong. More redo log groups do not fix a full destination — the archiver still has nowhere to write. The problem is space in the destination, not the number of groups.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'The destination is full of archived logs. Some are already backed up; some are not.',
          q: 'Which archived logs can be removed?',
          options: [
            { t: 'Only what RMAN says is obsolete: archived logs needed for recovery must be backed up first, and removal goes through RMAN (REPORT OBSOLETE / DELETE OBSOLETE).', correct: true, fb: 'Correct. Age does not decide recoverability — the backup and the retention policy do. The FRA lab’s never-by-hand rule applies to recovery files, and archived logs are recovery files.' },
            { t: 'Any archived log older than a day is safe to delete.', correct: false, fb: 'Wrong. Age does not decide recoverability. A log from yesterday may still be the only copy needed to recover to a point in time. Retention and the backup decide — not the calendar.' },
            { t: 'The FRA will take over archiving automatically.', correct: false, fb: 'Wrong. The destination is configured; nothing silently takes over. If the destination is full, archiving stops until space is reclaimed or the destination is changed.' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'The obsolete logs are identified. The destination is still full.',
          q: 'How do you reclaim the space safely?',
          options: [
            { t: 'Back up the archived logs with RMAN, then remove only the obsolete ones through RMAN (REPORT OBSOLETE / DELETE OBSOLETE), and add space or move the destination.', correct: true, fb: 'Correct. Back up first, remove through RMAN so the repository stays consistent, and fix the capacity so it does not fill again.' },
            { t: 'Delete archived logs by hand from the operating system — they are just old files.', correct: false, dangerous: true, fb: 'Dangerous. Hand-deleted logs leave the RMAN repository believing the files exist, so restores fail — and deleting a log still needed for recovery destroys the recovery chain. The lesson forbids it twice.' },
            { t: 'Disable archiving so the database stops stalling.', correct: false, fb: 'Wrong. Disabling archiving in ARCHIVELOG mode throws away recoverability — it is not a fix, it is giving up the recovery the database exists to provide.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'Space has been reclaimed through RMAN. The destination has free space.',
          q: 'How do you prove the incident is over?',
          options: [
            { t: 'Archiving resumes (no new errors in the alert log), the destination has free space, and the backup that covers the archived logs is validated.', correct: true, fb: 'Correct. The alert log proves archiving is healthy, the free space proves the destination is usable, and the validated backup proves the recovery chain is good.' },
            { t: 'The database is running again — that is enough.', correct: false, fb: 'Wrong. Running is not proof: archiving could still be failing silently. Check the alert log and the destination.' },
            { t: 'Delete the alert log entries about the archiving errors.', correct: false, fb: 'Wrong. Deleting the log hides the evidence. Keep the record of what filled, what was removed, and what was verified.' }
          ] }
      ],
      verification: 'Archiving resumes with no new errors in the alert log; the destination has free space; the backup covering the archived logs is validated.',
      review: 'A full archive destination stalls the database the same way a full FRA does — the archiver has nowhere to write. The order was: confirm which destination is full, back up the archived logs, remove only what RMAN says is obsolete through RMAN, and fix the capacity. Age never decides what is safe to delete; the backup and the retention policy do.' }
  ];

  MISSIONS.push(
    { id: 'ms-dg-apply-lag', title: 'Data Guard apply lag — 2 hours behind', severity: 'Sev 2 — standby behind, window in 3 hours', lesson: '#module-2',
      description: 'The standby is 2 hours behind the primary and a maintenance window starts in 3 hours — the Module 2 scenario. v$dataguard_stats shows transport lag +00 00:00:00 and apply lag +00 02:00:00.',
      environment: 'Primary plus physical standby, Data Guard Broker, real-time apply configured. The single-instance lab has no standby — this scenario walks through the diagnostic queries and the example output, as the lag lab does.',
      symptoms: ['v$dataguard_stats: transport lag +00 00:00:00, apply lag +00 02:00:00.', 'The maintenance window opens in 3 hours.', 'The standby must be caught up before the window.'],
      diagnostics: ['SELECT * FROM v$dataguard_stats;', 'SELECT dest_id, status, error FROM v$archive_dest_status;', 'DGMGRL SHOW CONFIGURATION; SHOW DATABASE VERBOSE;'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'v$dataguard_stats: transport lag +00 00:00:00, apply lag +00 02:00:00. The maintenance window opens in 3 hours.',
          q: 'What do you read first, and what do the numbers tell you?',
          options: [
            { t: 'Read both lag numbers first — transport vs apply point at different fixes. Transport lag zero with apply lag at two hours means the shipping is fine and the applying is behind.', correct: true, fb: 'Correct. Transport lag is redo not yet shipped; apply lag is redo shipped but not yet applied. Confusing the two points at the wrong fix — the lag lab warns about exactly that.' },
            { t: 'Restart the apply process immediately — a restart fixes most lag.', correct: false, fb: 'Wrong. Restarting the apply process without knowing why it is behind is a guess, not a diagnosis. Read the numbers first, then the apply rate and the real-time apply setup.' },
            { t: 'Fail over to the standby now — the primary cannot be trusted with a 2-hour lag.', correct: false, dangerous: true, fb: 'Dangerous. Failing over to a standby that is 2 hours behind, without checking whether it has all the redo, risks data loss. The decision-tree lab lists failing over without checking whether the standby has all the redo as a common error.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'Apply lag confirmed. You check the standby’s apply rate and whether real-time apply is possible. The lesson says standby redo logs are required for real-time apply.',
          q: 'What do you check about the standby redo logs?',
          options: [
            { t: 'Whether standby redo logs exist on the standby, and whether the count follows the rule: one more standby redo log group per thread than the primary has online redo log groups, at the same size.', correct: true, fb: 'Correct. Standby redo logs live on the standby and receive redo as it arrives, so the standby can apply it in real time instead of waiting for archived logs — and they are required for real-time apply and for the higher protection modes. Without them, the standby waits for archived logs.' },
            { t: 'Whether the primary has standby redo logs — the primary is where real-time apply happens.', correct: false, fb: 'Wrong. Standby redo logs live on the standby, not the primary. They receive redo as it arrives so the standby can apply it in real time.' },
            { t: 'Nothing — standby redo logs are only needed for switchover, not for apply lag.', correct: false, fb: 'Wrong. The lesson says standby redo logs are required for real-time apply. A standby without them cannot apply in real time, which is an apply-lag cause, not a switchover detail.' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'The apply problem is understood and being fixed. The maintenance window is still 3 hours away, and the standby must be caught up before it opens.',
          q: 'What do you do before the window?',
          options: [
            { t: 'Fix the applying side, watch apply lag back to 0 seconds, then decide — switchover or failover — with a clear reason and a rollback plan, before the window opens.', correct: true, fb: 'Correct. The lag capstone requires the runbook with verification steps for lag back to 0 seconds, and the module scenario requires the switchover-vs-failover decision with a reason and a rollback plan before the window opens.' },
            { t: 'Fail over now — a 2-hour lag means the standby can never catch up.', correct: false, dangerous: true, fb: 'Dangerous. A 2-hour apply lag is a problem to fix, not a failover trigger. Failing over to a lagging standby without proving it has the redo risks data loss — and a failover has no simple rollback.' },
            { t: 'Restart the primary — the standby will catch up faster.', correct: false, fb: 'Wrong. The primary is not the problem: transport lag is zero, so the redo has arrived. Restarting the primary is an outage for no reason.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'The applying-side fix is in. The standby is catching up.',
          q: 'How do you prove the standby has caught up, and what must you decide before the window?',
          options: [
            { t: 'Watch apply lag in v$dataguard_stats until it reads 0 seconds, then decide — switchover or failover — with a clear reason and a rollback plan, before the window opens.', correct: true, fb: 'Correct. The lag capstone’s completion criteria are the runbook with verification steps for lag back to 0 seconds, and the module scenario requires the decision with a reason and a rollback plan before the window opens.' },
            { t: 'Assume it has caught up — the fix was applied, so the lag must be gone.', correct: false, fb: 'Wrong. The lag capstone requires verification steps that prove lag is back to 0 seconds. Assuming it is fixed is not proof.' },
            { t: 'Check the primary only — if the primary is healthy, the standby must be fine.', correct: false, fb: 'Wrong. The lag lives on the standby. The proof is the standby’s apply lag reading 0 seconds in v$dataguard_stats.' }
          ] }
      ],
      verification: 'Apply lag in v$dataguard_stats reads 0 seconds; the switchover-vs-failover decision is written with a reason and a rollback plan before the window opens.',
      review: 'Apply lag is a standby-side problem, and the diagnosis stayed on the applying side — transport lag zero, apply rate and real-time apply (standby redo logs), then proof that apply lag is back to 0 seconds before the window. The switchover-vs-failover decision comes after the lag is understood, with a reason and a rollback plan. A failover to a lagging standby is never the shortcut.' },
    { id: 'ms-instance-down', title: 'Database instance unavailable', severity: 'Sev 1 — database down', lesson: '#module-1',
      description: 'The database instance is down. SQL Developer cannot connect, and the listener is running — this is not the connectivity mission. The instance crashed; the alert log knows why.',
      environment: 'Single-instance Oracle 19c lab. The listener is up and lists the service oracle19c-pdb-lab on port 1521. The instance was up yesterday. A known-good backup exists.',
      symptoms: ['SQL Developer: connection failed — but the listener is running and lists the service.', 'The instance is down (no PMON / SMON).', 'The alert log has entries from the crash.'],
      diagnostics: ['Read the alert log — the crash reason and the last checkpoint.', 'Check the listener status (it lists the service, so the listener is not the problem).', 'Check the datafiles and control files are present.'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'SQL Developer: connection failed. The listener is running and lists the service. The instance is down.',
          q: 'What do you check first?',
          options: [
            { t: 'Read the alert log first — the crash reason decides everything that follows.', correct: true, fb: 'Correct. The alert log holds the crash reason and the last checkpoint. A down instance is a symptom; the alert log is the diagnosis.' },
            { t: 'Restore the database from backup — a down instance means the data is lost.', correct: false, fb: 'Wrong. A down instance is not data loss. The SQL Developer lab says the same about a failed connection: fix the cause before anything else — and a restore is the last resort, not the first step.' },
            { t: 'Reboot the host — that fixes most database problems.', correct: false, fb: 'Wrong. A reboot is a guess, not a diagnosis. Read the alert log before restarting anything.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'The alert log shows the crash: a background process failed and the instance went down. The datafiles and control files are present and intact.',
          q: 'What does the crash mean for the recovery?',
          options: [
            { t: 'The instance crashed but the files are intact — STARTUP mounts the database and recovers from the redo logs, then opens it. A restore is only needed if recovery fails.', correct: true, fb: 'Correct. A crash restart recovers from the redo logs — that is what instance recovery is. The control-file and datafile restores are for lost files, not for a crash.' },
            { t: 'STARTUP FORCE NOMOUNT and open with RESETLOGS immediately.', correct: false, fb: 'Wrong. RESETLOGS is for incomplete recovery and control-file restores, not a crash restart. Opening with RESETLOGS here discards redo for no reason.' },
            { t: 'The listener is the problem — reinstall it.', correct: false, fb: 'Wrong. The listener is running and lists the service. The problem is the instance, not the listener.' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'The cause is understood and the files are intact. Time to bring the instance back.',
          q: 'How do you bring it back safely?',
          options: [
            { t: 'STARTUP (mount, recover from the redo logs, open) and watch the alert log through the recovery — only if recovery fails do you reach for RMAN restore.', correct: true, fb: 'Correct. Let instance recovery do its job and watch it. The restore is the fallback, not the first action.' },
            { t: 'Open with RESETLOGS to skip the recovery — it is faster.', correct: false, dangerous: true, fb: 'Dangerous. RESETLOGS without a real need discards redo and can lose committed transactions. It is only for incomplete recovery — never a shortcut past a crash recovery.' },
            { t: 'Delete the alert log and restart — a clean log means a clean start.', correct: false, fb: 'Wrong. Deleting the alert log hides the crash evidence. The log is the record of what happened and what the recovery did.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'The instance is up and the database is open.',
          q: 'How do you prove the database is really back?',
          options: [
            { t: 'The alert log shows a clean open with recovery complete, the connection test succeeds, and SELECT SYSDATE FROM DUAL returns one row.', correct: true, fb: 'Correct. That is the lab’s verification exactly: the connection test succeeds and a query returns a row. Record the result.' },
            { t: 'The instance is up — that is enough.', correct: false, fb: 'Wrong. An instance can be up while the database is still mounted, not open. Verify the open and the query.' },
            { t: 'Ping the host — if it answers, the database is available.', correct: false, fb: 'Wrong. A ping proves the host is reachable on the network. It says nothing about the listener, the service or the database.' }
          ] }
      ],
      verification: 'The alert log shows a clean open with recovery complete; the connection test succeeds; SELECT SYSDATE FROM DUAL returns one row.',
      review: 'A down instance is not data loss — it is a crash, and the alert log knows why. The order was: read the alert log, confirm the files are intact, let STARTUP recover from the redo logs, and verify with the open and a query. RESETLOGS is never a shortcut past a crash recovery.' },
    { id: 'ms-high-cpu', title: 'High CPU utilisation — which query?', severity: 'Sev 2 — application slow', lesson: '#m3-cloudwatch',
      description: 'CloudWatch says CPU is high on the RDS instance, and users report the application is slow. CloudWatch tells you something is wrong and how bad it is — it does not tell you which query is responsible.',
      environment: 'RDS for Oracle instance (Module 3 lab). CloudWatch alarms are set (FreeStorageSpace, CPUUtilization, ReplicaLag). CloudWatch Database Insights is available — the current console experience for RDS.',
      symptoms: ['CloudWatch: CPUUtilization sustained high.', 'Users report the application is slow.', 'No single query has been identified yet.'],
      diagnostics: ['CloudWatch Database Insights — database load by wait event and dimension, and the Top SQL contributing to it.', 'The execution plan of the top SQL (Module 4).', 'v$sql by CPU time — the top SQL by CPU (on the lab database).'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'CloudWatch says CPU is high. No query has been identified yet.',
          q: 'What do you open first?',
          options: [
            { t: 'CloudWatch Database Insights — database load by wait event and dimension, and the Top SQL contributing to it. That is what tells you which query or wait is causing it.', correct: true, fb: 'Correct. The lesson’s working order is: CloudWatch tells you something is wrong and how bad it is; Database Insights tells you which query or wait is causing it; the execution plan tells you why.' },
            { t: 'Restart the RDS instance — high CPU always means the instance is broken.', correct: false, fb: 'Wrong. A restart is a guess that costs an outage and destroys the evidence. Identify the query first.' },
            { t: 'Increase the instance class immediately.', correct: false, fb: 'Wrong. Sizing up before identifying the query spends money on a problem that may be one bad query — and a bigger instance with the same bad query is still slow, just more expensive.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'Database Insights shows the load is dominated by DB CPU, and one SQL holds most of it.',
          q: 'What does DB CPU dominating tell you?',
          options: [
            { t: 'If DB CPU dominates, sessions are working — find the top SQL by CPU and tune it. If waits dominate, classify them first.', correct: true, fb: 'Correct. That is the Module 4 waits lesson exactly: DB time is DB CPU plus all waits. CPU dominating means the sessions are working — the fix is the top SQL by CPU.' },
            { t: 'High CPU means the storage is slow — check the disk first.', correct: false, fb: 'Wrong. CPU and I/O point at different fixes. Classify first: CPU dominating means work, not waiting on disk.' },
            { t: 'The top wait event is always the problem.', correct: false, fb: 'Wrong. The top event must be read with its share of DB time — the AWR lesson’s method is the largest share of DB time, not the first event on the list.' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'One SQL is identified as the top CPU consumer. Its plan has not been read yet.',
          q: 'How do you fix it?',
          options: [
            { t: 'Tune the one query the evidence points at — capture its plan, check its statistics, make one change only, and prove it with before-and-after numbers.', correct: true, fb: 'Correct. One query, one change, a before-and-after baseline recorded the same way. That is the tuning method from Module 4.' },
            { t: 'Kill every session using CPU — that frees the CPU immediately.', correct: false, dangerous: true, fb: 'Dangerous. Killing sessions indiscriminately kills real work and can leave in-flight transactions in an unknown state. The blocking lesson’s rule is the same here: fix the cause, not the sessions.' },
            { t: 'Add an index to every table the query touches.', correct: false, fb: 'Wrong. The reflex the lesson warns against: most bad tuning starts with “a full table scan is bad, add an index.” Read the plan first, and make one change only.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'The change is made. CPU is falling.',
          q: 'How do you prove the fix worked?',
          options: [
            { t: 'CPUUtilization falls back to its normal range, Database Insights shows the load gone, and the query’s before-and-after numbers (elapsed time, logical reads, plan) prove the fix.', correct: true, fb: 'Correct. The CloudWatch number, the Database Insights load, and the query’s own before-and-after baseline — three independent proofs, recorded the same way.' },
            { t: 'CPU is lower for five minutes — that is enough.', correct: false, fb: 'Wrong. Five minutes is not a baseline. Record the before and after the same way, with the median of more than one run.' },
            { t: 'The users stopped complaining — that is the proof.', correct: false, fb: 'Wrong. User reports are not measurements. A tuning claim without a before and after is an opinion.' }
          ] }
      ],
      verification: 'CPUUtilization is back in its normal range; Database Insights shows the load gone; the query’s before-and-after numbers (elapsed time, logical reads, plan) prove the fix.',
      review: 'CloudWatch tells you something is wrong and how bad it is; Database Insights tells you which query or wait is causing it; the execution plan tells you why. The order was: identify the top SQL by CPU, read its plan, make one change only, and prove it with a before-and-after baseline. Sizing up or killing sessions would have spent money or work without fixing the query.' },
    { id: 'ms-slow-sql', title: 'Slow SQL — 2 seconds to 2 minutes', severity: 'Sev 2 — application slow', lesson: '#module-4',
      description: 'One query went from 2 seconds to 2 minutes. The app team blames the database, the database team blames the app. The Module 4 scenario.',
      environment: 'Single-instance Oracle 19c lab. The query ran in 2 seconds yesterday and 2 minutes today, on the same data.',
      symptoms: ['One query went from 2 seconds to 2 minutes.', 'Nobody has yet shown which query is the expensive one.', 'The plan has not been read yet.'],
      diagnostics: ['SELECT … FROM v$sql ORDER BY elapsed_time DESC — the top SQL by elapsed time.', 'DBMS_XPLAN.DISPLAY_CURSOR with ALLSTATS LAST — E-Rows vs A-Rows per step.', 'last_analyzed and the stale flag for the table’s statistics.'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'One query went from 2 seconds to 2 minutes. Nobody has yet shown which query is the expensive one.',
          q: 'What do you do first?',
          options: [
            { t: 'Find the top SQL by elapsed time in v$sql (ORDER BY elapsed_time DESC) and confirm this query is the expensive one before tuning it.', correct: true, fb: 'Correct. The slow-query lab warns about tuning the wrong query: check v$sql elapsed time first and confirm this query is the expensive one. The AWR lab’s method is the same — start with the largest share of DB time.' },
            { t: 'Add an index to the tables the query touches — a slow query always needs an index.', correct: false, fb: 'Wrong. Adding an index before reading the plan is the reflex the lesson warns against: most bad tuning starts with “a full table scan is bad, add an index.” Find the culprit query with evidence first.' },
            { t: 'Blame the app team — the database was fast yesterday.', correct: false, fb: 'Wrong. Blame is not a diagnosis. The module scenario says the job is to find the culprit query with evidence — AWR, execution plan, wait events — fix it, and prove the fix with before and after numbers.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'v$sql confirms it: one SQL ID holds most of the elapsed time. The plan has not been read yet.',
          q: 'What do you capture next, and what are you looking for?',
          options: [
            { t: 'The plan with DBMS_XPLAN.DISPLAY_CURSOR using ALLSTATS LAST, and compare estimated rows (E-Rows) with actual rows (A-Rows) per step — a large gap means the optimizer’s guess about the data was wrong.', correct: true, fb: 'Correct. The plan-analysis topic says to read the plan with ALLSTATS LAST after the query has run, and a large gap between estimated and actual rows means the optimizer’s guess was wrong — usually because statistics are stale or missing.' },
            { t: 'The plan cost — the cost column proves whether the plan is good.', correct: false, fb: 'Wrong. Cost alone never proves a plan is good: it is the optimizer’s internal estimate, not a measurement. The evidence is estimated vs actual rows, logical reads, and elapsed time.' },
            { t: 'The alert log — a slow query always leaves an error there.', correct: false, fb: 'Wrong. A slow query is not an error and leaves no alert-log entry. The evidence is the plan (E-Rows vs A-Rows), the logical reads and the elapsed time.' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'The plan shows E-Rows 10 against A-Rows 100,000 on one step. The statistics for the table have not been checked.',
          q: 'What do you check, and what do you change?',
          options: [
            { t: 'Check last_analyzed and the stale flag; if the statistics are stale, gather them with DBMS_STATS, then make one change only and record the before and after numbers (elapsed time, logical reads, plan) the same way.', correct: true, fb: 'Correct. Stale statistics are the most common cause of a plan changing for no visible reason, and the check is last_analyzed and the stale flag. The tuning proof is the before/after baseline: the same query, the same data, one change, median of more than one run.' },
            { t: 'Drop the index the old plan used, so the optimizer is forced to pick a new one.', correct: false, dangerous: true, fb: 'Dangerous. Dropping an index in production without proof destroys the access path other queries depend on — and if the new plan is worse, the rollback is a rebuild under pressure. Change one thing with evidence, and keep the rollback (drop the new index) in hand.' },
            { t: 'Change the index and gather statistics at the same time, then re-run — two fixes are better than one.', correct: false, fb: 'Wrong. A comparison is only honest if one thing changed. The lab says to make one change only (an index, or fresh statistics — not both), re-run, and record the after numbers the same way.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'One change was made and the query was re-run.',
          q: 'How do you prove the tuning change actually helped?',
          options: [
            { t: 'The before/after baseline: the same query, the same data, one change, median of more than one run — elapsed time, logical reads, plan.', correct: true, fb: 'Correct. A comparison is only honest if one thing changed, and the lab requires the median of more than one run. A tuning claim without a before and after is an opinion.' },
            { t: 'One run after the change was faster — that is proof.', correct: false, fb: 'Wrong. One run is noise — caching, load and timing all vary. The lab requires the median of more than one run, recorded the same way.' },
            { t: 'The plan looks better — that is enough.', correct: false, fb: 'Wrong. A plan that looks better without measured numbers is an opinion. The proof is elapsed time, logical reads and the plan, before and after.' }
          ] }
      ],
      verification: 'The before/after baseline: the same query, the same data, one change, median of more than one run — elapsed time, logical reads, plan — all recorded the same way.',
      review: 'Slow-SQL diagnosis is evidence in order — top SQL by elapsed time in v$sql, the plan with E-Rows vs A-Rows (DISPLAY_CURSOR, ALLSTATS LAST), the statistics check (last_analyzed, stale flag), one change only, and a before/after baseline recorded the same way. A tuning claim without a before and after is an opinion — and dropping an index without proof is how a slow query becomes an outage.' },
    { id: 'ms-rds-failover', title: 'RDS failover — primary unreachable', severity: 'Sev 1 — database unreachable', lesson: '#m3-rds',
      description: 'The RDS primary is unreachable. Multi-AZ is on, so a synchronous standby waits in a different Availability Zone. RDS will fail over to it — but the failover is not instant, and the application must reconnect.',
      environment: 'RDS for Oracle instance with Multi-AZ on (Module 3 lab). The DNS endpoint stays the same across a failover. CloudWatch alarms are set (FreeStorageSpace, CPUUtilization, ReplicaLag).',
      symptoms: ['The application cannot reach the primary.', 'The RDS console shows the instance in a failover state (or the failover has completed).', 'Users see a short interruption, then the application reconnects — or it does not.'],
      diagnostics: ['aws rds describe-db-instances — the instance status and endpoint.', 'CloudWatch: CPUUtilization, FreeStorageSpace, DatabaseConnections, ReplicaLag.', 'The application connection string and the endpoint it uses.'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'The application cannot reach the primary. The console shows a failover in progress.',
          q: 'What do you check first?',
          options: [
            { t: 'Check the RDS console and the instance status first — is this a failover in progress, a failed instance, or a networking problem?', correct: true, fb: 'Correct. The status decides the response: a failover in progress means wait and verify; a networking problem means the security group; a failed instance means the recovery path. Check before you act.' },
            { t: 'Restore from a snapshot immediately — the database is lost.', correct: false, fb: 'Wrong. Multi-AZ failover is the designed path; a snapshot restore is a different recovery with data loss back to the snapshot point. Do not reach for the restore while the failover is working.' },
            { t: 'Restart the application servers — the database will follow.', correct: false, fb: 'Wrong. The database is the problem, not the application servers. Restarting them destroys the evidence of which connections failed and when.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'Multi-AZ is on. The standby is synchronous, in a different Availability Zone.',
          q: 'What does Multi-AZ actually do here — and what does it not do?',
          options: [
            { t: 'Multi-AZ keeps a synchronous standby in a different Availability Zone: on failure RDS fails over to it and the DNS endpoint stays the same, so applications reconnect without a configuration change — but the failover is not instant, there is a short interruption.', correct: true, fb: 'Correct. That is the lesson exactly: same endpoint, short interruption, synchronous standby. It protects against an Availability Zone or host failure only.' },
            { t: 'Failover is instant and no transaction is lost.', correct: false, fb: 'Wrong. The failover is not instant — there is a short interruption, and the application must reconnect. The standby is synchronous, so committed transactions are preserved, but the interruption is real.' },
            { t: 'Multi-AZ protects against a dropped table.', correct: false, fb: 'Wrong. Multi-AZ is high availability, not a backup: it does not protect against a dropped table, a bad deployment, a region-wide event or a logic error. Those need backups and snapshots.' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'The failover has completed. The new primary is up in the console.',
          q: 'What do you do now?',
          options: [
            { t: 'Let the managed failover complete, confirm the new primary in the console, verify the application reconnects through the same endpoint, then check ReplicaLag and the CloudWatch alarms.', correct: true, fb: 'Correct. Confirm the new primary, verify the application through the unchanged endpoint, then check the replication and alarms. The endpoint staying the same is what makes the reconnect work.' },
            { t: 'Delete the old primary’s snapshots before verifying the new primary works — they are taking up space.', correct: false, dangerous: true, fb: 'Dangerous. Deleting the recovery evidence before proving the new primary is good removes the rollback. Snapshots are the backup — verify first, clean up after, and only what you no longer need.' },
            { t: 'Point the application at the standby’s old address by hand.', correct: false, fb: 'Wrong. The endpoint stays the same across a failover — that is the point of it. Hand-editing connection strings is the wrong fix and breaks the next failover.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'The application has reconnected and is running against the new primary.',
          q: 'How do you prove the failover is complete and healthy?',
          options: [
            { t: 'The application is running against the new primary, the endpoint is unchanged, ReplicaLag is back to normal, and the failover is recorded with its timings.', correct: true, fb: 'Correct. Running application, unchanged endpoint, healthy replication, and the timings recorded — that is the verification and the incident record in one.' },
            { t: 'The console says the failover finished — that is enough.', correct: false, fb: 'Wrong. The console finishing the failover does not prove the application is working. Verify the application and the replication.' },
            { t: 'The application worked once — that is proof.', correct: false, fb: 'Wrong. One connection is not a verified service. Check the application, the endpoint and ReplicaLag together.' }
          ] }
      ],
      verification: 'The application is running against the new primary; the endpoint is unchanged; ReplicaLag is back to normal; the failover is recorded with its timings.',
      review: 'Multi-AZ failover is a managed action, not a manual one: the standby is synchronous, the endpoint stays the same, and the application reconnects after a short interruption. The order was: check the status, let the failover complete, verify the application through the unchanged endpoint, then check replication and alarms. Multi-AZ is high availability, not a backup — and the snapshots are the rollback, not the clutter.' },
    { id: 'ms-connectivity', title: 'Database connectivity failure — RDS unreachable', severity: 'Sev 2 — application cannot connect', lesson: '#m3-network',
      description: 'The application cannot reach RDS. The instance is healthy — most “the database is down” calls on RDS are networking calls: the security group, the subnet or the endpoint is wrong.',
      environment: 'RDS for Oracle instance (Module 3 lab) in a VPC: DB subnet group, security group on port 1521, endpoint in the console. The instance itself is running.',
      symptoms: ['The application cannot connect to the RDS endpoint.', 'The RDS console shows the instance as available.', 'No error has been read from the database itself — only “connection failed”.'],
      diagnostics: ['The security group: does it allow port 1521, and from which source?', 'The subnet placement and the DB subnet group.', 'The endpoint — is the application using the right one?'],
      stages: [
        { cat: 'process', label: 'Troubleshooting process', evidence: 'The application cannot connect. The console shows the instance as available.',
          q: 'What do you check first?',
          options: [
            { t: 'The security group first (does it allow port 1521, and from which source — the application or lab host only, never 0.0.0.0/0), then the subnet placement and the DB subnet group, then the endpoint.', correct: true, fb: 'Correct. That is the lesson’s order exactly: security group, subnet placement, endpoint. Most “the database is down” calls on RDS are networking calls.' },
            { t: 'Restore the database — a failed connection means the data is lost.', correct: false, fb: 'Wrong. A failed connection is usually a listener, network or service-name problem, not data loss. The instance is healthy in the console — the problem is the path to it.' },
            { t: 'Reboot the RDS instance.', correct: false, fb: 'Wrong. The instance is healthy. Rebooting it is an outage for no reason, and it does not fix a security group.' }
          ] },
        { cat: 'accuracy', label: 'Technical accuracy', evidence: 'The security group allows port 1521 — but only from the wrong source. The application host is not in the allowed range.',
          q: 'What does that tell you?',
          options: [
            { t: 'Most RDS connectivity failures are networking: security group, subnet placement, endpoint — in that order. The fix is the rule, not the database.', correct: true, fb: 'Correct. The instance is healthy; the path to it is not. The security group is the most common cause, and the source range is the detail that matters.' },
            { t: 'The database must be down — the console is lying.', correct: false, fb: 'Wrong. The console is not lying: the instance is available and the security group is the problem. Trust the evidence in order.' },
            { t: 'The password is wrong — change it.', correct: false, fb: 'Wrong. A wrong password gives an authentication error, not a connection failure. The evidence here is the security group rule.' }
          ] },
        { cat: 'safety', label: 'Safe recovery decisions', evidence: 'The cause is confirmed: the security group does not allow the application host on port 1521.',
          q: 'How do you fix it safely?',
          options: [
            { t: 'Fix the security group to allow port 1521 from the application host only, then re-test the connection.', correct: true, fb: 'Correct. The application host only — the least-privilege fix. Re-test the connection after the change.' },
            { t: 'Open the security group to 0.0.0.0/0 — that fixes every connection problem.', correct: false, dangerous: true, fb: 'Dangerous. Opening the database port to the whole internet “fixes” the connection by exposing the database to everyone. The lesson says never 0.0.0.0/0 — the rule allows the application host only.' },
            { t: 'Move the database to a public subnet so it is reachable.', correct: false, fb: 'Wrong. A public subnet is not the fix for a security-group rule — it makes the exposure worse. Fix the rule, not the network placement.' }
          ] },
        { cat: 'verification', label: 'Verification', evidence: 'The security group now allows the application host on port 1521.',
          q: 'How do you prove the connectivity is fixed — and still safe?',
          options: [
            { t: 'The application connects through the endpoint, the smoke tests pass, and the security group still allows port 1521 only from the application host.', correct: true, fb: 'Correct. The connection works and the rule is still least-privilege — both halves of the verification matter.' },
            { t: 'The connection worked once — that is enough.', correct: false, fb: 'Wrong. One connection is not a verified service — and it says nothing about whether the rule is still safe. Check the connection and the rule.' },
            { t: 'Ping the endpoint — if it answers, the database is available.', correct: false, fb: 'Wrong. A ping proves network reachability, nothing about the database. The proof is the application connecting and the smoke tests passing.' }
          ] }
      ],
      verification: 'The application connects through the endpoint; the smoke tests pass; the security group still allows port 1521 only from the application host.',
      review: 'On RDS, “the database is down” is usually a networking call: security group, subnet placement, endpoint — in that order. The order was: check the security group first, fix the rule to the application host only, then verify the connection and the rule together. Opening the port to the world is never the fix.' }
  );

  var MISSION_BY_ID = {};
  MISSIONS.forEach(function (m) { MISSION_BY_ID[m.id] = m; });

  // Score one mission from the options the learner picked (one per stage).
  // Correct = full category points; wrong = 0; dangerous = minus the
  // penalty. Total is clamped to 0..100. Returns the score, the per
  // category breakdown and how many dangerous actions were picked.
  function msScore(picks) {
    var breakdown = { process: 0, accuracy: 0, safety: 0, verification: 0 };
    var dangerous = 0;
    var total = 0;
    picks.forEach(function (pick) {
      var stage = pick.stage;
      if (!stage) return;
      if (pick.dangerous) { dangerous++; total -= MISSION_DANGER_PENALTY; }
      else if (pick.correct) {
        var pts = MISSION_POINTS[stage.cat] || 0;
        breakdown[stage.cat] += pts;
        total += pts;
      }
    });
    if (total < 0) total = 0;
    if (total > 100) total = 100;
    return { score: total, breakdown: breakdown, dangerous: dangerous };
  }

  var msRuntime = {};

  function msUpdateSummary() {
    var n = 0;
    MISSIONS.forEach(function (m) {
      if (state.missions && state.missions[m.id] && state.missions[m.id].completed) n++;
    });
    var s = document.getElementById('mission-summary');
    if (s) s.textContent = n + ' of ' + MISSIONS.length + ' missions completed.';
  }

  function renderMissions() {
    var list = document.getElementById('mission-list');
    if (!list) return;
    if (!state.missions || typeof state.missions !== 'object') state.missions = {};
    list.innerHTML = '';
    MISSIONS.forEach(function (m) {
      var art = el('article', 'sim-scenario ms-mission');
      art.setAttribute('data-mission', m.id);
      art.appendChild(el('h3', null, esc(m.title) + ' <span class="sim-badge">SIMULATION — not a live system</span>'));
      art.appendChild(el('p', null, '<strong>Severity:</strong> ' + esc(m.severity) + ' · <strong>Based on:</strong> <a href="' + m.lesson + '">' + esc(m.lesson.replace('#', '')) + '</a>'));
      art.appendChild(el('p', null, esc(m.description)));
      art.appendChild(el('p', null, '<strong>Environment:</strong> ' + esc(m.environment)));
      var sym = el('ul', 'ms-symptoms');
      m.symptoms.forEach(function (s) { sym.appendChild(el('li', null, esc(s))); });
      art.appendChild(el('p', null, '<strong>Initial symptoms:</strong>'));
      art.appendChild(sym);
      art.appendChild(el('p', null, '<strong>Diagnostic commands available:</strong>'));
      var diag = el('ul', 'ms-diagnostics');
      m.diagnostics.forEach(function (d) { diag.appendChild(el('li', null, '<code>' + esc(d) + '</code>')); });
      art.appendChild(diag);
      art.appendChild(el('p', 'hint', 'Scoring: technical accuracy 40 · safe recovery decisions 30 · troubleshooting process 20 · verification 10. A dangerous action costs 15 points.'));
      var status = el('p', 'sim-status hint');
      status.setAttribute('aria-live', 'polite');
      art.appendChild(status);
      var body = el('div', 'sim-body');
      art.appendChild(body);
      var start = el('button', 'quiz-btn sim-start', 'Start mission');
      start.type = 'button';
      start.addEventListener('click', function () { msStart(m, art, body, status, start); });
      art.appendChild(start);
      list.appendChild(art);
      msUpdateStatus(m, status);
    });
    msUpdateSummary();
  }

  function msUpdateStatus(m, statusEl) {
    if (!statusEl) return;
    var r = state.missions && state.missions[m.id];
    statusEl.textContent = (r && r.completed)
      ? ('Completed — best score ' + r.score + ' / 100' + (r.dangerous ? (' · ' + r.dangerous + ' dangerous action' + (r.dangerous === 1 ? '' : 's') + ' taken') : ' · no dangerous actions') + (r.date ? ' (' + r.date.slice(0, 10) + ')' : '') + '.')
      : 'Not completed yet.';
  }

  function msStart(m, art, body, statusEl, startBtn) {
    msRuntime[m.id] = { stage: 0, picks: [], stageDone: false };
    startBtn.hidden = true;
    msRenderStage(m, art, body, statusEl, startBtn);
  }

  function msRenderStage(m, art, body, statusEl, startBtn) {
    var rt = msRuntime[m.id];
    body.innerHTML = '';
    if (rt.stage >= m.stages.length) return;
    var st = m.stages[rt.stage];
    var stageEl = el('div', 'sim-stage');
    stageEl.appendChild(el('p', 'sim-step', '<strong>Decision ' + (rt.stage + 1) + ' of ' + m.stages.length + ' — ' + esc(st.label) + ' (' + MISSION_POINTS[st.cat] + ' points).</strong>'));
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
        rt.stageDone = true;
        rt.picks.push({ mission: m.id, stage: st, correct: !!opt.correct, dangerous: !!opt.dangerous });
        if (opt.dangerous) {
          fb.innerHTML = '<p class="quiz-verdict quiz-wrong"><strong>Dangerous action — 15 points lost.</strong> ' + esc(opt.fb) + '</p>';
        } else if (opt.correct) {
          fb.innerHTML = '<p class="quiz-verdict quiz-correct"><strong>Correct — +' + MISSION_POINTS[st.cat] + ' points.</strong> ' + esc(opt.fb) + '</p>';
        } else {
          fb.innerHTML = '<p class="quiz-verdict quiz-wrong"><strong>Not the right step.</strong> ' + esc(opt.fb) + '</p>';
        }
        Array.prototype.slice.call(optsBox.querySelectorAll('button')).forEach(function (x) { x.disabled = true; });
        var next = el('button', 'quiz-btn sim-next', rt.stage + 1 >= m.stages.length ? 'Finish — see the debrief and score' : 'Continue to decision ' + (rt.stage + 2));
        next.type = 'button';
        next.addEventListener('click', function () {
          rt.stage++;
          rt.stageDone = false;
          if (rt.stage >= m.stages.length) msFinish(m, art, body, statusEl, startBtn);
          else msRenderStage(m, art, body, statusEl, startBtn);
        });
        stageEl.appendChild(next);
      });
      optsBox.appendChild(b);
    });
    stageEl.appendChild(optsBox);
    stageEl.appendChild(fb);
    body.appendChild(stageEl);
  }

  function msFinish(m, art, body, statusEl, startBtn) {
    var rt = msRuntime[m.id];
    var result = msScore(rt.picks);
    body.innerHTML = '';
    var deb = el('div', 'sim-debrief');
    deb.appendChild(el('p', 'quiz-verdict ' + (result.score >= 70 ? 'quiz-correct' : 'quiz-wrong'), '<strong>Mission complete — ' + result.score + ' / 100.</strong>' + (result.dangerous ? ' ' + result.dangerous + ' dangerous action' + (result.dangerous === 1 ? '' : 's') + ' taken — each cost 15 points.' : ' No dangerous actions.')));
    var bd = el('ul', 'ms-breakdown');
    bd.appendChild(el('li', null, 'Technical accuracy: ' + result.breakdown.accuracy + ' / 40'));
    bd.appendChild(el('li', null, 'Safe recovery decisions: ' + result.breakdown.safety + ' / 30'));
    bd.appendChild(el('li', null, 'Troubleshooting process: ' + result.breakdown.process + ' / 20'));
    bd.appendChild(el('li', null, 'Verification: ' + result.breakdown.verification + ' / 10'));
    deb.appendChild(bd);
    deb.appendChild(el('p', null, '<strong>Verification:</strong> ' + esc(m.verification)));
    deb.appendChild(el('p', null, '<strong>Post-incident review:</strong> ' + esc(m.review)));
    deb.appendChild(el('p', null, '<a href="' + m.lesson + '">Back to the module this mission is based on</a>'));
    body.appendChild(deb);
    if (!state.missions) state.missions = {};
    var prev = state.missions[m.id];
    var best = prev && prev.completed ? Math.max(prev.score, result.score) : result.score;
    state.missions[m.id] = { completed: true, score: best, breakdown: result.breakdown, dangerous: result.dangerous, date: new Date().toISOString() };
    save(state);
    msUpdateStatus(m, statusEl);
    msUpdateSummary();
    startBtn.hidden = false;
    startBtn.textContent = 'Run this mission again';
  }

  // ==========================================================================
  // === WORKSTREAM D — GLOBAL SEARCH (2026-11-29) ===
  // One search box in the sidebar (plus / or Ctrl+K to focus). The index
  // is built at load from the page itself — lesson headings, the command
  // reference, glossary terms, interview questions, resources, simulator
  // and mission titles, playground exercises — so it can never go stale
  // against the content. Results link to existing anchors; the sidebar
  // navigation is untouched. Keyboard: / or Ctrl+K focuses, ArrowUp /
  // ArrowDown move through results, Enter navigates, Escape closes.
  // ==========================================================================

  var SEARCH_MAX_RESULTS = 8;

  // Word-based matching: a query word matches a haystack token if it is
  // the whole token or a prefix of it ("backup" matches "backups", "lag"
  // matches "lag"). Plain substring matching was wrong here: "FRA" matched
  // "Infrastructure" in unrelated resource titles.
  function searchTokens(s) {
    return s.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 0; });
  }
  function wordMatches(tokens, q) {
    return tokens.some(function (t) { return t === q || t.indexOf(q) === 0; });
  }

  function buildSearchIndex() {
    var items = [];
    function add(type, title, href, text) {
      if (!title) return;
      items.push({ type: type, title: title, href: href, tokens: searchTokens(title + ' ' + (text || '')), titleTokens: searchTokens(title) });
    }
    // Lessons: the heading text is the signal (a section-prefix snippet
    // made every heading in a module match the module's intro words).
    document.querySelectorAll('main section.card').forEach(function (sec) {
      var id = sec.id;
      if (!id) return;
      sec.querySelectorAll('h2, h3, h4').forEach(function (h) {
        var t = h.textContent.replace(/\s+/g, ' ').trim();
        if (!t) return;
        // A heading inside a rendered lesson links to its own anchor (the
        // lesson section id, or the lesson shell for the title), so a
        // search result lands on the lesson, not the top of its module.
        // Outside a lesson, a heading whose id is a real content anchor
        // (the h4 topic headings, e.g. m1-fra) links to itself for the
        // same reason — the old code sent every such result to the top of
        // its module. Headings whose id is only the section's own title
        // label (ids ending in "-title", e.g. lab-notebook-title) keep the
        // section link, so "Lab notebook" still lands on #lab-notebook.
        var anchor = id;
        var lessonShell = h.closest ? h.closest('.lesson-page') : null;
        if (lessonShell) anchor = h.id || lessonShell.id;
        else if (h.id && h.id.slice(-6) !== '-title') anchor = h.id;
        add('Lesson', t, '#' + anchor, '');
      });
    });
    // Commands (JS data — the reference itself).
    COMMANDS.forEach(function (c) {
      add('Command', c.name, '#command-reference', c.syntax + ' ' + c.purpose + ' ' + c.module + ' ' + c.env);
    });
    // Glossary terms (static HTML).
    document.querySelectorAll('.glossary-list dt').forEach(function (dt) {
      var dd = dt.nextElementSibling;
      add('Glossary', dt.textContent.trim(), '#glossary', dd ? dd.textContent : '');
    });
    // Interview questions (static HTML, including the new Automation set).
    document.querySelectorAll('.interview-q summary').forEach(function (s) {
      add('Interview', s.textContent.trim(), '#interview-prep', s.parentNode.textContent.replace(/\s+/g, ' ').slice(0, 300));
    });
    // Resources (static HTML).
    document.querySelectorAll('.resource-list a').forEach(function (a) {
      add('Resource', a.textContent.trim(), '#resources', a.parentNode.textContent);
    });
    // Simulator + Mission Center titles.
    SIMULATOR.forEach(function (sc) { add('Simulator', sc.title, '#simulator', sc.setup); });
    MISSIONS.forEach(function (m) { add('Mission', m.title, '#missions', m.description); });
    // Playground exercises.
    PG_EXERCISES.forEach(function (e) { add('Playground', e.title, '#playground', e.task); });
    PG_EXAMPLES.forEach(function (e) { add('Playground', e.title, '#playground', e.note); });
    return items;
  }

  function searchIndex(items, q) {
    var words = searchTokens(q);
    if (!words.length) return [];
    var scored = [];
    items.forEach(function (it) {
      var ok = words.every(function (w) { return wordMatches(it.tokens, w); });
      if (!ok) return;
      var titleScore = words.every(function (w) { return wordMatches(it.titleTokens, w); }) ? 0 : 1;
      scored.push({ it: it, rank: titleScore });
    });
    scored.sort(function (a, b) { return a.rank - b.rank; });
    // Cap 2 per type so one kind of result cannot squeeze every other
    // kind out of the 8 slots (a query like "FRA" matches lessons,
    // glossary, interview, missions and playground titles alike).
    var perType = {};
    var out = [];
    scored.forEach(function (s) {
      var n = perType[s.it.type] || 0;
      if (out.length < SEARCH_MAX_RESULTS && n < 2) { out.push(s.it); perType[s.it.type] = n + 1; }
    });
    if (out.length < SEARCH_MAX_RESULTS) {
      scored.forEach(function (s) {
        if (out.length >= SEARCH_MAX_RESULTS) return;
        if (out.indexOf(s.it) === -1) out.push(s.it);
      });
    }
    return out;
  }

  function initGlobalSearch() {
    var input = document.getElementById('globalSearch');
    var panel = document.getElementById('globalSearchResults');
    if (!input || !panel) return;
    var items = buildSearchIndex();
    var results = [];
    var active = -1;

    function close() {
      panel.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      results = [];
      active = -1;
    }
    function render() {
      panel.innerHTML = '';
      if (!results.length) {
        var none = el('p', 'search-empty', 'No matches — try a shorter word, for example “backup”, “lag” or “FRA”.');
        panel.appendChild(none);
      }
      results.forEach(function (it, i) {
        var b = el('button', 'search-result' + (i === active ? ' search-active' : ''), '');
        b.type = 'button';
        b.id = 'search-result-' + i;
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', i === active ? 'true' : 'false');
        b.innerHTML = '<span class="search-type">' + esc(it.type) + '</span> ' + esc(it.title);
        b.addEventListener('click', function () { go(it); });
        panel.appendChild(b);
      });
      panel.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      if (active >= 0) input.setAttribute('aria-activedescendant', 'search-result-' + active);
      else input.removeAttribute('aria-activedescendant');
    }
    function go(it) {
      close();
      input.value = '';
      if (it.href) window.location.hash = it.href;
      if (isMobileNav()) closeDrawer();
      var target = document.querySelector(it.href);
      if (target) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    }
    input.addEventListener('input', function () {
      var q = input.value.trim();
      if (q.length < 2) { close(); return; }
      results = searchIndex(items, q);
      active = -1;
      render();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (panel.hidden) return;
        e.preventDefault();
        var dir = e.key === 'ArrowDown' ? 1 : -1;
        active = results.length ? (active + dir + results.length) % results.length : -1;
        render();
      } else if (e.key === 'Enter') {
        if (active >= 0 && results[active]) { e.preventDefault(); go(results[active]); }
        else if (results.length === 1) { e.preventDefault(); go(results[0]); }
      } else if (e.key === 'Escape') {
        close();
        input.blur();
      }
    });
    input.addEventListener('blur', function () {
      // Let a click on a result land before the panel closes.
      setTimeout(function () { if (document.activeElement !== input) close(); }, 150);
    });
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        if (isMobileNav()) openDrawer();
        input.focus();
        input.select();
      }
    });
  }

  // ==========================================================================
  // === WORKSTREAM D — INTERVIEW PREP UPGRADE (2026-11-29) ===
  // The questions themselves are untouched (static HTML, now tagged with
  // data-topic per question). This adds: topic filter chips, a random
  // question picker, and a per-question “Confident” mark stored in
  // state.interview (new top-level key only): { qid: { confident } }.
  // qid is a slug of the question text, so it is stable across loads.
  // ==========================================================================

  function interviewQid(summaryText) {
    return summaryText.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  }

  function initInterviewUpgrade() {
    var section = document.getElementById('interview-prep');
    if (!section) return;
    if (!state.interview || typeof state.interview !== 'object') state.interview = {};
    var questions = Array.prototype.slice.call(section.querySelectorAll('.interview-q'));
    if (!questions.length) return;

    // Confident toggle on every question (button added after the model
    // answer; state survives reloads).
    questions.forEach(function (q) {
      var summary = q.querySelector('summary');
      if (!summary) return;
      var qid = interviewQid(summary.textContent);
      q.setAttribute('data-qid', qid);
      var btn = el('button', 'interview-confident', '');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', (state.interview[qid] && state.interview[qid].confident) ? 'true' : 'false');
      function paint() {
        var conf = !!(state.interview[qid] && state.interview[qid].confident);
        btn.textContent = conf ? '✓ Confident — can answer out loud' : 'Mark as confident';
        btn.setAttribute('aria-pressed', conf ? 'true' : 'false');
        btn.classList.toggle('is-confident', conf);
      }
      btn.addEventListener('click', function () {
        var conf = !(state.interview[qid] && state.interview[qid].confident);
        if (!state.interview[qid]) state.interview[qid] = {};
        state.interview[qid].confident = conf;
        save(state);
        paint();
        updateInterviewCounts();
      });
      paint();
      q.appendChild(btn);
    });

    var countEl = document.getElementById('interview-count');
    function updateInterviewCounts() {
      if (!countEl) return;
      var total = questions.length;
      var conf = 0;
      questions.forEach(function (q) {
        var qid = q.getAttribute('data-qid');
        if (state.interview[qid] && state.interview[qid].confident) conf++;
      });
      countEl.textContent = conf + ' of ' + total + ' questions marked confident. Filter by topic above, or use “Random question” for mock practice.';
    }

    // Topic filter chips: hide questions (and any heading whose questions
    // are all hidden) that do not match the chosen topic.
    var chips = document.getElementById('interviewFilters');
    function applyFilter(topic) {
      questions.forEach(function (q) {
        q.hidden = topic !== 'all' && q.getAttribute('data-topic') !== topic;
      });
      section.querySelectorAll('h3').forEach(function (h) {
        var next = h.nextElementSibling;
        var anyVisible = false;
        while (next && next.tagName !== 'H3') {
          if (next.classList && next.classList.contains('interview-q') && !next.hidden) anyVisible = true;
          next = next.nextElementSibling;
        }
        h.hidden = !anyVisible && topic !== 'all';
      });
      if (chips) {
        chips.querySelectorAll('.chip').forEach(function (c) {
          c.classList.toggle('chip-active', c.getAttribute('data-filter') === topic);
        });
      }
      updateInterviewCounts();
    }
    if (chips) {
      chips.querySelectorAll('.chip').forEach(function (c) {
        c.addEventListener('click', function () { applyFilter(c.getAttribute('data-filter')); });
      });
    }

    // Random question: pick one visible question, open it, scroll to it.
    var randomBtn = document.getElementById('interviewRandom');
    if (randomBtn) {
      randomBtn.addEventListener('click', function () {
        var visible = questions.filter(function (q) { return !q.hidden; });
        if (!visible.length) return;
        var pick = visible[Math.floor(Math.random() * visible.length)];
        pick.open = true;
        pick.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var sum = pick.querySelector('summary');
        if (sum) sum.focus();
      });
    }

    updateInterviewCounts();
  }

  // ---- Phase 7 init (runs after the existing wiring, before updateProgress). ----
  renderKnowledgeChecks();
  renderAssessments();
  initGlossaryFilter();
  renderCommandReference();
  renderSimulator();
  initPortfolio();
  initWorkstreamC();
  // ---- Workstream D init (2026-11-29). Missions render before the search
  // index is built, so mission titles are searchable. ----
  initPlayground();
  renderMissions();
  initGlobalSearch();
  initInterviewUpgrade();

  updateProgress();
})();
