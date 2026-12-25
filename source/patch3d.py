import re, shutil, subprocess, sys
from pathlib import Path

here = Path(__file__).resolve().parent

# file, label, pattern to find, replacement, text that means "already fixed"
EDITS = [
    ("world3d.js", "syntax error in marlowe()",
     r"const D = s\.dress \|\| \{\}.*?;,\s*look = ",
     "const topOpen = 0, topOff = false, bare = false, look = ",
     "const topOpen = 0, topOff = false, bare = false, look = "),
    ("places3d.js", "syntax error at HIT",
     r"HIT:,.*?dragEnd\(\) \{ dg = null; \},\s*",
     "HIT:",
     "HIT:() => cam"),
    ("places3d.js", "Hold her still button",
     r"cam:\{orbit\(",
     "cam:{get hold() { return holdYaw; }, "
     "set hold(v) { holdYaw = !!v; lockY = me.h; }, orbit(",
     "cam:{get hold()"),
]

original, fixed = {}, {}
for name, label, pattern, replacement, done in EDITS:
    if name not in fixed:
        path = here / name
        if not path.exists():
            sys.exit(f"Can't find {name}. Put this script next to it. Nothing changed.")
        original[name] = fixed[name] = path.read_bytes().decode("utf-8")
    if done in fixed[name]:
        print(f"already done: {name}, {label}")
        continue
    fixed[name], n = re.subn(pattern, lambda m: replacement, fixed[name], flags=re.S)
    if n != 1:
        sys.exit(f"{name}, {label}: expected 1 match, found {n}. Nothing changed.")
    print(f"ready: {name}, {label}")

for name, text in fixed.items():
    if text == original[name]:
        continue
    path = here / name
    backup = here / (name + ".bak")
    if not backup.exists():
        shutil.copy2(path, backup)
    path.write_bytes(text.encode("utf-8"))
    print(f"saved {name} (original kept as {backup.name})")

if shutil.which("node"):
    for name in fixed:
        ok = subprocess.run(["node", "--check", str(here / name)]).returncode == 0
        print(f"{name}: {'syntax OK' if ok else 'STILL BROKEN, see the error above'}")
else:
    print("Node isn't installed, so the syntax check was skipped.")