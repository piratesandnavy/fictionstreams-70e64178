# Fiction Streams version map

This repository intentionally separates the Lovable production line from a
GitHub Pages-safe Version 2 snapshot.

## Branch roles

| Branch | Role | Public URL |
| --- | --- | --- |
| [`main`](https://github.com/piratesandnavy/fictionstreams-70e64178/tree/main) | Lovable-managed source and production development line. Do not use it for Pages changes. | [www.fictionstreams.com](https://www.fictionstreams.com/) |
| [`Version-1_Mostafa`](https://github.com/piratesandnavy/fictionstreams-70e64178/tree/Version-1_Mostafa) | Immutable snapshot of `main` at `2e98eddd07bec00d1df05f1aa9a4e34002490394` (November 29, 2026). | [www.fictionstreams.com](https://www.fictionstreams.com/) |
| [`Version-2_Siddharth`](https://github.com/piratesandnavy/fictionstreams-70e64178/tree/Version-2_Siddharth) | Independent, static Vite/React copy based on the production deployment source (`8d77b804e78b57051f53dfc9feddfdd682d1072e`) plus isolated Pages configuration. | [GitHub Pages Version 2](https://piratesandnavy.github.io/fictionstreams-70e64178/Version-2_Siddharth/) |
| `gh-pages` | Reserved only if the repository is later changed from Actions deployment to branch deployment. The current workflow does not require or write this branch. | n/a |

When Pages is enabled, the repository-level Pages root is an additional
Version 1 entry point that redirects to the official production site. Version
2 is served from its own subdirectory and never redirects to production.

Current hosting status: the repository is private and the GitHub API reports
`Your current plan does not support GitHub Pages for this repository.` Pages
therefore remains disabled and the `github.io` URL returns 404. The workflow
and artifact are ready, but deployment requires either a plan that supports
Pages for private repositories or an explicit decision to make this repository
public. Neither change is made by this branch.

## Deployment and isolation

`.github/workflows/deploy-version-2-pages.yml` runs only for
`Version-2_Siddharth` (or by manual dispatch). It builds the Vite app with the
project-site base path, places it under `Version-2_Siddharth/`, and deploys the
artifact through GitHub Pages Actions. Changes to Version 2 therefore do not
modify `main`, Version 1, Lovable, the production deployment, DNS, or the custom
domain.

The official domain remains owned by the existing Lovable deployment. Do not
add a repository `CNAME`, configure the production domain in GitHub Pages, or
change production DNS for this snapshot.

## GitHub Pages limitations

GitHub Pages serves static files only. This Version 2 source is the
front-end-only production prototype with in-browser demo interactions. It does
not provide a server runtime, database writes, authentication callbacks, AI
generation, scheduled jobs, server functions, or the newer Lovable
Cloud/TanStack Start backend found on `main`. Those features require Lovable
Cloud (or another compatible server deployment) and are intentionally not
connected from the Pages snapshot.

The production source references two optional Figma-exported panels at
`public/resources/canon-woods.jpg` and `public/resources/canon-cave.jpg`; those
files were not present in the production commit and return 404 on the official
deployment. They have not been invented or replaced here, so the Pages copy
matches that source limitation.

## Local development

```bash
npm ci
npm run dev
```

Build verification:

```bash
npm run build
```
