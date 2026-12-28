# Value and return: what a problem is worth, what a solution pays back

The one method for value and return in Stella (ADR 0007). The exact calls and fields are in the `stella-mcp` skill, `strategy.md`.

It answers five questions, each in its own place:

| Question | Where | When |
|---|---|---|
| What is it worth per year to solve this problem? | **potential**, on the opportunity | before the decision whether to pursue the problem |
| How much of that does this solution capture, what does it cost, when does it pay back? | **capture, cost and ROI**, per proposed solution | when the solution is checked, before one is chosen |
| Does what we built work? | on the **task** or epic: its acceptance criteria and the check after deploy | after each go-live |
| Is the problem solved? | on the **opportunity**, against the measure set with the decision | once everything chosen is live |
| What was it worth? | the **realized value**, on the opportunity's Result tab, per decision | once everything chosen is live; most useful after the ramp |

A task or epic is "verified"; an opportunity is "solved". A solution can work exactly as specified and still not solve the problem.

## When scores are enough and when a range is needed

| Case | Use |
|---|---|
| Opportunity of size XS or S | the 0–1 value scores and the effort (`prioritization_matrices.md`) |
| No data and no defensible assumption yet | the scores, and say that the value is unknown |
| Opportunity of size M or larger | value drivers and the ROI range; Stella refuses a recommendation of `go` or `needs_experiment` until one driver has a figure other than 0 |

- The size is the one from the validate task's triage. `park` and `kill` need no figure, and the person who decides is never blocked by a missing one.
- The scores still sort a list of ideas at any size. For M and larger they never replace the range, and the two are not converted into each other.
- Never present a 0–1 score as money, and never invent money to avoid saying "unknown".

## Potential: value drivers on the opportunity

The potential is the sum of the opportunity's **value drivers**, per year, each as low, mid and high. A driver is one reason why solving the problem is worth money.

| Type | Counts | Basis |
|---|---|---|
| `retention` | revenue of the affected accounts that solving it keeps | accounts |
| `expansion` | extra revenue from the affected accounts | accounts |
| `pipeline` | open deals linked to the opportunity that become more likely | accounts |
| `conversion` | more conversions × what one is worth | metric or assumed |
| `cost_to_serve` | work or cost that no longer happens | metric or assumed |
| `custom` | any other metric × what one unit is worth | metric or assumed |
| `recurring_cost` | a new yearly cost that comes with solving the problem at all; lowers the potential only, so set it as the running cost of each solution that has it too | assumed |

- **The basis says how much to trust a figure.** `accounts`: from the customers whose feedback and other sources back the opportunity, their revenue and health, or from its linked deals. `metric`: from a metric's current value as the baseline. `assumed`: nobody measured it, so a `reason` is required. Say which one it is whenever you quote a figure.
- **Account drivers need evidence and revenue.** Link the customers' sources to the insights and give the revenue attribute its finance role. An old source counts less than a new one.
- **Count each gain once.** Two drivers must not describe the same money, such as a retention driver for accounts whose churn a custom driver counts as well.
- **Give only inputs.** Stella computes the yearly value. Take the inputs from the project's data or from a person.
- **Unknown is not zero.** A driver that lacks an input has no figure and says what is missing; the total then is incomplete.
- **Confidence is shown beside a figure, not multiplied into it.**

## Capture, cost and ROI: per proposed solution

- **Captured share**: the part of the opportunity's value this solution gets, 0 to 1 as low, mid and high, with a reason. It is set when the solution is checked. Where nobody set one, Stella assumes it and says so. Solutions that combine claim at most 100 % together; rivals ("either this or that") are alternatives, so each may claim all of it.
- **One-time cost** follows from the size of the draft task or epic and the project's hourly rates. Nobody types it in, so an honest size matters more than a clever ROI.
- **Running cost** per year (licences, hosting, an API) belongs to the solution that causes it and is subtracted in full.

```
value per year  = Σ over the opportunities it solves (value drivers without recurring_cost × captured share) − running cost
payback months  = one-time cost ÷ (value per year ÷ 12)
first-year ROI  = value per year ÷ one-time cost
```

How to read it:
- The low case pairs the low value with the high cost. Look at it first: does the solution still pay back?
- "At least" means that the cost leaves something out. "Does not pay back" means a mid value of 0 or less.
- Compare solutions of one opportunity by range, not by the middle alone. Overlapping ranges are no ranking: the cheaper test or the smaller build is then often the better choice.
- "Not shown" means that the figure rests on one customer the reader may not open. It is known, not missing, and must not be worked out from other figures.
- ROI is one input. Strategic fit, risk and evidence stay a person's judgement.

Stella keeps the estimate (drivers, shares, sizes, rates) with the decision that chooses what to build. Later edits do not change it.

## After the build: two checks, then the value

1. **"Does what we built work?"** Each chosen task or epic is verified on its own: acceptance criteria before the merge, the standard check after deploy, and a custom check only for a criterion that can only be read in production.
2. **"Is the problem solved?"** A person answers it on the opportunity once everything chosen is live, against the measure set with the decision (what shows it, before, goal). Yes closes the opportunity. No keeps it open for another solution. Look for the original pain in new feedback, at the sentiment of the affected interactions, and at the measure.
3. **"What was it worth?"** A person records the realized value per decision. For a driver with a metric they confirm or correct the metric's value, for example less a rise with another cause, and Stella works out the yearly value and its ratio to the estimate. For any other driver they give an amount and its period, and there is no ratio.

- Neither of the last two waits for the other, and recording a value never changes the opportunity's status.
- Before the effect can show (the driver's ramp, or the first contract end for retention and expansion) it is "too early to tell". That is no failure.
- The facts Stella shows next to it (revenue then and now, won deals) are no realized value: they hold everything else that happened too. An agent never derives a realized value from them and never records one.
- A gain that two decisions claim is recorded in full on both and counted once in totals.

## What a miss teaches

A realized value below the **low** estimate is a miss. Only drivers with a ratio count (a metric with a baseline, after the ramp); a decision that rests on retention, expansion, pipeline or assumed figures alone cannot be one. The person then writes why on the Result tab, and Stella keeps the reason as one insight.

- That insight is about the estimate, not about the problem. Never cite it as evidence for or against the opportunity.
- Ask which part was wrong: the potential (fewer customers affected, a wrong baseline), the captured share (the solution helped less), or the cost.
- Do not change the old estimate, and do not overwrite the opportunity's value scores with the outcome. The estimate is what the result is compared with; what you learned goes into the next one.

## The track record of earlier estimates

Once at least five delivered decisions have a comparable result, Stella shows the median of realized ÷ estimated value for the project, and for a driver type with five results of its own. A new estimate shows that rate, and the figure at that rate only when all its drivers can be compared with a result.

- Use it to question a new estimate, such as "similar estimates came in at 60 %". Stella corrects nothing by itself.
- With fewer than five results, say how many there are and draw no conclusion.
- It is a figure about the project's estimates, never about a person.
