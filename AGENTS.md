# AGENTS.md

给在本仓库里动手的 AI 代理与协作者看的仓库约定。改代码前先读，改完按「验证清单」自查。

## 项目定位

**RC 是 VPS 聚合运维面板。** 一个 `rc` 面板把新机器的开荒流程串起来：SSH 加固 → 连通体检与 TCP 调优 → REALITY 伪装域名筛选。

- **RC 不是 RealityChecker 的缩写**。不要用 `RealityChecker` 当项目全称，也不要用 `reality-checker-main` 当示例命令——那是已退役的旧引擎，仓库里不再保留它的代码与产物。
- 面板之外的扫描能力统一叫**「扫描引擎」**，指上游 [G1oow/Reality-ONE](https://github.com/G1oow/Reality-ONE)（二进制 `reality-one`）。
- 内置 HTTP API 与 Web 控制台已下线，不要恢复。
- **引擎统一取上游**：面板（`9) Reality 目标扫描` / `rc reality` / `10) 重装扫描引擎`）与根目录 `install.sh` 都指向 `G1oow/Reality-ONE`，二进制从上游 Release 取、装到 `/usr/local/bin/reality-one`；引擎代码、`config.yaml`、`data/` 都不进本仓库，不要改回自有地址，也不要把引擎重新塞回来。上游只发 Linux（amd64 / arm64）产物。

## 仓库结构

| 路径 | 说明 |
|---|---|
| `rc.sh` | 面板本体。安装为 `/usr/local/bin/rc` 并建 `/usr/local/bin/RC` 软链；配置在 `/etc/rc-manager/rc.conf`（0600），日志 `/var/log/rc-manager.log`，备份 `/root/vps-init-backup` |
| `vps-init.sh` | 兼容壳，只转发到 `rc.sh`，不放逻辑 |
| `install.sh` | 引擎安装脚本（仅 Linux），转发上游 `G1oow/Reality-ONE` 的 `install.sh`，参数原样透传 |
| `tests/` | 面板脚本自测：SSH 端口与自更新用例，`RC_LIB_ONLY=1` 加载 `rc.sh` 后打桩运行 |

## 构建与测试

面板是单文件 Bash 脚本，没有编译步骤，也不需要 Node / pnpm。

```bash
bash -n rc.sh vps-init.sh install.sh
bash tests/ssh_ports_test.sh
bash tests/update_self_test.sh
```

## 代码约定

- **`rc.sh`**：
  - 所有写操作走 `run()`，`DRY_RUN=1` 时只打印不执行；新增系统改动必须保留这个分支。
  - 改 SSH 前必须备份，改完 `sshd -t` 校验，失败自动回滚；不要绕过 `need_root`。
  - 面向用户的文案用中文，路径、命令、标识符保持英文。
  - 装引擎走 `ensure_reality_one`（调上游 `install.sh`，装到 `/usr/local/bin/reality-one`）；阶段 4 只做「确保引擎就绪 + 把终端交给 `reality-one`」，不要在面板里拼引擎命令行参数。
  - 引擎路径统一走 `engine_bin()`（先看 `/usr/local/bin/reality-one`，再看 `PATH`），配置目录统一走 `engine_config_dir()`（`~/.config/reality-one`），不要在别处硬编码。
- **旧引擎残留**：`LEGACY_ENGINE_DIR`（`/root/rc-new`）与 `LEGACY_ENGINE_LAUNCHER`（`/usr/local/bin/rcm`）只为从 1.7.0 及更早版本升级上来的机器保留，仅在卸载时清理，新逻辑不要引用。

## 提交与 PR

- Conventional Commits，摘要用中文、≤50 字、动词开头、不加句号；类型取 `feat|fix|refactor|docs|test|chore|build|ci`。
- 一个 commit 一件事，格式化与功能分开；每个 commit 要能通过上面的脚本检查。
- 不从本地直接推 `main`：走分支 + PR，合并信息用 merge commit。远端只保留 `main` 与 `dev` 两个分支。
- 版本 tag 形如 `v1.2.3`，push tag 会触发 `.github/workflows/build.yml`：校验 `RC_VERSION`、跑脚本自测、发布 Release 正文（面板不产二进制资产）。

### 版本号必须与 tag 同步

仓库里只有**一套**需要手改的版本号：

| 版本 | 来源 | 谁负责 |
|---|---|---|
| 发布版本 | Git tag `v1.2.5` | 维护者打 tag |
| 面板版本 | `rc.sh` 里的 `RC_VERSION='…'` | **必须手改**，脚本不会自动跟随 tag |

引擎版本由上游 Reality-ONE 自己发布，与面板版本无关。

发版前必须把 `RC_VERSION` 提到本次 tag 的版本号，否则：

- 面板横幅仍显示旧版本（`rc v1.0.0   (实机执行)`），用户看到的是过期信息；
- `rc update` 拿远端脚本的 `RC_VERSION` 与本地比较，两者相同时直接判定「已是最新版本」并返回，**用户实际拿不到更新**；
- `rc.sh` 不随 Release 资产分发（面板更新走 `main` 的 raw 文件），tag 与面板版本因此更容易脱钩，只能靠这条约定兜住。

## 自动化与发布边界

协作代理默认只做到「提出变更」为止。下列动作必须由维护者明确指令，**不能**从「提 PR」「触发构建」「更新 tag」这类话里自行推断出前置步骤：

- **合并 PR**：`gh pr merge` 或任何合并动作。PR 创建完就停下，等维护者自己合并。
- **打 tag 与发布**：`git tag`、`git push origin <tag>`、`gh release create` / `edit` / `delete`。
- **改写已发布内容**：已发布 Release 的正文与资产、已推送的 tag。
- **重写历史**：`git push --force`、`git reset --hard`、`git rebase`、删除远端分支或 tag。

需要前置步骤才能继续时（例如「打 tag」要求改动先落在 `main` 上），只报告卡点与可选路径，不自行补齐。口径对照：用户说「提 PR」= 只创建 PR；说「触发构建」= 不包含合并 PR。

## 对外口径与脱敏

- 项目自称 **RC**；面板与引擎的措辞见「项目定位」。
- README 中英双份（`README.md` / `README.en.md`）必须同步改；英文版要注明菜单是中文的。
- 示例地址只用保留地址：`203.0.113.0/24`、`198.51.100.0/24`、`192.0.2.0/24`、`2001:db8::/32`、`example.com`。**不得**写入真实 IP、域名、Token、连接串。
- 面板 ASCII 预览要与 `rc.sh` 的 `menu_header` / `status_brief` 真实输出逐行一致，改了菜单就同步改 README。

## 验证清单

改完至少自查对应项：

1. `bash -n rc.sh vps-init.sh install.sh` 通过；`bash tests/ssh_ports_test.sh`、`bash tests/update_self_test.sh` 全绿。
2. 引擎接线：`grep -n "reality-checker\|rc-new\|rcm\|RC_DIR\|SCAN_LIMIT" rc.sh install.sh README.md README.en.md` 只应命中 `LEGACY_*` 常量、卸载清理与升级说明。
3. 对外口径：`grep -n "RealityChecker\|/api/" README.md README.en.md` 应为空。
4. 文档内链指向真实存在的文件。
5. 不提交 `.pi/`、`all.json`、`result*.json` 等运行或工具产物。
6. 发版前：`grep '^RC_VERSION=' rc.sh` 与即将打的 tag 版本号一致。

## 不要做

- 不要把引擎代码（旧的 `src/`、`config.yaml`、`data/`）重新塞回仓库，也不要恢复 HTTP API / Web 控制台 / `serve` 子命令。
- 不要改 `install.sh` 指向的上游仓库（`G1oow/Reality-ONE`），也不要恢复 `reality-checker-main` 下载地址。
- 不要在未确认的情况下重写 git 历史、强推、删除 tag，或执行 `rc.sh` 里会改 SSH / 防火墙的分支。
- 不要把用户已有的本地改动顺手重构掉。
