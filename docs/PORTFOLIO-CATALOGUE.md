# Portfolio catalogue maintenance

The public portfolio is a static site. Its project catalogue lives in `projects.json`; the browser reads that file directly. No GitHub token, OAuth secret, database key or server API is required.

## Current connected GitHub accounts

- `shawnthedon` — primary account
- `ailawalsystems` — secondary account

More accounts can be added as they are supplied and connected.

## Add another GitHub account

Add an object to the `accounts` array in `projects.json`:

```json
{
  "id": "new-github-login",
  "label": "Display name — GitHub",
  "profile": "https://github.com/new-github-login",
  "repositoryCount": 0
}
```

Use the exact GitHub login as `id`. The account selector is generated from this array.

## Add a project

Add a record to the `projects` array:

```json
{
  "id": "unique-project-slug",
  "title": "Project name",
  "subtitle": "One-line description",
  "description": "Evidence-based project overview.",
  "status": "Active development",
  "category": "ai web",
  "accounts": ["new-github-login"],
  "stack": ["TypeScript", "Next.js"],
  "features": ["Verified feature one", "Verified feature two"],
  "repoUrl": "https://github.com/new-github-login/public-repo",
  "repoLabel": "Public repository",
  "demoUrl": null
}
```

### Publication and privacy rules

- Only put a repository URL in `repoUrl` when the repository is public and intended for public viewing.
- For private repositories, set `repoUrl` to `null`. Do not put private repository URLs or identifiers in this public JSON file.
- Set `demoUrl` only when a real, working demo URL is known.
- Use cautious statuses. A prototype or active project must not be described as shipped.
- Use categories that match the existing filter buttons (`ai`, `mobile`, `web`, `fintech`, `prototype`). Add a corresponding filter button in `index.html` if a new category is introduced.
- Each project must list one or more account IDs already present in `accounts`.
- Keep feature claims grounded in a README, verified implementation, or owner-supplied description.

## How multiple accounts work in static mode

This is a curated repository snapshot, not a live GitHub API browser. Static hosting cannot safely hold private GitHub tokens. To include another account, add its public profile and selected public project records to this file. Private projects may be represented by an approved public-facing case study, without exposing private source links.

## Future Supabase alignment

The Prototype-View database specification already describes a richer project model: owner, slug, lifecycle status, visibility, published and featured flags, sort order, completion date, live and repository URLs, categories, stack tags, cover media, metrics, composable case-study blocks, theme overrides and metadata. This static JSON catalogue is the initial public presentation layer; it does not implement authentication, invitations, RLS or Admin Studio.
