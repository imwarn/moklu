/**
 * [INPUT]: depends on LocaleBundle type from ../types.ts; depends on ZH_TOOL_ROUTES from ./zhTools.ts, ZH_GROWTH_ROUTES from ./zhGrowthRoutes.ts, and INFO_PAGE_ROUTES from ./infoRoutes.ts
 * [OUTPUT]: exports ZH_LOCALE complete Simplified Chinese UI labels and 42 intent/info route copy entries
 * [POS]: Simplified Chinese (`/zh/...`) language pack within src/seo/locales, loaded by src/seo/i18n.ts
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { LocaleBundle } from '../types.ts'
import { ZH_TOOL_ROUTES } from './zhTools.ts'
import { ZH_GROWTH_ROUTES } from './zhGrowthRoutes.ts'
import { INFO_PAGE_ROUTES } from './infoRoutes.ts'

export const ZH_LOCALE: LocaleBundle = {
  code: 'zh',
  nativeName: '简体中文',
  shortLabel: '中文',
  ogLocale: 'zh_CN',
  ui: {
    brandName: 'Moklu',
    brandTagline: '纯本地截图套壳与图片工作台',
    skipToContent: '跳至主要内容',
    openStudio: '打开 Studio',
    openStudioShort: 'Studio',
    openInStudioCta: '一键转入 Studio 多图层精修',
    proBadge: 'PRO',
    proUpgrade: 'Moklu Pro',
    proActive: 'Pro 已启用',
    themeLight: '浅色',
    themeDark: '深色',
    toggleThemeAria: '切换浅色与深色主题',
    languageLabel: '切换语言',
    menuToggleAria: '展开或收起导航菜单',
    primaryNavAria: '主要工具导航',
    mobileNavAria: '移动端工具导航',
    navMore: '更多',
    navMoreAria: '更多工具与完整目录',
    navAllTools: '全部工具目录',
    navExtendedTools: '扩展创意工具',
    navCoreOverflowLabel: '常用工具',
    backToAllTools: '全部工具',
    extendedToolBadge: '扩展工具',
    extendedNavSummaries: {
      tools: {
        navLabel: '全部工具',
        badge: '完整工具目录 · 100% 本地',
        shortDescription: '按分类浏览并检索 Moklu 全部核心图片工具与扩展创意应用，全程浏览器本地运行。',
      },
      'perler-bead-pattern-generator': {
        navLabel: '拼豆图纸',
        badge: '拼豆色号 · 100% 本地',
        shortDescription: '支持 MARD 221、Perler、Hama、Artkal 色号匹配、本地去背抠图与多页分板打印 PDF 图纸。',
      },
      'magic-eraser': {
        navLabel: '无痕消除',
        badge: '无痕消除笔 · 100% 本地',
        shortDescription: '涂抹或框选擦除截图文字、隐私账号、角标水印与多余杂物，默认 0MB 秒开并支持按需开启本地 LaMa AI。',
      },
      'film-photo-editor': {
        navLabel: '胶片与景深相框',
        badge: '物理胶片与景深 · 100% 本地',
        shortDescription: '纯本地线性光胶片色彩、高光红晕、0MB/AI 光学景深虚化与相机 EXIF 参数画廊边框。',
      },
    },
    navCategories: {
      mockup: '截图套壳',
      merge: '拼图合并',
      split: '切图宫格',
      compress: '压缩转换',
      resize: '缩放裁剪',
      annotate: '图片标注',
      'id-photo': '证件照',
      'id-card': '证件水印',
    },
    dropzoneTitle: '拖拽图片到此处，或直接 Ctrl/Cmd+V 粘贴',
    dropzoneSubtitle: '100% 浏览器本地处理，不上传任何服务器',
    privacyBadge: '100% 浏览器本地计算 · 零上传',
    privacyBannerTitle: '隐私源自架构：你的图片从未离开过本机设备',
    privacyBannerDescription:
      '所有套壳渲染、拼图、切图、格式压缩与身份证 A4 防盗水印均基于浏览器 HTML5 Canvas 本地完成。即使断开网络，全部功能依然可用。',
    privacyProofPoints: [
      '零服务器上传，无云端排队等待',
      '即时导出高清 PNG / WebP / JPEG 与 ZIP',
      '一键无损转入 Moklu Studio 多图层画布',
    ],
    howToHeading: '三步完成本地处理',
    howToSubheading: '无需注册账号，无需等待上传，打开页面即刻出图。',
    highlightsHeading: '专为真实高频场景设计',
    highlightsSubheading: '每个工具页面都预设了贴合该搜索场景的比例、参数与导出规范。',
    relatedToolsHeading: '继续使用相关工具',
    relatedToolsSubheading: '串联上下游图片处理步骤，或直接进入 Studio 进行精细排版。',
    quickLinksLabel: '高频场景直达',
    directoryHeading: 'Moklu 全部本地图片工具',
    directorySubheading: '以下全部工具均 100% 浏览器端运行，基础高清导出无强制水印。',
    faqHeading: '常见问题解答',
    faqSubheading: '关于本地隐私保护、输出画质、支持格式与 Studio 精修的说明。',
    studioBannerTitle: '需要自定义大字标题、标注箭头或多页应用商店套图？',
    studioBannerDescription:
      '将当前作品一键送入 Moklu Studio：完整的 Konva 多图层画布编辑器，支持多层阴影、网格渐变、文字标注与多语言套图管理。',
    studioBannerAction: '打开 Studio',
    studioBannerProAction: 'Moklu Pro',
    footerDescription: '开源、本地优先的截图美化与浏览器图片工具集。无追踪、无文件上传。',
    footerGroups: {
      mockups: '套壳与发布视觉',
      mergeSplit: '拼图与切图',
      optimizeResize: '压缩与尺寸调整',
      documentsStudio: '证件与 Studio',
    },
    footerLanguages: '多语言版本',
    footerOpenSource: 'GitHub 开源仓库',
    footerLocalFirstNote: '全部像素处理均在本地 HTML5 Canvas 完成',
    footerCopyright: 'Moklu · 开源视觉工具工作台',
  },
  routes: {
    '': {
      navLabel: '工具首页',
      title: 'Moklu | 免费纯本地在线图片拼接、截图套壳与证件水印工具箱',
      metaDescription:
        '免费在线图片拼接（横向/竖向长图/2-6 列宫格/单页 PDF）、浏览器与 iPhone 16 Pro 截图套壳、小红书轮播切图、批量压缩转 WebP、身份证 A4 防盗水印，100% 浏览器本地处理不上传服务器。',
      badge: '100% 浏览器本地 · 不上传服务器',
      h1: '截图美化与纯本地图片处理工作台',
      subtitle:
        '拖入或粘贴图片，本地完成截图套壳、图片拼接、轮播切图、压缩转换或身份证水印，一键转入 Studio。',
      steps: [
        {
          title: '选择工具或直接粘贴截图',
          description: '按 Ctrl/Cmd+V 粘贴剪贴板截图，或直接拖入本地 PNG、JPEG、WebP 图片文件。',
        },
        {
          title: '实时调节预设样式与参数',
          description: '在浏览器本地即时切换设备外框、拼图方向、切图比例、压缩质量或证件防盗水印。',
        },
        {
          title: '直接导出或一键进 Studio 精修',
          description: '立刻下载无水印高清成品，或点击“在 Studio 画布精修”继续叠加标题、标注与多页布局。',
        },
      ],
      highlights: [
        {
          title: '产品发布级截图套壳',
          description: '几秒钟把原始后台或 App 截图变成质感出众的 Chrome、Safari、iPhone 与 Pixel 展示图。',
        },
        {
          title: '覆盖日常高频图片刚需',
          description: '集成横向对比拼图、竖向长截图、九宫格切图、PNG 转 WebP、无裁剪加白边与身份证 A4 水印。',
        },
        {
          title: '轻工具无缝衔接专业画布',
          description: '先在首屏快速出图，需要加文案、阴影或多语言套图时一键带入 Moklu Studio 继续编辑。',
        },
      ],
      faqs: [
        {
          question: 'Moklu 会把我的截图或照片上传到服务器吗？',
          answer: '绝对不会。所有工具均基于浏览器本地 HTML5 Canvas 与 Blob API 执行，图片数据全程留在你的设备内存中。',
        },
        {
          question: '基础导出免费吗？会强行加网站水印吗？',
          answer: '全部核心套壳、拼图、切图、压缩、尺寸调整与证件水印功能均可免费使用，导出图片不带任何强制品牌水印。',
        },
        {
          question: '快捷工作台和 Moklu Studio 有什么区别？',
          answer: '快捷工作台打开即用，聚焦单一高频任务秒出图；Moklu Studio 则是完整的多图层画布编辑器，适合制作多页应用商店图与复杂宣传图。',
        },
        {
          question: '支持哪些图片格式与浏览器？',
          answer: '支持读取与导出 PNG、JPEG、WebP，兼容桌面及移动端最新版 Chrome、Edge、Safari 与 Firefox。',
        },
      ],
    },
    studio: {
      navLabel: 'Moklu Studio',
      title: 'Moklu Studio | 多图层截图美化与套壳画布编辑器',
      metaDescription:
        '纯本地多图层 Konva 画布编辑器：自由编排浏览器与手机样机、大字标题、柔光渐变、阴影标注与多语言应用商店套图。',
      badge: '完整多图层画布编辑器',
      h1: '多图层截图套壳与产品视觉 Studio',
      subtitle:
        '在浏览器本地组合设备样机、标题、标签与多语言套图，自动本地保存并导出高清成品。',
      steps: [
        {
          title: '选择画布模板或从快捷工具转入',
          description: '可直接选用应用商店、社媒海报或宽屏模板，也能把快捷工作台的作品一键带入编辑。',
        },
        {
          title: '编排多图层样机、文字与阴影',
          description: '自由拖拽 Chrome、Safari、iPhone、Pixel 样机，叠加中英日韩标题、形状与柔和投影。',
        },
        {
          title: '高清导出单页或多语言套图',
          description: '在本地渲染并导出单张 PNG/WebP 或完整的多页打包 ZIP。',
        },
      ],
      highlights: [
        {
          title: '非破坏性图层管理',
          description: '独立调整背景、设备外框、图片与文字的层级、锁定状态、透明度与历史撤销。',
        },
        {
          title: '多语言套图同步排版',
          description: '内置本地化视图，一套视觉布局同时维护中、英、日、韩等不同语言的应用商店文案。',
        },
        {
          title: '本地优先工程持久化',
          description: '项目数据保存在浏览器本地存储中，支持工程文件备份导出，未发布产品稿绝对保密。',
        },
      ],
      faqs: [
        {
          question: '可以把快捷工作台刚做好的图直接送到 Studio 继续加字吗？',
          answer: '可以。每个快捷工具都提供“在 Studio 画布精修”按钮，点击后会自动把图片和样机载入到可编辑图层中。',
        },
        {
          question: 'Studio 里的工程文件存在哪里？',
          answer: '所有工程和素材均保存在你本地浏览器的 IndexedDB 与 localStorage 中，不依赖云端账号。',
        },
        {
          question: '支持自定义画布像素尺寸吗？',
          answer: '支持。除了常见 16:9、4:5、9:16 和应用商店预设外，可输入任意自定义宽高像素。',
        },
        {
          question: '误操作了可以撤销或导出工程备份吗？',
          answer: '支持多步撤销/重做，并可随时导出便携式工程备份文件以便跨设备恢复。',
        },
      ],
    },
    'browser-mockup': {
      navLabel: '浏览器样机',
      title: '免费浏览器截图套壳生成器（Chrome / Safari 窗口）| Moklu',
      metaDescription:
        '一键给网页或后台截图套上精致 Chrome、Safari 或极简 macOS 窗口外框，自定义渐变背景与阴影。100% 浏览器本地处理，零上传。',
      badge: 'Chrome / Safari 窗口套壳',
      h1: '浏览器截图套壳生成器',
      subtitle:
        '为网站或后台截图套上 Chrome、Safari 或极简窗口边框与柔和阴影，100% 浏览器本地渲染。',
      steps: [
        {
          title: '粘贴或拖入网页截图',
          description: '直接按 Cmd/Ctrl+V 粘贴刚截好的产品页面，或拖入本地 PNG/WebP 截图文件。',
        },
        {
          title: '选择 Chrome、Safari 或极简窗口风格',
          description: '按发布渠道切换 16:9 宽屏或 16:10 比例，挑选柔和渐变背景与画面填充方式。',
        },
        {
          title: '下载高清图或转入 Studio 加标注',
          description: '秒出高清无水印 PNG，也可一键转入 Studio 添加功能标题与高亮箭头。',
        },
      ],
      highlights: [
        {
          title: '适配更新日志与社区发布',
          description: '规整的 16:9 宽屏留白隐藏杂乱桌面边缘，让产品文档、公众号配图与社区发帖瞬间提质。',
        },
        {
          title: '矢量级清晰窗口栏',
          description: '红黄绿窗口按钮、地址栏圆角与阴影在高分屏导出时依旧锐利无锯齿。',
        },
        {
          title: '内部系统截图完全保密',
          description: '纯本地 Canvas 合成，未上线功能界面与内部数据看板绝不经过任何第三方服务器。',
        },
      ],
      faqs: [
        {
          question: '内置了哪几种浏览器窗口样式？',
          answer: '快捷工作台支持一键切换 Chrome 浏览器、Safari 浏览器以及极简无地址栏窗口三种样式。',
        },
        {
          question: '写技术文章或发公众号推荐用什么画布比例？',
          answer: '默认 16:9（1600×900）和 16:10（1600×1000）非常适合技术博客、文档站、X/Twitter 和 Product Hunt 展示。',
        },
        {
          question: '可以自定义地址栏文字或加上文字说明吗？',
          answer: '点击“在 Studio 画布精修”即可修改窗口栏细节，并在独立图层上自由叠加标题、箭头和徽章。',
        },
        {
          question: '网页截图会被保存或用于训练吗？',
          answer: '绝不会。渲染过程完全在你的本地浏览器内存中进行，关闭页面即清除。',
        },
      ],
    },
    'iphone-mockup': {
      navLabel: 'iPhone 样机',
      title: '免费 iPhone 16 Pro 手机套壳截图生成器 | Moklu',
      metaDescription:
        '把手机 App 截图一键套入高质感 iPhone 16 Pro 机身外框，搭配柔和渐变背景与投影，100% 浏览器本地运行，支持一键进 Studio 精修。',
      badge: 'iPhone 16 Pro 质感机身',
      h1: 'iPhone 16 Pro 手机截图套壳生成器',
      subtitle:
        '为 iOS 截图套上精准 iPhone 16 Pro 机身与平衡留白，纯本地渲染零上传。',
      steps: [
        {
          title: '导入或粘贴手机应用截图',
          description: '拖入真机截图或模拟器截图，也可先点击“体验示例截图”零门槛预览效果。',
        },
        {
          title: '切换竖版比例、背景主题与适配模式',
          description: '在 4:5、9:16、1:1 等画布比例间自由切换，灵活调节铺满或完整显示。',
        },
        {
          title: '导出高清 PNG 或进 Studio 排标题',
          description: '本地即刻导出成品图，或转入 Studio 为手机样机配上醒目卖点大字。',
        },
      ],
      highlights: [
        {
          title: '精准贴合新款机身比例',
          description: '屏幕圆角与顶部灵动岛比例贴合真实 iPhone 16 Pro 观感，告别廉价拉伸变形。',
        },
        {
          title: '一键适配多平台封面尺寸',
          description: '轻松输出小红书竖版、Instagram 4:5、短视频 9:16 或官网横版产品展示图。',
        },
        {
          title: '内测版本截图安全无忧',
          description: 'TestFlight 阶段或保密项目截图纯本地渲染，不经过任何外部服务器。',
        },
      ],
      faqs: [
        {
          question: '什么尺寸的截图最适合 iPhone 16 Pro 样机？',
          answer: '标准 iPhone 竖屏截图（如 1206×2622 或 1290×2796）效果最佳，其他比例的手机截图也可通过 Cover 模式自动居中对齐。',
        },
        {
          question: '可以在一张图里放两台 iPhone 或倾斜摆放吗？',
          answer: '可以。点击“在 Studio 画布精修”即可复制多台设备图层、调整旋转角度并自由组合构图。',
        },
        {
          question: '导出的 iPhone 套壳图有水印吗？',
          answer: '没有。基础高清 PNG 导出完全干净，无任何平台角标。',
        },
        {
          question: '可以用于商业官网、PPT 和应用上架吗？',
          answer: '可以。你基于自有截图生成的样机图可自由用于商业宣传、融资路演和商店上架。',
        },
      ],
    },
    'device-mockup': {
      navLabel: '多设备样机',
      title: '多设备样机生成器（23 款设备与浏览器边框 · 6 大分类）| Moklu',
      metaDescription:
        '一站式切换 6 大类共 23 款设备与浏览器样机：手机、平板与折叠屏、桌面与 MacBook、Watch Ultra、浏览器窗口与无边框展示图，100% 本地渲染。',
      badge: '23 款设备与浏览器样机 · 6 大分类',
      h1: '跨平台多设备样机生成器',
      subtitle:
        '内置 6 大类共 23 款手机、平板折叠屏、桌面 MacBook、手表与浏览器样机框，100% 本地渲染。',
      steps: [
        {
          title: '上传手机、平板、桌面电脑、手表或网页截图',
          description: '拖入任意端截图，在 6 大类共 23 款设备与浏览器样机间切换时已上传画面自动保留无需重传。',
        },
        {
          title: '统一画布尺寸、光影氛围与局部打码',
          description: '使用同一套极光、午夜深蓝或暖纸色调确保跨端风格一致，必要时可直接在本地打码敏感内容。',
        },
        {
          title: '导出单图或在 Studio 组合多端',
          description: '立即导出高清 PNG，或进入 Studio 把桌面端、平板、手表与移动端样机拼在同一张头图中。',
        },
      ],
      highlights: [
        {
          title: '覆盖 6 大类共 23 款设备与浏览器样机',
          description: '涵盖手机、平板与折叠屏、桌面与 MacBook、Watch Ultra、Chrome/Safari/极简浏览器及无边框全系列，支持深空黑/银色/金色金属外观。',
        },
        {
          title: '全平台视觉语言统一',
          description: '共享一致的阴影深度、留白比例与渐变配色，让手机、平板、桌面电脑、手表与网页宣传图毫无拼凑感。',
        },
        {
          title: '本地 60fps 实时预览',
          description: '告别云端样机网站漫长的排队渲染，参数调整即刻可见。',
        },
      ],
      faqs: [
        {
          question: '支持哪些设备与窗口模型？',
          answer: 'Moklu 内置 6 大类共 23 款设备与浏览器样机：手机（iPhone 16 Pro、Pixel 9、国产旗舰全面屏）、平板与折叠屏（iPad、安卓平板、折叠屏）、桌面与 MacBook（MacBook Pro/Air、Studio Display、iMac、Chromebook、Surface）、Watch Ultra 与 Wear OS、浏览器（Chrome、Safari、极简）以及无边框样式。',
        },
        {
          question: '怎么把手机版和网页版截图放在同一张宣传图里？',
          answer: '点击“在 Studio 画布精修”，即可在多图层画布中同时添加多个不同设备样机并排展示。',
        },
        {
          question: '切换样机模型需要重新上传截图吗？',
          answer: '不需要。当前截图会自动绑定到新的设备屏幕上，方便快速对比视觉效果。',
        },
        {
          question: '图片会上传到云端生成样机吗？',
          answer: '不会，所有合成计算均在本地浏览器中独立完成。',
        },
      ],
    },
    'app-store-screenshots': {
      navLabel: '应用商店截图',
      title: 'App Store 与 Google Play 应用商店截图生成器（9:16）| Moklu',
      metaDescription:
        '快速制作高转化率 9:16 应用商店宣传截图，内置 iPhone 16 Pro 样机与渐变背景，一键转入 Studio 排版多页卖点文案与多语言本地化。',
      badge: '9:16 商店上架竖版预设',
      h1: 'App Store & 应用商店宣传截图生成器',
      subtitle:
        '默认锁定 9:16 竖版与 iPhone 16 Pro 样机，一键转入 Studio 制作多页标题与多语言套图。',
      steps: [
        {
          title: '放入核心功能页面截图',
          description: '拖入你的 App 界面截图，页面已默认配置好适合应用商店展示的 9:16 竖屏比例。',
        },
        {
          title: '挑选高对比度背景主题',
          description: '选用柔和极光、深邃午夜或温润纸感背景，让你的 App 在搜索结果中脱颖而出。',
        },
        {
          title: '直接导出或转入 Studio 做全套多页图',
          description: '单张可直接下载，需要大字卖点标题和多语言批量套图时一键进入 Studio。',
        },
      ],
      highlights: [
        {
          title: '开箱即用的 9:16 竖版规范',
          description: '无需反复查尺寸参数，默认 1080×1920 竖屏构图直接贴合主流应用商店比例。',
        },
        {
          title: '直通 Studio 多语言商店工作流',
          description: '转入 Studio 后可一套版式维护中、英、日、韩多地区上架文案，大幅提效。',
        },
        {
          title: '上架前新版本零泄露风险',
          description: '所有设计均在本地设备完成，未公开的新版本界面不会外泄到第三方平台。',
        },
      ],
      faqs: [
        {
          question: '怎么在手机样机上方加上醒目的中文/英文功能标题？',
          answer: '点击“在 Studio 画布精修”即可将当前构图导入多图层画布，自由添加主副标题、角标和连续多页幻灯片。',
        },
        {
          question: '同时做苹果 App Store 和 Google Play 上架图方便吗？',
          answer: '非常方便，保留同一背景配色，只需在 iPhone 16 Pro 与 Pixel 9 样机间一键切换即可。',
        },
        {
          question: '支持多语言批量制作和导出吗？',
          answer: 'Moklu Studio 内置多语言本地化视图，可集中管理不同地区的标题文案并按语言导出。',
        },
        {
          question: '导出图片会被压缩变模糊吗？',
          answer: '不会，支持无损高清 PNG 导出，确保界面文字与图标边缘清晰锐利。',
        },
      ],
    },
    'merge-images': {
      navLabel: '在线图片拼接',
      title: '在线图片拼接 | 免费多图合成一张、横向/竖向长图与宫格拼图 | Moklu',
      metaDescription:
        '免费纯本地在线图片拼接工具：支持横向并排、竖向长图、2-6 列宫格（cover/contain）、拖拽排序、单图边框与旋转、自定义取色器、一键复制到剪贴板及单页 PDF 导出，零上传无水印。',
      badge: '横向、竖向与 2-6 列宫格 · 单页 PDF',
      h1: '在线图片拼接工具',
      subtitle:
        '拖入多图一键横向、竖向或 2-6 列宫格拼接，支持拖拽调序、自定义边框与单页 PDF 导出，100% 本地完成。',
      steps: [
        {
          title: '添加照片并拖拽排序或旋转',
          description: '支持批量拖入或连续 Cmd/Ctrl+V 粘贴，可拖拽缩略图调序（同时保留 ←/→ 按钮）、一键反转顺序，以及单图顺时针 90° 旋转。',
        },
        {
          title: '设置布局、对齐、边框与底色',
          description: '切换横向、竖向或 2-6 列宫格（支持 cover 铺满 / contain 完整显示），调节间距（0-64px）、外边距（0-80px）、圆角（0-48px）、单图描边边框（0-24px）与自定义取色器背景。',
        },
        {
          title: '一键复制剪贴板或导出图片 / PDF',
          description: '直接复制到系统剪贴板粘贴进微信/飞书/钉钉，或下载 PNG / WebP / JPEG / 单页 PDF 1.4（支持 50%-100% 质量滑块），也可一键转入 Studio 精修。',
        },
      ],
      highlights: [
        {
          title: '横向、竖向与 2-6 列宫格全覆盖',
          description: '支持按最小对齐、按最大对齐或保持原尺寸（含靠顶/左、居中、靠底/右对齐），宫格可自由切换 cover 与 contain 填充。',
        },
        {
          title: '拖拽排序、一键反转与单图微调',
          description: '手机批量选图顺序颠倒可一键反转，单张拍歪可点 90° 旋转，并可单独配置 0-24px 描边边框与自定义底色。',
        },
        {
          title: '一键复制剪贴板 + 单页 PDF 导出',
          description: '拼完即贴聊天窗口，或本地生成标准单页 PDF 1.4 方便打印提交，全程零上传、无水印。',
        },
      ],
      faqs: [
        {
          question: '这款在线图片拼接工具支持哪些布局和宫格参数？',
          answer: '支持横向并排、竖向长图和 2-6 列宫格拼图。宫格模式提供 1:1、4:3、3:4 与自动比例，并可在 cover（铺满裁剪）和 contain（完整显示不裁剪）之间自由切换。',
        },
        {
          question: '分辨率不同的图片拼在一起怎么对齐？',
          answer: '横向与竖向模式支持按最小对齐（默认）、按最大对齐和保持原尺寸三种方式；原尺寸模式下还可选择靠顶/靠左、居中（默认）或靠底/靠右对齐。',
        },
        {
          question: '支持拖拽调序、反转顺序和单图旋转吗？',
          answer: '支持。你可以直接拖拽缩略图调整顺序（也保留无障碍 ←/→ 按钮），点击“反转顺序”一键翻转整批照片，并可对单张图片顺时针 90° 旋转。',
        },
        {
          question: '可以自定义边框、圆角和任意背景颜色吗？',
          answer: '可以。支持调节图片间距（0-64px）、外边距（0-80px）、圆角（0-48px）和单图描边边框（0-24px，含色板与自定义取色器）；背景提供 6 套预设色板（含渐变与透明）及自定义取色器。',
        },
        {
          question: '支持哪些导出格式？可以导出 PDF 吗？',
          answer: '支持导出 PNG、WebP、JPEG 和单页 PDF 1.4。选择 JPEG、WebP 或 PDF 时会显示 50%-100% 质量滑块（默认 92%），且透明底在导出 JPEG/PDF 时自动铺设白底。注意 PDF 导出是将拼好的整张图存为单页 PDF，而非多页 PDF 文档合并。',
        },
        {
          question: '拼好的图片可以直接复制到剪贴板贴进微信或飞书吗？',
          answer: '可以。点击“复制到剪贴板”按钮会自动将成品转为无损 PNG 写入系统剪贴板，直接 Ctrl/Cmd+V 就能发进微信、飞书、钉钉或文档，无需先落盘。',
        },
        {
          question: '一次最多拼几张图？有没有画质或尺寸限制？',
          answer: '没有固定张数限制。为防止浏览器内存溢出，输出画布设有 8192px / 64MP 安全上限，超限时会自动等比缩放并在预览尺寸旁明确提示已缩放。',
        },
        {
          question: '竖向拼长截图支持自动去除重复滚动区域或固定顶/底栏吗？',
          answer: '支持可选开启。竖向拼接默认按边缘整齐拼接，同时提供可选的智能长截图去重叠与固定顶/底栏裁剪（纯本地像素匹配），当画面无明显重叠或为纯色背景时会自动安全保留原图。',
        },
        {
          question: '手机浏览器能用吗？支持多图层移交 Studio 或本地草稿保存吗？',
          answer: '支持手机与电脑浏览器本地离线使用，零上传、免费无水印，且支持本地 IndexedDB 草稿自动保存。点击“打开 Studio”可将拼图多图层无损移交至 Studio 画布进行二次编辑，继续独立微调各图并添加大字标题、箭头或阴影。',
        },
      ],
    },
    'combine-photos-side-by-side': {
      navLabel: '左右对比拼图',
      title: '左右拼图工具：两张照片横向并排合并 | Moklu',
      metaDescription:
        '把两张或多张照片左右横向并排拼成对比图，自动等高对齐，支持留白间隔与圆角，100% 浏览器本地合成不上传。',
      badge: '横向并排对比预设',
      h1: '照片左右并排拼图工具',
      subtitle:
        '专为前后对比与双图展示预设横向拼接，自动对齐高度并自定义间距与背景，100% 本地完成。',
      steps: [
        {
          title: '放入对比的左右图片',
          description: '上传或粘贴两张及以上图片，确认从左到右的排列顺序。',
        },
        {
          title: '调节间隔宽度、外边距与圆角',
          description: '设置洁白或深色分隔线，控制圆角弧度，让双图对比一目了然。',
        },
        {
          title: '下载对比图或进 Studio 加标注',
          description: '本地即刻导出 PNG/WebP，或一键转入 Studio 添加“改版前 / 改版后”醒目标签。',
        },
      ],
      highlights: [
        {
          title: '视觉对比一眼清晰',
          description: '非常适合修图前后对比、UI 设计稿走查、穿搭对比与产品细节并排展示。',
        },
        {
          title: '等比对齐不裁切主体',
          description: '不同机型拍出的照片自动按统一高度等比缩放，完整保留画面左右内容。',
        },
        {
          title: '支持两张及多张横排长卷',
          description: '不仅限于双图对比，3 张、4 张连拍同样可以整齐横向排开。',
        },
      ],
      faqs: [
        {
          question: '可以并排拼 3 张或 4 张照片吗？',
          answer: '可以。横向模式支持 2 张及以上任意数量的图片按顺序水平排布。',
        },
        {
          question: '左右拼图会自动把我的照片裁掉一部分吗？',
          answer: '不会。横向并排采用等比缩放对齐高度，完整保留每张原图内容不做裁剪。',
        },
        {
          question: '怎么在两张图中间加一条干净的白色分隔线？',
          answer: '将背景色设为白色，再适当调大“图片间距”与“外边距”即可生成清爽白边分隔。',
        },
        {
          question: '私人对比照在这里拼安全吗？',
          answer: '完全安全，整个合成过程 100% 在本机浏览器执行，不会上传到任何服务器。',
        },
      ],
    },
    'stitch-images-vertically': {
      navLabel: '竖向长图拼接',
      title: '免费竖向长截图拼接工具（聊天记录 / 网页长图）| Moklu',
      metaDescription:
        '把多张手机截图、微信聊天记录、账单或教程步骤竖向无缝拼成一张高清长图，自动统一宽度，100% 浏览器本地处理不上传。',
      badge: '竖向长截图无缝拼接',
      h1: '竖向长图与聊天记录拼接工具',
      subtitle:
        '将聊天记录、收据或步骤截图从上到下等宽对齐拼接，支持 0 像素无缝衔接，100% 本地处理。',
      steps: [
        {
          title: '按阅读顺序导入多张截图',
          description: '拖入或粘贴多张截屏，上下微调顺序确保内容衔接自然。',
        },
        {
          title: '选择 0px 无缝拼或卡片留白',
          description: '拼接聊天记录或网页长图可将间距设为 0 并按需开启智能去重叠与固定顶/底栏裁剪；做图文教程可开启圆角与柔和底色。',
        },
        {
          title: '本地导出清晰竖版长图',
          description: '一键保存高清 PNG/WebP，长图文字依然清晰可读，全程零上传。',
        },
      ],
      highlights: [
        {
          title: '私密聊天与账单零风险',
          description: '拼接微信对话、报销凭证或内部沟通截图时，数据绝不离开你的电脑或手机浏览器。',
        },
        {
          title: '自动统一宽度不歪斜',
          description: '即使混入了不同设备的截图，也会自动按统一列宽等比缩放对齐。',
        },
        {
          title: '超长画布安全防崩溃',
          description: '内置高分辨率保护机制，在保证字体清晰的同时避免浏览器内存溢出。',
        },
      ],
      faqs: [
        {
          question: '怎么把多张截图拼成完全没有缝隙的长图？',
          answer: '将图片间距、外边距和圆角全部调为 0 即可严丝合缝拼接；若连续截屏存在重叠内容或重复顶/底栏，还可开启纯本地像素匹配的智能去重叠与固定顶/底栏裁剪。',
        },
        {
          question: '电脑截图和手机截图能竖向拼在一起吗？',
          answer: '可以。竖向模式支持等宽归一化，自动把不同宽度的截图对齐到同一宽度。',
        },
        {
          question: '文字很多的长截图导出 PNG 还是 WebP 更好？',
          answer: '需要极致清晰文字推荐 PNG；如果要在微信或网页快速分享、担心体积过大，可选高画质 WebP。',
        },
        {
          question: '拼完长图后怎么给隐私信息打码或画红框？',
          answer: '点击“在 Studio 画布精修”即可用形状遮挡隐私文字，并添加重点标注框。',
        },
      ],
    },
    'photo-collage-grid': {
      navLabel: '宫格拼图',
      title: '免费宫格拼图生成器（四宫格 / 九宫格 / 自定义列数）| Moklu',
      metaDescription:
        '一键将多张照片排成整齐的 2×2 四宫格、3×3 九宫格或自定义列数拼图，支持比例裁剪、圆角与留白背景，100% 浏览器本地完成。',
      badge: '自定义列数宫格拼图',
      h1: '多图网格与宫格拼图生成器',
      subtitle:
        '把产品图、旅行照或界面截图一键排成 2×2、3×3 或自定义多列宫格拼图，纯本地秒出图。',
      steps: [
        {
          title: '批量添加照片并排序',
          description: '导入 4 张、6 张、9 张或更多图片，按画面主次调整各格子位置。',
        },
        {
          title: '设定列数、格子比例与圆角间距',
          description: '支持 2 到 6 列自由调节，切换 1:1、4:3、3:4 格子比例以及铺满/完整显示模式。',
        },
        {
          title: '下载高清拼图或进 Studio 排版',
          description: '立刻保存无水印高清拼图，或送入 Studio 加上封面大字和日期角标。',
        },
      ],
      highlights: [
        {
          title: '像素级对称网格',
          description: '每个格子的边距、间隔和圆角完全一致，比手动在修图软件里拖拽精准得多。',
        },
        {
          title: '支持铺满裁剪与完整留白',
          description: '人像与风景适合 Cover 铺满更有杂志感，界面截图适合 Contain 完整展示不截断。',
        },
        {
          title: '无会员弹窗与强制水印',
          description: '打开网页就能免费做干净的四宫格和九宫格拼图，不打断创作节奏。',
        },
      ],
      faqs: [
        {
          question: '支持做 2×2 四宫格和 3×3 九宫格拼图吗？',
          answer: '支持。列数可从 2 列调到 6 列，放 4 张设 2 列即为四宫格，放 9 张设 3 列即为标准九宫格。',
        },
        {
          question: '怎样避免宫格里的人物头部或文字被裁掉？',
          answer: '可将填充模式切换为“完整显示（Contain）”，或选择更接近原图形状的 4:3 / 3:4 格子比例。',
        },
        {
          question: '可以更换拼图底板的颜色吗？',
          answer: '可以。支持纯白、深炭黑、柔和灰或自定义色盘作为拼图底色。',
        },
        {
          question: '制作拼图会上传我的相册照片吗？',
          answer: '不会，所有照片只在你的设备浏览器内存中合成。',
        },
      ],
    },
    ...ZH_TOOL_ROUTES,
    ...ZH_GROWTH_ROUTES,
    ...INFO_PAGE_ROUTES.zh,
  },
}
