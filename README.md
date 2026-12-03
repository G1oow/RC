<p align="center">
  <img src="./assets/icon.png" width="200" alt="RC 标志">
</p>

<h1 align="center">RC</h1>

<p align="center">VPS 聚合运维面板：SSH 加固、连通体检与调优、REALITY 伪装目标筛选，收在一个 <code>rc</code> 里。</p>

<p align="center">
  <a href="./README.en.md">English</a> | <a href="./README.md">简体中文</a>
</p>

<p align="center">
  <a href="https://github.com/G1oow/RC/actions/workflows/build.yml"><img src="https://github.com/G1oow/RC/actions/workflows/build.yml/badge.svg" alt="Release 工作流状态"></a>
  <img src="https://img.shields.io/badge/panel-single--file%20bash-4B5563?style=flat-square" alt="面板为单文件 Bash 脚本">
  <a href="https://github.com/G1oow/Reality-ONE"><img src="https://img.shields.io/badge/engine-Reality--ONE-00ADD8?style=flat-square" alt="扫描引擎 Reality-ONE"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-22C55E?style=flat-square" alt="MIT 许可"></a>
</p>

RC 是一台新 VPS 从开荒到可用的统一入口。装好面板后输入 `rc` 进菜单：先把 SSH 收干净（公钥、端口、关闭密码登录，改错可以回滚），再体检与调优 TCP（TcpQuality / NodeQuality / tcpfit）、顺手把 sing-box 面板（singbox-lite，命令名 `sb`）装起来，最后在同一台机器上筛出适合做 REALITY 伪装的域名。所有阶段都在一个菜单里，不用再记一堆一次性脚本的 URL。

