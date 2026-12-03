<p align="center">
  <img src="./assets/icon.png" width="200" alt="RC logo">
</p>

<h1 align="center">RC</h1>

<p align="center">A VPS operations panel that aggregates SSH hardening, connectivity checks and tuning, and REALITY camouflage target selection behind a single <code>rc</code>.</p>

<p align="center">
  <a href="./README.en.md">English</a> | <a href="./README.md">简体中文</a>
</p>

<p align="center">
  <a href="https://github.com/G1oow/RC/actions/workflows/build.yml"><img src="https://github.com/G1oow/RC/actions/workflows/build.yml/badge.svg" alt="Release workflow status"></a>
  <img src="https://img.shields.io/badge/panel-single--file%20bash-4B5563?style=flat-square" alt="The panel is a single Bash script">
  <a href="https://github.com/G1oow/Reality-ONE"><img src="https://img.shields.io/badge/engine-Reality--ONE-00ADD8?style=flat-square" alt="Scanning engine: Reality-ONE"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-22C55E?style=flat-square" alt="MIT License"></a>
</p>

RC is the single entry point for taking a fresh VPS from bare to usable. Run `rc`, get a menu: lock SSH down first (key, port, password login off, with rollback), then check and tune TCP (TcpQuality / NodeQuality / tcpfit) and stand up the sing-box panel (singbox-lite, command `sb`) while you are there, then pick REALITY camouflage domains from the same box. Every stage lives in one menu, so you stop collecting one-off script URLs.

