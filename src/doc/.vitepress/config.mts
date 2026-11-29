import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

export default withMermaid(
  defineConfig({
    title: 'RC Docs',
    description: 'VPS 聚合运维面板：SSH 加固、连通体检与调优、REALITY 目标筛选',
    lang: 'zh-CN',
    base: '/',
    themeConfig: {
      nav: [
        { text: '首页', link: '/' },
        { text: '部署运维', link: '/deploy/systemd-daemon' },
        { text: '演进历史', link: '/evolution/2026-10-24-cert-expire-and-lazy-recheck' },
        { text: '开发计划', link: '/dev/asn-24h-scanner' },
        { text: '维护手册', link: '/version_management' }
      ],
      sidebar: {
        '/deploy/': [
          {
            text: '部署与服务化运维',
            items: [
              { text: 'Systemd 守护进程与极速分发', link: '/deploy/systemd-daemon' }
            ]
          }
        ],
        '/evolution/': [
          {
            text: '架构演进历史',
            items: [
              { text: '证书到期时间与按需懒探测', link: '/evolution/2026-10-24-cert-expire-and-lazy-recheck' },
              { text: '故障复盘：智能推荐 CPU 卡死与 O(N²) 修复', link: '/evolution/2026-10-24-smart-api-cpu-freeze-incident' },
              { text: '面板的系统时区与 fail2ban 模块', link: '/evolution/2026-11-29-panel-timezone-and-fail2ban' }
            ]
          }
        ],
        '/dev/': [
          {
            text: '系统演进与开发计划',
            items: [
              { text: '24小时 ASN 全网扫描架构', link: '/dev/asn-24h-scanner' },
              { text: '数据库模型与生命周期', link: '/dev/database-and-lifecycle' }
            ]
          }
        ],
        '/': [
          {
            text: '部署与服务化运维',
            items: [
              { text: 'Systemd 守护进程与极速分发', link: '/deploy/systemd-daemon' },
              { text: '版本发布规范', link: '/version_management' },
              { text: '并发与卡死问题排查', link: '/卡死' }
            ]
          },
          {
            text: '演进历史',
            items: [
              { text: '证书到期时间与按需懒探测', link: '/evolution/2026-10-24-cert-expire-and-lazy-recheck' },
              { text: '故障复盘：智能推荐 CPU 卡死与 O(N²) 修复', link: '/evolution/2026-10-24-smart-api-cpu-freeze-incident' },
              { text: '面板的系统时区与 fail2ban 模块', link: '/evolution/2026-11-29-panel-timezone-and-fail2ban' }
            ]
          },
          {
            text: '开发与演进',
            items: [
              { text: '24小时 ASN 全网扫描架构', link: '/dev/asn-24h-scanner' },
              { text: '数据库模型与生命周期', link: '/dev/database-and-lifecycle' }
            ]
          }
        ]
      },
      socialLinks: [
        { icon: 'github', link: 'https://github.com/G1oow/RC' }
      ],
      search: {
        provider: 'local'
      },
      outline: {
        level: [2, 3],
        label: '页面导航'
      },
      footer: {
        message: 'Released under the MIT License.',
        copyright: 'Copyright © 2026 RC'
      }
    },
    vite: {
      optimizeDeps: {
        include: ['dayjs', 'mermaid', '@braintree/sanitize-url']
      }
    },
    mermaid: {
      theme: 'default'
    }
  })
)
