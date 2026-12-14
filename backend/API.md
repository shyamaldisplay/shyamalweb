# ShyamalSign Backend API Reference

Base URL: `http://localhost:5000/api`

## Core Conventions

- **Money in Paise (Integer):** All monetary fields (`price`, `priceFrom`, `unitPrice`, `subtotal`, `discount`, `taxableTotal`, `cgstTotal`, `sgstTotal`, `igstTotal`, `roundOff`, `grandTotal`, `amountPaid`, `amount`, etc.) are **integers in paise** (e.g. Rs. 4,000 = `400000`). Never send floats.
- **GST-Inclusive Pricing & Single Global Rate:** Every product variant price and invoice line `unitPrice` is **GST inclusive** using the single business-wide `gstRate` (`0–28`, integer, default `18`) configured in `BusinessSettings`. Issued invoices freeze each item's snapshotted `gstRate` permanently. The backend calculates taxable value, CGST/SGST (intra-state) or IGST (inter-state), proportional inclusive discount distribution, and rupee round-off.
- **Invoice Numbering (Per Billing Profile & FY):** Assigned only when a `DRAFT` invoice is issued via `POST /api/admin/invoices/:id/issue`, sequentially per `(businessProfileId, financialYear)` using Indian Financial Year (April–March) format: `<prefix>/<FY>/<0001>` (e.g. `SE1/2026-27/0001`). GST rule recommends total invoice number length `<= 16` chars (`prefix`: `2–6` uppercase alphanumeric chars `A-Z`, `0-9`, unique per profile).
- **GST Supply Type:** Determined per invoice by comparing the selected **seller billing profile's** `stateCode` with the customer's `stateCode` (`CGST + SGST` if same state, `IGST` if different state).
- **Response Envelope:**
  - Success: `{ "data": ..., "meta"?: { "page": 1, "limit": 20, "total": 100, "totalPages": 5 } }`
  - Error: `{ "error": { "message": "...", "details"?: ... } }`
- **Authentication:** Admin routes require the `token` httpOnly cookie set by `/api/admin/auth/login` (or `Authorization: Bearer <token>` header). Public routes send `Cache-Control: no-store`.

---

## Health

### `GET /api/health`
- **Auth:** None
- **Response:** `{ "ok": true, "db": true, "cloudinary": true }`

---

## Public APIs (`Cache-Control: no-store`, no auth)

### `GET /api/public/settings`
Returns website-only business details (`businessName`, `tagline`, `aboutText`, `phone`, `whatsapp`, `email`, `addressLine1`, `addressLine2`, `city`, `state`, `pincode`, `workingHours`, `mapUrl`, `instagram`, `facebook`, `youtube`, `logoUrl`) plus `gstins`: `[{ label, gstin }]` from active billing profiles. Never returns bank details, UPI ID, or billing terms.

### `GET /api/public/banners`
Returns active banners ordered by `sortOrder` asc.

### `GET /api/public/categories`
Returns active categories ordered by `sortOrder` asc, each with `productCount` (active products only).

### `GET /api/public/categories/:slug`
Returns a single active category by `slug` with `productCount`.

### `GET /api/public/products`
- **Query:** `category` (slug), `q`, `featured` (`true`|`false`), `minPrice` (paise), `maxPrice` (paise), `sort` (`newest`|`name`|`price_asc`|`price_desc`|`manual`), `page`, `limit`
- **Response:** Paginated active products in active categories, each with active `variants`, `priceFrom` (min non-null variant price or `null`), and `hasPrice` (does not return `gstRate`).

### `GET /api/public/products/:slug`
Returns active product by `slug` with active `variants`, `category`, `priceFrom`, `hasPrice`, and up to 4 `relatedProducts` from the same category (does not return `gstRate`).

### `GET /api/public/search?q=`
Quick search returning `{ "data": { "products": [...], "categories": [...] } }` (up to 8 each).

