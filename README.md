# Prototype-View

A spatial workstation portfolio and project command centre built with Next.js 16, TypeScript, Supabase and Vercel.

## Product direction

Prototype-View combines a premium public portfolio, composable project case studies, project intelligence/telemetry, collaboration invitations and a protected Admin Studio.

The visual direction is **Crisp Daylight Utility**: warm daylight surfaces, restrained typography, a real workstation/desk visual anchor, a floating desktop Command Rail and a mobile Bottom Thumb Dock.

## Architecture

- **Frontend:** Next.js 16 App Router + TypeScript
- **UI generation:** v0
- **Backend:** existing Supabase project `agfctmgrhdetzqdhknej`
- **Auth:** Supabase Auth + `@supabase/ssr`
- **Database security:** existing PostgreSQL RLS policies and functions
- **Media:** existing `showcase-media` Storage bucket, once verified
- **Hosting:** Vercel
- **Source control:** GitHub

## Start here

- [v0 build brief](docs/V0_BUILD_BRIEF.md) — complete product, design, route and engineering brief for v0.
- [Backend contract](docs/BACKEND_CONTRACT.md) — supplied database contract, security rules and live-integration gates.

## Current implementation branch

`feat/v0-portfolio-workstation`

The branch currently contains the approved build brief and backend contract. It does not yet contain the generated application source. Do not merge this documentation-only preparation branch as a completed product.

## Critical integration rule

The supplied schema document describes the intended showcase schema. A previous live audit reported that some showcase extensions were not yet present, and the Supabase connection currently available to the implementation session does not have access to project `agfctmgrhdetzqdhknej`. Therefore no database migration or live-query assumptions are made here. Verify the actual project schema, policies and Storage bucket before enabling production data operations.

Never expose a Supabase service-role/secret key in client code. Preserve existing data, RLS, Auth, triggers and functions.
