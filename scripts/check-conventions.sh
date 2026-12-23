#!/usr/bin/env bash
# Checks branch names and commit messages. Used by .githooks/commit-msg and CI.
# Usage: check-conventions.sh branch|commit "<text>"
set -euo pipefail

kind="${1:-}"
text="${2:-}"

case "$kind" in
  branch)
    pattern='^((feature|fix|chore|docs|refactor|test)/[a-z0-9]+(-[a-z0-9]+)*|(claude|dependabot)/.+)$'
    example='feature/puzzle-feed'
    ;;
  commit)
    text="${text%%$'\n'*}"
    pattern='^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-]+\))?!?: [^A-Z ].*[^. ]$'
    example='feat(feed): add vertical paging'
    ;;
  *)
    echo "Usage: $0 branch|commit \"<text>\"" >&2
    exit 2
    ;;
esac

if [[ ! "$text" =~ $pattern ]]; then
  echo "Invalid $kind: '$text'" >&2
  echo "Example: $example (see CONTRIBUTING.md)" >&2
  exit 1
fi

if [[ "$kind" == commit && ${#text} -gt 72 ]]; then
  echo "First line is ${#text} characters long, the maximum is 72: '$text'" >&2
  exit 1
fi
