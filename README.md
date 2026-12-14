# ShyamalSign

Website, catalog, and GST billing platform for **Shyamal Enterprise** (advertising and display products), built as a Node.js monorepo with npm workspaces.

## Project Structure

```text
shyamalsign/
├── package.json            # npm workspaces root (backend, frontend)
├── .gitignore
├── README.md
├── backend/                # Node.js + Express + TypeScript + Prisma
│   ├── API.md              # Full REST API documentation
│   ├── MIGRATION-NOTES.md  # Tokyo -> Mumbai migration notes & rollback plan
│   ├── prisma/
│   │   ├── schema.prisma   # Database schema (PostgreSQL via Supabase Mumbai ap-south-1)
│   │   ├── migrations/
│   │   └── seed.ts         # Minimal idempotent seed (Admin + BusinessSettings)
│   ├── scripts/
│   │   ├── add-banners.ts            # Idempotent homepage hero banners loader
│   │   ├── add-categories.ts         # Idempotent initial product categories loader
│   │   ├── add-products.ts           # Idempotent initial products & variants loader
│   │   ├── backup-db.ts              # Full-database JSON backup exporter (all Prisma models)
│   │   ├── fix-variant-attributes.ts # Audits & backfills variant size/colour fields
│   │   ├── migrate-db.ts             # Copies & verifies data across Postgres instances
│   │   ├── upload-category-images.ts # Idempotent category image uploader (Cloudinary)
│   │   ├── upload-product-images.ts  # Idempotent product image uploader (Cloudinary)
│   │   ├── verify-api.ts             # End-to-end & GST math verification script
│   │   └── verify-public-perf.ts     # Public catalog & cache regression check
│   ├── prisma.config.ts
│   └── src/
├── frontend/               # React + Vite + TypeScript + Tailwind CSS
│   └── src/
│       ├── components/     # ui/, public/, admin/
│       ├── hooks/          # usePublicData, useAdminAuth, useUnsavedWarning
│       ├── layouts/        # PublicLayout, AdminLayout
│       ├── lib/            # api, money, gst, format, cloudinary, queryKeys
│       ├── pages/          # public/ and admin/
│       └── types/          # TypeScript models matching API.md
└── design/
    ├── website/            # 7 public design direction mockups + DESIGN.md (Clean Retail selected)
    ├── admin/              # 7 admin design direction mockups + DESIGN.md (Clean Light Pro selected)
    └── screens/            # E2E verification screenshots
```

## Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in your values (`cp backend/.env.example backend/.env` or `Copy-Item backend\.env.example backend\.env`):

- `PORT` — Express server port (default `5000`)
- `NODE_ENV` — `development` or `production`
- `CLIENT_URL` — Frontend origin for CORS (`http://localhost:5173`)
- `DATABASE_URL` — PostgreSQL pooled connection string (Supabase **Mumbai `ap-south-1`**, port `6543`, `?pgbouncer=true`)
- `DIRECT_URL` — PostgreSQL direct connection string (Supabase **Mumbai `ap-south-1`**, port `5432`, used by Prisma migrations)
- `DB_CONNECTION_LIMIT`, `DB_CONNECT_TIMEOUT`, `DB_POOL_TIMEOUT` — Optional pooler tuning appended by `prisma.ts` if not already in `DATABASE_URL` (defaults: `5`, `10`, `10`)
- `PUBLIC_CACHE_TTL_MS` — Server-side public GET cache TTL in ms (default `60000`)
- `REQUEST_TIMEOUT_MS` — Global request timeout in ms returning `503` JSON (default `20000`)
- `CLOUDINARY_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `JWT_SECRET` — Secret for signing admin JWTs
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` — Initial admin credentials used by `prisma db seed`

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env` and fill in your values (`cp frontend/.env.example frontend/.env` or `Copy-Item frontend\.env.example frontend\.env`):

- `VITE_API_URL` — Backend API base URL (`http://localhost:5000/api`)
- `VITE_CLOUDINARY_CLOUD_NAME` — Public Cloudinary cloud name

