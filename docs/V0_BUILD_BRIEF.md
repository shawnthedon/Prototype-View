# Prototype-View — v0 Build Brief

## Mission

Build the complete Prototype-View portfolio as a spatial workstation: part premium developer portfolio, part interactive project showcase, and part private command centre. The site must feel like a real, carefully art-directed desk/workstation rather than a generic SaaS dashboard or template portfolio.

**Frontend generator:** v0 (Next.js output)
**Repository:** `shawnthedon/Prototype-View`
**Framework:** Next.js 16 App Router, React, TypeScript
**Backend of record:** Existing Supabase project `agfctmgrhdetzqdhknej`
**Hosting target:** Vercel

## Non-negotiable architecture

- Preserve the existing Supabase project, tables, data, Auth users, RLS policies, triggers, functions, and Storage bucket.
- Do not create a new Supabase project or introduce another authentication provider.
- Do not run schema migrations or alter policies as part of frontend generation.
- Do not expose a service-role key or any privileged secret in browser code.
- Use `@supabase/ssr` with separate browser and server clients, plus Next.js 16 `proxy.ts` for session refresh.
- All user-facing data access must remain RLS-scoped. Never trust client-provided owner IDs or role values.
- Use the schema contract in `docs/BACKEND_CONTRACT.md`; treat any schema discrepancy as an integration gate, not permission to mutate the database.
- Build with typed data-access modules and graceful empty/loading/error states. No hard-coded demo content in production paths.
- Keep mock fixtures isolated to Storybook/dev/demo mode and make the live data adapter the single switchable integration boundary.

## Product experience

### 1. Public workstation / homepage

Create an editorial, spatial workstation with the **Crisp Daylight Utility** visual direction:
- Warm off-white / soft daylight surfaces, restrained charcoal typography, muted neutral borders, one controlled accent token.
- High-quality typography hierarchy, generous spacing, precise alignment, tactile cards and subtle shadows.
- A realistic workstation/desk environment as the visual anchor, with an intentional day/night scene capability.
- Avoid loud gradients, excessive glassmorphism, neon cyberpunk styling, oversized rounded SaaS cards, and generic template hero sections.
- Motion should be quiet and purposeful: gentle scene transitions, hover feedback, reveal animations, reduced-motion support.

Desktop:
- Main desk/workstation stage.
- Floating Command Rail for navigation and global actions.
- Project Intelligence area with featured, active, shipped and in-progress work.
- Interactive notepad / audience hub for biography, availability, contact and collaboration entry points.
- Project filters driven by taxonomy data when available.
- Clear access to case studies and external live/repository links.

Mobile:
- Recompose the workstation into a readable mobile-first layout.
- Replace the floating desktop Command Rail with a **Bottom Thumb Dock**.
- Keep all actions reachable without horizontal scrolling.
- Use responsive media, touch-sized controls, and simplified scene framing.
- Never shrink the desktop layout into a narrow column.

### 2. Project discovery and case studies

Support project lifecycle and publishing separately:
- Project lifecycle display: active, prototype, live, shipped, archived, plus paused and pending presentation states where present in the agreed project metadata.
- Publishing visibility: draft, unlisted, published, archived.
- Featured ordering and manual sort order.
- Search/filter by category and stack tag.
- Each project detail route should render composable JSONB case-study blocks, not a hard-coded one-off page.

Block Composer block types:
- Overview / narrative
- KPI strip
- Media gallery
- Before/after reveal
- Architecture / technical breakdown
- Links / CTA
- Timeline or progress / telemetry where project data supports it

Case-study pages need excellent typography, media rhythm, clear problem/approach/outcome storytelling, accessible before/after interaction, and responsive layouts.

### 3. Project intelligence and telemetry

Provide a project intelligence surface for active/in-progress work:
- Progress and milestone status
- KPI/metric cards
- Recent activity / updates
- Stage/preloader state when supplied in project metadata
- Links to live deployment, repository and external team workspaces
- Clear distinction between reported/verified metrics and editorial notes

Never fabricate activity, progress, metrics, or service status. Empty telemetry must render as “not reported” rather than invented values.

