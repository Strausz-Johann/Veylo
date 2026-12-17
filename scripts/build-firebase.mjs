import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const apiDir = path.join(root, "src", "app", "api");
const tempApiDir = path.join(root, ".api-backup-static-export");

let movedApi = false;

try {
  if (fs.existsSync(apiDir)) {
    if (fs.existsSync(tempApiDir)) {
      fs.rmSync(tempApiDir, { recursive: true, force: true });
    }
    fs.renameSync(apiDir, tempApiDir);
    movedApi = true;
  }

  const nextBin =
    process.platform === "win32" ? "npx.cmd" : "npx";

  const result = spawnSync(nextBin, ["next", "build"], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      STATIC_EXPORT: "true",
      NEXT_PUBLIC_STORAGE_MODE: "local",
    },
  });

  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
  }
} finally {
  if (movedApi && fs.existsSync(tempApiDir)) {
    fs.renameSync(tempApiDir, apiDir);
  }
}