## Setup from GitHub

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/shyamaldisplay/shyamalweb.git
   cd shyamalweb
   npm install
   ```
2. **Create `.env` files from the examples:**
   - Copy `backend/.env.example` to `backend/.env` and fill in your PostgreSQL (`DATABASE_URL`, `DIRECT_URL`), Cloudinary, `JWT_SECRET`, `CLIENT_URL`, and initial admin credentials.
   - Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` and `VITE_CLOUDINARY_CLOUD_NAME`.
3. **Generate Prisma client and apply migrations:**
   ```bash
   cd backend
   npx prisma generate
   npx prisma migrate deploy
   npx prisma db seed
   cd ..
   ```
4. **Run locally:**
   ```bash
   npm run dev
   ```

## Deploying (Frontend on Vercel + Backend on Render)

- **Backend (Render Web Service — Singapore region):**
  - Use the included `render.yaml` Blueprint (or create a Web Service with Root Directory `backend`, Build Command `npm install && npm run build`, Start Command `npx prisma migrate deploy && npm start`, Health Check Path `/api/health/live`, Region **Singapore**).
  - Set `NODE_ENV=production`, Mumbai `DATABASE_URL` & `DIRECT_URL`, Cloudinary env vars, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `CLIENT_URL` (your Vercel URL, e.g. `https://shyamalweb.vercel.app`).
- **Frontend (Vercel):**
  - Import the GitHub repo in Vercel with **Root Directory** set to `frontend` (Framework Preset: `Vite`, Build Command: `npm run build`, Output Directory: `dist`). `frontend/vercel.json` handles React Router SPA rewrites.
  - Set `VITE_API_URL=https://<your-render-service>.onrender.com/api` and `VITE_CLOUDINARY_CLOUD_NAME`.
  - After Vercel deploys, copy the final `https://...vercel.app` URL into `CLIENT_URL` on Render so CORS and cross-origin `SameSite=None` admin auth cookies work.

## How to Run

1. **Install dependencies** (from repo root):
   ```bash
   npm install
   ```
2. **Migrate and seed the database** (from `backend/`):
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   npx prisma db seed
   ```
3. **Start both backend and frontend** (from repo root):
   ```bash
   npm run dev
   ```
   - Public website: `http://localhost:5173/`
   - Admin panel: `http://localhost:5173/admin`
   - Backend API: `http://localhost:5000/api`
4. **Build, lint, and test**:
   ```bash
   npm run build
   npm run lint --workspace=frontend
   npm test --workspace=frontend
   ```

## Initial data

1. **Categories:** To populate the 12 initial ShyamalSign product categories idempotently (upserts by `slug` without overwriting admin-edited categories):

   ```bash
   cd backend
   npx tsx scripts/add-categories.ts
   ```

2. **Products & Variants:** To create the 35 initial products and their variants idempotently (create-only by `slug`; existing products and their variants are left untouched):

   ```bash
   cd backend
   npx tsx scripts/add-products.ts
   ```

3. **Category images:** To upload `<category-slug>.jpg` files from `category pics/category-pics/` to Cloudinary (`shyamalsign/categories`) and attach them to categories that do not yet have an image:

   ```bash
   cd backend
   npx tsx scripts/upload-category-images.ts
   ```

   Pass `--force` to overwrite existing category images (also deletes the previous Cloudinary asset if its `public_id` changed):

   ```bash
   npx tsx scripts/upload-category-images.ts --force
   ```

4. **Product images:** Place ordered image files under `product pics/product-pics/<product-slug>/01.jpg`, `02.jpg`, … (where `01` is the main image) and run the script to upload them to Cloudinary (`shyamalsign/products`) and attach them to existing products that currently have an empty `images` array:

   ```bash
   cd backend
   npx tsx scripts/upload-product-images.ts
   ```

   Pass `--force` to replace existing product images and delete previous Cloudinary assets after the new uploads succeed:

   ```bash
   npx tsx scripts/upload-product-images.ts --force
   ```