### `POST /api/public/inquiries`
- **Rate limit:** 10 / hour / IP
- **Body:** `{ "name": "Ravi Patel", "phone": "+91 9876543210", "email"?: "ravi@example.com", "message"?: "Need 3x5 LED board", "productId"?: "...", "website"?: "" }`
  - `phone` validates 10-digit Indian mobile (optional `+91`).
  - `website` is a honeypot (if non-empty, silently accepted and dropped).

---

## Admin Auth

### `POST /api/admin/auth/login`
- **Auth:** None (rate limit: 5 / 15 min / IP)
- **Body:** `{ "email": "admin@shyamalsign.in", "password": "..." }`
- **Response:** Sets httpOnly `token` cookie (7 days), returns `{ "data": { "admin": { "id", "email", "name" } } }`.

### `POST /api/admin/auth/logout`
- **Auth:** None
- Clears `token` cookie.

### `GET /api/admin/auth/me`
- **Auth:** Admin
- Returns `{ "data": { "id", "email", "name" } }`.

### `POST /api/admin/auth/change-password`
- **Auth:** Admin
- **Body:** `{ "currentPassword": "...", "newPassword": "..." }` (min 8 chars)

---

## Admin Dashboard & Reports (Auth: Admin)

### `GET /api/admin/dashboard`
- **Query:** `businessProfileId?` (`all` or omitted = combined across profiles)
- Returns `{ counts: { products, activeProducts, categories, newInquiries, totalInquiries, customers, businessProfiles }, thisMonthSales, thisFySales, outstandingAmount, lastInquiries, lastInvoices, monthlySales }`.

### `GET /api/admin/reports/sales`
- **Query:** `businessProfileId?`, `from?`, `to?`, `groupBy?=day|month`
- Returns `totals` and period `series` for `ISSUED` invoices.

### `GET /api/admin/reports/gst`
- **Query:** `businessProfileId?`, `month?=YYYY-MM` (or `from?`, `to?`)
- Returns `summary` (`invoiceCount`, `taxableTotal`, `cgstTotal`, `sgstTotal`, `igstTotal`, `totalTax`, `grandTotal`), `rateBreakup`, `profileBreakup` (`[{ businessProfileId, label, gstin, invoiceCount, taxableTotal, cgstTotal, sgstTotal, igstTotal, totalTax, grandTotal }]`), and `invoices`.

### `GET /api/admin/reports/top-products`
- **Query:** `businessProfileId?`, `from?`, `to?`, `limit?` (default 10, max 50)
- Returns top products by revenue from `ISSUED` invoices.

### `GET /api/admin/reports/outstanding`
- **Query:** `businessProfileId?`
- Returns customers with unpaid/partial `ISSUED` invoices and remaining balances.

### `GET /api/admin/reports/invoices.csv`
- **Query:** `businessProfileId?`, `from?`, `to?`
- Downloads CSV of `ISSUED` invoices with `Invoice No`, `Seller GSTIN`, `Billing Profile`, customer details, and rupee amounts.

---

## Admin Categories (Auth: Admin)

- `GET /api/admin/categories` — All categories (incl. inactive) with `productCount`.
- `POST /api/admin/categories` — Body: `{ name, description?, image?, imagePublicId?, isActive?, sortOrder? }`.
- `PATCH /api/admin/categories/reorder` — Body: `[{ id, sortOrder }]`.
- `GET /api/admin/categories/:id`
- `PATCH /api/admin/categories/:id` — Body: partial + `regenerateSlug?: boolean`.
- `DELETE /api/admin/categories/:id` — Returns `409` if category has products.

---

## Admin Products & Variants (Auth: Admin)

