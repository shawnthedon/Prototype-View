# Prototype-View — Interactive Developer Portfolio

A responsive, static-first portfolio starter for presenting software products, AI systems, mobile applications, infrastructure work and prototypes across multiple GitHub accounts.

## Current features

- Responsive editorial homepage for desktop and mobile
- Static project catalogue stored in `projects.json`
- Searchable project cards and category filters
- GitHub account filter for multiple connected profiles
- Interactive project case-study dialogs
- Public repository and verified live-demo links
- Light/dark theme toggle
- Capabilities, technology and development-approach sections
- No framework build step, database connection or API keys required

## Initial catalogue

The first catalogue contains 17 project entries, including Relay X Swarm, PocketStrike (PSA), MMM, AlertMe, SmartView Pro, Pick Your House FCT, Prompt Improver, Octopussi, Holographic AI Assistant, Web3 Sentinel, AWS VPC Terraform, Awesome Agentic MCP Servers, PX27 AGTS, Prompt Factory, Multi-Meta-Matrix, EBFAA and Prototype-View.

The current account snapshot includes `shawnthedon` and `ailawalsystems`. Descriptions are intentionally conservative. Entries needing more repository review are marked accordingly. Private repository URLs and identifiers are not published in the static catalogue.

## Publish with GitHub Pages

1. Open https://github.com/shawnthedon/Prototype-View
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **portfolio/interactive-v1** and folder **/(root)**.
5. Save and wait for the Pages deployment workflow to complete.
6. Expected address: **https://shawnthedon.github.io/Prototype-View/**.

Both `index.html` and `projects.json` must be at the repository root.

## Vercel

The repository is already linked to a Vercel project named `prototype-view`. Feature-branch commits create preview deployments. The existing production branch is left unchanged.

## Multiple GitHub accounts

This static site does not call the GitHub API at runtime and does not store personal access tokens. Add accounts and selected repository records in `projects.json`. See [Portfolio Catalogue Maintenance](docs/PORTFOLIO-CATALOGUE.md).

## Hosting architecture

- **GitHub Pages:** public static showcase.
- **Vercel:** preview deployments now; future dynamic application hosting.

The full Prototype-View specification describes Next.js 16, Supabase Auth/SSR, PostgreSQL, project invitations, RLS, media storage and an Admin Studio. Those server-side features are not part of this static release. When implemented, deploy the dynamic application on Vercel separately; GitHub Pages cannot run Next.js server routes or Supabase SSR middleware.

See [Deployment Guide](docs/DEPLOYMENT.md) for setup instructions.

## Local preview

Open `index.html` in a browser from a local static server. Keep `projects.json` beside it so the catalogue can load.

## Safety

Never commit Supabase service-role keys, GitHub tokens, passwords or other secrets. Link only public repositories from the public catalogue.
