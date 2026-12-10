# Deployment: GitHub Pages and Vercel

The same static portfolio can be served from GitHub Pages and Vercel. The current source branch is `portfolio/interactive-v1`; `main` has not been changed.

## GitHub Pages

1. Open the repository: https://github.com/shawnthedon/Prototype-View
2. Open **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Select branch `portfolio/interactive-v1`.
5. Select folder `/(root)`, then save.
6. Open the **Actions** tab and wait for the Pages deployment workflow to succeed.
7. Expected site URL: https://shawnthedon.github.io/Prototype-View/

The site requires both `index.html` and `projects.json` at the repository root. Keep them together.

When the portfolio is approved for the default branch, merge the feature branch into `main` and change the Pages source to `main` / `/(root)`.

## Vercel

A Vercel project named `prototype-view` is already linked to this GitHub repository in the connected Vercel team.

- Feature-branch pushes create preview deployments.
- The production branch remains the existing Vercel production branch; do not change it just to publish this preview.
- Latest preview deployment can be checked in the Vercel project dashboard.
- No framework build is required for this plain HTML/CSS/JavaScript site. Keep the root directory at the repository root and do not add a framework build command.

## What each host does

| Host | Role |
|---|---|
| GitHub Pages | Public static portfolio |
| Vercel | Preview deployments and future dynamic application hosting |

The static site does not require Supabase credentials. The documented Next.js 16 + Supabase application, including Auth/SSR, server routes, invitation handling and Admin Studio, must be deployed as a separate dynamic application on Vercel when that work is implemented. GitHub Pages cannot execute those server-side features.

## Safe publishing checklist

- Verify `projects.json` parses as JSON.
- Confirm every `repoUrl` is intentionally public.
- Confirm every `demoUrl` is still reachable.
- Keep API keys and private tokens out of the static repository.
- Test mobile layout, search, category filters, account filter and project detail dialogs.
- Do not merge into `main` until the content and public links are approved.
