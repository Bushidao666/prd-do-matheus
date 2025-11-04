#!/usr/bin/env bash
set -euo pipefail

APPLIED_FILE=".agents/progress/applied-patches.txt"
mkdir -p .agents/progress .agents/logs
touch "$APPLIED_FILE"

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 LOGFILE [LOGFILE2 ...]" >&2
  exit 1
fi

apply_patch_block() {
  local block="$1"
  local sum
  sum=$(printf "%s" "$block" | sha256sum | awk '{print $1}')
  if grep -q "^$sum$" "$APPLIED_FILE"; then
    echo "⚠️  Patch already applied ($sum), skipping"
    return 0
  fi
  echo "📦 Applying patch ($sum)..."
  printf "%s\n" "$block" | apply_patch || {
    echo "❌ Failed to apply patch ($sum)" >&2
    return 1
  }
  echo "$sum" >> "$APPLIED_FILE"
  echo "✅ Patch applied ($sum)"
}

for LOG in "$@"; do
  if [ ! -f "$LOG" ]; then
    echo "Log not found: $LOG" >&2
    continue
  fi
  echo "🔎 Scanning $LOG for patch blocks..."
  # Extract all blocks between *** Begin Patch and *** End Patch (inclusive)
  # and apply each one.
  awk '/^\*\*\* Begin Patch/{flag=1;buf=$0"\n";next} flag{buf=buf$0"\n"} /^\*\*\* End Patch/{flag=0;print buf$0"\n";buf=""}' "$LOG" |
  awk 'BEGIN{RS="\*\*\* End Patch\n"; ORS=""} {if (length($0)>0) print $0 "*** End Patch\n"}' |
  while IFS= read -r -d '' block; do
    # The above may not NUL-separate; fallback to line-based reading
    :
  done

  # Simpler approach: split blocks using grep -n markers
  mapfile -t starts < <(grep -n "^\*\*\* Begin Patch" "$LOG" | cut -d: -f1)
  mapfile -t ends   < <(grep -n "^\*\*\* End Patch" "$LOG" | cut -d: -f1)
  if [ "${#starts[@]}" -ne "${#ends[@]}" ]; then
    echo "ℹ️  Found ${#starts[@]} begin markers and ${#ends[@]} end markers in $LOG" >&2
  fi
  for i in "${!starts[@]}"; do
    s=${starts[$i]}
    e=${ends[$i]:-0}
    if [ "$e" -lt "$s" ] || [ "$e" -eq 0 ]; then
      echo "⏭️  Skipping incomplete patch block starting at line $s in $LOG" >&2
      continue
    fi
    block=$(sed -n "${s},${e}p" "$LOG")
    apply_patch_block "$block"
  done
done

echo "🏁 Done."
