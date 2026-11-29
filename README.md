# Naga — DBA Job Tracker

Static single-page tracker for Naga's DBA job plan: learn in December, apply in the Jan 11–15 blitz, offer by Jan 31, 2027.

Path: Oracle DBA → Cloud DBA (AWS RDS / OCI / Azure). DevSecOps parked.

## What it contains

- Live progress bar and counts, computed from checkboxes and role statuses
- Setup (Nov 30–Dec 1), December Learning Sprint (4 weeks), December Workshop (4 deep-dive modules, collapsible, based on her DXC Oracle DBA experience)
- January Blitz (Jan 4–8, Jan 11–15, Jan 18–31), Dec 19 checkpoint rule, salary targets
- Live Roles table — exactly the 10 roles from the plan, with status select + notes per row
- Recruiters list (10), Interview bank (10 questions), Mock Interviews — End of December (3 rounds + per-role mock focus)
- Her profile box, and a "What NOT to do in December" box
- Reset button (clears localStorage with confirm)

All state is stored in the browser only, under a single localStorage key: `naga-dba-tracker-v1`. No backend, no login, no external JS/CDN dependencies.

## Data sources

- Source of truth: `~/workspace/your_files/Naga-DBA-Job-Plan-Jan-2027.md` (last updated Nov 29, 2026)
- Live counts Nov 29, 2026, Firecrawl BlitzAPI Canada last 30 days: Oracle DBA 24, Cloud DBA 8. Nov 10: Senior Oracle DBA 11, Oracle DBA 34, Cloud DBA 10, 31 unique LinkedIn roles.
- No job postings, dates, salaries, or skills were invented beyond that plan file. Cognizant and Harris have no LinkedIn URL in the plan file, so no URL is shown for them.

## Run locally

```bash
cd ~/workspace/naga-dba-learn/site
python3 -m http.server 8000
# open http://localhost:8000/
```

## Deploy (Coolify — parent handles this, do not deploy from here)

The site is a static nginx image, same pattern as `~/workspace/drivetest-course/site/Dockerfile`:

```dockerfile
FROM nginx:alpine
COPY . /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Intended domain: `learn.ssmedia.ca`