面板本身不含扫描逻辑：筛目标这一步交给上游扫描引擎 [Reality-ONE](https://github.com/G1oow/Reality-ONE)。引擎由面板自动安装（`/usr/local/bin/reality-one`），装好后菜单 `9` 直接把交互交给它自己的面板：输入 CIDR / IP / 域名扫描，按硬门槛判定能不能当 Reality 的 `serverNames`，再按推荐度排序导出。

## 面板长这样

装好后输入 `rc`，看到的就是这一屏：横幅下面三行环境摘要（系统、SSH 端口、密码登录、公钥条数、ufw、TCP 拥塞控制算法、引擎 / tcpfit / sb 状态），再按五个分区列出 16 个入口。

```text
  ____   ____
 |  _ \ / ___|
 | |_) | |
 |  _ <| |___
 |_| \_\____|  VPS 聚合面板

  rc v1.8.0   (实机执行)

  系统: Debian GNU/Linux 13  |  SSH 端口: 30000  |  密码登录: no
  公钥: 1 条  |  ufw: 已启用  |  拥塞控制: BBRv3
  引擎: 已安装  |  tcpfit: 已安装  |  sb: 已安装
  时区: Asia/Shanghai  |  fail2ban: 已安装（运行中）

【SSH 加固】
    1) 写入公钥+改端口      2) 只改端口
    3) 关闭密码登录         4) 回滚 SSH 配置

【体检与调优】
    5) TCP 质量检测         6) NQ 测试
    7) TCP 调优(tcpfit)
    8) sing-box 面板(sb)

【目标筛选】
    9) Reality 目标扫描     10) 重装扫描引擎

【维护】
   11) 默认设置            12) 更新 rc
   13) 查看执行日志

【系统与服务】
   14) 系统时区            15) fail2ban

【危险】
   16) 卸载 rc（含引擎/tcpfit）
   17) 模块单独卸载
   18) 查看当前 SSH 端口

  ─────────────────────────────────────────
    0) 退出

  请选择 [0-18]:
```

## 面板能力

| 分区 | 入口 | 做什么 |
|---|---|---|
| SSH 加固 | `1` 写入公钥 + 改端口 | 追加公钥、改 SSH 端口、放行防火墙；切换成功后只保留新端口，旧端口（含默认 22）停止监听；改前备份到 `/root/vps-init-backup`，改后 `sshd -t` 校验并复核监听，失败自动回滚 |
| SSH 加固 | `2` 只改端口 / `3` 关闭密码登录 / `4` 回滚 | 分步收紧；关闭密码登录会先确认新端口可登录；回滚可还原到任一份备份。旧 ufw 规则不会自动删除 |
| 体检与调优 | `5` TCP 质量检测 / `6` NQ 测试 / `7` TCP 调优 | 依次拉起 TcpQuality、NodeQuality、tcpfit，测完再按面板提示调整内核参数 |
| 体检与调优 | `8` sing-box 面板（sb） | 一键安装 [singbox-lite](https://github.com/G1oow/singbox-lite)：下载 `singbox.sh` 到 `/usr/local/bin/sb`、校验后直接进入它的菜单；已装过则跳过下载直接进菜单。sing-box / Xray 核心由 `sb` 菜单按需安装 |
| 目标筛选 | `9` Reality 目标扫描 | 确保引擎就绪后直接进入 [Reality-ONE](https://github.com/G1oow/Reality-ONE) 自带面板：输入 CIDR / IP / 域名扫描，六条硬门槛判定 + 软信号排序，结果可导出。面板不再自己拼引擎命令，也不再提供 ASN 自动发现与 IPv4/IPv6 切换（引擎 v1 只扫 IPv4） |
| 目标筛选 | `10` 重装扫描引擎 | 引擎缺失或损坏时按需重装：取上游 `install.sh`，校验 sha256 后装到 `/usr/local/bin/reality-one` |
| 维护 | `11` 默认设置 / `12` 更新 rc / `13` 查看执行日志 | 改 SSH 端口、公钥、备份保留份数、SSH 自动回滚；自更新面板，更新完直接载入新版本（不再回到旧面板）；查看 `/var/log/rc-manager.log` |
| 系统与服务 | `14` 系统时区 | 列出 14 个常用时区，也可手输任意 IANA 名，先校验 `/usr/share/zoneinfo` 下确实存在再切；systemd 走 `timedatectl`，Alpine / OpenRC 写 `/etc/localtime` + `/etc/timezone`，不碰硬件时钟；改前把原时区记进日志，改完询问是否重启 cron（默认不动，已跑的进程不会自动跟随） |
| 系统与服务 | `15` fail2ban | 安装并写 `/etc/fail2ban/jail.d/rc-sshd.local`：`port` 取面板当前全部 SSH 端口，`ignoreip` 自动带上你当前登录的来源 IP（防自锁），阈值默认 `maxretry 5 / findtime 10m / bantime 1h`；systemd 机器用 `backend = systemd`（Debian 13 minimal 没有 `/var/log/auth.log`），firewalld 在跑时才接管 `banaction`。可查看封禁列表、解封 IP、改阈值、卸载 |
| 危险 | `16` 卸载 rc | 删除 `rc`、`RC` 软链接、扫描引擎 `/usr/local/bin/reality-one`、tcpfit（含 iperf3）、`/etc/rc-manager` 与日志；保留 SSH 改动、备份目录、`/root/rc-backup` 里的结果快照备份、引擎配置目录 `~/.config/reality-one`（默认保留，卸载时会单独询问）、`/usr/local/bin/sb`（由 `sb` 菜单的卸载项自行清理）与 fail2ban（要卸走「模块单独卸载」）。tcpfit 卸载前会问是否回滚内核调优，默认**不回滚**（选择保留调优时 tcpfit 与 iperf3 都不动） |
| 危险 | `17` 模块单独卸载 | 只卸某一个模块：扫描引擎 / tcpfit / iperf3 / rc 配置与日志 / fail2ban |
| 危险 | `18` 端口开关 | 列出配置中的 SSH 端口与监听状态，可开启已关闭端口或关闭其中一个，唯一 SSH 端口禁止关闭 |

面板对系统是有副作用的：`DRY_RUN=1` 下所有改动只打印不执行，第一次使用建议先试跑一遍。

## 安装

Debian / Ubuntu，root 权限，一行装完直接进面板：

```bash
curl -fsSL https://raw.githubusercontent.com/G1oow/RC/main/rc.sh | bash
```

脚本会把自己装到 `/usr/local/bin/rc`，创建 `/usr/local/bin/RC` 软链接，然后直接打开菜单；非 root 用 `| sudo bash`，只想安装不启动用 `| bash -s -- install-self`。扫描引擎不需要手动装：执行 `9) Reality 目标扫描` 时面板会把上游 [Reality-ONE](https://github.com/G1oow/Reality-ONE) 装到 `/usr/local/bin/reality-one`。sing-box 面板同样不用手动装：执行 `8) sing-box 面板(sb)` 会把它装到 `/usr/local/bin/sb` 并直接进菜单。

## 子命令

菜单之外每个动作都有对应的非交互子命令，方便脚本化：

| 命令 | 作用 |
|---|---|
| `rc` | 进入交互菜单（默认行为） |
| `rc ssh` | 写入公钥 + 改 SSH 端口 + 放行防火墙 |
| `rc ssh-close` | 确认新端口可登录后关闭密码登录 |
| `rc ssh-ports` | 查看 SSH 端口并交互开启/关闭；唯一 SSH 端口禁止关闭 |
| `rc tcpq` | TCP 质量检测（TcpQuality） |
| `rc score` | NQ 测试（NodeQuality） |
| `rc tune` | TCP 调优（tcpfit） |
| `rc sb` | 一键安装 sing-box 面板（singbox-lite）并进入其菜单 |
| `rc reality` | 进入 Reality-ONE 伪装域名面板（首次运行自动安装引擎） |
| `rc status` | 查看系统、时区、SSH 端口、ufw、fail2ban、TCP 拥塞控制算法、引擎、tcpfit 与 sb 状态 |
| `rc rollback` | 回滚 SSH 配置（`--yes` 跳过确认；默认同时还原 `/etc/ssh` 与 socket drop-in） |
| `rc rollback-cancel` | 取消排定的 SSH 自动回滚 |
| `rc install-self` | 把面板安装/修复到 `/usr/local/bin/rc` |
| `rc update` | 更新面板自身（非交互更新，更新后重新输入 `rc` 进入新版本） |
| `rc uninstall` | 卸载面板 + 已装引擎 + tcpfit + iperf3 |
| `rc uninstall engine\|tcpfit\|iperf3\|fail2ban\|conf` | 只卸载指定模块 |
| `rc help` | 显示帮助 |

旧参数 `0` / `0b` / `1` / `2` / `3` / `4` 仍然可用，等同于对应子命令（`5` 等价 `rc sb`）。`rc ssh` 和 `rc ssh-ports` 修改端口前会备份 `/etc/ssh`（socket 模式另存 drop-in），校验失败、重载失败或端口复核不一致都会恢复本次快照。仓库根目录的 `vps-init.sh` 只是转发到 `rc.sh` 的兼容壳，不含逻辑。

## 面板与引擎

菜单 `9` 的职责只有两件事：确保引擎就绪，然后把终端交给引擎自己的面板。判定口径、目标输入、结果浏览与导出都在 Reality-ONE 里完成，面板不再拼 `auto` 之类的命令行参数。

Reality-ONE 的判定分两层：

- **六条硬门槛**（缺一即不可用）：可达、TLS 1.3、ALPN `h2`、证书链可信且主机名匹配、同站校验（用该域名作 SNI 回连该 IP，拿到的证书必须覆盖该域名）、X25519 密钥交换。
- **软信号**（只影响推荐度）：是否 CDN、是否热门站、握手延迟、页面状态码、是否跳转到别的域名。按分数给出 A / B / C / D 推荐度，未过硬门槛记为 `-`。

同站校验是关键：`dest` 填 `IP:443` 时，客户端握手用的 SNI 必须能从这台 IP 上拿到匹配证书，「证书里出现过这个域名」远远不够。

引擎独立运行时也能直接用（面板只是把终端交给它），常用子命令：

| 引擎命令 | 作用 |
|---|---|
| `reality-one` | 进入引擎自带面板：快速体检 / 网段扫描 / 候选池 / 设置 / 关于 |
| `reality-one scan <目标...>` | 非交互扫描，结果打到 stdout；目标可以是 IP / CIDR / 域名 |
| `reality-one check <域名...>` | 同上，语义上声明只做域名体检 |
| `reality-one version` / `reality-one help` | 版本与帮助 |

`scan` / `check` 常用参数：

| 参数 | 作用 |
|---|---|
| `-f <文件>` | 从文件读目标，每行一个 IP / CIDR / 域名，`#` 开头为注释 |
| `-port <n>` | 探测端口，默认 443 |
| `-concurrency <n>` | 并发数，默认 32，上限 256 |
| `-timeout <秒>` | 单次握手超时，默认 8 |
| `-limit <n>` | 单次任务的工作单元上限，默认 4096（最大 65536，超出直接报错不截断） |
| `-no-signals` | 不采集软信号（不发 HTTPS 请求、不做反向 DNS），通过者一律记 A |
| `-json` / `-csv` / `-domains` | 输出格式，同时给出时按 `-json` > `-csv` > `-domains` 取其一 |
| `-out <文件>` | 写入文件而不是 stdout |
| `-quiet` | 不打印进度（进度走 stderr） |

```bash
# 只导出通过硬门槛的域名，一行一个，可直接贴进 serverNames
reality-one scan -domains -out good.txt -f targets.txt

# 扫一个 /28，关掉软信号（不发 HTTPS 请求、不做反向 DNS）
reality-one scan -no-signals -concurrency 16 192.0.2.0/28
```

引擎的安装脚本取自上游仓库：从 Releases 取对应架构的静态二进制（`reality-one-linux-amd64` / `reality-one-linux-arm64`），按 `checksums.txt` 校验 sha256 后装到 `/usr/local/bin`（不可写时回落到 `~/.local/bin`）。仓库根目录的 `install.sh` 只是转发上游脚本的薄壳，参数原样透传。上游只发布 Linux（amd64 / arm64）产物。

## 架构

```text
          ┌─────────────────────────────────────────────────────┐
   你 ──▶ │ rc 面板（rc.sh → /usr/local/bin/rc）                 │
          │ ① SSH 加固  ② 体检与调优  ③ 目标筛选  ④ 维护         │
          └───────────────┬─────────────────────────────────────┘
                          │ rc reality：确保引擎就绪后把终端交给它
          ┌───────────────▼─────────────────────────────────────┐
          │ 扫描引擎 reality-one（/usr/local/bin）               │
          │ 目标展开 → 无 SNI 取默认证书 → 带 SNI 回连 → 六条门槛 │
          │ → 软信号排序 → A/B/C/D → 导出                        │
          └─────────────────────────────────────────────────────┘
```

面板是纯 Bash 单文件脚本，不依赖 Node 与前端构建；引擎是上游的 Go 静态单二进制，由面板按需下载，不进本仓库。

## 配置

面板设置持久化在 `/etc/rc-manager/rc.conf`（0600），同名环境变量优先级更高：

| 键 | 默认值 | 作用 |
|---|---|---|
| `SSH_PORT` | `30000` | 目标 SSH 端口 |
| `SSH_PUBKEY` / `SSH_PUBKEY_FILE` | 空 | 要写入的公钥内容或公钥文件路径 |
| `DRY_RUN` | `0` | `1` 时所有改动只打印不执行 |
| `BACKUP_ROOT` | `/root/vps-init-backup` | SSH 配置备份目录 |
| `RC_BACKUP_KEEP` | `10` | 备份目录里每类备份保留的份数 |
| `RC_SSH_AUTO_ROLLBACK_MIN` | `0` | 改完 SSH 后 N 分钟自动回滚（0 = 关闭，需要 `systemd-run` 或 `at`） |
| `F2B_MAXRETRY` / `F2B_FINDTIME` / `F2B_BANTIME` | `5` / `10m` / `1h` | fail2ban 的 sshd jail 阈值：失败次数 / 统计窗口 / 封禁时长 |

引擎的配置与面板解耦，落在 `~/.config/reality-one/`（root 下即 `/root/.config/reality-one/`）：

| 文件 | 作用 |
|---|---|
| `config.json` | 端口 / 并发 / 超时 / 工作单元上限 / 软信号开关；引擎设置页改动会写回这里，命令行 flag 优先级更高 |
| `last-run.json` | 上次结果快照，引擎启动时询问是否载入 |

优先级：命令行 flag > 配置文件 > 内置默认。面板不改这些文件，只在卸载时问要不要留底或删除。

## 升级提示

面板本身不监听端口：`rc` 只跑 CLI，不启服务、不开 Web 控制台。引擎面板同样没有 HTTP 服务与登录态，它的边界就是你的 SSH 会话，别把它挂成公网服务。

从 1.7.0 及更早版本升级上来的机器可能还留着旧引擎：`/root/rc-new` 目录与 `/usr/local/bin/rcm` 快捷指令。面板不再使用它们，执行 `16) 卸载 rc` 或 `17) 模块单独卸载 → 1) 扫描引擎` 时会询问并一并清理。

## 文档

| 主题 | 内容 | 链接 |
|---|---|---|
| 引擎说明 | 判定口径、安装、参数与边界 | [G1oow/Reality-ONE](https://github.com/G1oow/Reality-ONE) |
| 引擎安装脚本 | 上游一键部署脚本与参数 | [Reality-ONE install.sh](https://github.com/G1oow/Reality-ONE/blob/main/install.sh) |
| 面板源码 | 单文件面板脚本 | [rc.sh](./rc.sh) |
| 脚本自测 | SSH 端口与自更新用例 | [tests](./tests) |

## 许可

本项目使用 [MIT 许可证](./LICENSE)。

仅用于网络技术研究与学习，请遵守当地法律法规并合理使用网络资源。
