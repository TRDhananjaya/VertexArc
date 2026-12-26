# VertexArc — Docker Learning Notes

> Docker සහ Container Security ඉගෙන ගැනීමේදී VertexArc project එකට කළ වැඩ පිළිබඳ සරල සටහනකි.

**Validation date:** 2026-12-22  
**Environment:** Windows / Docker Desktop  
**Status:** Local Docker phase completed; CI/CD pending.

## 1. අපි මුලින් කළේ මොකක්ද?

VertexArc කියන්නේ React frontend, Node.js/Express backend සහ PostgreSQL database එකක් සහිත full-stack application එකක්. මුලින් මේ කොටස් Windows වල වෙන වෙනම run කළා. Docker භාවිතයෙන් ඒවා containers තුනක් ලෙස සකස් කළා. එමගින් application environment එක නැවත සකස් කිරීම පහසු වෙනවා.

## 2. Docker මූලික සංකල්ප

| Concept | සරල තේරුම |
|---|---|
| Dockerfile | Image එක හදන උපදෙස් |
| Image | Application එක සහ අවශ්‍ය runtime අඩංගු package එක |
| Container | Image එකකින් නිර්මාණය කරන instance එක |
| Docker Compose | Services කිහිපයක් එකට configure සහ manage කරන ක්‍රමය |
| Volume | Container එකෙන් වෙනම පවත්වාගන්නා persistent storage |
| Network | Containers අතර සන්නිවේදනය සඳහා network එකක් |
| Tag | Image version එක හඳුනාගැනීමට යොදන නමක් |

```text
Dockerfile --> Build --> Image --> Run --> Container
```

## 3. Containerization සහ architecture

```text
Browser (localhost:8081)
          |
      Frontend (React / Nginx)
          | Application network
      Backend (Node.js / Express)
          | Internal database network
      PostgreSQL 18
          |
      Persistent volume
```

Project එකේ Dockerfiles තුනක් සහ `compose.yaml` එකක් තියෙනවා. Frontend එක විතරක් host එකට publish කරලා තියෙනවා. Backend සහ database ports host එකට publish කරලා නැහැ.

## 4. Database migration, volumes සහ backups

පරණ database එකේ data backup කරලා PostgreSQL 18 Docker database එකට restore කළා. Tables 10ක් සහ users 9ක් තිබෙන බව verify කළා. කලින් backup එකක් isolated test container එකකට restore කරලා table row counts සහ constraint counts සසඳා බැලුවා. Hardened test database එක restart කරලා write operation එකකුත් test කළා.

Live volume: `vertexarc_postgres18-data`, mounted at `/var/lib/postgresql`.

Container එක නැවත හැදුවත් volume එක තියාගත්තොත් data පවතිනවා. Volume එක backup එකකට ආදේශකයක් නෙවෙයි.

Backups `D:\VertexArc-Backups` තුළ තියාගෙන තියෙනවා. අලුත් database backup එක සහ roles backup එක create කළත් ඒ දෙක එකට restore කරලා තවම test කරලා නැහැ. Roles backup එකේ passwords නැහැ; recovery එකකදී ඒවා නැවත configure කරන්න ඕනෑ.

## 5. Image optimization

Multi-stage builds භාවිත කළා. Build stage එකේ build tools සහ dependencies භාවිත කරලා runtime stage එකට අවශ්‍ය output එක ලබාගත්තා. Backend runtime එකේ production dependencies විතරක් install කරලා අනවශ්‍ය npm, yarn සහ corepack tools ඉවත් කළා. Frontend runtime එකේ compiled static files Nginx හරහා serve කරනවා.

අරමුණ image size සහ අනවශ්‍ය software (attack surface) අඩු කිරීමයි. සියලු images අනිවාර්යයෙන්ම baseline එකට වඩා කුඩා විය යුතු නැහැ.

## 6. Runtime hardening

Hardening කියන්නේ අනවශ්‍ය බලතල සහ පහසුකම් සීමා කිරීමයි.

