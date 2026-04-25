# ANALYTICS

## Goal
Keep analytics privacy-aware, lightweight, and actionable for product/admin teams.

## Options Comparison

## 1) GA4
Pros:
- Rich ecosystem and attribution tooling
- Deep integrations with Google Ads
- Event model is flexible

Cons:
- Heavier implementation/maintenance
- Consent/privacy complexity
- Sampling/reporting complexity for non-marketers

Best for:
- Advanced paid acquisition and attribution needs.

## 2) Plausible
Pros:
- Simple, privacy-first dashboard
- Lightweight script
- Easy to explain to non-technical stakeholders

Cons:
- Less granular event tooling than GA4
- Fewer built-in enterprise integrations

Best for:
- Product teams needing clean traffic insights with minimal overhead.

## 3) Umami / Matomo
Pros:
- Self-hosting possible (data ownership)
- Privacy-friendly setup options
- Custom event flexibility

Cons:
- Ops overhead if self-hosted
- UI/features vary by tool and hosting model

Best for:
- Teams prioritizing data residency/control.

## Recommendation
For this stack: **Plausible** first.

Reason:
- Matches lightweight monitoring approach already in-app (`page_views`, admin metrics)
- Minimal performance impact
- Easier governance/privacy posture than GA4

## What is already implemented in-app
- First-party page view tracking via `/api/page-view`
- Product trend inference from `page_views.product_id`
- Admin monitoring pages for daily traffic and payment events

## Suggested next step
- Keep first-party operational telemetry in DB
- Add Plausible for product/marketing dashboards
- Map same event names between first-party and Plausible
