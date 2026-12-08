# 老虎 ORCA

开源投研与治理工作室。Python 引擎负责数据、研究和风险计算。治理工作台负责账号与工作区、权限、审批、事件和回执。研究使用独立状态目录，纸面交易须由可信启动配置显式授权。

[English](README_EN.md) · [ORCA 设计](docs/ORCA-TIGER.md) · [MIT](LICENSE) · [治理壳许可](governance/LICENSE) · [源码基线](https://github.com/geniusdapeng-collab/workroom-tiger/tree/87612f0571f47776e29679fb68e61e5b297d39e9)

## 只读检查

创建独立 Python 环境并安装 `requirements.txt`。用安装后的解释器和新状态目录运行：

```bash
python3.12 -m venv .orca-venv
.orca-venv/bin/python -m pip install -r requirements.txt
node scripts/tiger-agent.mjs doctor --mode readonly --python "$PWD/.orca-venv/bin/python" --state-root "$PWD/.orca-state"
printf '%s\n' '{"profile":"us-public-intelligence-paper-v2"}' |
  node scripts/tiger-agent.mjs describe --mode readonly --python "$PWD/.orca-venv/bin/python" --state-root "$PWD/.orca-state"
```

这两个命令检查本机环境与研究合同。研究端点、预算和纸面账户由已授权的部署方配置，详见 [操作指南](docs/TIGER-OPERATOR.md)。

## 治理工作台

1. 在 `governance/` 按项目清单安装 Node.js 和 pnpm 依赖。建立独立 PostgreSQL + pgvector 实例，复制并填写 `.env.example`，然后运行 `pnpm db:migrate`。
2. 提供当前终端环境变量 `WORKLOOM_ORCA_OWNER_PASSWORD`（12–128 字符），执行 `pnpm orca:owner <工作区识别码> <管理员邮箱> <工作区名称>`。随后清除初始口令变量。
3. 运行 `pnpm preview:all`，浏览本机 3620（桌面工作台）、3621（移动工作台）、3622（客户入口）。服务端默认端口为 9407。启用客户入口时，将 `SERVICE_C_WORKSPACE_ID` 设为开通命令输出的工作区 ID，并配置 `SERVICE_C_H5_ENTRY_SECRET`。由可信接入方签发短效入口令牌。

首启只建立数据库结构。显式开通时创建管理员、工作区和内置行业包绑定。台账、研究报告和审批等操作数据从空开始。`site/` 提供空态页面，`pnl/` 只从独立配置的数据目录读取记录。外部发布需显式设置 `TIGER_PNL_URL` 与发布凭据。

## 在 Orca 中验证

从仓库根打开 Orca 并完成依赖安装，然后执行 `node scripts/orca-verify.mjs`。如已准备虚拟环境，把 `TIGER_ORCA_PYTHON` 设为其中的 Python 路径。
