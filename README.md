# Prototype-View

A mobile-first spatial workstation and portfolio platform built with Next.js 16, TypeScript, Tailwind CSS 4 and Supabase.

## Current foundation

- Supabase Auth with email magic links and GitHub OAuth callback handling.
- Next.js server/browser Supabase clients and Next 16 `proxy.ts` session refresh.
- Published project showcase, project case-study route and authenticated project management.
- Project invitations with accept/decline workflow.
- Admin Studio for global site configuration and filter taxonomies.
- Supabase migrations, RLS policies, storage bucket policies and generated database types.

## Local setup

1. Install Node.js 22 or newer.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. The publishable key is safe for browser use; never add a service-role key to a `NEXT_PUBLIC_*` variable.
4. Install and run:

   ```bash
   npm install
   npm run dev
   ```

5. In Supabase Auth URL Configuration, set the Site URL to your deployed app origin. Add full callback URLs to the redirect allow list, including `http://localhost:3000/auth/callback` and `https://prototype-view.vercel.app/auth/callback`.
6. For GitHub OAuth, configure the GitHub OAuth application callback URL as `https://agfctmgrhdetzqdhknej.supabase.co/auth/v1/callback`, then enable the GitHub provider in Supabase Auth.
6. Deploy the same two public environment variables in Vercel.

## Supabase

Project: `agfctmgrhdetzqdhknej`

The migration history in `supabase/migrations` records the two original migrations and the additive showcase/security migrations. Apply migrations with the Supabase CLI after linking the project:

```bash
npx supabase login
npx supabase link --project-ref agfctmgrhdetzqdhknej
npx supabase db push
npx supabase gen types typescript --project-id agfctmgrhdetzqdhknej --schema public > types/supabase.ts
```

Do not run `db reset` against production. Use a Supabase development branch or a local database for destructive test cycles.

## First administrator bootstrap

New profiles receive the `member` role. After the intended owner has registered and their profile row exists, promote the correct account once from the Supabase SQL Editor using its verified Auth email:

```sql
UPDATE public.profiles
SET role = 'owner'
WHERE id = (
  SELECT id FROM auth.users
  WHERE lower(email) = lower('YOUR_VERIFIED_EMAIL')
);
```

This must be performed by a trusted project administrator using the Supabase Dashboard. Users cannot change their own role or email through the public API. Keep the email private and do not commit it.

## Important boundaries

- Public project listing currently returns only rows with `is_published = true`.
- Drafts are private to their owners; accepted collaborators can read their projects.
- Unlisted token-based public sharing is not implemented yet; the schema currently has project visibility and invite tokens, but no public project-share token flow.
- Showcase media is public-read. Upload, update and delete are restricted to profiles with `admin` or `owner` role.
- The workstation day/night source images referenced in the design specification still need to be added and uploaded to `showcase-media`.
- Do not describe telemetry as live until a real telemetry source is connected.

## Quality checks

```bash
npm run typecheck
npm run lint
npm run build
```
