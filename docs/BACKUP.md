# Backup Strategy — Darpan

## Data Storage
Cloudflare D1 database.

## Automated Backups
- D1 has built-in automatic backups (30-day retention)
- Manual: `npx wrangler d1 backup create darpan-db`

## Manual Export
```bash
npx wrangler d1 backup list darpan-db
npx wrangler d1 backup download darpan-db <backup-id>
```

## Restore
```bash
npx wrangler d1 backup restore darpan-db <backup-id>
```

## RTO / RPO
- **RTO**: < 30 minutes
- **RPO**: < 24 hours
