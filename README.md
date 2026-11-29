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

- Oracle 19c lab on Windows PC charan, ORCL CDB + ORCLPDB, listener on 1521, reachable over Tailscale at charan.tailca1e70.ts.net:1521
- SQL Developer connection charan-ORCLPDB, SYSTEM, service orclpdb
- AWS RDS for Oracle for the cloud labs (paid — RDS for Oracle is not in the AWS Free Tier)

That lab info is the only identifying info in the site. No passwords, tokens, or secrets are in the site.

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
