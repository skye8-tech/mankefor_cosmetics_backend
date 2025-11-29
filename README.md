# MANKEFOR Cosmetic Backend

Backend API that powers the MANKEFOR Cosmetic Production platform. It exposes authentication, catalog, order, contact, and admin management endpoints and ships with security middleware, rate limiting, and initial data seeding for rapid demos.

## Tech Stack

- Node.js 18+, Express 4, and SQLite via Sequelize ORM
- JWT-based auth with role-aware guards (`admin`, `staff`, `customer`)
- Validation with `express-validator`, security via `helmet`, `xss-clean`, `express-rate-limit`, `compression`, and CORS controls
- Nodemailer for contact form delivery, Multer for uploads, Jest + Supertest for integration tests

## Key Features

- User signup/login, refresh tokens, role management, optional soft-deactivation
- Product catalog with search, pagination, featured lists, reviews/ratings, and availability flags
- Order workflow including CRUD operations and ownership checks
- Contact center for incoming inquiries with staff assignment/read tracking
- Admin utilities (dashboard stats, user management) and auto-seeding to bootstrap demo accounts/products

## Project Structure

```
Backend/
├── config/            # Database connection + Sequelize bootstrap
├── middleware/        # Auth, validation, error handling helpers
├── models/            # Sequelize models + associations
├── routes/            # Express routers per domain (auth, users, products, etc.)
├── scripts/           # CLI scripts (init/seed/test data)
├── utils/             # Auto-seeding helper
├── server.js          # App entrypoint (security, routes, listeners)
├── env.example        # Required environment variables template
└── render.yaml        # Render.com deployment recipe
```

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   Copy `env.example` to `.env` and update the values (see [Environment Variables](#environment-variables)).

3. **Run the API**

   ```bash
   # Development with live reload
   npm run dev

   # Production-style run
   npm start
   ```

4. **Health checks**

   - Root welcome payload: `GET /`
   - Health probe (used by Render): `GET /health`

## Environment Variables

| Name | Description |
| ---- | ----------- |
| `NODE_ENV` | `development`, `staging`, or `production` |
| `PORT` | Port to bind Express (default `3000`) |
| `MONGODB_URI` | Primary database connection string (Render uses managed MongoDB) |
| `JWT_SECRET` / `JWT_EXPIRE` | Access token secret + TTL |
| `JWT_REFRESH_SECRET` / `JWT_REFRESH_EXPIRE` | Refresh token secret + TTL |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` | SMTP settings for notifications |
| `MAX_FILE_SIZE`, `UPLOAD_PATH` | File upload controls |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Seed admin credentials |
| `CORS_ORIGIN` | Allowed origins array/string for CORS |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS` | Optional overrides for rate limiting |

Consult `env.example` and `render.yaml` for the authoritative list.

## Available Scripts

| Command | Purpose |
| ------- | ------- |
| `npm run dev` | Start API with Nodemon and verbose logging |
| `npm start` | Start API using `node server.js` |
| `npm test` | Run Jest + Supertest suites (WIP) |
| `npm run init-db` | Create/reset the SQLite database via `scripts/initDB.js` |
| `npm run seed-db` | Seed demo data via `scripts/seedDB.js` |

The server boot step also runs `autoSeed()` to guarantee baseline data in non-production environments.

## API Overview

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`
- `GET /api/users` (admin/staff) and `GET /api/users/me` for self profile management
- `GET/POST/PUT/DELETE /api/products` with filtering, featured feed, per-category listings, and review endpoints
- `GET/POST/PUT/DELETE /api/orders` with ownership checks and admin overrides
- `POST /api/contact` for public inquiries plus admin/staff assignment routes
- `GET /api/admin/*` exposing dashboard stats, seed helpers, and system health metadata

Inspect the files under `routes/` for the full list of handlers, request validators, and role requirements.

## Testing

```bash
npm test
```

Add Supertest suites under a `__tests__` directory (or alongside routes) to cover authentication, authorization, and happy-path flows. The app exports the Express instance in `server.js`, enabling request injection without starting a real listener.

## Deployment

- The `render.yaml` file configures a Render Web Service with `npm install` as the build command and `npm start` as the start command.
- Set the environment variables listed in the template within the Render dashboard; secrets are **not** committed.
- Render pings `/health` for readiness and auto-deploys from `main`.

## Contributing

1. Fork + clone
2. Create a feature branch
3. Write/update tests as needed
4. Open a PR describing the change and any migration/seed implications

## License

MIT © MANKEFOR PRECIOUS

