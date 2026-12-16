# Portfolio catalogue maintenance

The public portfolio is a static site. Its catalogue lives in <code>projects.json</code>; the browser reads it directly. No GitHub token, OAuth secret, database key or server API is required.

## Current GitHub accounts

- <code>shawnthedon</code> — primary account (21 repositories inventoried)
- <code>ailawalsystems</code> — secondary account (1 repository inventoried)

The public-facing catalogue currently contains 17 curated project records and retains two separate account identities. Repository count and project count are different: several repositories are alternate foundations, related work or duplicates rather than separate portfolio projects. Each project must be attributed to the account that actually owns its source; do not merge projects across accounts by name or similarity.

## Project record structure

Each project record contains:

- <code>id</code>, <code>title</code>, <code>subtitle</code>, <code>description</code>
- <code>status</code> and <code>category</code>
- <code>accounts</code> — one or more account IDs already present in the <code>accounts</code> array
- <code>stack</code> and <code>features</code>
- <code>repoUrl</code>, <code>repoLabel</code> and <code>demoUrl</code>
- <code>caseStudy</code> — optional structured content for challenge, approach, architecture, standout element and evidence/status note

Example:

    {
      "id": "sample-project",
      "title": "Sample Project",
      "subtitle": "One-line description",
      "description": "Evidence-based project overview.",
      "status": "Active development",
      "category": "ai web",
      "accounts": ["shawnthedon"],
      "stack": ["TypeScript", "Next.js"],
      "features": ["Verified feature one", "Verified feature two"],
      "repoUrl": null,
      "repoLabel": "Private repository",
      "demoUrl": null,
      "caseStudy": {
        "challenge": "The problem space.",
        "approach": "The product or engineering approach.",
        "architecture": "The documented technical architecture.",
        "standout": "The differentiating idea.",
        "statusNote": "What is verified, staged or still awaiting review."
      }
    }

## Add another GitHub account

Add an object to the <code>accounts</code> array:

    {
      "id": "new-github-login",
      "label": "Display name — GitHub",
      "profile": "https://github.com/new-github-login",
      "repositoryCount": 0
    }

Use the exact GitHub login as <code>id</code>. The account selector is generated from this array.

## Publication and privacy rules

- Only put a repository URL in <code>repoUrl</code> when the repository is public and intended for public viewing.
- For private repositories, set <code>repoUrl</code> to <code>null</code>; do not publish private URLs or identifiers.
- Set <code>demoUrl</code> only when a real public demo has been checked.
- Use cautious statuses. A prototype or active project must not be described as shipped.
- Keep planned, implemented, CI-verified and device-verified features distinct.
- Avoid publishing credentials, personal tokens, internal endpoints or confidential customer data.
- Use categories that match the existing filter buttons (<code>ai</code>, <code>mobile</code>, <code>web</code>, <code>fintech</code>, <code>prototype</code>). Add a corresponding filter button if a new category is introduced.
- Keep feature claims grounded in a README, verified implementation, tests or owner-supplied context.

## How multiple accounts work in static mode

This is a curated repository snapshot, not a live GitHub API browser. Static hosting cannot safely hold private GitHub tokens. Add another account and its selected public project records to this file. Private projects may be represented by an approved public-facing case study without exposing their source links.

## Future Supabase alignment

The separate Prototype-View database specification describes a richer project model: owner, slug, lifecycle status, visibility, published and featured flags, sort order, completion date, live and repository URLs, categories, stack tags, cover media, metrics, composable case-study blocks, theme overrides and metadata.

This static JSON catalogue is the initial public presentation layer. It does not implement authentication, invitations, RLS or Admin Studio.
