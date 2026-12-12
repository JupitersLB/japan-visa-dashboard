# Changelog

## v0.15.0 - 2026-12-12

- Merge branch 'feat/dash-seo-pages-hsp-ja-reports' into feat/dash-v2-combined
- fix(seo,reports): read live approval_stats.approval_rate, 404 future/invalid report months, and link trust footer
- Merge branch 'feat/dash-seo-pages-hsp-ja-reports' into feat/dash-v2-combined
- Merge branch 'feat/dash-v2-ui-rankings-trust' into feat/dash-v2-combined
- Merge branch 'feat/dash-pwa-p1-p3' into feat/dash-v2-combined
- feat(v2): upgrade forecast UI to P20/P50/P80 bands and add rankings, approval rates, COE, reverse planner, and trust pages
- feat(pwa): deliver P1-P3 watchlist, share, push alerts, badging, and manifest shortcuts
- feat(seo,hsp,reports): add 72 EN+JA office pages, HSP calculator, monthly reports, and expanded sitemap

## v0.14.1 - 2026-12-11

- chore(docker): pull node:20-alpine from mirror.gcr.io and drop external BuildKit syntax pull

## v0.14.0 - 2026-12-11

- fix(pwa,seo): address all 4 review caveats (offline query reload, dynamic preload, URL scheme validation, root precache)
- Merge branch 'feat/pwa-foundation' into feat/pwa-seo-combined
- fix(pwa): make /offline self-contained without JS or external CSS chunks
- Merge branch 'feat/seo-brand-assets' into feat/pwa-seo-combined
- feat(seo): refresh brand assets, technical SEO, structured data, and shareable forecast URLs
- feat(pwa): add installable manifest, safe service worker, and offline fallback UX

## v0.13.1 - 2026-12-11

- Fix Tokyo BACKEND_BASE_URL secret payload and disable flaky Microsoft apt repo in CI

## v0.13.0 - 2026-12-11

- Target asia-northeast1, Tokyo API URL, and regional Artifact Registry
- Merge branches 'perf/front-coldstart' and 'perf/initial-waterfall' into perf/dashboard-combined
- Collapse initial forecast waterfall and add API Cache-Control headers
- Optimize frontend cold start with conditional New Relic loader and 512Mi heap sizing

## v0.12.1 - 2026-12-10

- Run Playwright checks on supported Ubuntu 24.04 runners

## v0.12.0 - 2026-12-10

- Identify applied results when no clearance date is available
- Keep chart disclosures independently sized
- Pair application charts and clarify the current forecast
- Put forecast controls in the outlook banner
- Lead visa forecasts with the applicant outlook
- Show the month-over-month change in office intake
- Explain office activity and forecast changes
- Preserve keyboard focus through forecast retries
- Redesign the visa forecast workspace
- Start metadata requests sooner and shrink the dashboard runtime
- Refresh published visa data and reduce dashboard cold-load delays

## v0.11.0 - 2026-05-11

- update env path (#33)

## v0.10.0 - 2026-05-11

- make changes based on docs (#32)

## v0.9.0 - 2026-05-11

- Fix rollbar maps not reachable (#31)

## v0.8.0 - 2026-05-11

- Add har setup (#29)
- fix error handling (#30)

## v0.7.0 - 2026-05-11

- upgrade react select, rollbar, and react datepicker (#28)
- Upgrade next js (#27)
- switch to pnpm for min age dependency (#26)
- add more tests around proxy and rate limiting (#25)
- gate google script better (#24)
- use modular imports (#23)
- upgrade new relic to v13 (#22)
- changes from review (#21)
- Reduce rollbar map exposure (#20)

## v0.6.0 - 2026-05-10

- improve pruning (#19)

## v0.5.0 - 2026-05-10

- small fix (#18)

## v0.4.0 - 2026-05-10

- add slack notification (#17)

## v0.3.0 - 2026-05-10

- add testing suite (#16)
- Frontend version management (#15)
- Frontend docker proxy typing hardening (#14)

## v0.2.0 - 2026-05-10

- Frontend version management (#15)
- Frontend docker proxy typing hardening (#14)

## v0.1.0 - 2026-05-10

- Initial tagged frontend release.
