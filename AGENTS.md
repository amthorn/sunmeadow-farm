---
description: Project rules for Sunmeadow Farm — all changes require a pull request and GitHub-only Cloud Run deployments
---

# Project Rules: Sunmeadow Farm

## Pull Request Policy (All Changes Require a PR)

- **Never push directly to `main`.** Every change to Sunmeadow Farm must be submitted through a pull request targeting `main`.
- **Standard Workflow**:
  1. Create a descriptive feature branch off the latest `origin/main` and implement your changes.
  2. Verify locally before pushing (`bun run build && node --check server.js`).
  3. Push the feature branch and open a pull request targeting `main` with a clear title and summary. GitHub Actions automatically runs the `Type-check & Build` check on every PR.
  4. Wait for the `Type-check & Build` check to pass before merging into `main` (prefer squash-merge and deleting the feature branch).
  5. Merging a PR into `main` automatically triggers GitHub Actions to build and deploy `sunmeadow-farm` to Google Cloud Run.

## Deployment Policy (GitHub Actions on Merge to `main`)

- **Deploy through GitHub (`amthorn/sunmeadow-farm`).** Production deployments to Cloud Run (`sunmeadow-farm`, project `brickvault-lego-2026`, region `us-east1`) are handled automatically by `.github/workflows/deploy-cloud-run.yml` via Workload Identity Federation whenever a PR is merged into `main`.
- Avoid manual `gcloud run deploy` commands from local or agent sessions once CI/CD is active; manual re-deploys can be triggered via `workflow_dispatch` on `.github/workflows/deploy-cloud-run.yml`.

## Autonomous Execution Policy (No Per-Change Permission Needed)

- **Proceed end-to-end without asking for confirmation** on routine Sunmeadow Farm changes: creating feature branches, opening pull requests, squash-merging PRs into `main` once `Type-check & Build` passes, auditing (>= 4/5) and releasing `firestore.rules` to `sunmeadow-farm-db`, and letting GitHub Actions deploy `sunmeadow-farm` to Cloud Run (or triggering `workflow_dispatch` re-deploys).
- Only pause to confirm if a change would affect resources outside `sunmeadow-farm` / `sunmeadow-farm-db`, delete production data/services, or modify GCP IAM/billing policies.

## Infrastructure Isolation

- Stay strictly scoped to `sunmeadow-farm` (Cloud Run) and `sunmeadow-farm-db` (Firestore) inside `brickvault-lego-2026`. Never modify or interfere with other services, databases, or Workload Identity providers in the shared GCP project.
- Always audit `firestore.rules` before releasing changes to `sunmeadow-farm-db`.
- **Firestore rules 1,000-expression budget**: Keep worst-case `/farms/{farmId}` write evaluations comfortably under ~780 AST nodes (Firestore hard-fails at 1,000 expressions with `permission-denied`). Never use `hasOnly`/`hasAll` on the 20+ key farm document and avoid deep per-field nested sub-object validators (validate new optional maps/lists with compact key-count + type/size bounds like `mastery`, `achievementStats`, and `townOrders`).

## Character Voice Guidelines (Mimi)

- **Mimi should never say the word "dear"** anywhere in UI copy, dialogue, guide text, or notifications. Keep her voice warm and friendly without using "dear".
