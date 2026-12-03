# Infrastructure roadmap

Staged plan to take the project to production on a **DonWeb Cloud Server**. Each
stage leaves something working. The step-by-step operational guide is in
[`deploy.md`](deploy.md); this document says what to do, in what order, and why.

## Why DonWeb

Chosen in December 2026, over Railway and Vercel.

- **Vercel is ruled out.** The worker is an always-running process (pg-boss plus
  headless Chromium), and Vercel only runs serverless functions.
- **Railway** solved environments, backups, and automatic deploys, but it bills
  by usage in dollars, has no South American region, and left two open
  questions: whether ARCA restricts foreign datacenter IPs, and what Law 25.326
  implies for storing claves fiscales (ARCA tax passwords) outside the country.
- **DonWeb** is cheaper, bills in pesos, has an Argentine IP, and is a good way
  to learn infrastructure, security, and server administration. The trade-off is
  that maintenance is on us.

## Stage 0: Foundations (local, no cost)

- [ ] SSH: public and private keys, `~/.ssh/config`.
- [ ] DNS: A records, TTL, propagation.
- [ ] Basic Linux: users, permissions, `systemctl`, `journalctl`, `df -h`,
      `free -h`, `htop`.
- [ ] Bring up `docker/compose.prod.yml` locally to practice.

## Stage 1: Secure server

Steps 1 to 3 of [`deploy.md`](deploy.md), plus:

- [ ] `deploy` user, access only by SSH key, no root login and no passwords.
- [ ] `ufw` with only 22, 80 and 443 open.
- [ ] `unattended-upgrades` so security patches install automatically.
- [ ] Docker log rotation (`max-size` and `max-file` in
      `/etc/docker/daemon.json`), so logs do not fill the disk.

> ⚠️ **Docker bypasses `ufw`.** Any port published with `ports:` is open even if
> the firewall says otherwise. That is why Postgres uses `expose:` and only
> Caddy publishes ports. Never add `ports:` to Postgres in production.

## Stage 2: First manual deploy

- [ ] Follow [`deploy.md`](deploy.md) exactly, understanding each command before
      running it.
- [ ] Repeat it by hand a couple of times before automating it.

## Stage 3: Backups

Three layers. A backup that lives on the same server as the database does not
protect you.

- [ ] **DonWeb snapshots.** Always take one before any risky change.
- [ ] **`docker/scripts/backup.sh` via cron** every night.
- [ ] **Off-server copy** in S3-compatible storage (Cloudflare R2 or Backblaze
      B2, which have a free tier).
- [ ] **Monthly restore drill** with `docker/scripts/restore.sh`.
- [ ] `CREDENTIALS_ENCRYPTION_KEY` stored in a password manager, **separate**
      from the backups.

## Stage 4: Automatic deploy with GitHub Actions

A workflow connects to the server over SSH, checks out the version, runs
`backup.sh`, and then `docker compose up -d --build`.

- [ ] Push to `main` → deploy to **staging**.
- [ ] Tag `v*` (for example `v1.2.0`) → deploy to **production**.
- [ ] SSH key dedicated to deploys, stored in GitHub Secrets along with the host
      and user.
- [ ] `concurrency:` in the workflow, so two deploys never run at once.
- [ ] Run `pnpm check` before deploying.
- [ ] Later, if the build on the server gets slow: build the images in GitHub
      Actions, publish them to GHCR, and have the server only `pull`. Rollback
      becomes changing the tag.

## Stage 5: Staging

- [ ] A second, small Cloud Server (2 vCPU and 2 GB), separate from production.
      That way Chromium does not compete for RAM, and it also lets us test Ubuntu,
      Docker or Postgres upgrades before applying them in production.
- [ ] While there are no real clients, production plus the local environment is
      enough.
- [ ] Staging **never** uses real data: no client claves fiscales and no copies
      of the production database.
- [ ] Each environment has its own `CREDENTIALS_ENCRYPTION_KEY`.

```
feature branch ──PR──► main ──auto──► STAGING (testing)
                                          │ ok
                            tag v* ──► PRODUCTION
```

## Stage 6: Monitoring

- [ ] Uptime monitor (UptimeRobot free tier, or Uptime Kuma self-hosted).
- [ ] Disk and RAM alerts. With Chromium, memory is the first thing to run out.

## Estimated cost

DonWeb prices in December 2026, with promotional discount. Check the list price
for when the promo ends.

| Item                             | ARS per month         |
| -------------------------------- | --------------------- |
| Production (4 vCPU, 4 GB, 40 GB) | approx. 12,200        |
| Staging (2 vCPU, 2 GB), optional | approx. 10,100        |
| Backup storage                   | 0 on the free tier    |
| Domain                           | annual cost, separate |
