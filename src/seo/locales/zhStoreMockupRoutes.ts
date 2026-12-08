/**
 * [INPUT]: depends on StoreMockupRouteSlug and RouteCopy types from ../types.ts
 * [OUTPUT]: exports ZH_STORE_MOCKUP_ROUTES containing Simplified Chinese SEO copy and semantic spec tables for macbook-mockup and android-store-screenshots
 * [POS]: modular desktop-mockup and Android/CN store-screenshot route-copy chunk for zh within src/seo/locales, spread into ZH_GROWTH_ROUTES by ./zhGrowthRoutes.ts to keep every file well under 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { RouteCopy, StoreMockupRouteSlug } from '../types.ts'

export const ZH_STORE_MOCKUP_ROUTES: Record<StoreMockupRouteSlug, RouteCopy> = {
  'macbook-mockup': {
    navLabel: 'MacBook 电脑样机',
    title: '免费 MacBook Pro / Air 与桌面显示器套壳生成器（本地矢量 SVG）| Moklu',
    metaDescription:
      '为 SaaS 后台、桌面软件与 macOS App Store 2880x1800 截图一键套上 MacBook Pro 16:10 刘海屏、MacBook Air、Studio Display、iMac 24"、Chromebook 与 Surface 矢量样机，支持深空黑/银色/金色金属机身，100% 本地渲染。',
    badge: 'MacBook Pro 与桌面矢量样机 · 16:10',
    h1: 'MacBook Pro / Air 与桌面显示器套壳生成器',
    subtitle:
      '将 macOS 应用、SaaS 看板与官网截图套入 MacBook Pro、Air 或 Studio Display 矢量外框，100% 本地渲染。',
    specTable: {
      heading: '桌面与笔记本矢量样机规格对照表',
      subheading:
        '100% 浏览器本地矢量 SVG 渲染的 16:10 与 16:9 笔记本及桌面显示器预设，适配商店上架与官网头图。',
      columns: ['设备模型 / 目标场景', '屏幕比例与尺寸规格', '矢量机身与预设特性'],
      rows: [
        [
          'MacBook Pro / Air 16:10',
          '16:10（2880x1800 / 2560x1600）',
          '支持 MacBook Pro 16:10 刘海屏与 MacBook Air 纯净 16:10 边框',
        ],
        [
          'macOS App Store 2880x1800',
          '2880x1800px（16:10 商店标准位）',
          '24-bit 不透明 PNG/JPEG 导出，自动平衡画布留白与投影',
        ],
        [
          'Studio Display / iMac 16:9',
          '16:9（1920x1080 / 2560x1440）',
          '内置 Studio Display 27" 支架与 iMac 24" 一体机桌面样机',
        ],
        [
          'Chromebook / Surface 16:9',
          '16:9 宽屏笔记本与二合一平板',
          '适配 Google Play Chromebook 与 Windows SaaS 跨平台演示',
        ],
        [
          'Dark / Silver / Gold 金属外观',
          '无限缩放不失真矢量 SVG',
          '一键切换深空黑、银色、金色金属质感与摄像头开孔开关',
        ],
      ],
    },
    steps: [
      {
        title: '粘贴或拖入电脑桌面或 SaaS 网页截图',
        description:
          '按 Cmd/Ctrl+V 粘贴或拖入 macOS 软件窗口、数据后台或 2880x1800 应用商店截图，自动贴合 MacBook Pro 16:10 屏幕。',
      },
      {
        title: '切换笔记本/显示器样机与金属配色',
        description:
          '在 MacBook Pro（16:10 刘海）、MacBook Air（纯净 16:10）、Studio Display、iMac 24"、Chromebook 与 Surface 间切换，并调节深空黑、银色或金色外观。',
      },
      {
        title: '导出高清无水印 PNG 或进 Studio 排头图',
        description:
          '本地秒出高清 2K 样机图，或一键转入 Moklu Studio 选用 macOS App Store 2880x1800 画布叠加卖点大字与手机副图。',
      },
    ],
    highlights: [
      {
        title: '纯矢量 SVG 机身与三色金属质感',
        description:
          'MacBook Pro 刘海、转轴凹槽与桌面支架均由纯矢量路径本地绘制，自由切换深空黑、银色、金色且放大绝不发虚。',
      },
      {
        title: '直出 macOS App Store 2880x1800 与官网头图',
        description:
          '严格贴合 16:10 苹果商店规格与 16:9 桌面展示比例，适用于 Mac 软件上架、Product Hunt 与产品发布会配图。',
      },
      {
        title: '未发布软件与后台界面 100% 本地保密',
        description:
          '所有矢量合成与光影计算完全在浏览器内存中完成，内部后台数据与未上线桌面客户端绝不上传服务器。',
      },
    ],
    faqs: [
      {
        question: 'MacBook 样机工具具体支持哪些笔记本和桌面显示器边框？',
        answer:
          '桌面与笔记本分类内置 MacBook Pro（16:10 刘海屏）、MacBook Air（纯净 16:10）、Studio Display、iMac 24"、Chromebook 16:9 与 Surface 16:9，同一工作台还可随时切换全部 23 款手机、平板、折叠屏、手表与浏览器样机。',
      },
      {
        question: '可以切换深空黑、银色、金色等不同 MacBook 机身颜色吗？',
        answer:
          '可以。所有金属机身矢量样机都支持在深空黑（Dark）、银色（Silver）与金色（Gold）间一键切换，并可按需开关刘海与摄像头挖孔，无需重新上传截图。',
      },
      {
        question: '如何导出符合 macOS App Store 要求的 2880x1800 审核截图？',
        answer:
          '在快捷工作台套好 MacBook 样机后点击“在 Studio 画布精修”，选用 macOS App Store 2880x1800 预设画布即可导出 24-bit 不透明 PNG 或 JPEG 审核图。',
      },
      {
        question: '可以把 MacBook Pro 和 iPhone / iPad 组合在同一张 SaaS 官网头图里吗？',
        answer:
          '可以。进入 Moklu Studio 多图层画布即可同屏摆放 MacBook Pro、Studio Display、iPhone 16 Pro 与 iPad，并独立配置投影与多语言标题。',
      },
    ],
  },
  'android-store-screenshots': {
    navLabel: '安卓应用商店截图',
    title: '安卓与鸿蒙应用商店截图生成器（Google Play / 华为鸿蒙 / 小米 / OPPO / vivo）| Moklu',
    metaDescription:
      '一站式生成符合 Google Play、华为应用市场（HarmonyOS NEXT 折叠屏）、小米、OPPO、vivo 审核规范的安卓上架截图：内置无品牌冲突通用全面屏样机、24-bit 不透明 PNG/JPEG 与 OPPO <1MB / 华为 vivo <2MB 自动压体积，100% 本地生成。',
    badge: 'Google Play 与国内安卓商店 · 9:16',
    h1: 'Google Play、鸿蒙与小米/OPPO/vivo 应用商店截图生成器',
    subtitle:
      '一键生成符合 Google Play、华为鸿蒙 NEXT、小米、OPPO、vivo 审核规范的商店上架截图，纯本地零上传。',
    specTable: {
      heading: 'Google Play、鸿蒙 NEXT 与国内安卓商店截图审核规范对照',
      subheading:
        '汇总海外 Google Play 与国内华米 OV 商店核心分辨率、比例、体积上限及外观过审红线。',
      columns: ['应用商店与展示位', '官方尺寸与格式要求', '过审红线与 Moklu 合规支持'],
      rows: [
        [
          'Google Play 手机端',
          '1080x1920（比例 1:1 至 2:1），24-bit 不透明 PNG/JPEG',
          '禁止透明通道；内置 Pixel 9 与中性安卓旗舰全面屏样机',
        ],
        [
          'Google Play 游戏与平板',
          '1920x1080（16:9 横屏）、1200x1920（7"）、2560x1600（10"）、1024x500 置顶大图',
          'Studio 内置横屏游戏、7"/10" 平板与 1024x500 Feature Graphic 预设',
        ],
        [
          'Google Play Wear OS 手表',
          '480x480（1:1 正方形），24-bit PNG/JPEG',
          '必须使用无边框纯界面 - 官方严禁套手表硬件外壳与装饰文字',
        ],
        [
          'HarmonyOS NEXT / 华为应用市场',
          '1080x1920 手机、2000x2200 折叠屏内屏，单张 <2MB',
          '内置折叠屏内屏画布规格与 ≤2MB 二分压缩导出档位',
        ],
        [
          '小米 / OPPO / vivo 国内商店',
          '1080x1920 不透明 JPEG（OPPO <1MB / vivo <2MB）',
          '默认无竞品/无 iOS 元素的中性全面屏国产旗舰框 + 自动控体积',
        ],
      ],
    },
    steps: [
      {
        title: '导入安卓或鸿蒙 App 核心界面截图',
        description:
          '拖入手机、折叠屏、平板或手表截图，默认锁定 9:16 竖屏画布与无竞品冲突的中性安卓全面屏旗舰外框。',
      },
      {
        title: '按目标应用商店切换设备框与合规模式',
        description:
          '国内华米 OV 商店使用中性国产旗舰框，Google Play 可选 Pixel 9，Wear OS 480x480 审核位直接切换纯净无边框模式。',
      },
      {
        title: '导出 24-bit 不透明图或 ≤1MB/2MB 达标图',
        description:
          '本地秒出 1080x1920 上架图，或一键进 Studio 排版多页卖点大字、2000x2200 折叠屏、1024x500 置顶图并自动压缩至 1MB/2MB 以内。',
      },
    ],
    highlights: [
      {
        title: '避开国内安卓商店竞品外观驳回雷区',
        description:
          '华为、小米、OPPO、vivo 审核严禁截图中出现 iPhone 灵动岛或竞品手机外观。本页默认中性无标全面屏样机，一套图直接过审四家商店。',
      },
      {
        title: '自动剥离透明通道 + OPPO <1MB / 华为 vivo <2MB 控体积',
        description:
          'Studio 导出自动输出 Google Play 要求的 24-bit 不透明画质，并通过确定性二分查找把 JPEG 精准控制在 1MB 或 2MB 红线以内。',
      },
      {
        title: '覆盖手机、折叠屏、横屏游戏、平板与 Feature Graphic',
        description:
          '全面内置 1080x1920 竖屏、1920x1080 横屏、2000x2200 鸿蒙折叠屏内屏、7"/10" 安卓平板、480x480 无框手表与 1024x500 置顶大图。',
      },
    ],
    faqs: [
      {
        question: '为什么小米、OPPO、vivo 和华为应用市场常因为“竞品外观”驳回商店截图？',
        answer:
          '国内安卓商店严格禁止上架宣传图中出现苹果 iPhone 刘海、灵动岛或其他竞争品牌的机身元素。Moklu 为本页默认选中中性极窄无标全面屏国产旗舰框，可同时兼容华米 OV 与 Google Play 审核。',
      },
      {
        question: 'Google Play 的 Wear OS 手表应用截图可以套手表外框吗？',
        answer:
          '不可以。Google Play 明确禁止在 Wear OS 截图中包含手表硬件边框、圆角透明背景或宣传文案。请使用 Moklu 的无边框（Frameless）模式并输出 480x480（1:1）纯应用界面图。',
      },
      {
        question: '如何把高清商店宣传图精准压到 OPPO <1MB 或华为/vivo <2MB 以内？',
        answer:
          '在 Moklu Studio 导出弹窗中直接勾选 OPPO（<1MB）或华为/vivo（<2MB）合规档位，工具会在本地执行二分查找压缩 JPEG，在保持界面文字锐利的同时严格不超体积上限。',
      },
      {
        question: '支持导出鸿蒙折叠屏 2000x2200 内屏图和 Google Play 1024x500 置顶大图吗？',
        answer:
          '支持。Moklu Studio 内置 18 种应用商店画布规格，涵盖 Google Play 手机/横屏游戏/7" 与 10" 平板/1024x500 Feature Graphic 以及 HarmonyOS NEXT 2000x2200 折叠屏内屏规格。',
      },
    ],
  },
}
