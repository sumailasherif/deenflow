---
name: Safe configuration merges
description: Protect the running Replit environment during divergent Git merges.
---
Resolve merges that may conflict in `.replit` in a separate Git worktree.

**Why:** Git conflict markers in runtime configuration prevent Replit from parsing TOML, blocking environment startup and checkpoint creation.

**How to apply:** Preserve the working runtime, check the merged configuration and build, then fast-forward the active branch to the resolved merge.
