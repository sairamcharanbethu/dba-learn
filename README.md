# Oracle DBA to Cloud DBA — Self-Paced Workshop

Anonymous, self-paced workshop. No personal info, no employers, no locations, no dates, no pay figures, no job tracker.

## What it contains

- Module 1 — RMAN and Recovery Deep Dive
- Module 2 — High Availability: Data Guard, RAC, ASM
- Module 3 — Cloud DBA: AWS RDS Oracle, OCI, Migration
- Module 4 — Performance, Security and Automation
- Final Capstone — combine the 4 runbooks into one portfolio, plus 3 mock interviews with a scoring rubric

Each module has: a real-world scenario, what to learn, how to learn, embedded videos, commands to run with expected output, lab exercises, a capstone project with acceptance criteria, and interview questions.

## Lab

Learners use their own local Oracle 19c lab — a CDB + PDB with names they choose (this workshop uses the example names `LABCDB` for the CDB and `oracle19c-pdb-lab` for the PDB / service), listener on 1521, on a host they control (example hostnames: `oracle-lab-host` or `db-host.example.internal`).

- SQL Developer connection to your own host, as `LAB_USERNAME`, service `oracle19c-pdb-lab`
- AWS RDS for Oracle for the cloud labs (paid — RDS for Oracle is not in the AWS Free Tier)

The site uses only generic example names. No personal hostnames, private connection details, passwords, tokens, or secrets are in the site. Learners should store their own credentials securely (password manager or Oracle wallet) and never commit secrets to a public repository.

## Videos

Embedded with youtube-nocookie embeds, plus a "Watch on YouTube" link for each video. No other video IDs are in the site.

## Progress

All state is stored in the browser only, under one localStorage key: `dba-workshop-v2`. No backend, no login, no external JS or CDN.

## Run locally

```bash
# from the site directory
python3 -m http.server 8000
# open http://localhost:8000/
```

## Deploy

Static nginx image:

