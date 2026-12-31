#!/bin/bash
# Checks to pass before merging: banned code, then lint, tests, build and browser tests, in parallel.
# Needs backend/.venv with requirements-dev.txt, and `npm ci` in frontend/.
set -euo pipefail
root="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
cd "$root"

failed=0
# ban <reason> <regex> <path>...: fails if a line under the paths matches, or if the
# paths match no file. Skip a file with ':!file'.
ban() {
  local reason=$1 regex=$2 hits status=0
  shift 2
  if [[ -z "$(git ls-files --cached --others --exclude-standard -- "$@")" ]]; then
    printf 'Rule "%s" checks no files. Fix its path: %s\n' "$reason" "$*" >&2
    failed=1
    return
  fi
  hits="$(git grep --untracked -nE -e "$regex" -- "$@")" || status=$?
  [[ $status == 1 ]] && return  # no match; anything above 1 is a Git error and must fail
  printf 'Banned: %s\n%s\n' "$reason" "$hits" >&2
  failed=1
}
ban "the project is written Fiscoscope" '[Ff]isc-[Oo]-[Ss]cope|[Ff]iso[Ss]cope' \
  . ':!CLAUDE.md' ':!CONTRIBUTING.md' ':!scripts/check.sh'
ban "hardcoded INSEE idBank (load data/raw/insee_idbanks.json)" "['\"]0[0-9]{8}['\"]" 'backend/*.py'
ban "processors make no API call and use no randomness" \
  '^[[:space:]]*(import|from) (requests|httpx|urllib|random)' backend/processors
[[ $failed == 0 ]] || exit 1

logs="$(mktemp -d)"
trap 'rm -rf "$logs"' EXIT
names=() pids=()
# run <name> <command>...: starts it in the background; its output is shown only if it fails.
run() {
  local name=$1
  shift
  "$@" >"$logs/$name" 2>&1 &
  names+=("$name") pids+=($!)
}
run backend-tests bash -c 'cd backend && .venv/bin/python -m pytest -q'
run lint npm --prefix frontend run -s lint
run frontend-tests npm --prefix frontend test --silent
run build npm --prefix frontend run -s build
run browser-tests npm --prefix frontend run -s e2e

for i in "${!pids[@]}"; do
  if wait "${pids[$i]}"; then
    echo "ok      ${names[$i]}"
  else
    echo "FAILED  ${names[$i]}"
    cat "$logs/${names[$i]}"
    failed=1
  fi
done
[[ $failed == 0 ]] || exit 1
echo "Checks passed."
