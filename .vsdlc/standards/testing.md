# Testing standard

For every agent that writes, changes or reviews code. In a fork, use the upstream
project's test tools and conventions and apply the principles here within them.

## 1. The rule

**Every behaviour change carries a test that fails without the change and passes with
it.** The developer proves this once, at readiness, for each requirement's test: revert the
change that test covers, run that one test file, see the test fail, restore the change. The
proof runs against the single test file, never the whole suite, and it is reported as how many
were applied and how many survived. No later phase repeats it; they read that report.

A test that cannot fail is not a test.

## 2. Levels

| Level | Covers | Required for |
|---|---|---|
| Unit | One function or module, no network, no real clock | All logic with branches or calculations |
| Integration | Several modules together, real database or API handlers where practical | Every boundary: API route, data access, external client |
| End-to-end | The running application, driven the way a user or caller drives it | Every user-facing flow |

Write the lowest level that proves the behaviour, and always add the end-to-end test
when the change adds or alters a flow a user can see.

## 3. End-to-end coverage

- **Every user-facing flow has an end-to-end test of its success path and of its most
  likely failure.** A flow is anything a user can start and finish: sign in, submit a
  form, complete a purchase, run a CLI command.
- A new flow is not done until its end-to-end test exists and runs in CI.
- End-to-end tests run against the real built application, not a mocked shell.
- Each test sets up its own data and cleans it up. No test depends on another test
  having run.
- Find elements the way a user does: by role, label and visible text, not by CSS
  class or internal ID.
- Wait for conditions, never for fixed time.
- A flaky test is a failing test. Fix it or remove it with an issue; never retry it
  into green.

For a library or CLI, "end-to-end" means running the built package through its public
entry point, as a consumer would.

## 4. Writing tests

- One behaviour per test, and a name that states it: what is done and what is expected.
- Assert on outcomes a user or caller can observe, not on internal calls.
- Do not mock the thing under test. Mock only what is outside the system: third-party
  services, time, randomness.
- Cover the edges: empty, missing, too large, invalid, and the failure of each
  external call.
- Tests are code: the coding standard applies, including no duplication and no dead
  tests.
- A bug fix starts with a test that reproduces the bug.

## 5. The verification command

Each repository has one command, named in its manifest as `verify`, that runs lint,
type checking, unit, integration and end-to-end tests and exits non-zero on any
failure. It is what CI runs and what must be green before merge.

- Never bypass it: no skipping hooks, no marking tests as skipped, no lowering a
  threshold to pass.
- A red result that the change did not cause is reported, not worked around.

## 6. What a reviewer checks

- Each requirement maps to a named test.
- The readiness report shows each new test failing without the change. A reviewer re-proves a
  test only when it reads as unable to fail, by running that one test file; sign-off mutates
  nothing. Only a change the supervisor flags safety-critical has its guards broken by
  experiment, in a scratch copy outside the working tree.
- Each new or changed flow has an end-to-end test.
- No assertion was removed or loosened without a stated reason.
