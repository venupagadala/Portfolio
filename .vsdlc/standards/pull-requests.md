# Pull-request standard

How a change travels from a branch to merged. In a fork, the upstream project's
contributing guide wins wherever it differs.

## 1. Branches

- Never commit to the main branch. Every change goes through a pull request.
- Name: `<type>/<issue-number>-<short-slug>`, for example `feat/42-contact-form`.
  Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`. Leave the number out
  when there is no issue.
- Cut from a freshly fetched main branch, with no tracking:
  `git checkout -b <branch> --no-track origin/<main>`. In a fork, cut from
  `upstream/<main>`.
- One purpose per branch.

## 2. Commits

- Subject in the imperative, 72 characters or fewer, with a type prefix:
  `fix: keep the status filter label localized`.
- The body says why, when the why is not obvious from the subject.
- Each commit builds and passes tests on its own.
- No secrets, no generated noise, no unrelated files.
- AI co-author lines follow the repository manifest's `attribution` setting.

## 3. Pushing

- Always push with an explicit two-sided refspec:
  `git push origin HEAD:refs/heads/<branch>`.
- Read the push output and confirm the branch on the right of the arrow is the one
  intended.
- Never push to `upstream`. Never force-push; a rewrite is prepared locally and handed
  to the human.

## 4. Readiness, before the pull request opens

A branch is ready when all of these are true and shown:

1. The verification command is green on the branch's head.
2. Every requirement maps to a test, and every changed hunk maps to a requirement.
   A hunk that serves no requirement is removed.
3. New tests were shown to fail without the change, once, by a revert-run-restore against
   the single test file (the testing standard, section 1).
4. The coding standard's self-check is answered.
5. The branch has no conflict with its base.

## 5. The pull request

- **Small.** One purpose, reviewable in one sitting. See the size budget in the coding
  standard.
- **Title:** same form as a commit subject.
- **Description**, in this order:
  - **What** changed, in two or three sentences.
  - **Why**, linking the issue with `Fixes #<n>` when it closes one.
  - **How it was verified:** the commands run and their results, the
    requirement-to-test table, and before and after screenshots for any visible
    change.
  - **Risk and rollback:** what could break and how to undo it. One line is enough for
    a small change.
- Opened only once readiness is complete: `vsdlc pr` opens a normal (non-draft) pull request in
  your own repository, because readiness is complete by then, and a draft in a fork.

## 6. Review

- The reviewer is never the context that wrote the change.
- Each finding is one inline comment on the line it concerns, and states:
  - **Severity:** High, Medium or Low.
  - **Rule:** the standard or requirement it breaks.
  - **Evidence:** what was observed, with a file and line.
  - A suggested fix when one is short enough to show.
- A finding is a claim to be checked, not an order. The remediator verifies it before
  acting.
- **Blocking:** High severity, a broken requirement, or a change outside the stated
  scope. Everything else becomes a follow-up issue and does not hold the merge.
- The first round reviews the whole change. Later rounds review only what changed
  since the last round.

## 7. Remediation

- Every thread gets a reply: fixed with the commit that fixed it, or disputed with a
  reason, or deferred with a link to the follow-up issue.
- A fix covers every place the same problem occurs, not only the line commented on.
- A fix comes with a test that pins it.
- Blocking findings are never deferred.

## 8. Merge

On an own repository, an agent at autonomy L2 may merge when all of these hold:

1. Every required check is green on the current head.
2. No blocking thread is open, and every other thread has a reply.
3. The adjudicator has accepted, having read the change before the reports.
4. The branch has no conflict with its base, and the base is the one the pull request
   actually targets, read from GitHub.

How:

- **Squash merge**, with a message written from the whole change: a subject in commit
  form, a body saying what and why, and `Fixes #<n>`.
- Delete the branch after merge.
- Confirm afterwards that the merge landed and the linked issue closed.

Never merged by an agent: a pull request into someone else's repository, a pull
request with a red or missing check, and anything the human has marked as held.

## 9. Fork contributions

- Read the project's contributing guide, templates and CLA or DCO requirement before
  writing code, and check that the issue is unclaimed.
- Run the review cycle (review, remediation, sign-off) on the fork first.
- The pull-request text and every reply to a maintainer are drafted for the human, who
  posts them; an agent never posts to the upstream project.
- Keep the change to exactly what the issue asks. No drive-by cleanups.
- Be brief and courteous, answer review comments promptly, and never argue a
  maintainer's decision in the thread.
