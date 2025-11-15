# Production Readiness Checklist — The Express Eatery

- Secrets: ensure `MONGODB_URI`, `JWT_SECRET`, `EMAIL_USER`, `EMAIL_PASS` are provided by your host (env vars, secret manager). Do NOT commit `.env`.
- Database: use a managed MongoDB or secure a production instance. Run backups and enable authentication.
- HTTPS: serve the app behind HTTPS (reverse proxy like Nginx or cloud load balancer) and obtain TLS certs.
- Process management: run with PM2, systemd, or Docker+orchestration so the app restarts on crashes.
- File uploads: ensure `uploads/` is on durable storage and writable by the app in production (or store uploads on S3 / blob storage).
- Email: use a transactional email service (SendGrid/Mailgun) or App Passwords for Gmail; do not use plain credentials in code.
- Logging & monitoring: add structured logs, error reporting (Sentry), and health/metrics endpoints.
- Security: rate-limit endpoints, add input validation (e.g., `express-validator`), and sanitize inputs.
- CI/CD: add tests (unit/integration), run them in CI, and deploy via a pipeline.