| Control | ඇයි භාවිත කළේ? |
|---|---|
| Non-root user | Administrator බලතල නැතුව process run කරන්න |
| Read-only root filesystem | Root filesystem එක වෙනස් කිරීම සීමා කරන්න |
| cap_drop: ALL | Linux capabilities ඉවත් කරන්න |
| no-new-privileges | අලුත් privileges ලබාගැනීම වැළැක්වීමට |
| tmpfs | අවශ්‍ය temporary writable storage ලබාදීමට |
| Seccomp | System calls filter කිරීමට |
| CPU / memory / PID limits | Resource usage සීමා කිරීමට |

| Service | User | CPU | RAM | PID limit |
|---|---|---:|---:|---:|
| Frontend | nginx (101) | 0.5 | 128 MiB | 50 |
| Backend | node (1000) | 1 | 256 MiB | 100 |
| Database | 999:999 | 1 | 512 MiB | 150 |

Backend සහ frontend read-only filesystem සහ temporary write tests කළා. Runtime settings, process privileges සහ resource limits පරීක්ෂා කළා. Database hardening මුලින් isolated test container එකක test කරලා පසුව live database එකට apply කළා. Database volume එක writable ලෙස තියාගත්තා.

## 7. Network isolation

- `application-network`: frontend සහ backend.
- `database-network`: backend සහ PostgreSQL; internal network එකක්.
- Frontend එකෙන් backend එකට සහ backend එකෙන් database එකට connectivity test කළා.
- Frontend එකෙන් database එකට direct connection test එක අසාර්ථක වුණා (අපේක්ෂිත ප්‍රතිඵලය).
- Frontend එක `127.0.0.1:8081` හරහා විතරක් host එකට expose කළා.

## 8. Database access control

කලින් backend එක superuser account එකකින් database එකට connect වුණා. දැන් `vertexarc_app` non-superuser role එක භාවිත කරනවා. `vertexarc_admin` administration සඳහා වෙන් කළා. Original bootstrap superuser එකත් පවතිනවා.

Backend startup එකේ schema initialization කරන නිසා application role එකට CREATE permission සහ application tables ownership දීමට සිදු වුණා. ඒ නිසා strict least privilege තවම සම්පූර්ණ නැහැ. ඉදිරියේ migration role එක සහ runtime role එක වෙන් කළ යුතුයි. Local trust authentication සහ TLS තවදුරටත් harden කළ යුතුයි.

## 9. Vulnerability scanning සහ patching

Trivy භාවිතයෙන් images scan කළා. OS packages update කළා. PostgreSQL gosu binary එක අලුත් Go toolchain එකකින් rebuild කළා. භාවිත නොකරන default SSL private key සහ certificate අවසාන filesystem එකෙන් ඉවත් කළා.

```text
Build --> Scan --> Identify findings --> Patch --> Rebuild --> Rescan --> Deploy --> Test
```

| Image | Before final patch | After final patch |
|---|---:|---:|
| Backend | 14 | 12 |
| Frontend | 6 | 0 |
| PostgreSQL | 103 | 101 |
| Total | 123 | 113 |

HIGH සහ CRITICAL package-level findings 10ක් ඉවත් වුණා. ඉතිරි findings 113 (HIGH 109, CRITICAL 4) සඳහා අවසාන reports වල fixed versions තිබුණේ නැහැ. මේවා unique CVE counts නෙවෙයි. Default SSL key finding එක අලුත් scan එකේ හමු වුණේ නැහැ; lower image layers සියල්ලෙන් key එක ඉවත් වී ඇති බව තහවුරු කර නැහැ.

Trivy scan එකකින් application එක 100% secure බව තහවුරු වෙන්නේ නැහැ. Reports `D:\VertexArc-Security-Reports` තුළ තියාගෙන තියෙනවා.

## 10. Secrets සහ Git security

