<!-- .github/copilot-instructions.md for The Express Eatery -->
# The Express Eatery — Copilot Instructions

This file gives focused, actionable guidance for AI coding agents working in this repository. Keep suggestions concrete and reference files below.

**Big Picture**
- **Backend:** `server.js` (root) implements an Express API and defines Mongoose models inline for Users, MenuItems, Orders, Reservations, Reviews, Contacts and Newsletters.
- **Frontend:** static HTML pages (`index.html`, `menu.html`, `gallery.html`, etc.) and `script.js` for client-side interactions. Static images live in `Images/`; uploaded images in `uploads/` and served at `/uploads`.

**How to run locally**
- `npm install` (project root)
- `npm start` runs `node server.js` (uses `PORT` from env or 5000)
- Provide a `.env` with: `MONGODB_URI`, `JWT_SECRET`, `EMAIL_USER`, `EMAIL_PASS`.

**Project-specific conventions & gotchas**
- **Routes:** API endpoints are under `/api/*` (e.g. `/api/menu`, `/api/orders`). Frontend fetches should use those exact paths.
- **Auth:** JWT tokens are required for protected routes. The server expects the header `Authorization: Bearer <token>`. Middleware `auth` sets `req.user`; `isAdmin` requires `req.user.role === 'admin'`.
- **Uploads:** `multer` stores files in `uploads/`. Field name for uploads is `image`. File size cap = 5 MB. Uploaded files are referenced as `/uploads/<filename>`.
- **Email:** `nodemailer` is configured with Gmail in `server.js`. Calls to `sendEmail` are used for order confirmations, reservations and newsletter messages; these require valid `EMAIL_USER`/`EMAIL_PASS` or a stubbed transporter in tests.
- **DB fallback:** If `MONGODB_URI` is unset the app connects to `mongodb://localhost:27017/express_eatery`.
- **Monolithic file layout:** models and routes are colocated in `server.js`. When refactoring, preserve `module.exports = app` so tests/consumers can import the Express app.

**Common quick tasks & examples**
- Authenticate header example: `Authorization: Bearer <JWT_TOKEN>`
- Create user (register):
  `curl -X POST -H "Content-Type: application/json" -d '{"name":"Joe","email":"joe@example.com","password":"pass"}' http://localhost:5000/api/auth/register`
- Upload menu item (multipart):
  `curl -X POST -H "Authorization: Bearer $TOKEN" -F "name=Demo" -F "price=199" -F "image=@./path/to/file.jpg" http://localhost:5000/api/menu`

**Where to look when editing**
- `server.js`: authoritative source for routes, middleware, model fields, email logic and file upload handling.
- `script.js`: client-side selectors and behaviors (menu filtering, gallery logic). When changing HTML class names, update `script.js` accordingly.
- HTML files (e.g. `menu.html`) show expected markup and classes referenced by `script.js`.

**Testing & CI hints**
- There are no tests in the repo. Use exported `app` (`module.exports = app`) to add SuperTest-based integration tests targeting routes under `/api`.
- For CI, mock or stub `nodemailer` and use an in-memory MongoDB (e.g. `mongodb-memory-server`) or a test `MONGODB_URI`.

If anything here is unclear or you want sample `.env`, test scaffolding, or a small refactor plan (split `server.js` into routes/models/controllers), ask and I'll expand this file with precise snippets.
