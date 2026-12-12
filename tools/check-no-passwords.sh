#!/usr/bin/env bash
# Fails if app.html or any js/ file holds a password hash for a built-in account, or a VALID_MEMBERS map with values.
# Prints file:line and the reason only, never the matched text. Not part of any build step: run it by hand.
# Usage: tools/check-no-passwords.sh [assets-dir]   (default: app/src/main/assets)
set -euo pipefail
DIR="${1:-$(cd "$(dirname "$0")/.." && pwd)/app/src/main/assets}"
python3 -I - "$DIR" <<'PY'
import os, re, sys
d = sys.argv[1]
names = ['ghadi', 'dahlia', 'yara', 'jad', 'marwan', 'mak', 'hicham']
name_re = re.compile(r'\b(%s)\b' % '|'.join(names))
hex_re = re.compile(r'(?<![0-9a-fA-F])[0-9a-fA-F]{64}(?![0-9a-fA-F])')
# VALID_MEMBERS = { ... } holding any quoted value (names-only maps such as {ghadi:1} pass)
vm_re = re.compile(r'VALID_MEMBERS\s*=\s*\{([^}]*)\}', re.S)
files = [os.path.join(d, 'app.html')]
for root, _, fs in os.walk(os.path.join(d, 'js')):
    files += [os.path.join(root, f) for f in fs if f.endswith(('.js', '.cjs', '.mjs'))]
bad = 0
for f in files:
    if not os.path.isfile(f):
        continue
    txt = open(f, encoding='utf-8', errors='replace').read()
    lines = txt.splitlines()
    for i, line in enumerate(lines):
        if not hex_re.search(line):
            continue
        near = ' '.join(lines[max(0, i - 1):i + 2])
        if name_re.search(near):
            print('%s:%d: 64-character hex string next to a built-in username' % (f, i + 1)); bad += 1
    for m in vm_re.finditer(txt):
        if re.search(r'["\'`]|:\s*[^\s,}10]', m.group(1)):
            print('%s:%d: VALID_MEMBERS map with values' % (f, txt.count('\n', 0, m.start()) + 1)); bad += 1
if bad:
    print('FAIL: %d problem(s). No password or password hash may live in code.' % bad); sys.exit(1)
print('PASS: no built-in password hashes or VALID_MEMBERS values in %d files.' % len(files))
PY
