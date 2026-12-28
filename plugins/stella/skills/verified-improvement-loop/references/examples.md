# Example registrations

## Experiment (product KPI): trial signups from the pricing page

Goal "Grow self-serve trials", metric `trial_signup_rate` (signups / pricing page visitors, weekly). The baseline was measured over the 4 weeks before registration.

```json
"experiment": {
  "kind": "product",
  "hypothesis": "If the pricing page shows the annual price first, trial_signup_rate rises from 2.1% to 3.0%, because visitors compare plans by monthly cost",
  "hypothesis_insight": "ACME-12",
  "primary": {"metric": "trial_signup_rate", "direction": "higher", "baseline": 0.021,
              "baseline_window": "2026-W44..W47", "baseline_source": "product analytics, pricing funnel",
              "target": 0.03, "kill": 0.018},
  "diagnostics": [{"metric": "pricing_page_bounce_rate", "baseline": 0.58, "note": "fast signal, not a gate"}],
  "guardrails": [{"id": "refund_rate", "metric": "refunds / new subscriptions (30 days)", "direction": "lower",
                  "baseline": 0.03, "tolerance_kind": "ceiling", "ceiling": 0.05},
                 {"id": "support_tickets", "metric": "billing tickets per week", "direction": "lower",
                  "baseline": 12, "tolerance_kind": "max_ratio", "tolerance_value": 1.25}],
  "window": {"length_days": 21},
  "max_fix_rounds": 2,
  "flag": {"name": null, "how_to_disable": "restore the previous pricing page version in the CMS"}
}
```

Flow: register it (`experiment_registration.complete: true`), publish the page, then call `experiment_start_window(started_at=<publish time>)`. Record readings weekly with `experiment_record_reading`, and call `experiment_set_outcome` after 21 days.

## Custom check (verification): checkout API latency

A coding task's acceptance criterion says "checkout p95 under 600 ms with the tax cache". It can only be read in production, so the task registers a custom check after deploy. It is a criterion, not a hypothesis: no `hypothesis`, no `hypothesis_insight`, no verdict as evidence. The task is an M, so the window is at most 3 days. The guardrail is optional; this one is kept because the cache could serve stale tax rates.

```json
"verification": {
  "primary": {"metric": "checkout_api_p95_ms", "direction": "lower",
              "read": "get_edge_analytics(paths=[\"/api/checkout\"]), origin p95 of the latest complete day",
              "target": "at most 600 ms", "kill": "over 950 ms"},
  "guardrails": [{"id": "tax_mismatch_count", "metric": "orders with a wrong tax amount", "direction": "lower",
                  "read": "the shop's order audit report, rows with a wrong tax amount",
                  "baseline": 0, "tolerance_kind": "failure_count_ceiling", "failure_count_ceiling": 0}],
  "window": {"length_days": 3},
  "proof": {"mode": "window",
            "why_not_before_merge": "a load test on staging has neither the real carts nor the real cache hit rate",
            "why_window": "the cache fills over the day, so one run would read a cold cache"},
  "max_fix_rounds": 2,
  "flag": {"name": "checkout_tax_cache", "how_to_disable": "turn the flag off"}
}
```

Register it with `update_task(results={"verification": {...}})` before the merge. The window opens when the PR is Online; the implementing agent (or a check script) records readings with `verification_record_reading` and decides with `verification_set_outcome`. With a reading and no kill signal, Stella verifies it at window end by itself. Without the latency criterion this task would have no block at all: the standard check after deploy (Online plus the post-deploy health snapshot) is enough.
