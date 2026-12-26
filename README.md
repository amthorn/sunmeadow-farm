# Sunmeadow Farm

A 32-bit retro top-down idle farming Progressive Web App (PWA) with multi-tile crops (`1×1`, `1×2`, `2×2`), unlockable seeds (ranging from 20 seconds to 24 hours), growth tonics, expandable farmland, strictly in-order Daily Adventures, personal cloud-saved farms, and an Administrator balance console.

## Live App

- **Production URL**: https://sunmeadow-farm-pwri3pjg5a-ue.a.run.app

## Local Development

```bash
bun install
bun run dev
```

### Build & Verify

```bash
bun run build
node --check server.js
```

## Contributing & Deployment

All changes must be submitted via a **Pull Request** targeting `main` (see [AGENTS.md](./AGENTS.md)):

1. Create a feature branch off `main`.
2. Push your branch and open a pull request — GitHub Actions runs `Type-check & Build`.
3. Merging the PR into `main` automatically builds and deploys `sunmeadow-farm` to Google Cloud Run (`brickvault-lego-2026`, `us-east1`) via Workload Identity Federation.
