# Contributing to Tactok

## Setup

After cloning, enable the commit message check once:

```bash
git config core.hooksPath .githooks
```

## Workflow

1. Pick or open an issue.
2. Create a branch from `main`.
3. Make small commits, each with one purpose.
4. Open a pull request into `main`.
5. Wait for green checks, then **squash and merge**. The PR title becomes the commit message.

Never commit directly to `main`.

## Branch names

`<type>/<short-description>`, in lowercase with hyphens.

| Type | Use it for | Example |
| ---- | ---------- | ------- |
| `feature/` | New functionality | `feature/puzzle-feed` |
| `fix/` | Bug fixes | `fix/streak-timezone` |
| `chore/` | Setup, dependencies, CI | `chore/setup-expo` |
| `docs/` | Documentation only | `docs/readme-screenshots` |
| `refactor/` | Restructuring, same behavior | `refactor/board-state` |
| `test/` | Tests only | `test/cycle-schedule` |

`dependabot/` is reserved for automated dependency updates.

## Commit messages

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>(<optional scope>): <description>
```

| Type | Use it for |
| ---- | ---------- |
| `feat` | New functionality |
| `fix` | Bug fixes |
| `docs` | Documentation |
| `style` | Formatting only |
| `refactor` | Restructuring, same behavior |
| `perf` | Performance |
| `test` | Tests |
| `build` | Build system, dependencies |
| `ci` | GitHub Actions |
| `chore` | Everything else |
| `revert` | Reverting a commit |

Rules: write in English, use the imperative ("add", not "added"), start in lowercase,
no period at the end, and at most 72 characters in the first line. Mark breaking changes
with `!`.

```text
feat(feed): add vertical paging
fix(streak): keep streak on rest days
chore: set up expo project
feat(storage)!: change progress schema
```

Note the difference: the branch is `feature/...`, the commit is `feat: ...`.

## Pull requests

- Keep them small: one topic per PR.
- Use the commit format for the title.
- Add screenshots or a recording for UI changes.
- Add tests for logic such as scoring, cycles and streaks.

## Releases

1. On GitHub, open **Releases > Draft a new release**.
2. Create a tag on `main`, such as `v1.0.0`. It sets the version of the app.
3. Publish the release. The `Release` workflow builds the APK and adds it to the assets.

To only test the build, start the workflow by hand under **Actions > Release > Run workflow**.
The APK is then an artifact of that run.

## Licenses

Do not add puzzles, texts, piece sets, fonts or sounds unless their license allows it.
State the source in the PR. Exercises from books are not accepted.