`.env` files Git සහ Docker build contexts වලින් exclude කළා. Local secret scan එකේ backend `.env` තුළ Brevo API token එක detect වුණා. ඒක application එකට අවශ්‍ය local credential එකක්. Git tracked files සහ accessible history එකේ පරීක්ෂා කළ `.env` paths හමු වුණේ නැහැ. මේක සම්පූර්ණ Git history secret audit එකක් නෙවෙයි. Actual credentials documentation හෝ repository එකට දාන්න එපා.

## 11. Final deployment සහ cleanup

| Active image | Image ID |
|---|---|
| vertexarc-backend:1.0 | 19485adc7bac |
| vertexarc-frontend:1.0 | 097ef052efc6 |
| vertexarc-postgres:1.0 | 35034634d878 |

`pre-final-patch` tags තුන අවසාන security patching එකට කලින් තිබුණු images. ඒවා optional rollback copies මිස අලුත් services නෙවෙයි. Image rollback එකකින් database changes ස්වයංක්‍රීයව undo වෙන්නේ නැහැ.

Temporary test containers, test volume සහ අනවශ්‍ය baseline images ඉවත් කළා. Live volume, පරණ database volume සහ backups තියාගත්තා. Backend සහ database healthy; frontend running. Login, dashboard, projects, tasks, task creation/update සහ logout smoke tests සාර්ථකයි. මෙය full regression test එකක් නොවේ.

## 12. වැදගත් commands (revision සඳහා)

Project root: `D:\My Projects\VertexArc`. පහත commands නැවත දැන්ම run කිරීම අවශ්‍ය නැහැ.

| Command | භාවිතය |
|---|---|
| `docker compose config --quiet` | Compose configuration validate කිරීම |
| `docker compose build --pull --no-cache` | Fresh base images සමඟ rebuild කිරීම |
| `docker compose up -d --no-build --pull never` | දැනට තිබෙන images වලින් services start කිරීම |
| `docker compose ps` | Service status බැලීම |
| `docker compose images` | Services භාවිත කරන images බැලීම |
| `docker images` | Local images බැලීම |
| `docker compose logs --tail=30 backend` | Backend logs බැලීම |
| `docker compose exec backend id` | Container user බැලීම |
| `docker stats --no-stream` | Resource usage snapshot එකක් බැලීම |
| `docker volume ls` | Volumes බැලීම |
| `docker network ls` | Networks බැලීම |
| `trivy image --severity HIGH,CRITICAL vertexarc-backend:1.0` | Backend image vulnerability scan කිරීම |
| `git status` | Repository changes බැලීම |

Database backup example (Windows CMD):

```cmd
docker compose exec -T db pg_dump -U vertexarc_admin -d vertexarc -Fc > "D:\VertexArc-Backups\vertexarc-before-patched-deployment.backup"
```

මෙම command එක නැවත run කළොත් එම නමින් තිබෙන backup එක overwrite වෙනවා. අලුත් backup සඳහා වෙනම filename එකක් භාවිත කරන්න. `docker compose down -v` හෝ broad volume prune commands නොදැනුවත්ව run කරන්න එපා.

## 13. Project status සහ next phase

Local Docker phase එක අවසන්. Technical security report එක `docs/container-security.md` තුළ තියෙනවා. Docker hardening changes local Git commit `db5287e` තුළ save කළා; GitHub push කිරීම තවම තහවුරු කර නැහැ.

ඊළඟට GitHub Actions CI/CD, automated tests සහ security scans, security gates, container registry, cloud deployment සහ monitoring සැලසුම් කර තියෙනවා. ඒවා තවම completed නැහැ.

**මතක තියාගන්න:** Containerization = application එක package කිරීම. Optimization = අනවශ්‍ය දේ අඩු කිරීම. Hardening = බලතල සීමා කිරීම. Scanning = දුර්වලතා හඳුනාගැනීම. Patching = fixes apply කිරීම. Backup = recovery සඳහා data copy කිරීම. CI/CD = මේ වැඩවලින් සුදුසු කොටස් automate කිරීම.

මෙය learning reference එකක් මිස production readiness certification එකක් නොවේ.
