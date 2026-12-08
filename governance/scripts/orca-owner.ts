/** Provision the first owner using the local operator's database authority. */
import { readFile } from "node:fs/promises";
import pg from "pg";
import { hashPassword, newId } from "@workloom/base/accounts";
import { loadBundleUiProjection } from "@workloom/base/bundles";

const [slug, email, name, phone] = process.argv.slice(2);
const databaseUrl = process.env.DATABASE_URL;
const password = process.env.WORKLOOM_ORCA_OWNER_PASSWORD;
if (
  process.argv.length < 5 || process.argv.length > 6
  || !/^[a-z0-9][a-z0-9-]{2,39}$/.test(slug ?? "")
  || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  || !name?.trim() || name.trim().length > 100
  || (phone !== undefined && !/^\+?[0-9]{6,20}$/.test(phone))
  || !password || password.length < 12 || password.length > 128 || !databaseUrl
) {
  console.error("用法：pnpm orca:owner <工作区识别码> <管理员邮箱> <工作区名称> [管理员手机号]。请设置 DATABASE_URL 和 WORKLOOM_ORCA_OWNER_PASSWORD（12–128 字符）。");
  process.exit(1);
}

const client = new pg.Client({ connectionString: databaseUrl });
let connected = false;
try {
  const manifest = JSON.parse(await readFile(new URL("../product.manifest.json", import.meta.url), "utf8"));
  const { bundleId } = loadBundleUiProjection(manifest.defaultBundle);
  await client.connect();
  connected = true;
  await client.query("BEGIN");
  // Serialize two first-run operators. Locks on both tables also cover normal web registration.
  await client.query("LOCK TABLE accounts, workspaces IN SHARE ROW EXCLUSIVE MODE");
  const state = await client.query("SELECT EXISTS (SELECT 1 FROM workspaces) OR EXISTS (SELECT 1 FROM accounts) AS occupied");
  if (state.rows[0].occupied) {
    throw new Error("已存在账号或工作区，拒绝重复初始化。");
  }

  const tenantId = newId("tenant");
  const workspaceId = newId("ws");
  const accountId = newId("acc");
  await client.query("INSERT INTO tenants (id, name, plan) VALUES ($1, $2, 'community')", [tenantId, name.trim()]);
  await client.query(
    "INSERT INTO workspaces (id, tenant_id, name, slug, industry, bundle_id, is_example) VALUES ($1, $2, $3, $4, $5, $5, false)",
    [workspaceId, tenantId, name.trim(), slug, bundleId],
  );
  await client.query(
    "INSERT INTO accounts (id, email, phone, display_name, password_hash) VALUES ($1, $2, $3, $4, $5)",
    [accountId, email.toLowerCase(), phone ?? null, name.trim(), hashPassword(password)],
  );
  await client.query(
    "INSERT INTO members (id, workspace_id, member_no, name, role, account_id, status) VALUES ($1, $2, 'MEM-001', $3, 'owner', $4, 'active')",
    [newId("mem"), workspaceId, name.trim(), accountId],
  );
  // Bind verified product metadata only. Operators onboard business records separately.
  await client.query(
    "INSERT INTO bundle_installs (id, workspace_id, bundle_id, status) VALUES ($1, $2, $3, 'active')",
    [newId("bi"), workspaceId, bundleId],
  );
  await client.query("COMMIT");
  console.log(`工作区 ${slug} 已初始化（ID ${workspaceId}）。请使用管理员邮箱登录。`);
} catch (error) {
  if (connected) {
    try { await client.query("ROLLBACK"); }
    catch { console.error("数据库连接已中断，请先核对初始化状态。"); }
  }
  if (error instanceof Error && error.message === "已存在账号或工作区，拒绝重复初始化。") {
    console.error(error.message);
  } else {
    const code = (error as { code?: string }).code;
    console.error(`初始化失败，请核对行业包校验、数据库迁移与该连接的管理权限${code ? `（${code}）` : ""}。`);
  }
  process.exitCode = 1;
} finally {
  if (connected) await client.end();
}
