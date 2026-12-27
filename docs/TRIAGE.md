# Issue and pull request triage

Claude gives contributors a first response on issues and reviews their pull
requests. It only comments and labels. It never approves, blocks, closes or
merges anything.

## What it does

| When | What happens |
| --- | --- |
| Someone opens an issue | Labels it by type if its form didn't, or if the catch-all form's `question` label doesn't fit (plus `accessibility` and `needs-info` when they apply), replies, asks for missing details and points to related open issues |
| Someone opens a pull request, reopens it or marks it ready | Labels it by type, posts a review with inline comments, and adds `sensitive` if it touches auth, migrations, CI, dependencies, `wrangler.jsonc` or agent instructions |
| A maintainer comments `/triage` or `/review` | Runs again on that issue or pull request, including on your own |

It skips issues and pull requests opened by maintainers or bots, drafts, and
anyone who has opened more than five in a day. New commits don't trigger another
review; comment `/review` when you want one.

GitHub may hold workflows on a new contributor's pull request until you click
**Approve workflows to run**. The review waits for that click too. To get the
review first, comment `/review`, which doesn't need the approval.

## Setup

1. In the [Claude Console](https://platform.claude.com), create a workspace for
   this repo, give it a monthly spend limit, and create an API key in it.
2. Add the key to the repo as an Actions secret named `ANTHROPIC_API_KEY`
   (Settings → Secrets and variables → Actions).

Until the secret exists, the workflow runs and does nothing. To turn triage off,
delete the secret or disable the **Triage** workflow in the Actions tab.

The model is `claude-opus-5-6`. Set an Actions *variable* named `TRIAGE_MODEL`
to use another; pick one that supports effort, structured outputs and
server-side fallbacks.

## Why it's built this way

Anyone can write an issue or a pull request, and the text can try to give Claude
instructions. The design assumes that will sometimes work, and limits what it
could achieve:

- **Claude has no tools.** It gets text and returns JSON. It can't read the
  runner, reach the network or call GitHub, so it can't leak a secret.
- **The script decides what is posted.** Labels come from a fixed list, inline
  comments must be on changed lines, and mentions, links, images and HTML are
  broken before posting.
- **`sensitive` comes from file paths**, not from Claude.
- **A pull request's code is never checked out or run** in the job that has the
  API key. `pr-opened.yml` runs without secrets and only signals `triage.yml`,
  which always runs from the default branch.

A review can still be wrong or be talked into missing something. Treat it as a
first pass, not as approval.

## Issue forms and the pull request template

The forms in `.github/ISSUE_TEMPLATE/` set the type label themselves, so issues
are sorted even while triage is off, and Claude keeps that label. Use only labels
that exist in the repo: GitHub ignores unknown ones without an error. If you
rename a type label, change it in `TYPE_LABELS` in `lib.mjs` too.

Claude reads the pull request description as text from a stranger, so keep
instructions in HTML comments out of `.github/pull_request_template.md`: it could
report them as an attempt to direct it.

## Changing it

- `.github/triage/index.mjs`: prompts, limits, what is sent to Claude.
- `.github/triage/lib.mjs`: labels, sensitive paths, rendering. Run its tests
  with `npm test --prefix .github/triage`.

Changes take effect once they're on the default branch, because these triggers
always use the default branch's copy.
