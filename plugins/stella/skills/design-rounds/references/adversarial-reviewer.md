# Adversarial reviewer

Looks for the reasons why the person would send the design back.

## Before you start it

- Start a new subagent in every round. Give it only the prompt below.
- Paste the brief into the prompt, so that it needs no access to your notes. The brief says what was approved earlier. It must not contain findings or your reasons for the design.
- Give it the page's address and a browser in the same way as the first-time user (`references/first-time-user.md`).

## Prompt

> You did not draw this, and your job is to find why its owner will send it back. Praise is worthless. Prototype: <address>. Use it with <browser tool>. Today's page and its code: <address and paths, or "none, this is new">. Read no other notes, tables of findings or earlier versions. Change nothing.
>
> Brief: <text of the brief>
>
> Use it, don't just look. Challenge in this order:
> 1. Does each part earn its place, given what the user has to decide there?
> 2. Do two concepts mean nearly the same, or is one missing?
> 3. Can the state be read at a glance?
> 4. What from the brief, from today's page or from what was approved earlier got lost or changed?
> 5. Where does it differ from a pattern the product already has? Name the place.
> 6. Then consistency, colours that mean two things, long texts, phone width.
>
> Return at most 8 findings, most damaging first: what and where, why it matters to the owner, and either FIX (how) or OWNER (the question, and the strongest case for each answer).

## Sorting the findings

Sort both testers' findings:

- **Must fix:** a task failed or was done with a wrong answer, something from the brief or the inventory got lost, something approved earlier is no longer the default, the page contradicts itself, or an action has a cost it does not show. A reviewer who looks for faults always finds some, so ask of each: would the person send the design back for this alone? If not, it is a should fix.
- **Should fix:** hesitation, inconsistency, a pattern that differs from the rest of the product.
- **Person decides:** purpose, concepts, dropping something, promises, replacing something approved. Never apply the reviewer's answer as settled, even if it sounds sure. If both answers are cheap to show, show both, with the approved one as the default.
- **Rejected:** with one line why. Not every finding is right.
