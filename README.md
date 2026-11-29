# Fiction Streams — Version 1_Mostafa

This branch holds **Version 1_Mostafa**: the original Fiction Streams build
created and maintained in Lovable
(project `ed6c3840-63ab-48a9-9830-e38c16d2756a`). It contains the full Lovable
source: design and layout, components, assets, the TanStack Start / Lovable
Cloud backend, Supabase migrations and integrations.

## Version map

| Version | Branch | Public URL | Hosting |
| --- | --- | --- | --- |
| **Version 1_Mostafa** (official production) | [`Version-1_Mostafa`](https://github.com/piratesandnavy/fictionstreams-70e64178/tree/Version-1_Mostafa) | **[https://www.fictionstreams.com/](https://www.fictionstreams.com/)** | Lovable (custom domain managed in Lovable) |
| Lovable sync line | [`main`](https://github.com/piratesandnavy/fictionstreams-70e64178/tree/main) | Published to www.fictionstreams.com from Lovable | Lovable |
| Version 2_Siddharth | [`Version-2_Siddharth`](https://github.com/piratesandnavy/fictionstreams-70e64178/tree/Version-2_Siddharth) | [GitHub Pages — Version 2](https://piratesandnavy.github.io/fictionstreams-70e64178/Version-2_Siddharth/) | GitHub Pages (Actions workflow on that branch) |

Additional Version 1 entry points redirect to the official domain:

- `https://fictionstreams.com/` → `https://www.fictionstreams.com/`
- `https://piratesandnavy.github.io/fictionstreams-70e64178/` (GitHub Pages
  root) → `https://www.fictionstreams.com/`

Version 2 is served from its own Pages subdirectory and never redirects to
production. Full Version 2 documentation lives in the
[`Version-2_Siddharth` README](https://github.com/piratesandnavy/fictionstreams-70e64178/blob/Version-2_Siddharth/README.md).

## How production is deployed

- The domain `www.fictionstreams.com` is connected in Lovable
  (Publish → Manage domains). It is **not** a GitHub Pages custom domain, and
  this repository intentionally has no `CNAME` file.
- Production updates happen by publishing from the Lovable editor. Lovable
  syncs its code to `main`; this branch is the named Version 1 snapshot of that
  line.
- Do not change DNS, add a `CNAME`, or point GitHub Pages at the production
  domain.

## Keeping the versions independent

- The Version 2 Pages workflow only runs on pushes to `Version-2_Siddharth`.
  Commits to this branch or to `main` do not trigger it.
- Do not merge `Version-2_Siddharth` into this branch or into `main`, and do not
  merge this branch into `Version-2_Siddharth`.

## Local development

```bash
npm ci
npm run dev
```

Environment values are provided by Lovable Cloud. Never commit private keys or
service-role secrets.
