# 面板的系统时区与 fail2ban 模块演进方案

## 1. 背景与痛点

RC 面板的定位是「把新机器的开荒流程串起来」。当前面板覆盖 SSH 加固、连通体检与 TCP 调优、REALITY 目标筛选，但新机器开荒还有两件事必须手工做，且都在面板视野之外：

1. **系统时区**。云主机镜像默认多为 `UTC`，日志时间、`cron` 触发点与人的作息错位；改时区要记 `timedatectl` 与 `ln -sf /etc/localtime` 两套写法，Alpine 还要先装 `tzdata`。
2. **SSH 暴力破解防护**。面板把 SSH 端口改到高位端口只是降低噪音，并不是防护；`fail2ban` 是标准答案，但装完还要写 `jail.local`、确认读取日志的后端、把面板改过的端口同步进去，容易漏步。

本次把这两件事收进面板，并在实现前对方案做了一轮逐点拷问（Q1–Q14）与一次落地性复核（发现 9 处必须修正的漏洞，见第 5 节）。

## 2. 决策记录

| # | 决策点 | 结论 | 理由 |
|---|---|---|---|
| Q1 | 文档产物位置 | 本文件 + `README.md` / `README.en.md` 同步 | 沿用 `src/doc/evolution/` 既有惯例，不新开 `CONTEXT.md` / `docs/adr` 第二套体系 |
| Q2 | 入口位置 | 新增【系统与服务】分区，两个模块共用 | 它们是「改系统服务状态」，与「默认设置」里的 `rc.conf` 配置键不是一类 |
| Q3 | 时区交互 | 14 项常用列表 + 手输 IANA 兜底 | 覆盖常见场景，且始终用 `zoneinfo` 文件存在性做最终校验 |
| Q4 | 时区落地 | `timedatectl` 优先，非 systemd 写 `/etc/localtime` + `/etc/timezone`；不碰 `hwclock` | VPS 无可用 RTC，`hwclock --systohc` 只会报错；Alpine / OpenRC 必须能跑 |
| Q5 | 改完是否重启服务 | 默认不动，只询问一次是否重启 `cron` | 已跑的进程不会自动跟随；但面板不该在用户没要求时重启别人的进程 |
| Q6 | 是否做时区还原体系 | 不做，只把原值写进日志 | 备份/回滚体系是为「改错会锁死机器」的 SSH 操作建的，时区改错一条命令就能改回 |
| Q7 | fail2ban 边界 | 安装 + sshd jail + 状态查看 + 解封 + 改阈值 + 卸载 | 覆盖「装好 → 出事能看 → 误封能解」闭环；不做任意 jail / filter 编辑器 |
| Q8 | 封禁后端 | 跟发行版默认，仅 firewalld 运行时显式指定 `banaction = firewalld` | 发行版默认 action 已适配本机网络栈；探测判错会变成「封了不生效」 |
| Q9 | 防锁死护栏 | `ignoreip` = 回环 + 当前 SSH 来源 IP；`5 / 10m / 1h`；`port` 取面板全部 SSH 端口 | 最可能的翻车是「改完把自己封在门外」；不跟着面板改端口等于半瞎 |
| Q10 | 菜单编号 | 重排为 11–13 维护 / 14–15 系统与服务 / 16–18 危险，提示符 `[0-18]` | 编号与分区顺序一致，长期可读 |
| Q11 | 卸载体系 | `17) 模块单独卸载` 增加 fail2ban；`16) 卸载 rc` 默认保留 fail2ban；时区不纳入 | fail2ban 可能是用户自己先装的，面板不替人决定 |
| Q12 | 范围封口 | 不加 `rc timezone` / `rc fail2ban` 子命令、不新增测试脚本 | 两者都是强交互流程；子命令需要同步 `usage()`、README 与文档，属于另一层扩张 |
| Q13 | 版本号 | `RC_VERSION` 提到 `1.7.0`（新增功能 = minor），单独一个 `chore` 提交 | 仓库约定：面板版本不随 tag 自动跟随，必须手改 |
| Q14 | tag 与发布 | 只提版本号，**不打 tag、不建 Release** | `AGENTS.md` 规定 tag / Release 必须由维护者明确指令，push tag 会触发三平台构建与发布 |