- `GET /api/admin/products` — Query: `category?`, `q?`, `isActive?`, `isFeatured?`, `hasPrice?`, `page?`, `limit?`.
- `POST /api/admin/products` — Body: `{ name, description?, categoryId, images?: [{ url, publicId }], specs?, hsnCode?, unit?, isFeatured?, isActive?, sortOrder?, variants?: [{ label, size?, colour?, sku?, price?, priceNote?, isActive?, sortOrder? }] }` (server sets `gstRate` to the global `BusinessSettings.gstRate` and ignores any client-sent `gstRate`).
- `PATCH /api/admin/products/reorder` — Body: `[{ id, sortOrder }]`.
- `GET /api/admin/products/:id`
- `PATCH /api/admin/products/:id` — Partial update; `variants` performs full replacement sync (upsert by `id`, create without `id`, delete omitted); removed `images` are deleted from Cloudinary.
- `DELETE /api/admin/products/:id`
- `PATCH /api/admin/products/:id/toggle-active`
- `PATCH /api/admin/products/:id/toggle-featured`
- `POST /api/admin/products/:id/duplicate` — Creates inactive copy `"<name> (Copy)"` without images.
- `POST /api/admin/products/:id/variants` — Add variant to product.
- `PATCH /api/admin/variants/bulk-price` — Body: `[{ id, price }]` (`price`: int paise >= 0 or `null`).
- `PATCH /api/admin/variants/:variantId`
- `DELETE /api/admin/variants/:variantId`

---

## Admin Image Upload (Auth: Admin)

- `POST /api/admin/upload` — Rate limit: 60 / 10 min / IP. `multipart/form-data` with field `file` or `files` (max 8 files, 5 MB each, jpg/png/webp validated by mimetype + magic bytes), optional `folder` (`products` | `categories` | `banners` | `logo`, default `products`). Returns `[{ url, publicId, width, height }]`.
- `DELETE /api/admin/upload` — Body: `{ publicId }`.

---

## Admin Banners (Auth: Admin)

- `GET /api/admin/banners`
- `POST /api/admin/banners` — Body: `{ title?, subtitle?, imageUrl, publicId?, linkUrl?, isActive?, sortOrder? }`
- `PATCH /api/admin/banners/reorder` — Body: `[{ id, sortOrder }]`
- `GET /api/admin/banners/:id`
- `PATCH /api/admin/banners/:id`
- `PATCH /api/admin/banners/:id/toggle`
- `DELETE /api/admin/banners/:id`

---

## Admin Inquiries (Auth: Admin)

- `GET /api/admin/inquiries/counts` — `{ NEW, CONTACTED, CLOSED, total }`
- `GET /api/admin/inquiries` — Query: `status?`, `q?`, `from?`, `to?`, `page?`, `limit?`
- `GET /api/admin/inquiries/:id`
- `PATCH /api/admin/inquiries/:id` — Body: `{ status?, adminNote? }`
- `DELETE /api/admin/inquiries/:id`
- `POST /api/admin/inquiries/:id/to-customer` — Creates and returns a `Customer`.

---

## Admin Customers & States (Auth: Admin)

- `GET /api/admin/meta/states` — Indian states & UTs table (`[{ code, name }]`).
- `GET /api/admin/customers` — Query: `q?` (name/phone/gstin), `page?`, `limit?`.
- `POST /api/admin/customers` — Body: `{ name, phone?, email?, gstin?, addressLine?, city?, state?, stateCode?, pincode? }`.
- `GET /api/admin/customers/:id` — Includes `invoices` and `summary` (`invoiceCount`, `issuedCount`, `totalBilled`, `totalPaid`, `outstanding`).
- `PATCH /api/admin/customers/:id`
- `DELETE /api/admin/customers/:id` — Returns `409` if customer has issued invoices.

---

## Admin Website Settings (Auth: Admin)

- `GET /api/admin/settings` — Website & global tax `BusinessSettings` record (name, tagline, about, contact, address, hours, map, socials, logo, `gstRate`).
- `PUT /api/admin/settings` — Partial update validated for 6-digit pincode, email, map URL, `gstRate` (`0–28` integer), etc. Changing `gstRate` applies only to new/draft calculations and never alters issued invoices. Automatically removes replaced `logoPublicId` from Cloudinary.

---

## Admin Billing Profiles / Multi-GSTIN (Auth: Admin)

