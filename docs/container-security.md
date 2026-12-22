\# VertexArc — Container Security



\## 1. Overview



VertexArc is a containerized application secured using Docker, Docker Compose, vulnerability scanning, runtime hardening, network isolation, and database access controls.



\*\*Validation date:\*\* 2026-12-22  

\*\*Environment:\*\* Local Docker Desktop  

\*\*Release:\*\* 1.0



\## 2. Container Architecture



| Service | Technology | Image |

|---|---|---|

| Frontend | React / Nginx | vertexarc-frontend:1.0 |

| Backend | Node.js / Express | vertexarc-backend:1.0 |

| Database | PostgreSQL 18 | vertexarc-postgres:1.0 |



\## 3. Runtime Security Controls



\- Non-root execution for all three services.

\- Read-only container root filesystems.

\- All Linux capabilities dropped.

\- No-new-privileges enabled.

\- Writable temporary directories using tmpfs.

\- Docker default seccomp filtering.

\- CPU, memory, and process limits.

\- Persistent PostgreSQL data storage.



\### Resource Limits



| Service | CPU | Memory | PID Limit |

|---|---:|---:|---:|

| Frontend | 0.5 | 128 MB | 50 |

| Backend | 1.0 | 256 MB | 100 |

| Database | 1.0 | 512 MB | 150 |



\## 4. Network Security



\- Separate application and database networks.

\- Internal database network.

\- Backend connected to both networks.

\- Frontend isolated from PostgreSQL.

\- No published backend or database ports.

\- Frontend accessible only through localhost port 8081.



\## 5. Database Security



\- PostgreSQL migrated to version 18.

\- Dedicated non-superuser application role: `vertexarc\_app`.

\- Separate administrative role: `vertexarc\_admin`.

\- SCRAM-SHA-256 authentication for external database connections.

\- Application database access verified after role separation.

\- Application table ownership assigned to the application role to support startup schema initialization.



\## 6. Image Security



\- Multi-stage application builds.

\- Production-only backend dependencies.

\- Unnecessary Node.js package management tools removed.

\- Available Debian and Alpine security updates applied.

\- PostgreSQL gosu binary rebuilt with an updated Go toolchain.

\- Unused default SSL private key and certificate removed from the final PostgreSQL filesystem.



\## 7. Vulnerability Scan Results



\*\*Scanner:\*\* Trivy  

\*\*Severity scope:\*\* HIGH and CRITICAL



| Image | Before Patching | After Patching |

|---|---:|---:|

| Backend | 14 | 12 |

| Frontend | 6 | 0 |

| PostgreSQL | 103 | 101 |

| Total | 123 | 113 |



All 10 previously identified findings with available fixed versions were removed.



\### Remaining Findings



\- HIGH: 109

\- CRITICAL: 4

\- Total: 113

\- Findings with available fixed versions in the final reports: 0



No HIGH or CRITICAL vulnerabilities were detected in the scanned backend Node.js dependencies or PostgreSQL gosu binary.



The previously detected default PostgreSQL SSL private key finding was absent from the patched report.



These results represent package-level findings at the time of scanning, not a guarantee that the images are vulnerability-free.



\## 8. Image Optimization



| Image | Before Final Patch | After Final Patch |

|---|---:|---:|

| Backend | 379 MB | 342 MB |

| Frontend | 114 MB | 114 MB |

| PostgreSQL | 729 MB | 654 MB |

| Total | 1222 MB | 1110 MB |



Reported image disk usage decreased by 112 MB, approximately 9.2%.



\## 9. Backup and Recovery



\- PostgreSQL custom-format database backups created.

\- Earlier database backups successfully restored in isolated test containers.

\- Table counts and constraint counts compared.

\- Database restart and write operations tested.

\- Database roles and global objects exported without role passwords.

\- Previous image versions retained for rollback.

\- Temporary recovery containers and test volumes removed.



The latest database and global-object backups have not undergone a combined restore test.



\## 10. Security Validation



The following checks were completed:



\- Non-root process execution.

\- Read-only filesystem enforcement.

\- Linux capability restrictions.

\- Resource limit enforcement.

\- Network connectivity and isolation.

\- Database backup and recovery testing.

\- Database role separation.

\- Patched image deployment.

\- Application smoke testing.



All three application containers were running successfully after final deployment.



\## 11. Known Risks and Future Improvements



\- Remaining upstream vulnerability findings require monitoring and remediation.

\- Local PostgreSQL trust authentication requires further hardening.

\- Database TLS and frontend HTTPS are not enabled.

\- Database migration and runtime roles should be separated to enforce stricter least privilege.

\- The application role currently owns application tables and can modify their schemas.

\- Complete image-layer secret removal has not been independently verified.

\- Latest database and global-object backups require combined recovery validation.

\- Automated vulnerability scanning and security gates should be integrated into CI/CD.



\## 12. Conclusion



VertexArc has completed its local container security hardening phase, including runtime restrictions, network isolation, database role separation, vulnerability remediation, and recovery testing.



The environment is intended for local development and DevSecOps portfolio demonstration. Production readiness requires further security validation and remediation of outstanding risks.

