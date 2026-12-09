# Backend Contract — Prototype-View

This document records the frontend integration contract supplied for the existing Supabase project. It is not a migration file and does not authorize schema changes.

## Project identity

- Supabase project ref: `agfctmgrhdetzqdhknej`
- Database: PostgreSQL
- App: Next.js 16 App Router / TypeScript
- Auth: Supabase Auth with cookie-based SSR sessions
- Media bucket specified by the project contract: `showcase-media`

## Tables and fields described by the supplied schema

### public.profiles
`id`, `email`, `full_name`, `avatar_url`, `role`, `created_at`, `updated_at`

### public.projects
`id`, `owner_id`, `slug`, `title`, `tagline`, `description`, `client_or_domain`, `status`, `visibility`, `is_published`, `featured`, `sort_index`, `completed_at`, `live_url`, `repo_url`, `categories`, `stack_tags`, `cover_media`, `metrics`, `blocks`, `theme_override`, `metadata`, `created_at`, `updated_at`

Documented status values: `active`, `prototype`, `live`, `shipped`, `archived`.
Documented visibility values: `draft`, `unlisted`, `published`, `archived`.

### public.project_invites
`id`, `project_id`, `inviter_id`, `invitee_email`, `invite_token`, `role`, `status`, `created_at`, `expires_at`

Documented role values: `viewer`, `editor`, `collaborator`.
Documented invitation status values: `pending`, `accepted`, `declined`.

### Showcase extensions described by the supplied schema
- `public.site_config`: singleton visual tokens, density, availability and hero copy.
- `public.taxonomies`: category and stack-tag filter configuration.
- Storage bucket `showcase-media`: public read + authenticated admin write as controlled by Storage policies.

## Security model

- RLS is enabled on `profiles`, `projects`, and `project_invites`.
- Public project reads are limited by the published visibility contract and actual RLS policy.
- Project owners manage their own projects.
- Accepted collaborators can view projects when permitted by the existing helper/policy.
- Invitation owners manage invites; invitees may view their own invites and update only pending invite status.
- The supplied schema describes `handle_new_user`, `is_accepted_collaborator`, and `enforce_invite_status_only_update` functions/triggers. Preserve them; do not recreate or replace them from frontend work.
- Authorization must be enforced by RLS and verified server-side. Hiding controls in the browser is not authorization.
- Never use `raw_user_meta_data` / user-editable metadata as an authorization source.
- Never expose service-role or secret keys to browser code.

## Integration caveats that must be verified before live wiring

A previous schema audit in the project conversation reported that the live database initially had only the three core tables and did not yet expose the showcase extension fields, `site_config`, `taxonomies`, or the `showcase-media` bucket. The supplied later schema specification describes these as implemented. The currently connected Supabase tool account does not expose project `agfctmgrhdetzqdhknej`, so this session cannot independently verify the latest live state or regenerate authoritative types.

Therefore:
1. Build the UI against an isolated typed contract and local fixtures first.
2. Do not ship queries that assume extension tables/columns exist until verified.
3. Do not create or alter schema, policies, triggers, functions, buckets or existing records as a workaround.
4. At the integration gate, connect the Supabase account that has access to `agfctmgrhdetzqdhknej`, inspect tables/columns/policies/bucket, generate types, and reconcile differences.
5. The requested paused/pending project presentation states are not in the documented `projects.status` values. Do not write those values into `status` unless the live database explicitly supports them. Treat them as a display-only derived state only if a defined metadata convention exists; otherwise keep them as editorial UI filters until agreed and supported.

## SSR implementation notes

Use `@supabase/ssr`:
- Browser client: `createBrowserClient` in `lib/supabase/client.ts`.
- Server client: `createServerClient` in `lib/supabase/server.ts`, reading/writing Next.js cookies.
- Next.js 16 `proxy.ts` refreshes sessions via `supabase.auth.getClaims()` and returns the response carrying refreshed cookies.
- Use the publishable key in `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the documented legacy anon key only if that is what the project provides).
- Do not put a service-role key in any `NEXT_PUBLIC_*` variable.

Reference: https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs
