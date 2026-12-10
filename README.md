# Shawn — Interactive Developer Portfolio

A responsive, dependency-free portfolio starter for showcasing software products, AI systems, mobile applications and prototypes.

## What's included

- Responsive editorial landing page
- Project cards with category filters and live search
- Interactive project case-study modal
- Light/dark theme toggle
- Capability, technology and development-approach sections
- Contact and GitHub profile links
- Static HTML/CSS/JavaScript — no build step or API keys required

## Featured examples

The initial catalogue includes PocketStrike / Relay X Swarm, MMM, AlertMe, Prototype-View, Pick Your House NG and Holographic AI Assistant. Project statuses and descriptions are intentionally conservative: active work and prototypes are not presented as shipped products. Private repositories are not linked publicly.

## Publish with GitHub Pages

1. Open https://github.com/shawnthedon/Prototype-View
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **portfolio/interactive-v1** and folder **/(root)**.
5. Save and wait for the Pages deployment to finish.
6. The site will be available at **https://shawnthedon.github.io/Prototype-View/**.

When the portfolio is ready to become the default version, merge the branch into main and change the Pages source branch to main / (root).

## Important hosting note

This first public demo is static so it can run on GitHub Pages. The broader Prototype-View specification describes Next.js 16, Supabase Auth/SSR, PostgreSQL, invitation workflows and an Admin Studio, with Vercel as the deployment target. GitHub Pages cannot run Next.js server routes, Supabase SSR middleware or server actions. Keep the static showcase on Pages, or deploy the full dynamic application to Vercel when the backend features are ready.

## Customisation checklist

- Replace the display name and headline if desired.
- Add verified project screenshots, demo URLs and public repository links.
- Confirm each project's status before changing its badge.
- Add professional contact details and social profiles.
- Add privacy-safe analytics only after the site is published.
- Do not put Supabase service-role keys, GitHub tokens or other secrets in this static site.

## Local preview

Open index.html directly in a browser, or serve the repository with any static web server. No package installation is required.