## 3. 时区模块（菜单 14）

实现要点：

- `tz_current()`：依次读 `timedatectl show -p Timezone --value`、`/etc/timezone`、`/etc/localtime` 软链，取不到显示「未知」。
- `tz_valid()`：先用正则限制 `Area/City` 形态（拒绝 `..`、绝对路径、空白），再要求 `/usr/share/zoneinfo/<TZ>` 存在；只看文件存在不够，否则 `../../etc/passwd` 这类输入能穿过路径校验。
- `tz_apply()`：systemd 且存在 `timedatectl` 时走官方入口；否则 `ln -sf` 重指 `/etc/localtime` 并写 `/etc/timezone`。两条路径都不动硬件时钟。
- `menu_timezone()`：打印当前时区、当前时间、14 项常用时区，第 15 项为手输；改前把 `tz: <旧> -> <新>` 写进 `/var/log/rc-manager.log`；改完打印真实 `date`，再询问是否重启 `cron`（Alpine 为 `crond`，默认 N）。
- `tzdata` 缺失（Alpine minimal）时先提示并可选安装，装不上就明确失败，绝不写入坏值。

## 4. fail2ban 模块（菜单 15）

面板只维护自己生成的片段 `/etc/fail2ban/jail.d/rc-sshd.local`，用户自有的 jail / filter 一律不碰：

```ini
[sshd]
enabled = true
filter = sshd
port = 30000            # 取面板当前全部 SSH 端口
backend = systemd       # 仅 systemd 机器
maxretry = 5
findtime = 10m
bantime = 1h
ignoreip = 127.0.0.1/8 ::1 203.0.113.10   # 回环 + 当前登录来源 IP
```

操作项：安装 / 重配、查看状态与封禁列表、解封 IP、调整阈值、卸载。阈值持久化在 `rc.conf` 的 `F2B_MAXRETRY` / `F2B_FINDTIME` / `F2B_BANTIME`。

## 5. 落地性复核发现的漏洞（均已修正）

| 漏洞 | 后果 | 修正 |
|---|---|---|
| Debian 13 minimal 没有 `rsyslog`，`/var/log/auth.log` 不存在 | `[sshd]` jail 起不来，模块「装了不封」 | systemd 机器显式 `backend = systemd` |
| systemd 后端依赖 `python3-systemd`，Debian 只列为 Recommends | 同上，且报错难懂 | 安装时一并装 `python3-systemd` |
| Alpine 的日志在 `/var/log/messages` | 非 systemd 机器找不到日志 | 非 systemd 分支 `backend = auto` + 存在时显式 `logpath` |
| `systemctl restart fail2ban` 会清空封禁表 | 每次改阈值都把在押的封禁放走 | 运行中优先 `fail2ban-client reload`，未运行才 start |
| 写 jail 前用 `backup_file` 备份 | 备份进 SSH 回滚目录，且 `prune_backups` 不认这个文件名，会无限增长 | 不备份，覆盖前把旧 `port` 记进日志 |
| 缺通用「装包 / 起停服务」原语 | 只能为 fail2ban 再抄一遍分发逻辑 | 新增 `install_package` 与 `svc_action`（systemd / openrc / sysv 三路），`cron` 重启复用 |
| Alpine minimal 无 `/usr/share/zoneinfo` | 时区校验必然失败 | 检测目录缺失时提示并可装 `tzdata` |
| `status_brief` 追加第 4 行时格式串缺 `\n` | `时区:` 被拼到 `sb:` 那一行末尾 | 第 3 行格式串补 `\n`；README 预览同步 |
| README 预览里硬编码 `rc v1.6.1` | 预览与真实横幅不一致 | 与 `RC_VERSION` 一起提到 `1.7.0` |
| （实机）`purge_package` 用 `command -v <包名>` 判断是否安装 | fail2ban 的包名不是命令名（命令是 `fail2ban-client`），卸载被静默跳过却打印「已卸载」 | 新增按包名卸载的 `purge_package_name`，卸载后复核 `fail2ban-client` 是否还在，仍在则报错 |
| （实机）时区列表 `%-18s` 宽度不够 | `America/Los_Angeles` 串行，描述列不齐 | 放宽到 `%-20s` |
| （实机）`fail2ban-client set … unbanip` 会输出 `1` | 贴在提示符同一行，看起来像用户输入 | 重定向到 `/dev/null`，只保留 stderr |
| （实机）`DRY_RUN=1` 下打印「已安装 / 已卸载」 | 与真实结果不符，容易误判 | 改成「已模拟安装 / 已模拟卸载（DRY_RUN 未落盘 / 未实际移除）」 |