5. **Homepage banners:** Place `1600x700 px` JPG images in `banner pics/` (keeping the product on the right ~55% and the left ~40% plain white for hero text/CTA) and run:

   ```bash
   cd backend
   npx tsx scripts/add-banners.ts
   ```

6. **Variant attributes (`Size`, `Colour`, `Price`):**
   - Each `ProductVariant` stores `size`, `colour`, `price` (GST-inclusive integer paise, or `null` for *Price on request*), `priceNote`, and `label` (`"<size> - <colour>"` by default).
   - To audit and backfill `size` and `colour` on existing variants idempotently without overwriting admin edits or prices:
     ```bash
     cd backend
     npx tsx scripts/fix-variant-attributes.ts
     ```
   - In **Admin → Products → Add / Edit Product**, use **Quick generate combinations** (enter `Sizes` and `Colours` tags and click **Generate combinations**) to add missing `size × colour` rows without deleting or duplicating existing ones, and use the **Price grid** tab to edit prices across a size × colour matrix or apply a single price to all cells.

## Routes List

### Public Website (`/`, Design 1 — Clean Retail)
- `/` — Home (asymmetric split hero with banner carousel / featured card, 5-col category tiles, featured products, generic trust strip, about teaser, quote CTA)
- `/products` — Filterable & paginated catalog with top horizontal filter bar (`category`, `q`, `minPrice`, `maxPrice`, `hasPrice`, `sort`, `page`)
- `/category/:slug` — Category landing page and product grid
- `/product/:slug` — Product detail (gallery with zoom, specs, variant price selector, Get Quote modal, WhatsApp link, related products)
- `/about` — Business overview and details
- `/contact` — Contact details, map embed (if configured), and inquiry form

### Admin Panel (`/admin`, Design 1 — Clean Light Pro)
- `/admin/login` — Admin sign-in
- `/admin` — Dashboard (sales/outstanding/product/inquiry KPIs, 6-month sales chart, recent inquiries & invoices)
- `/admin/categories` — Category CRUD, active toggle, and drag-and-drop reorder
- `/admin/products` — Product list, filters, toggles, duplicate, bulk variant price editor, drag reorder
- `/admin/products/new` & `/admin/products/:id/edit` — Full product editor with multi-image upload, specs, variants, and live card preview
- `/admin/banners` — Homepage banner CRUD, toggle, and ordering
- `/admin/inquiries` — Inquiry inbox with status tabs, notes, call/WhatsApp links, and "Create Customer"
- `/admin/customers` & `/admin/customers/:id` — Customer directory, GSTIN/state validation, and billing summary
- `/admin/invoices`, `/admin/invoices/new`, `/admin/invoices/:id`, `/admin/invoices/:id/edit` — Draft/Issued/Cancelled GST invoices, live totals, payments, PDF download & print
- `/admin/reports` — Sales, GST filing (rate breakup + CSV export), Top Products, and Outstanding customers with WhatsApp reminders
- `/admin/settings` — Website Info, Billing Profiles (multiple GSTINs, bank accounts, sequential prefixes), and admin password change

## Admin User Guide

- **Add a Billing Profile (GSTIN):** Go to **Settings → Billing Profiles** → click **Add Billing Profile** → enter the label (e.g. "Surat Main"), legal name, 15-character GSTIN (auto-fills state code and PAN), address, bank/UPI details, and a unique 2–6 character uppercase invoice prefix (`<prefix>/<FY>/<0001>`) → save. The first profile becomes default automatically.

