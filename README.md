# MUKUL Agriculture Hub

Independent repository for the MUKUL Agriculture Hub, a Bangladesh-focused digital agriculture knowledge and farm-support platform.

## Repository and release governance

- Repository: `regtechnexusai/mukul-agri`
- Default branch: `main`
- Application scope: preserve existing pages, calculations, crop guidance, classifier behaviour and business logic unless separately authorised.
- Production hosting: GitHub Pages deployment is configured. The recorded deployment workflow includes a build job, Pages artifact upload and a separate "Deploy to GitHub Pages" job.
- Latest deployment evidence reviewed: workflow run `47108507845`, recorded as completed successfully on 7 December 2026. This confirms the workflow run, not independent live-domain, DNS, SSL or browser verification.
- Custom domain: the repository contains a `CNAME` file for `mukulagri.com`. This alone does not verify the live DNS records, certificate status or domain reachability.
- Staging: this review did not establish an independently verified staging environment. Do not treat a feature branch or GitHub preview artifact as a production-equivalent staging site.

## Change-control boundary

Changes prepared on feature branches do not alter the production site. Because the production workflow deploys through GitHub Pages, merging a change into `main` may affect the live website. Do not merge, change DNS, alter custom-domain settings or deploy production changes without explicit approval.

## Validation scope

A successful GitHub Actions deployment job is evidence that the configured workflow completed. It is not, by itself, evidence that every route, mobile layout, browser feature, external integration or live-domain configuration has passed independent testing.

Keep release reports explicit about the difference between:
- source-code review;
- automated build/deployment workflow results;
- live HTTP, DNS and TLS checks;
- real browser and device regression tests.

No agricultural diagnosis, model-accuracy claim, live market data or external integration should be represented as verified unless independently evidenced.