另外两点属于实现细节：`ssh_port_summary` 输出是空格分隔，写入 `port =` 时要转成逗号；菜单 `[17]` 能卸 fail2ban，`rc uninstall <module>` 也应支持，`usage` 与 `main` 的 case 加一个 `fail2ban` 分支即可（属既有子命令的参数扩展，不新增子命令）。

## 6. 边界与不做的事

- 不改 `hwclock`，不写 `/etc/TZ`，不重启除 `cron` 以外的任何服务，且 `cron` 重启需显式确认。
- 不提供「时区还原」状态机，不做任意 jail / filter 编辑，不做 fail2ban 的邮件 / webhook 通知。
- 不新增 `rc timezone` / `rc fail2ban` 子命令；不新增 `tests/` 脚本（本次以 DRY_RUN 实跑 + 预览比对覆盖）。
- 不改动已有 SSH 加固流程；端口变化后需要重新执行 `15) fail2ban` 的「安装 / 重配」让 jail 跟上新端口。

## 7. 验证方式

1. `bash -n rc.sh vps-init.sh install.sh src/scripts/install.sh`。
2. 加载校验：`RC_LIB_ONLY=1` source 后逐个确认新函数存在，`RC_VERSION` 为 `1.7.0`。
3. 行为自测（`DRY_RUN=1`，伪造 `ZONEINFO_DIR`）：列表选择 / 手输合法名 / 手输非法名 / 越界编号、`tz_valid` 拒绝 `..` 与不存在的时区、`ignoreip` 是否带上来源 IP、jail 片段参数、菜单渲染与状态栏。
4. 预览比对：把 `menu_header` 真实输出（掩码状态值行）与 `README.md`、`README.en.md` 的 ASCII 预览逐行 `diff`。
5. 对外口径：`grep -n "RealityChecker\|/api/" README.md README.en.md` 应为空。

## 8. 实机验证（Debian 13 trixie）

在真实云主机（Debian 13 trixie、systemd、原有 `rc` 1.5.0、无 fail2ban）上用 LF 版脚本跑了三轮：

1. **只读 + DRY_RUN**：`tz_current` 读到 `Etc/UTC`；`tz_valid` 接受 `Asia/Shanghai`、拒绝 `Bad/Zone` 与 `../../etc/passwd`；`f2b_ports` 取到面板的 `30000`；`f2b_ignoreip` 自动带上真实来源 IPv6；`f2b_log_lines` 输出 `backend = systemd`；时区菜单与整屏渲染与 README 一致。
2. **真实改动**：`timedatectl` 下 UTC → `Asia/Shanghai`（`date` 变为 `CST +0800`，`/etc/localtime` 指向新时区）→ 再切回 UTC；fail2ban 安装后 `systemctl` 为 `enabled/active`，`fail2ban-client status sshd` 显示 `Journal matches: _SYSTEMD_UNIT=ssh.service + _COMM=sshd`（证明 `backend = systemd` 生效），jail 文件 `port = 30000`；手动封禁 `203.0.113.9` 后经面板解封成功。
3. **修复后复测**：卸载真正 purge 掉二进制与 `/etc/fail2ban`；再走一遍安装 → 封禁 / 解封 → 卸载，全部通过；测试结束已把主机还原（时区回到 `Etc/UTC`、fail2ban 与 `/etc/fail2ban` 移除、`/tmp` 临时脚本清理）。

未覆盖：Alpine / OpenRC 实机（仅静态推演 `apk add`、`rc-service`、`/var/log/messages` 路径），以及 fail2ban 与 firewalld 共存的场景。
