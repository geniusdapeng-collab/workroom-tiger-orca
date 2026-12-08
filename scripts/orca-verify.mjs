import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const interpreter = process.env.TIGER_ORCA_PYTHON
  ?? join(root, ".orca-venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
const state = mkdtempSync(join(realpathSync(tmpdir()), "tiger-orca-check-"));
const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const pnlTests = readdirSync(join(root, "pnl/test")).filter((name) => name.endsWith(".test.mjs"));
const verification = [
  ["Python and research contract", interpreter, ["-m", "pytest",
    "tests/test_gen_fences.py", "tests/test_governance_bridge.py", "tests/test_ledger_synthetic_isolation.py", "-q"]],
  ["Readonly runtime", process.execPath, ["scripts/tiger-agent.mjs", "doctor", "--mode", "readonly", "--python", interpreter, "--state-root", state]],
  ["Profile contract", process.execPath, ["scripts/tiger-agent.mjs", "describe", "--mode", "readonly", "--python", interpreter, "--state-root", state]],
  ["PNL contracts", process.execPath, ["--test", ...pnlTests.map((name) => join("pnl/test", name))]],
  ["Governance types", pnpm, ["-C", "governance", "typecheck"]],
  ["Governance product", pnpm, ["-C", "governance", "product:verify"]],
  ["Governance projections", pnpm, ["-C", "governance", "projections:check"]],
];
try {
  for (const [label, command, args] of verification) {
    console.log(label);
    const result = spawnSync(command, args, { cwd: root, stdio: ["ignore", "inherit", "inherit"], shell: process.platform === "win32" && command === pnpm });
    if (result.error) console.error(result.error.message);
    if (result.status !== 0) process.exitCode = 1;
  }
  if (readdirSync(state).length > 0) {
    console.error("Readonly checks unexpectedly wrote research state.");
    process.exitCode = 1;
  }
} finally {
  rmSync(state, { recursive: true, force: true });
}
