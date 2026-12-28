/**
 * [INPUT]: depends on ExtendedLocaleBundle type from ../../types.ts
 * [OUTPUT]: exports ZH_EXTENDED_LOCALE containing Simplified Chinese /zh/tools/ directory UI labels and full SEO RouteCopy for tools and perler-bead-pattern-generator
 * [POS]: lazy-loaded Simplified Chinese extended locale chunk within src/seo/locales/extended, dynamically imported only on /zh/tools/ and extended tool routes (eagerly loaded in SSR/Node/Vitest)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ExtendedLocaleBundle } from '../../types.ts'

export const ZH_EXTENDED_LOCALE: ExtendedLocaleBundle = {
  code: 'zh',
  directoryUi: {
    searchPlaceholder: '搜索工具名称、格式或品牌（如 拼豆、MARD、HEIC、PDF、证件照）...',
    searchAriaLabel: '搜索 Moklu 全部工具',
    clearSearch: '清空搜索',
    clearFilters: '重置筛选',
    emptyTitle: '未找到匹配的本地工具',
    emptyDescription: '请换一个关键词或重置分类筛选，查看全部浏览器本地工具。',
    resultsCountLabel: '个工具',
    categoryAll: '全部',
    categoryExtended: '扩展与创意',
    categoryMockups: '截图套壳',
    categoryMergeSplit: '拼图与切图',
    categoryOptimizeResize: '压缩与缩放',
    categoryAnnotateId: '标注与证件',
    extendedSectionHeading: '扩展与创意工具',
    extendedSectionSubheading:
      '面向手工像素创作与垂直场景的独立浏览器应用，独立承载完整工作台而不打扰日常快捷栏。',
    coreSectionHeading: '核心图片与样机工具',
    coreSectionSubheading:
      '覆盖日常截图套壳、长图拼接、九宫格切图、目标体积压缩、缩放裁剪、标注、证件照与防盗水印。',
    openToolCta: '打开工具',
    localBadge: '100% 本地',
    extendedBadge: '扩展工具',
    backToAllTools: '全部工具',
    studioCardTitle: 'Moklu Studio 多图层画布',
    studioCardDescription:
      '在完整 Konva 多图层编辑器中自由编排多设备应用商店套图、大字标题、渐变背景与多语言导出。',
    popularPresetsHeading: '常用直达场景',
  },
  routes: {
    tools: {
      navLabel: '全部工具目录',
      title: 'Moklu 全部浏览器本地图片与创意工具目录 | 拼豆图纸、拼图、证件照',
      metaDescription:
        '一站浏览与检索 Moklu 全部 100% 浏览器本地工具：拼豆图纸生成器（MARD 221 / Perler）、截图套壳、在线图片拼接、轮播切图、HEIC 压缩、证件照制作与 Moklu Studio。',
      badge: '完整工具目录 · 100% 本地',
      h1: 'Moklu 全部本地图片与创意工具目录',
      subtitle:
        '按分类搜索并直达全部核心图片工具与扩展创意应用，全程浏览器本地运行、零服务器上传。',
      steps: [
        {
          title: '按关键词或分类快速筛选',
          description:
            '在扩展与创意、截图套壳、拼图切图、压缩缩放、标注证件之间即时过滤，快速定位所需工作台。',
        },
        {
          title: '点击即用，无需注册登录',
          description:
            '每个目录卡片直达预设参数就绪的浏览器本地页面，打开即可拖入图片并实时预览。',
        },
        {
          title: '直接导出或转入 Studio 精修',
          description:
            '本地导出高清 PNG、JPEG、WebP、多页 A4 PDF、CSV 或 ZIP 压缩包，亦可一键送入 Studio 排版。',
        },
      ],
      highlights: [
        {
          title: '核心工具与扩展应用清晰分层',
          description:
            '高频 8 大图片工具保持顶部快捷标签极速切换，拼豆图纸等垂直创意工具在扩展区获得完整操控空间。',
        },
        {
          title: '纯前端即时搜索与分类过滤',
          description:
            '支持按用途、文件格式或拼豆色号品牌实时检索，搜索词不发送至任何外部服务器。',
        },
        {
          title: '统一的零上传本地隐私架构',
          description:
            '无论核心工具还是扩展创意应用，全部像素处理、PDF 生成与本地 WASM 推理均在浏览器内存中完成。',
        },
      ],
      faqs: [
        {
          question: 'Moklu 的核心工具与扩展创意工具有什么区别？',
          answer:
            '核心工具是固定在快捷工作台中的 8 个日常高频图片处理模块（截图套壳、拼图合并、切图宫格、压缩转换、缩放裁剪、图片标注、证件照与证件水印）；扩展创意工具（如拼豆图纸生成器）拥有独立的专业画布与工具栏，让主工作台始终保持轻量整洁。',
        },
        {
          question: '目录中的扩展工具会上传图片到云端服务器吗？',
          answer:
            '不会。扩展工具与核心工具采用完全一致的 100% 浏览器本地计算架构，像素量化、分板 PDF 生成以及按需加载的本地抠图模型均在本机设备内存中执行。',
        },
        {
          question: '全部工具目录里的所有浏览器工具都免费吗？',
          answer:
            '是的。目录中列出的全部核心图片工具和扩展创意应用均可免费在浏览器本地运行，标准导出不强制添加平台水印。',
        },
        {
          question: '使用拼豆图纸等扩展工具时如何返回全部工具目录？',
          answer:
            '每个扩展工具顶部均设有“全部工具”返回链接，桌面端顶栏的“更多”下拉菜单也可随时一键跳转回工具目录。',
        },
      ],
    },
    'perler-bead-pattern-generator': {
      navLabel: '拼豆图纸生成器',
      title: '免费在线拼豆图纸生成器（MARD 221 / Perler / 分板 A4 PDF 打印）| Moklu',
      metaDescription:
        '免费浏览器本地拼豆图纸生成器，内置 MARD 221、Perler、Hama、Artkal 色号表，支持 OKLab 感知配色、本地去背抠图、缺色剔除自动替换、52x52/29x29 自动分板与多页 A4 PDF 高清图纸导出。',
      badge: 'MARD 221 拼豆 · 100% 本地',
      h1: '免费在线拼豆图纸生成器（MARD 221 / Perler / Hama / Artkal）',
      subtitle:
        '上传照片或插画，本地一键生成 MARD 221 与 Perler 拼豆图纸、色号清单及多页分板打印 A4 PDF。',
      specTable: {
        heading: '支持的拼豆品牌色号表与标准拼豆板规格',
        subheading:
          '内置四大主流拼豆色号表，采用 OKLab 感知色差匹配，支持剔除缺货色号自动重映射与自动分板打印。',
        columns: ['拼豆品牌', '默认单板格数', '常见豆径与适用场景'],
        rows: [
          ['MARD 221', '52 × 52 格', '2.6mm 迷你融合豆（已剔除透明 H1），适合精细头像与二次元立绘'],
          ['Perler', '29 × 29 格', '5mm 标准中豆，欧美经典大颗粒手工摆件与挂饰'],
          ['Hama', '29 × 29 格', '5mm 中豆与 2.5mm 迷你豆，欧洲常用基础配色体系'],
          ['Artkal', '52 × 52 格', '2.6mm 迷你豆 / 5mm 中豆，丰富过渡色适合渐变与插画作品'],
        ],
      },
      steps: [
        {
          title: '拖入原图或体验内置像素演示图',
          description:
            '支持拖入或粘贴 PNG、JPEG、WebP、HEIC 图片，可一键使用边界漫水去除纯色底或调用本地 AI 人像去背。',
        },
        {
          title: '选择 MARD 221 等色系、格数并像素精修',
          description:
            '切换 MARD 221 / Perler / Hama / Artkal 色号表，限制最大色数、点击剔除缺货豆色，并用画笔、吸管或替换工具微调细节。',
        },
        {
          title: '导出高清图纸 PNG、分板 A4 PDF 与色号 CSV',
          description:
            '本地导出带四边每 5 格坐标刻度与 BOM 色号统计的高清施工图纸 PNG、多页分板 A4 PDF、立体拼豆效果图与备豆 CSV。',
        },
      ],
      highlights: [
        {
          title: 'OKLab 感知配色与缺色自动重映射',
          description:
            '基于线性 sRGB 转 OKLab 感知距离精准匹配 MARD 221 等 4 大色系，支持点击色号表屏蔽手头缺货颜色并自动替换最近色。',
        },
        {
          title: '52×52 / 29×29 自动分板与多页 A4 PDF',
          description:
            '大图自动按 A/B/C/D 拆分为多块拼豆板，标注橙色拼板分割线、四边坐标刻度与小地图定位，一键生成总览加每板独立 A4 PDF。',
        },
        {
          title: '纯本地去背抠图与交互式像素精修',
          description:
            '内置边界漫水去纯色底与浏览器本地 MODNet FP16 人像抠图，并配备画笔、橡皮、吸管、全图换色与 50 步撤销重做。',
        },
      ],
      faqs: [
        {
          question: '拼豆图纸生成器支持哪些品牌色号？是否包含 MARD 221 色？',
          answer:
            '内置 MARD 221（已自动跳过透明色 H1，默认 52×52 拼豆板）、Perler、Hama 与 Artkal 四大主流色号表，中文界面默认优先选中 MARD 221，可随时无损切换品牌并实时重算 BOM 备豆清单。',
        },
        {
          question: '手头缺少某几个色号的拼豆怎么办？',
          answer:
            '在右侧色号统计清单中点击任意色号的屏蔽按钮即可将其标记为缺货排除，系统会自动按 OKLab 感知距离将该颜色的格子重新映射到剩余可用色号中，无需重新上传图片。',
        },
        {
          question: '超过一块 52×52 或 29×29 拼豆板的大图如何分板打印？',
          answer:
            '设置单板尺寸（52×52、29×29 或 10 至 64 格自定义）后，系统会自动拆分为 A、B、C、D 等分板视图，分别统计每板所需豆数，导出多页 A4 PDF 时第 1 页为全图总览，后续每块拼豆板各占一页 A4 清晰图纸。',
        },
        {
          question: '插画模式、照片模式和像素画模式分别适合什么图片？',
          answer:
            '插画模式采用边缘保留双向采样，减少描边周围出现浑浊灰边；照片模式使用中心加权平均，适合人像与风景平滑过渡；像素画模式按格子中心最近邻采样，适合现成像素图精准还原。',
        },
      ],
    },
  },
}
