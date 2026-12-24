// Vitest nạp trùng module khi ổ đĩa viết thường (d:\), nên chuẩn hóa trước khi chạy.
import { spawnSync } from 'node:child_process';
const cwd = process.cwd().replace(/^[a-z]:/, (x) => x.toUpperCase());
process.exit(spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)], { cwd, stdio: 'inherit' }).status ?? 1);
