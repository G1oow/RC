#!/usr/bin/env bash
# 扫描引擎安装脚本 · 转发上游 Reality-ONE 的 install.sh（仅 Linux）
# 用法: bash install.sh [上游参数]      默认装到 /usr/local/bin/reality-one
#
# 上游只发布 linux/amd64 与 linux/arm64 的静态二进制，按 checksums.txt 校验 sha256 后装进 PATH；
# 装完可用 reality-one version 自检，直接敲 reality-one 就是它的面板。
set -euo pipefail

REPO='G1oow/Reality-ONE'
REF="${REF:-main}"
SRC="https://raw.githubusercontent.com/${REPO}/${REF}/install.sh"

command -v curl >/dev/null 2>&1 || { echo '缺少 curl，请先安装: apt install -y curl' >&2; exit 1; }

tmp="$(mktemp)" || { echo '无法创建临时文件' >&2; exit 1; }
trap 'rm -f "$tmp"' EXIT HUP INT TERM

echo "[*] 取上游安装脚本：${SRC}"
curl -fsSL --retry 3 --connect-timeout 15 --max-time 300 -o "$tmp" "$SRC" ||
  { echo "  ❌ 下载失败：${SRC}" >&2; exit 1; }
# 先落盘校验再执行：curl 失败时 bash 读到空脚本仍会返回 0
[[ -s $tmp ]] || { echo '  ❌ 上游脚本为空，已放弃安装' >&2; exit 1; }
bash -n "$tmp" || { echo '  ❌ 上游脚本语法检查失败，已放弃安装' >&2; exit 1; }

# 参数原样透传：-v/--version、-p/--prefix、--repo、--no-verify、-h/--help
exec bash "$tmp" "$@"
