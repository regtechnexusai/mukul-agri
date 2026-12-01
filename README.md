# MUKUL Agriculture Hub

Independent repository for the MUKUL Agriculture Hub, a Bangladesh-focused digital agriculture knowledge and farm-support platform.

## Repository and release governance

- Repository: `regtechnexusai/mukul-agri`
- Default branch: `main`
- Application scope: preserve existing pages, calculations, crop guidance, classifier behaviour and business logic unless separately authorised.
- Build validation: pull requests targeting `main` and manual workflow runs assemble the static site, validate required assets/routes, and upload a short-lived review artifact.
- Deployment: this workflow does not deploy to GitHub Pages or any public hosting target.
- Staging: deployment is intentionally disabled until a hosting target independent of the production GitHub Pages site is configured and verified.
- Custom domain: a `CNAME` file is present in the repository. Its presence alone does not verify the GitHub Pages custom-domain setting or DNS configuration.

## Change-control boundary

No production merge, DNS modification, custom-domain change, or production deployment is authorised by a build-validation run. Any future staging or production deployment requires a separately reviewed workflow and explicit approval.

The static build is intended for validation only. It must not be treated as a live release.