- `GET /api/admin/business-profiles` — Query: `active?=true|false`. Ordered by `sortOrder` asc; includes `_count.invoices`.
- `POST /api/admin/business-profiles` — Body: `{ label, legalName, tradeName?, gstin, pan?, addressLine1, addressLine2?, city, state?, stateCode, pincode, phone?, email?, bankName?, bankAccountNo?, bankIfsc?, bankBranch?, upiId?, logoUrl?, logoPublicId?, invoicePrefix, invoiceTerms?, isDefault?, isActive? }`. First profile created becomes default automatically. Validates 15-char GSTIN (`gstin[0..2] === stateCode`), optional PAN (`pan === gstin[2..12]`), IFSC, 6-digit pincode, and 2–6 char uppercase alphanumeric `invoicePrefix`.
- `GET /api/admin/business-profiles/:id`
- `PATCH /api/admin/business-profiles/:id` — Partial update with cross-field GSTIN/stateCode/PAN validation and Cloudinary logo cleanup on replacement.
- `DELETE /api/admin/business-profiles/:id` — Returns `409` if profile has any invoices (deactivate instead). Re-assigns default if deleting a zero-invoice default profile.
- `PATCH /api/admin/business-profiles/:id/set-default` — Atomically sets profile as default (`409` if inactive).
- `PATCH /api/admin/business-profiles/:id/toggle-active` — Toggles `isActive` (`409` if attempting to deactivate the default profile).
- `PATCH /api/admin/business-profiles/reorder` — Body: `[{ id, sortOrder }]`.

---

## Admin Invoices & Payments (Auth: Admin)

- `GET /api/admin/invoices` — Query: `businessProfileId?` (`all` or omitted = all), `status?`, `paymentStatus?`, `customerId?`, `q?`, `from?`, `to?`, `page?`, `limit?`. Includes `businessProfile` summary and `seller*` snapshot fields.
- `POST /api/admin/invoices` — Create `DRAFT`. Body accepts `businessProfileId?` (defaults to active default profile; `409` if none active):
  ```json
  {
    "businessProfileId": "Optional; defaults to active default billing profile",
    "customerId": "...",
    "customerName": "Optional if customerId provided",
    "discount": 5000,
    "items": [
      { "variantId": "...", "quantity": 1 },
      { "description": "Installation", "quantity": 1, "unitPrice": 55000, "unit": "job" }
    ]
  }
  ```
  All invoice items (variant and custom) use the global `BusinessSettings.gstRate`; any client-sent `gstRate` is ignored.
- `GET /api/admin/invoices/:id`
- `PATCH /api/admin/invoices/:id` — Edit `DRAFT` only (`409` if not `DRAFT`). Allows switching `businessProfileId`, which recalculates CGST+SGST vs IGST and refreshes seller snapshot fields. Saving a draft also recalculates line totals with the current global `gstRate`.
- `DELETE /api/admin/invoices/:id` — Delete `DRAFT` only (`409` if not `DRAFT`).
- `POST /api/admin/invoices/:id/issue` — Transitions `DRAFT` -> `ISSUED` (`409` if assigned profile is inactive or missing), recalculates draft items against the current global `gstRate`, allocates atomic sequential `<prefix>/<FY>/<0001>` number per `(businessProfileId, financialYear)`, snapshots all `seller*` fields and item `gstRate`, and returns `{ data: invoice, warnings: string[] }`.
- `POST /api/admin/invoices/:id/cancel` — Body: `{ reason }`. Only `ISSUED` -> `CANCELLED`.
- `POST /api/admin/invoices/:id/duplicate` — Creates a new `DRAFT` copy.
- `GET /api/admin/invoices/:id/pdf` — Streams A4 GST Tax Invoice PDF using seller snapshots (live profile for `DRAFT`, frozen snapshot for `ISSUED`/`CANCELLED`).
- `POST /api/admin/invoices/:id/payments` — Body: `{ amount, mode, reference?, paidAt?, note? }`. Only on `ISSUED`; `amount <= balance`. Recomputes `amountPaid` & `paymentStatus`.
- `DELETE /api/admin/payments/:paymentId` — Deletes payment and recomputes `amountPaid` & `paymentStatus`.
