# Backup Strategy — Social Blueprint AI

## Data Storage
Cloudflare D1 database.

## Automated Backups
- D1 has built-in automatic backups (30-day retention)
- Manual: `npx wrangler d1 backup create social-blueprint-db`

## Manual Export
```bash
npx wrangler d1 backup list social-blueprint-db
npx wrangler d1 backup download social-blueprint-db <backup-id>
```

## Restore
```bash
npx wrangler d1 backup restore social-blueprint-db <backup-id>
```

## RTO / RPO
- **RTO**: < 30 minutes
- **RPO**: < 24 hours