```dockerfile
FROM nginx:alpine
COPY . /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Parent handles the deploy. Do not deploy from here.

## Change log — Phase 3 (Oracle technical accuracy and licensing audit, 2026-11-29)

All corrections verified against official Oracle Database 19c documentation and AWS documentation. No prices quoted anywhere — pricing is linked only. Progress total is now 46 tasks (was 45): one new lab task added (`m1-lost-spfile`).

- **Licensing (AUD-002):** added a visible Diagnostics Pack / Tuning Pack note in Module 4 (AWR, ADDM, ASH = Diagnostics Pack; SQL Tuning Advisor = Tuning Pack, which also requires Diagnostics Pack), linked to the Oracle Database 19c Licensing Information guide, with a reminder in the AWR lab task. No legal conclusions.
- **Control-file recovery (AUD-004):** added SET DBID branching — required with no recovery catalog (RMAN needs the DBID to locate the autobackup), not needed with a catalog (except when the database name is not unique in it); added the direct `RESTORE CONTROLFILE FROM 'filename'` alternative (alert log records autobackup locations), the surviving-multiplexed-copy shortcut, and the always-required RECOVER + OPEN RESETLOGS rules.
- **SPFILE recovery (AUD-004):** added a full SPFILE recovery lab — Path A from autobackup (SET DBID, STARTUP FORCE NOMOUNT, RESTORE SPFILE FROM AUTOBACKUP, restart), Path B `CREATE SPFILE FROM MEMORY` while the instance is running, Path C rebuild a PFILE from the alert-log parameter listing then `CREATE SPFILE FROM PFILE` — with commands, environments, expected output, verification queries, and new checkbox task `m1-lost-spfile`.
- **Cloud cost (AUD-005):** added a "Cost — read before you create anything" section in Module 3 listing billable resources per cloud lab (compute, storage, backups/snapshots, data transfer, Oracle licensing), a License Included vs BYOL explanation (LI = SE2 only, licence in the hourly rate; BYOL = your own licences, SE2 and Enterprise Edition, EE is BYOL only), and links to the official RDS for Oracle pricing page and FAQs. Kept the "not in the AWS Free Tier" warnings.
- **AWR example (AUD-016):** removed the Waits value (and Avg wait) from the DB CPU row in the Module 4 AWR example — DB CPU has no wait count in a real AWR report. Added "(ms)" to the Avg wait header to match real AWR output.
- **Datafile recovery output:** corrected the expected output of `ALTER DATABASE DATAFILE 5 ONLINE` in RMAN from "datafile 5 is online" to "Statement processed", which is what RMAN actually prints.
- **DGMGRL output (Module 2):** corrected the SHOW CONFIGURATION example — "Databases:" is "Members:" in real output, with the "Fast-Start Failover" and "Configuration Status: SUCCESS" lines — and split the VALIDATE DATABASE output into its own block, since "Ready for Switchover: Yes" comes from VALIDATE DATABASE, not SHOW CONFIGURATION.
- **References:** added an "Official references" list to each module (title, 19c version, direct URL, relevance). Every URL was verified to return HTTP 200 before inclusion.

## Change log — Remediation (2026-11-29)

Targeted technical correction pass on the live site. No redesign, no curriculum rewrite, no content removed. All verification is documentation-based — no command was executed against a real Oracle database.

- **FRA view (item 2):** `V$RECOVERY_FILE_DEST_INFO` is not in the Oracle 19c Database Reference; every occurrence (13: Module 1 FRA lesson query, FRA lab steps, three interview model answers, portfolio checklist, knowledge-check option, command-reference entry, three simulator texts) now uses `V$RECOVERY_FILE_DEST` with the documented columns `name, space_limit, space_used, space_reclaimable, number_of_files` (https://docs.oracle.com/en/database/oracle/oracle-database/19/refrn/V-RECOVERY_FILE_DEST.html). Zero occurrences of the old view remain.
- **RMAN PDB recovery (item 4):** the two-string `SQL 'pdb' 'ALTER DATABASE DATAFILE n ONLINE'` form is removed everywhere (Module 1 commands block, lost-datafile lab detail, interview model answer, command-reference entry, this README's QA-002 note). The 19c RMAN reference documents only `SQL 'statement'` (single string), so the verified workflow is now the 7-step sequence: RMAN at the CDB root (`rman target /`), identify the file in `v$datafile` in the PDB, take it offline in the PDB (SQL*Plus, PDB service), `RESTORE DATAFILE n` and `RECOVER DATAFILE n` at the root, bring it online in the PDB (SQL*Plus, PDB service — prints "Database altered."), verify the file is ONLINE and a query against the tablespace succeeds. Disposable PDB, validated backup first. The earlier claim that the two-string form was verified against Oracle's Data Recovery Advisor repair script was incorrect and is corrected here.
- **AWS monitoring (item 3):** Performance Insights reached end of life July 31, 2026; the site now teaches CloudWatch Database Insights as the current console experience (Module 3 objectives, CloudWatch lesson, Multi-AZ lab, two interview model answers, knowledge-check question and answer, task label, capability matrix, glossary, resource descriptions). The lesson covers Standard vs Advanced modes, database load by wait event and dimension, Top SQL, wait events, CloudWatch metrics and alarms, RDS for Oracle compatibility, and cost (Standard: detailed metrics free up to 7 days, paid retention 1–24 months; Advanced: 1–24 months included at no additional cost) — no prices invented, linked to the AWS pricing page. "Performance Insights" is retained only in the one place it remains relevant: the lesson notes that Performance Insights counter metrics can still be imported into CloudWatch and its APIs remain for that. Official doc: https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/Database-Insights.html.
- **Progress logic (item 1):** NOT REPRODUCED — the jsdom probe on the real app.js at fresh load shows 0%, 0/54, 54 remaining, workshop banner hidden and all five module badges hidden; the conditions (`hidden = !(total > 0 && done === total)`) are correct and no CSS rule overrides `[hidden]`. The full 0/53/54/uncheck/refresh/reset matrix was run in jsdom and passed (see REMEDIATION-TEST.js). As hardening only, styles.css now has a `[hidden] { display: none !important; }` rule so no future author rule can override the hidden attribute.
- **Global audit (item 5):** every v$ view used in the site's SELECT statements was checked against the 19c Database Reference; see REMEDIATION-REPORT.md for the per-view verdicts and any fixes applied. The audit found five further errors, all fixed in this pass: `dba_ind_columns` used non-existent columns `name`/`position` (now `index_name, column_position, column_name`); DBTIMEZONE was tied to the wrong timestamp type in three places (it is the database time zone for TIMESTAMP WITH LOCAL TIME ZONE only, not TIMESTAMP WITH TIME ZONE); Maximum Availability was described as "stalling the primary" in eight places (it pauses commits only until NET_TIMEOUT, then continues — it does not shut down; only Maximum Protection shuts the primary down); the control-file interview answer omitted SET DBID from its own headline sequence; and the AWR example's `db file sequential read` average wait was 0.04 ms where 12.4 s / 340 waits = 36.5 ms. Advisory fixes: the duplicate RAC-patching interview question is now Exadata-specific; the second RAC-eviction question now answers *why* Clusterware is checked first; the trace lab uses `DBMS_SESSION.SET_SQL_TRACE` (ALTER SESSION SET SQL_TRACE is deprecated, retained for backward compatibility); the control-file answer's garbled opening sentence is fixed; and the audit knowledge check and lesson now name the supplied `ORA_ACCOUNT_MGMT` policy (CREATE/ALTER/DROP USER, CREATE/ALTER/DROP ROLE, SET ROLE, GRANT, REVOKE — not enabled by default).

## Change log — Phase 9 (Final QA, accessibility, performance and production readiness, 2026-11-29)

Full production-readiness QA pass; see the Phase 9 test report for the per-issue record (QA-001…). Fixes in this phase, all verified locally (jsdom suites re-run: Phase 6 suite 62/62, Phase 7 suite 81/81, plus new Phase 9 checks for reset, assessment edge cases and command-reference copy):

- **PDB datafile recovery (QA-002, High — corrected in remediation, 2026-11-29):** the ONLINE step of a PDB datafile must run in the PDB, not the CDB root. It now runs in SQL*Plus connected to the PDB service (`ALTER DATABASE DATAFILE n ONLINE`, which prints "Database altered."). The earlier `SQL 'pdb' 'ALTER DATABASE DATAFILE n ONLINE'` form has been removed everywhere: the 19c RMAN reference documents only the single-string `SQL 'statement'` form, and the earlier claim that the two-string form was verified against Oracle's Data Recovery Advisor repair script was incorrect. RESTORE / RECOVER stay at the root.
- **Expected-output wording (QA-003, Medium):** control-file restore now shows the real RMAN line `channel ORA_DISK_1: control file restore from AUTOBACKUP complete` (was the paraphrase "control file restored"); SPFILE restore now includes `channel ORA_DISK_1: SPFILE restore from AUTOBACKUP complete`; `v$dataguard_stats` lag values now show the real `+00 00:00:00` interval format (was `00 00:00:00`) in the Module 2 example, the Module 2 assessment and the two Data Guard simulator scenarios.
- **Naming consistency (QA-004, Low):** DGMGRL examples use `labdb` (was `LABDB`) to match the SHOW CONFIGURATION / VALIDATE DATABASE output in the same sections.
- **Command reference copy (QA-005, Medium):** the 32 command-reference examples now each have a working Copy button (same copy path as the 52 static code blocks).
- **Responsive (QA-006, Low):** inline `code` now wraps long unbroken tokens (`overflow-wrap: anywhere`) so a 43-character identifier cannot overflow a 390 px card. Long lines inside `<pre>` blocks still scroll horizontally inside the block, by design.
- **Accessibility (QA-007, Low):** the skip link target (`#overview`) is now focusable (`tabindex="-1"`). Contrast of every text/background pair in the palette was computed and passes WCAG AA (lowest: white on the green continue button, 5.37:1).
- **SEO:** canonical link and Open Graph tags added to `index.html`; new `sitemap.xml` (single URL `https://learn.ssmedia.ca/`) and `robots.txt` (allow all). The meta description was already present.
- **Robustness (QA-008, Low):** the simulator status line no longer throws if a stored simulator result has no date.
- **Content counts re-verified:** 54 tasks in the registry = 54 checkboxes; 23 lab duration estimates sum to exactly 1,230 minutes (the dashboard's "about 20½ hours" lower-bound estimate); all 48 unique external targets return HTTP 200; 9 youtube-nocookie embeds, all 200.

Not tested in a real browser (no live-browser tooling in this environment): 390 px phone render, browser console, keyboard-only walkthrough, and the clipboard fallback path (textarea + `execCommand`) — all recorded as NOT TESTED in the Phase 9 report, with the strongest static analysis done instead. No live-lab execution of any command was performed; the carried-forward items that could not be verified from an official source stay flagged.

## Change log — Phase 7 (Interactive learning, assessments and portfolio, 2026-11-29)

All interactive features are plain JavaScript and CSS, no external libraries. State stays in the browser only, under the same localStorage key `dba-workshop-v2`, in separate buckets so lab progress (`tasks`) is never mixed with quiz progress.

- **Knowledge checks:** the 17 written knowledge-check blocks (51 questions) are now interactive multiple-choice questions (49) with two kept as written reflection prompts where the page gives no single unambiguous answer. Every submitted answer reveals the correct answer, explains why it is correct, explains why each distractor is wrong, and links back to the lesson. Answers persist per question.
- **Module assessments:** one 5-question assessment per module (fresh questions, not the knowledge checks), pass mark 4 out of 5 (80%). Results persist in the `quizzes` bucket, are reviewable with explanations after submitting, and are shown separately from lab progress on the dashboard. Opening an assessment saves nothing.
- **Glossary:** the 26-term starter glossary is searchable with a live client-side filter and a "no terms match" state. No definitions added or changed.
- **Command reference:** a searchable library of 32 commands already on the page (RMAN, SQL, DGMGRL, AWS CLI, shell, Data Pump, asmcmd), each with purpose, syntax, environment, privileges, safe example, expected behaviour, common errors and an official reference already cited in the modules. No new commands, no new URLs.
- **Incident simulator:** 7 scenarios (RMAN backup failure, database unavailable, Data Guard transport lag, Data Guard apply lag, blocking session, tablespace exhaustion, slow SQL). The learner picks diagnostic steps in order and interprets the evidence shown; feedback per step, final debrief, best score saved. The whole section is labelled as a simulator, not a live database environment.
- **Interview preparation:** the workshop's existing interview questions reorganised into 9 categories (recruiter screening, Oracle fundamentals, RMAN and recovery, Data Guard, RAC and ASM, Cloud DBA, performance tuning, security, production incident response) with concise model answers from page content. The "What NOT to claim" rule is repeated in the section. The cumulative-vs-differential incremental backup question now has a model answer (added after this phase — differential level 1 = blocks changed since the most recent level 0 or level 1, the default; cumulative level 1 = blocks changed since the most recent level 0).
- **Portfolio builder:** 8 artifacts (recovery runbook, backup strategy document, incident report, Data Guard health-check report, migration plan, cutover and rollback plan, performance tuning case study, architecture diagram), each with contents, the lab/capstone tasks that feed it, and a 5-item checklist that ticks and persists. Every artifact labels its evidence Class A (lab), B (paid cloud lab) or C (simulation / plan).

## Cache policy (2026-11-29)

- `nginx.conf` sends `Cache-Control: no-cache` for everything, so browsers revalidate on every visit.
- `index.html` loads `app.js` and `styles.css` with a `?v=` token (`20261129-ui1`). **Bump the token on every deploy** (current token: `20261129-e1`, set at integration 2026-11-29) — it is what forces a fresh fetch even for a browser holding a stale cached copy.
- Background: before this fix the server sent `max-age=14400` and the assets were unversioned, so browsers kept serving the pre-remediation `app.js` for up to 4 hours after a deploy (and a hard refresh did not clear it in the test browser).

## UI refinement (2026-11-29)

Visual/UX pass on the brief in `../UI-REFINEMENT-BRIEF.md` — not a rebuild.
No content, task, or behaviour was removed; see `../UI-REFINEMENT-REPORT.md`.

- Design system in `styles.css`: brief §2 palette as CSS tokens (navy `#12324f`,
  dark navy `#0b1f33`, primary blue `#2563eb`, success `#15803d`, warning `#b45309`,
  error `#b91c1c`, info `#0369a1`, background `#f8fafc`, text `#172033`,
  secondary text `#64748b`, border `#e2e8f0`); Inter-first system font stack,
  monospace for code; 4px/8px spacing scale; 8px/6px radii; blue = primary
  actions/active navigation, green = completed/successful states only.
- Application shell: persistent left sidebar (Learning + Tools groups, active
  section highlight, per-module completion counts) + content column; mobile
  drawer (≤1024px) with backdrop, Escape to close; desktop collapse button.
- Dashboard: module cards with description, count, bar, status label
  (Not started / In progress / ✓ Complete) and continue link; Continue
  Learning is the primary action; supporting panels kept compact.
- Lessons: breadcrumbs + prev/next navigation on Modules 1–4 and the Final
  Capstone; reading column max 880px; destructive safety warnings are red
  and distinct from amber notes; expected-output code blocks are dashed
  and light, commands stay dark.
- Interactive tools: consistent quiz/assessment/simulator/command-reference/
  glossary/portfolio styling; quiz options highlight on hover and when
  selected; assessment pass mark (4/5, 80%) already shown in the rendered
  assessment text; checkboxes keep `dba-workshop-v2` persistence.
- Motion (§16): 150–400ms transitions, animated progress bars, smooth
  scrolling, all disabled under `prefers-reduced-motion`. No libraries, no
  CDNs, plain CSS/JS only.
- Cache token bumped to `?v=20261129-ui1` on both asset URLs (see above).
- Regression: `../UI-JSDOM-TEST.js` 40/40, `../PHASE-9-JSDOM-TEST.js` 44/44,
  `../REMEDIATION-TEST.js` 92/92 — all passing after the pass.
- Deliberately not done: per-lesson sticky table of contents (the sidebar
  already provides persistent section navigation); per-task duration on the
  Continue card (no duration data in the task registry — nothing invented).
- Still NOT TESTED: real-phone render, browser console, keyboard-only
  walkthrough in a real browser, live-DB execution of any lab command.

## Workstream C — Learning features (2026-11-29, isolated copy only)

Lab Notebook + evidence tracker, Cloud DBA Skills Matrix, and Revision hub
(weak topics, review-incorrect, flashcards). Full report:
`../WORKSTREAM-C-REPORT.md`; tests: `../WORKSTREAM-C-TEST.js` (71/71 PASS).

- New state keys only (`notebook`, `skills`, `revision`) under the same
  `dba-workshop-v2` key; existing buckets untouched, saved progress carries
  over, bad data falls back to defaults.
- New sections `#lab-notebook`, `#skills-matrix`, `#revision` + 3 sidebar
  Tools links (sidebar now has 15 links; the UI suite's U1 check expects
  12 and must be updated at integration time).
- Explanations audit: all 49 KC MCQs + 20 assessment questions now have
  complete `why` / `whyWrong` (3 empty slots filled, grounded in the
  lessons: kc-m4-automation Q3, module-1 assessment Q2, module-2
  assessment Q2).
- Cache token NOT bumped here — still `?v=20261129-ui1`; the integration
  deploy bumps it.
- Still NOT TESTED: real browser, real phone, browser console,
  keyboard-only walkthrough, live-DB execution of any lab command.

## Workstream D — Interactive DBA training, search, cost guardrails (2026-11-29)

Built in the isolated copy `site-d/` (never merged into the live site by this workstream). New features, all in clearly-delimited `WORKSTREAM D` sections:

- **SQL / RMAN playground** (`#playground`): textarea editor with line numbers, SQL/RMAN detection, lightweight syntax highlighting, copy action, 8-example command library, 6 preloaded exercises with expected output, hints, solutions and reset. Simulated only — `pgExecute()` is the single execution adapter; it matches learner text against the preloaded exercises and returns the lesson's own expected output, labelled "SIMULATED OUTPUT — not executed against a real database". No backend, no credentials.
- **Production DBA Mission Center** (`#missions`): 12 incident scenarios (ORA-00257, FRA full, missing datafile, control file loss, SPFILE loss, archive log destination full, Data Guard apply lag, instance unavailable, high CPU, slow SQL / plan regression, RDS failover, connectivity failure). Each has description, environment, symptoms, diagnostic commands, four decision points, verification and post-incident review. Transparent scoring: accuracy 40, safe recovery 30, process 20, verification 10; dangerous actions cost 15 points. Every mission is labelled a simulation.
- **Interview prep upgrade**: all 62 questions kept, now tagged by topic (Recruiter 4, Fundamentals 3, RMAN 10, Data Guard/RAC 12, Performance 10, RDS 5, OCI 1, Migration 5, Security 4, Incidents 4, Automation 4 new); topic filter chips, random-question picker, per-question "Confident" marks saved in the browser. No AI coach, no external services.
- **Global search**: sidebar search box (`/` or Ctrl+K to focus), word-based matching over lessons, commands, glossary, interview questions, resources, simulator, missions and playground; arrow-key navigation, Enter to go, Escape to close; max 2 results per type in the 8 shown.
- **Cloud lab cost guardrails** (Module 3): prerequisite checklist, estimated-cost warning (no prices quoted — check the current AWS pricing page), cleanup checklist, verification that billable resources are gone, optional vs mandatory paid labs.

State: three new top-level keys only — `playground`, `missions`, `interview` — in the same `dba-workshop-v2` key; existing keys and saved progress untouched. Tests: `WORKSTREAM-D-TEST.js` 54/54 PASS; Phase 9 44/44, Remediation 92/92 PASS against this copy. One expected UI-suite failure: the sidebar now has 14 links (was 12) — the UI suite's count check needs updating to 14 at integration. Not tested in a real browser: phone render, console, keyboard-only walkthrough, live-DB execution.
## Integration — Workstream E (2026-11-29, this copy is now the merged site)

Merged Workstreams C and D into the UI-refined base with `git merge-file`
(3-way, base = pre-work site): 4 conflicts in `app.js` (emptyState,
load(), the appended feature blocks, init), 1 in `styles.css` (appended
blocks), 0 in `index.html`, 1 in `README.md` (appended changelogs) — all
resolved by keeping both sides, C first then D. No function, CSS class or
element ID collides between C and D (verified by audit). Final sidebar:
17 links (Learning 6 + Tools 11: Incident simulator, Mission Center,
Playground, Lab Notebook, Skills Matrix, Interview prep, Command
reference, Portfolio, Glossary, Resources, Revision).

- **Progress export/import (brief Bug 4)** — NEW in this pass: dashboard
  "Export progress (JSON)" downloads the full state (all 11 buckets) as
  one JSON file; import accepts a file or pasted JSON, validates with the
  same `cleanState()` `load()` uses, rejects invalid JSON / unrecognised
  shape safely with a plain-language message and leaves saved progress
  untouched, and requires explicit confirmation before overwriting.
  Reset keeps its confirmation and now names every bucket it clears.
- Cache token bumped to `?v=20261129-e1` on both asset URLs.
- Tests: see `../INTEGRATION-REPORT.md` and `../INTEGRATION-TEST.js`.
- Still NOT TESTED: real browser, real phone (390px), browser console,
  keyboard-only walkthrough, live-DB execution, file download/upload in a
  real browser.
