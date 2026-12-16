# Deployment: GitHub Pages and Vercel

The same static portfolio can be served from GitHub Pages and Vercel. The current source branch is <code>portfolio/interactive-v1</code>; <code>main</code> has not been changed.

## GitHub Pages

1. Open [Repository → Settings → Pages](https://github.com/shawnthedon/Prototype-View/settings/pages).
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Select branch <code>portfolio/interactive-v1</code>.
4. Select folder <code>/(root)</code>, then save.
5. Open the **Actions** tab and wait for the Pages deployment workflow to succeed.
6. Expected site URL: https://shawnthedon.github.io/Prototype-View/

The site requires <code>index.html</code>, <code>projects.json</code> and the <code>assets/</code> directory at the repository root. Keep them together.

When the portfolio is approved for the default branch, merge the feature branch into <code>main</code> and change the Pages source to <code>main</code> / <code>/(root)</code>.

## Vercel

A Vercel project named <code>prototype-view</code> is already linked to this GitHub repository.

- Feature-branch pushes create preview deployments.
- The production branch remains the existing Vercel production branch; do not change it to publish this preview.
- Check the latest preview deployment after each substantial update.
- No framework build is required for this plain HTML/CSS/JavaScript site. Keep the root directory at the repository root and do not add a framework build command.

## What each host does

| Host | Role |
|---|---|
| GitHub Pages | Public static portfolio |
| Vercel | Preview deployments and future dynamic application hosting |

The static site does not require Supabase credentials. The documented Next.js 16 + Supabase application, including Auth/SSR, server routes, invitation handling and Admin Studio, must be deployed as a separate dynamic application on Vercel when that work is implemented. GitHub Pages cannot execute those server-side features.

## Safe publishing checklist

- Verify <code>projects.json</code> parses as JSON.
- Confirm every <code>repoUrl</code> is intentionally public.
- Confirm every <code>demoUrl</code> is reachable and approved for public viewing.
- Keep API keys and private tokens out of the static repository.
- Test mobile layout, search, category filters, account filter, project detail dialogs and keyboard navigation.
- Check reduced-motion behaviour and text contrast.
- Do not merge into <code>main</code> until the content and public links are approved.
