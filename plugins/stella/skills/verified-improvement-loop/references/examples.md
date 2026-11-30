# Example registrations

## Product KPI (kind 2): trial signups from the pricing page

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
  "flag": {"name": null, "how_to_disable": "restore the previous pricing page version in the CMS"},
  "amendments": []
}
```

Flow: register it (`experiment_registration.complete: true`), publish the page, then call `experiment_start_window(started_at=<publish time>)`. Record readings weekly with `experiment_record_reading`, and call `experiment_set_outcome` after 21 days.

## Technical metric (kind 1): checkout API latency

```json
"experiment": {
  "kind": "technical",
  "hypothesis": "If the checkout API caches tax rates, its p95 falls from 890 ms to 600 ms, because 70% of the time is the tax lookup",
  "hypothesis_insight": "ACME-15",
  "primary": {"metric": "checkout_api_p95_ms", "direction": "lower", "baseline": 890,
              "baseline_window": "7 days before registration", "baseline_source": "APM dashboard",
              "target": 600, "kill": 950},
  "guardrails": [{"id": "checkout_5xx_ratio", "metric": "checkout 5xx share", "direction": "lower",
                  "baseline": 0.002, "tolerance_kind": "ceiling", "ceiling": 0.004},
                 {"id": "tax_mismatch_count", "metric": "orders with a wrong tax amount", "direction": "lower",
                  "baseline": 0, "tolerance_kind": "failure_count_ceiling", "failure_count_ceiling": 0}],
  "window": {"length_days": 7},
  "max_fix_rounds": 2,
  "flag": {"name": "checkout_tax_cache", "how_to_disable": "turn the flag off"},
  "amendments": []
}
```

On a coding task with a repository, the window opens when the PR is Online and the agent records the readings. Otherwise, open it yourself with `experiment_start_window` after the deploy.
