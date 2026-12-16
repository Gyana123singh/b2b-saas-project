# Barina Platform CI/CD Guide

## Workflows Included
1. **CI (`.github/workflows/ci.yml`)**: Runs automatically on every push and pull request to `master`:
   - `@businessos/shared` TypeScript build
   - `@businessos/backend` `tsc --noEmit`, `tsc` build, and unit tests (`node --test` via `tsx`)
   - `@businessos/frontend` `tsc --noEmit` and Next.js production build
   - `barinatech-landing` `tsc --noEmit` and Next.js build
   - `businessos-mobile` `tsc --noEmit`
2. **CD (`.github/workflows/deploy.yml`)**: Runs automatically on push to `master` (or manually via `Actions -> CD -> Run workflow` with `auto | saas | landing | all`):
   - Pre-builds production artifacts inside GitHub Actions (avoiding low-RAM OOM on the VPS)
   - Path-filters changes so `deploy-saas` only deploys `/var/www/barina-saas` (`barina-api` + `barina-app`) and `deploy-landing` only deploys `/var/www/barinatech-landing` (`barinatech-landing`)
   - Never touches unrelated PM2 apps, `.env` files, Nginx configs, or SSL certificates
   - Runs HTTPS smoke checks against live domains after restart

## Required GitHub Repository Secrets
Add these under **GitHub Repository -> Settings -> Secrets and variables -> Actions**:

- `VPS_HOST`: `82.29.167.230`
- `VPS_USER`: `root`
- `VPS_PORT`: `22`
- `VPS_SSH_KEY`: Contents of the authorized private deploy key on the VPS (`/root/.ssh/github_actions_deploy`)

> Read the private deploy key directly on the VPS via SSH: `cat ~/.ssh/github_actions_deploy`
