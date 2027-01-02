# First-time user

Shows whether someone who knows nothing about the design gets their work done with it.

## Before you start it

- Start a new subagent, in every round and for the final test. Give it only the prompt below.
- Give it the address of one page: the local copy of this round's version, or the Stella link if its browser is signed in there. Serve the copy with a small local web server if the browser does not open files. The address must not lead to your notes or to earlier versions.
- Fill in the role from the brief and the tasks **without** the expected answers. Leave out the held-back tasks until the last round.
- Name the browser tool this session has. Two testers that share one browser window disturb each other: give each its own window or session, or run them one after the other.

## Prompt

> You are using this page for the first time. You are a <role from the brief>, not a designer, and nobody explained it to you. Page: <address>. Use it with <browser tool>. Read nothing else: no repository, no notes, no page source, no other folder.
>
> Do these tasks in order, using only what you see: <tasks, without the expected answers>.
>
> Look at the screen before each action, say what you expect, do one action, compare. Take words literally. If you are lost, say so. Give up on a task after about 6 tries.
>
> Return under 500 words. Per task: done, done with doubt or gave up, the number of actions, and your answer. Then every moment you hesitated, misread something or felt overwhelmed, with the exact words on the screen, worst first. Report what happened, propose nothing.

## Judging the result

- Compare the answers with the expected ones yourself. "Done" with a wrong answer is the worst result: the page misled someone who did not notice.
- A task that failed, or was done with a wrong answer, is a must-fix finding. Hesitation is a should-fix finding.
- A browser that crashed or a page that did not load is a failed test, not a failed task. Repeat it with a new subagent.
