# Database Migration Notes (Tokyo -> Mumbai)

## Summary
On 2026-12-14, the ShyamalSign PostgreSQL database was migrated from Supabase Tokyo (`ap-northeast-1`) to a new Supabase project in Mumbai (`ap-south-1`) with zero data loss.

- **New region:** `ap-south-1` (Mumbai) — `aws-1-ap-south-1.pooler.supabase.com`
- **Backup taken from Tokyo:** `backend/backups/2026-12-14T16-01-57-052Z/` (13 tables, 130 total rows)
- **Migrations applied to Mumbai:**
  - `20261213134122_init`
  - `20261214004000_multi_gstin`
  - `20261214082801_global_gst_rate`
  - `20261214152732_perf_indexes` (includes `CREATE EXTENSION IF NOT EXISTS pg_trgm`)
- **Env backup:** `backend/.env.tokyo.bak` preserves the original Tokyo `DATABASE_URL` and `DIRECT_URL`.
- **Cloudinary:** Unchanged; all media assets remain in the existing Cloudinary account.

## Rollback Plan
If you ever need to roll back to the Tokyo database:

1. Copy `backend/.env.tokyo.bak` back over `backend/.env`:
   - Windows PowerShell: `Copy-Item backend\.env.tokyo.bak backend\.env -Force`
   - POSIX shell: `cp backend/.env.tokyo.bak backend/.env`
2. Restart the backend server (`npm run dev` or restart the production service).
3. Verify `GET /api/health/ready` returns `{"ok":true,"db":true,"cloudinary":true}`.

## Important Operational Warnings
- **Keep Tokyo untouched for at least 7 days:** Do not delete, pause, or overwrite the Tokyo Supabase project until you have run in production on Mumbai for at least 7 days.
- **No bi-directional sync:** Any new data created, edited, or deleted in the Mumbai database after the switch is **NOT** replicated back to the Tokyo database. Rolling back to `.env.tokyo.bak` will only show data as of the migration snapshot.
- **Deployment environment variables:** Remember to update `DATABASE_URL` and `DIRECT_URL` in your production hosting provider's environment settings before deploying.
