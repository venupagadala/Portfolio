# Coding standard

For every agent that writes or changes code. In a fork, the upstream project's own
style wins wherever it differs from this file.

The aim is lean code: the least code that correctly does what was asked, written so
the next reader understands it without help.

## 1. Before writing

1. **State the requirement in one or two sentences.** If you cannot, ask; do not
   start.
2. **Search before you write.** Look for an existing function, component, hook, type
   or utility that already does it. Reuse or extend it. Writing a second version of
   something that exists is a defect.
3. **Read the code you are about to change**, and its callers and tests.
4. **Follow what the repository already does**: its naming, file layout, error
   handling and libraries. Consistency beats personal preference.

## 2. Size

- **Write the smallest change that meets the requirement.** Nothing extra: no
  unrequested features, options, flags or configuration.
- **No abstraction until there is a second real caller.** One use means inline code or
  a plain function. No interfaces, factories, base classes or generic wrappers "for
  later".
- **No new dependency for what the language or an existing dependency already does.**
  A new dependency needs a sentence of justification in the pull request.
- **Budget:** a change over about 2,000 changed lines, not counting tests, lock files
  and generated code, carries a written reason why it cannot be smaller. Batch related
  work into one pull request; do not split it only to stay small.
- **A function does one thing.** If it needs a comment to separate its sections, it is
  two functions. Past about 40 lines, look for the split.
- **Delete what the change makes unused**: code, imports, files, flags, tests of
  removed behaviour. Do not comment code out.
- **Do not refactor or reformat code the task does not touch.** Unrelated cleanups go
  in their own pull request.

## 3. Clarity

- Names say what a thing is or does, in the repository's vocabulary. No abbreviations
  a newcomer would have to guess.
- Prefer plain control flow: early returns over nesting, a loop over a clever chain
  when the chain needs explaining.
- Comments explain why, never what. No comment that restates the line below it, and no
  comments describing the change history; that belongs in the commit.
- No magic values: a number or string with meaning gets a named constant.
- One source of truth for each fact. Do not copy a constant, a type or a rule into a
  second place.

## 4. Correctness

- **Types are strict.** No `any`, no casts or ignore-comments used to silence an
  error. Fix the type.
- **Validate at the boundary** (user input, network, files, environment) and trust
  the types inside.
- **Never swallow an error.** Handle it where something useful can be done, or let it
  propagate. An empty catch block is a defect.
- **No silent fallbacks** that hide a failure behind a default value.
- Handle the empty, the missing and the failed case for every external call.
- No secrets, tokens or personal data in code, tests, logs or commits.

## 5. Things an agent must not do

- Edit a generated file by hand; change its source and regenerate.
- Weaken, skip or delete a test to make a change pass.
- Leave `TODO`, placeholder or stub code in a pull request. Finish it or open an issue
  and leave it out.
- Add logging, debug output or temporary files and leave them in.
- Claim something works without having run it.

## 6. Self-check before readiness

Answer each in the pull request's verification section:

1. Could this be done in fewer lines without losing clarity? If yes, do that.
2. Did I add anything nobody asked for? Remove it.
3. Does anything I wrote already exist elsewhere in the repository?
4. Is everything I made unused now deleted?
5. Did I run the verification command, and is it green?
