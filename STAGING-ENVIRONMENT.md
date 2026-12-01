# MUKUL isolated staging branch

## Purpose

This branch is a staging-only copy based on the approved `main` baseline. It is prepared for a future, separately configured Cloudflare Pages project. It is **not** a production release and does not deploy by itself.

## Baseline and scope

- Source baseline: `main` at `1eadd927eb91247743031238a8d9446ff8fac298`.
- Branch: `staging/cloudflare-pages`.
- Application pages, calculations, crop guidance, Farm Records logic, image-analysis logic and existing functionality are retained.
- The homepage's production Google Analytics 4 snippet has been removed on this staging branch only, to avoid mixing staging traffic with production analytics.
- Root `_headers` applies `X-Robots-Tag: noindex, nofollow, noarchive` to staging responses.
- The existing `CNAME` file is retained to satisfy the repository's current main-branch validation workflow. It does not configure a Cloudflare Pages custom domain. Do not attach `mukulagri.com` to a staging project.

## Future hosting configuration (not performed)

When separately approved, configure a **new and independent** Cloudflare Pages project:

- Project name: `mukul-agri-staging`.
- Repository: `regtechnexusai/mukul-agri`.
- Production branch for that separate project: `staging/cloudflare-pages`.
- Build command: leave blank for this static HTML site unless Cloudflare's current project wizard requires a no-op command.
- Build output directory: repository root (`.`).
- Use only the project's assigned `pages.dev` hostname initially.
- Do not add a custom domain, modify DNS, or change the existing production hosting.
- Enable access restrictions if the staging site is intended for internal review.

## Approval and release controls

This branch and its review PR do not authorise deployment, Cloudflare configuration, DNS changes, merging into `main`, or production release. Each requires separate explicit approval.

Before a first staging deployment, verify route and asset behaviour, mobile layout, Farm Records create/edit/export, Knowledge Hub pages, International page, image-analysis loading, browser console errors, and privacy/SEO headers.

## Deployment connection verification — 2026-12-01

- The Cloudflare GitHub App repository access was updated to include `regtechnexusai/mukul-agri`.
- The separate Cloudflare Pages project is configured to use `staging/cloudflare-pages` as its production branch, with automatic deployments enabled.
- This documentation-only commit is intended to prompt a fresh automatic staging build after the Git integration was restored.
- Confirm the resulting Cloudflare deployment's commit SHA and status in the Cloudflare dashboard. A successful GitHub static-validation check is not evidence of a Cloudflare deployment.
- This record does not authorise or perform a merge to `main`, custom-domain configuration, DNS changes, or production deployment.
