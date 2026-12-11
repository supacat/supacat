// Installs the git hooks in hk.pkl after `bun install` (the `prepare` script).
// A machine without hk gets a warning, not a failed install. CI skips it.
import { spawnSync } from "node:child_process";

if (process.env.CI) {
  console.log("CI: git hooks not installed.");
} else if (spawnSync("git", ["rev-parse", "--git-dir"], { stdio: "ignore" }).status === 0) {
  const { status, error } = spawnSync("hk", ["install"], { stdio: "inherit" });
  if (error || status !== 0) {
    console.warn(
      "WARNING: the git hooks are not installed. Install hk (`brew install hk`, https://hk.jdx.dev) and run `bun install` again.",
    );
  }
}