### 4. Admin Studio (/admin)

Build a protected, responsive Admin Studio with:
- Overview dashboard
- Projects table/grid with search, filters, sorting and lifecycle/publishing state
- Create/edit project flow
- JSONB Block Composer with reorder, add, edit, duplicate and remove operations
- Metrics editor
- Cover-media editor and gallery manager
- Before/after media pair editor
- Theme override editor
- Featured/sort controls
- Draft / unlisted / published / archived publishing controls
- Taxonomy manager (only when the corresponding table is confirmed present)
- Global site configuration editor (only when `site_config` is confirmed present)
- Invitation Hub
- Project collaborator and role management
- Profile/account settings

Admin routes must be server-guarded and every mutation must be authorized by Supabase RLS. The UI guard is not a security boundary.

### 5. Invitation Hub and collaboration

Use the existing `project_invites` model:
- Owners can create and manage invitations.
- Invitees can view their own invitations and accept/decline pending invites.
- Show role, project, inviter, expiration and status.
- Support email-matched invitation onboarding and token/deep-link routing only where the existing schema and policies permit it.
- Preserve the database column-lock rule: invitees may only change the invitation status.
- Never allow invitees to edit project_id, inviter_id, invitee_email, role, created_at or expires_at.

### 6. Media management

Use the existing `showcase-media` bucket if confirmed available:
- Project cover media
- Day/night workstation scenes
- Case-study gallery assets
- Before/after comparison pairs
- Downloadable project documents
- Upload progress, previews, replace/remove flows, alt text and responsive renditions.
- Validate MIME type and file size in the client for usability, but rely on Storage policies for authorization.
- Do not upload to a guessed bucket or silently create one.

## Routes

Public:
- `/` — workstation portfolio
- `/projects/[slug]` — project case study
- `/about` — profile / capabilities
- `/contact` — contact / availability
- `/auth/login` — sign in
- `/auth/callback` — Supabase Auth callback

Protected:
- `/admin` — Admin Studio
- `/admin/projects`
- `/admin/projects/new`
- `/admin/projects/[id]`
- `/admin/media`
- `/admin/invitations`
- `/admin/settings`

## Engineering requirements

- Next.js 16 App Router, TypeScript strict mode.
- Server Components by default; Client Components only for real interaction.
- Tailwind CSS and accessible shadcn/ui primitives where useful.
- Framer Motion for intentional motion; respect `prefers-reduced-motion`.
- React Hook Form + Zod for forms and validation.
- Typed Supabase database contract; never use `any` for database rows.
- Centralized data access: `lib/data/*`; no scattered Supabase queries in visual components.
- Separate public read models from admin mutation modules.
- Use `proxy.ts` (Next.js 16) for Supabase session refresh.
- Add error boundaries, loading skeletons, not-found states, empty states and toast feedback.
- Add metadata, Open Graph, sitemap, robots and accessible semantic structure.
- Responsive at 360px, 390px, 768px, 1024px, 1440px and wide desktop.
- No horizontal overflow at mobile widths.
- Add unit tests for data mapping, state transitions, publishing rules and form schemas.
- Add Playwright smoke coverage for homepage, project details, login redirect and protected admin routes.
- Keep Actions lean; do not add expensive repeated workflows.

## Required implementation sequence

1. Generate the public workstation UI using local fixtures only.
2. Build project detail and reusable JSONB block renderer.
3. Build admin shell and project editor / Block Composer.
4. Build invitation and media interfaces.
5. Add Supabase SSR clients, auth callback and Next.js 16 proxy.
6. Generate database types from the live project once the correct Supabase project connection is available.
7. Verify the actual live schema and Storage policies before enabling live features.
8. Connect public project reads and verify RLS behavior.
9. Connect admin mutations, media uploads and invitations.
10. Run typecheck, lint, unit tests and focused browser tests.
11. Deploy a Vercel preview and inspect mobile + desktop before production promotion.

## v0 output expectations

Generate maintainable source code, not just screenshots. Keep components modular, use real route structure, and commit the generated code to the repository branch `feat/v0-portfolio-workstation`. Do not push directly to `main`.
