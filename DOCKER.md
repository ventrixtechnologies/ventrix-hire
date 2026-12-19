# Running Ventrix Hire with Docker

Three containers: **db** (MySQL 8.4), **backend** (the API) and **frontend** (the React app served by nginx).

## First run

```powershell
copy .env.docker.example .env      # then open .env and fill in the values
docker compose up --build -d
docker compose exec backend node src/seedBasicPlan.js   # adds the Basic plan, once
```

- Web app: http://localhost:8080
- API health: http://localhost:5000/api/health
- MySQL from your PC (e.g. MySQL Workbench): localhost, port **3308**, user/password from `.env`

Tables are created automatically on first start.

## Everyday commands

| What | Command |
|---|---|
| Start | `docker compose up -d` |
| Rebuild after code changes | `docker compose up --build -d` |
| Logs | `docker compose logs -f backend` |
| Stop | `docker compose down` |
| Stop **and delete the database** | `docker compose down -v` |
| Back up the database | `docker compose exec db mysqldump -u root -p ventrixhire > backup.sql` |

## Notes

- `VITE_API_BASE_URL` is built into the web app. If you change it in `.env`, rebuild: `docker compose up --build -d frontend`.
- Data lives in the `db_data` Docker volume, so it survives restarts and rebuilds.
- Never commit `.env`.
- For hosting, the backend image runs anywhere Docker runs (Render, Railway, a VPS). Point it at a managed MySQL with the `DB_*` variables (`DB_SSL=true` and `DB_SSL_CA` for providers that need TLS).