- **Add a Category:** Go to **Categories** → click **Add Category** → enter the name, optional description, upload an image, ensure **Active** is checked, and save.
- **Configure Single Global GST Rate:** Go to **Settings → Website Info** → under **Billing / GST**, set **GST Rate (%)** (`0–28`, default `18`). All product prices remain GST inclusive, and issued invoices preserve their snapshotted rate.
- **Add a Product with Variants:** Go to **Products** → click **Add Product** → fill in name, category, unit, and optional HSN code → upload up to 8 images → under **Variants & Pricing**, add rows with a label, optional size/colour/SKU, and GST-inclusive price in Rupees (leave empty for *Price on request*) → click **Create Product**.
- **Add a Homepage Banner:** Go to **Banners** → click **Add Banner** → upload a landscape banner image, add an optional title, subtitle, and link URL → save.
- **Create & Issue an Invoice:** Click **+ New Invoice** in the top bar → select the **Billing From** GSTIN profile → pick an existing customer (or enter walk-in details and optionally save as a customer) → add catalog variants and/or custom lines, enter any GST-inclusive discount in Rupees → review the live GST summary (CGST+SGST vs IGST calculated from seller profile state vs customer state) → click **Save & Issue Invoice** and confirm to assign the sequential per-profile financial-year invoice number (`<prefix>/<FY>/<0001>`). From the invoice detail page you can record payments and download/print the A4 tax invoice PDF.

## Changing the Admin Password

- **Via Admin UI:** Open the top-right avatar menu → **Change Password** (or **Settings → Account**).
- **Via Seed:** Update `ADMIN_PASSWORD` in `backend/.env` and re-run `npx prisma db seed` inside `backend/`.

## Performance, Caching & Availability

- **Server-side public cache:** Public `GET` endpoints (`/api/public/settings`, `/api/public/banners`, `/api/public/categories`, `/api/public/products`, `/api/public/products/:slug`, `/api/public/search`) use an in-memory TTL cache (`PUBLIC_CACHE_TTL_MS`, default `60s`) with concurrent request coalescing, `Server-Timing` (`db`, `total`), weak `ETag` + `Cache-Control: no-cache` (supporting `304` revalidation), and `gzip` compression.
- **Immediate admin invalidation:** Every successful `POST`, `PUT`, `PATCH`, or `DELETE` on `/api/admin/products`, `/api/admin/variants`, `/api/admin/categories`, `/api/admin/banners`, `/api/admin/settings`, `/api/admin/business-profiles`, and `DELETE /api/admin/upload` invalidates the public cache immediately so admin edits appear on the next refetch. Writes on `/api/admin/invoices`, `/api/admin/customers`, and `/api/admin/inquiries` do not invalidate public catalog cache.
- **Stale-on-failure:** If PostgreSQL fails or times out after transient retries (`withDbRetry`), expired cached public responses are served with `X-Cache: STALE` instead of a 500 error.
- **Cache warm-up & health checks:** On server startup, `warmPublicCache()` pre-populates settings, banners, categories, and the first products page.
  - `GET /api/health/live` — Instant liveness check (no DB). Point a free uptime monitor (e.g. UptimeRobot) here every 5 minutes to prevent free-tier instances from sleeping.
  - `GET /api/health/ready` — Readiness check (`db` + `cloudinary`, cached 15s, returns `503` if DB is unreachable). Use this for outage alerts.
- **Regression test:** With the backend running, run `npx tsx scripts/verify-public-perf.ts` inside `backend/`.

## Database Region, Backups & Migration

- **Active database region:** Supabase **Mumbai (`ap-south-1`)**. See `backend/MIGRATION-NOTES.md` for details and rollback steps.
- **Full JSON backup:** Export every Prisma model into `backend/backups/<timestamp>/`:
  ```bash
  cd backend
  npx tsx scripts/backup-db.ts
  ```
- **Database migration & integrity verification:** Copy all tables in FK order from `backend/.env` (source) to `backend/.env.mumbai` (target, or override via `SOURCE_ENV_FILE` / `TARGET_ENV_FILE`) and verify counts, price sums, slugs, and admin hashes:
  ```bash
  cd backend
  npx tsx scripts/migrate-db.ts          # aborts if target has rows
  npx tsx scripts/migrate-db.ts --wipe-target   # truncates target first
  ```