The panel holds no scanning logic itself: target selection is delegated to the upstream scanning engine [Reality-ONE](https://github.com/G1oow/Reality-ONE). The panel installs it (`/usr/local/bin/reality-one`), and menu entry `9` then hands the terminal over to the engine's own panel: feed it a CIDR / IP / domain, it decides whether the domain can serve as a Reality `serverNames` entry and ranks the results.

## What the menu looks like

Running `rc` drops you on this screen: a banner, three status lines (OS, SSH port, password login, key count, ufw, TCP congestion control, engine / tcpfit / sb state), then the 16 entries grouped into five sections. The menu itself is Chinese-only; every entry also has a non-interactive subcommand.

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

## What the panel does

| Section | Entry | Behaviour |
|---|---|---|
| SSH | `1` write key + change port | Appends the public key, changes the SSH port, opens the firewall; after a successful switch only the new port remains and the old one (including the default 22) stops listening; backs up to `/root/vps-init-backup`, validates with `sshd -t` and rechecks listeners, rolls back automatically on failure |
| SSH | `2` port only / `3` disable password login / `4` rollback | Tighten step by step; disabling password login first confirms the new port works; rollback restores any backup. Old ufw rules are not removed automatically |
| Checks & tuning | `5` TCP quality / `6` NQ test / `7` TCP tuning | Runs TcpQuality, NodeQuality and tcpfit in turn, then applies the suggested kernel tuning |
| Checks & tuning | `8` sing-box panel (sb) | One-shot install of [singbox-lite](https://github.com/G1oow/singbox-lite): downloads `singbox.sh` to `/usr/local/bin/sb`, validates it and opens its own menu; when it is already installed the download is skipped and the menu opens directly. The sing-box / Xray cores are installed on demand from that menu |
| Target selection | `9` REALITY target scan | Makes sure the engine is present, then hands the terminal to the [Reality-ONE](https://github.com/G1oow/Reality-ONE) panel: feed it a CIDR / IP / domain, it applies six hard gates plus soft signals and exports the result. The panel no longer composes engine commands, and no longer offers ASN auto-discovery or an IPv4/IPv6 switch (engine v1 scans IPv4 only) |
| Target selection | `10` reinstall engine | Reinstalls the engine when it is missing or broken: fetches the upstream `install.sh`, verifies sha256 and installs `/usr/local/bin/reality-one` |
| Maintenance | `11` defaults / `12` update rc / `13` view log | Edit SSH port, key, backup retention and SSH auto-rollback; self-update the panel and reload straight into the new version (no bounce back to the old menu); read `/var/log/rc-manager.log` |
| System & services | `14` system timezone | Offers 14 common zones plus a free-text IANA name, validated against `/usr/share/zoneinfo` before switching; uses `timedatectl` on systemd and `/etc/localtime` + `/etc/timezone` on Alpine / OpenRC, and never touches the hardware clock. The previous zone goes to the log, and cron is restarted only if you say yes — already running processes do not follow the change |
| System & services | `15` fail2ban | Installs fail2ban and writes `/etc/fail2ban/jail.d/rc-sshd.local`: `port` follows every SSH port the panel tracks, `ignoreip` automatically includes the IP you are logged in from (no self-lockout), thresholds default to `maxretry 5 / findtime 10m / bantime 1h`. systemd hosts use `backend = systemd` (Debian 13 minimal has no `/var/log/auth.log`) and `banaction` is only overridden when firewalld is running. Read the ban list, unban an IP, tune thresholds, uninstall |
| Danger | `16` uninstall rc | Removes `rc`, the `RC` symlink, the scanning engine `/usr/local/bin/reality-one`, tcpfit (including iperf3), `/etc/rc-manager` and the log; SSH changes, backups, the result-snapshot backups under `/root/rc-backup`, the engine config directory `~/.config/reality-one` (kept by default — the uninstaller asks), `/usr/local/bin/sb` (the sb menu uninstalls itself) and fail2ban (use "uninstall a single module" for that) stay. Before uninstalling tcpfit the panel asks whether to roll back the kernel tuning — the default is **no rollback** (choosing to keep the tuning keeps both tcpfit and iperf3) |
| Danger | `17` uninstall a single module | Remove just one: scanning engine / tcpfit / iperf3 / rc config and log / fail2ban |
| Danger | `18` port switch | Lists the configured SSH ports with their listen state, can re-enable a closed port or close one of them, and refuses to close the only SSH port |

The panel changes system state: with `DRY_RUN=1` every action is printed instead of executed, which is the recommended way to try it first.

## Install

Debian / Ubuntu as root, one line and you land in the menu:

```bash
curl -fsSL https://raw.githubusercontent.com/G1oow/RC/main/rc.sh | bash
```

The script installs itself at `/usr/local/bin/rc`, creates the `/usr/local/bin/RC` symlink and opens the menu; use `| sudo bash` when you are not root, or `| bash -s -- install-self` to install without starting. The scanning engine needs no manual install: entry `9) REALITY target scan` installs the upstream [Reality-ONE](https://github.com/G1oow/Reality-ONE) to `/usr/local/bin/reality-one`. The sing-box panel needs no manual install either: entry `8) sing-box 面板(sb)` drops it at `/usr/local/bin/sb` and opens its menu.

## Subcommands

Every menu action has a non-interactive subcommand for scripting:

| Command | Effect |
|---|---|
| `rc` | Open the interactive menu (default) |
| `rc ssh` | Write public key, change SSH port, open firewall |
| `rc ssh-close` | Disable password login after confirming the new port |
| `rc ssh-ports` | List SSH ports and interactively open or close one; the only SSH port cannot be closed |
| `rc tcpq` | TCP quality check (TcpQuality) |
| `rc score` | NQ test (NodeQuality) |
| `rc tune` | TCP tuning (tcpfit) |
| `rc sb` | Install the sing-box panel (singbox-lite) and open its menu |
| `rc reality` | Enter the Reality-ONE camouflage-domain panel (installs the engine on first run) |
| `rc status` | Show OS, timezone, SSH ports, ufw, fail2ban, TCP congestion control, engine, tcpfit and sb status |
| `rc rollback` | Roll back the SSH configuration (`--yes` skips the prompt; restores `/etc/ssh` and the socket drop-in) |
| `rc rollback-cancel` | Cancel a scheduled SSH auto-rollback |
| `rc install-self` | Install or repair the panel at `/usr/local/bin/rc` |
| `rc update` | Update the panel itself (non-interactive; re-run `rc` afterwards to enter the new version) |
| `rc uninstall` | Uninstall the panel plus the installed engine, tcpfit and iperf3 |
| `rc uninstall engine\|tcpfit\|iperf3\|fail2ban\|conf` | Uninstall one module only |
| `rc help` | Show help |

Legacy arguments `0` / `0b` / `1` / `2` / `3` / `4` still work and map to the subcommands above (`5` is the same as `rc sb`). `rc ssh` and `rc ssh-ports` snapshot `/etc/ssh` (plus the socket drop-in in socket mode) before changing ports, and restore that snapshot when validation, reload or the post-change listener check fails. The `vps-init.sh` file at the repository root is only a compatibility shim that forwards to `rc.sh`.

## Panel and engine

Menu entry `9` does exactly two things: make sure the engine is present, then hand the terminal to the engine's own panel. Verdict logic, target input, result browsing and export all live in Reality-ONE — the panel no longer composes `auto`-style command lines.

Reality-ONE judges on two layers:

- **Six hard gates** (all required): reachable, TLS 1.3, ALPN `h2`, a trusted certificate chain that matches the host name, a same-site check (dial the IP with that domain as SNI and the returned certificate must cover it), and X25519 key exchange.
- **Soft signals** (ranking only): CDN, top-traffic site, handshake latency, HTTP status code, redirects to another domain. They produce a grade of A / B / C / D; anything failing a hard gate is recorded as `-`.

The same-site check is the point: with `dest` set to `IP:443` the client's SNI must get a matching certificate from that very IP, so "the domain appears in the certificate" is not enough.

Run on its own, the engine is usable directly (the panel just hands over the terminal); the usual subcommands:

| Engine command | Effect |
|---|---|
| `reality-one` | Open the engine's own panel: quick check / CIDR scan / candidate pool / settings / about |
| `reality-one scan <target...>` | Non-interactive scan printed to stdout; targets may be IPs, CIDRs or domains |
| `reality-one check <domain...>` | Same as `scan`, semantically declared as domain checks |
| `reality-one version` / `reality-one help` | Version and help |

Common `scan` / `check` flags:

| Flag | Effect |
|---|---|
| `-f <file>` | Read targets from a file, one IP / CIDR / domain per line, `#` starts a comment |
| `-port <n>` | Probe port, default 443 |
| `-concurrency <n>` | Concurrency, default 32, capped at 256 |
| `-timeout <s>` | Per-handshake timeout in seconds, default 8 |
| `-limit <n>` | Work-unit budget per run, default 4096 (max 65536; exceeding it is an error, never a silent truncation) |
| `-no-signals` | Skip soft signals (no HTTPS requests, no reverse DNS); every passing target is graded A |
| `-json` / `-csv` / `-domains` | Output format; when several are given, `-json` > `-csv` > `-domains` wins |
| `-out <file>` | Write to a file instead of stdout |
| `-quiet` | Suppress progress (progress goes to stderr) |

```bash
# Export only the domains that pass every hard gate, one per line, ready for serverNames
reality-one scan -domains -out good.txt -f targets.txt

# Scan a /28 with soft signals off (no HTTPS requests, no reverse DNS)
reality-one scan -no-signals -concurrency 16 192.0.2.0/28
```

The engine's install script comes from the upstream repository: it pulls the static binary for your architecture from Releases (`reality-one-linux-amd64` / `reality-one-linux-arm64`), verifies sha256 against `checksums.txt` and installs it into `/usr/local/bin` (falling back to `~/.local/bin` when that is not writable). The `install.sh` at this repository's root is a thin forwarder that passes your arguments straight through. Upstream publishes Linux (amd64 / arm64) artifacts only.

## Architecture

```text
          ┌─────────────────────────────────────────────────────┐
   you ─▶ │ rc panel (rc.sh → /usr/local/bin/rc)                 │
          │ ① SSH  ② checks & tuning  ③ targets  ④ maintenance  │
          └───────────────┬─────────────────────────────────────┘
                          │ rc reality: ensure the engine, hand over
          ┌───────────────▼─────────────────────────────────────┐
          │ scanning engine reality-one (/usr/local/bin)        │
          │ expand targets → default cert without SNI →         │
          │ same-site check → six hard gates → soft signals →   │
          │ A/B/C/D → export                                    │
          └─────────────────────────────────────────────────────┘
```

The panel is a single Bash script with no Node runtime and no frontend build step; the engine is the upstream Go static binary, downloaded on demand and never vendored into this repository.

## Configuration

Panel settings persist in `/etc/rc-manager/rc.conf` (0600); environment variables of the same name take precedence:

| Key | Default | Effect |
|---|---|---|
| `SSH_PORT` | `30000` | Target SSH port |
| `SSH_PUBKEY` / `SSH_PUBKEY_FILE` | empty | Public key content or path to a public key file |
| `DRY_RUN` | `0` | `1` prints every action instead of executing it |
| `BACKUP_ROOT` | `/root/vps-init-backup` | SSH configuration backup directory |
| `RC_BACKUP_KEEP` | `10` | How many backups of each kind are kept |
| `RC_SSH_AUTO_ROLLBACK_MIN` | `0` | Auto-roll back the SSH change after N minutes (`0` = off; needs `systemd-run` or `at`) |
| `F2B_MAXRETRY` / `F2B_FINDTIME` / `F2B_BANTIME` | `5` / `10m` / `1h` | fail2ban sshd jail thresholds: failures / observation window / ban time |

The engine's configuration is independent of the panel and lives in `~/.config/reality-one/` (`/root/.config/reality-one/` for root):

| File | Effect |
|---|---|
| `config.json` | Port / concurrency / timeout / work-unit budget / soft-signal toggle; the engine's settings page writes back here, and command-line flags take precedence |
| `last-run.json` | Snapshot of the previous result, offered at engine startup |

Precedence: command-line flags > config file > built-in defaults. The panel never edits these files; it only asks, when uninstalling, whether to keep a backup or delete them.

## Upgrade note

The panel itself listens on no port: `rc` only runs CLI commands and starts no service or web console. The engine panel has no HTTP service and no login either — its boundary is your SSH session, so do not expose it publicly.

Machines upgraded from 1.7.0 or earlier may still carry the old engine: the `/root/rc-new` directory and the `/usr/local/bin/rcm` shortcut. The panel no longer uses them, and `16) uninstall rc` or `17) uninstall a single module → 1) scanning engine` offers to remove them.

## Documentation

| Topic | What it covers | Link |
|---|---|---|
| Engine | Verdict rules, install, flags and limits | [G1oow/Reality-ONE](https://github.com/G1oow/Reality-ONE) |
| Engine installer | Upstream one-shot script and its flags | [Reality-ONE install.sh](https://github.com/G1oow/Reality-ONE/blob/main/install.sh) |
| Panel source | The single-file panel script | [rc.sh](./rc.sh) |
| Script tests | SSH port and self-update cases | [tests](./tests) |

## License

This project is licensed under the [MIT License](./LICENSE).

For network research and learning only. Follow local law and use network resources responsibly.
