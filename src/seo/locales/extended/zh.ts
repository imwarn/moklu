/**
 * [INPUT]: depends on ExtendedLocaleBundle type from ../../types.ts
 * [OUTPUT]: exports ZH_EXTENDED_LOCALE containing Simplified Chinese /zh/tools/ directory UI labels and full SEO RouteCopy for tools, magic-eraser, and perler-bead-pattern-generator
 * [POS]: lazy-loaded Simplified Chinese extended locale chunk within src/seo/locales/extended, dynamically imported only on /zh/tools/ and extended tool routes (eagerly loaded in SSR/Node/Vitest)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ExtendedLocaleBundle } from '../../types.ts'

export const ZH_EXTENDED_LOCALE: ExtendedLocaleBundle = {
  code: 'zh',
  directoryUi: {
    searchPlaceholder: '搜索工具名称、格式或品牌（如 无痕消除、去水印、拼豆、MARD、HEIC、证件照）...',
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
      '面向纯本地无痕消除、手工像素创作与深度场景的独立浏览器工作台，专业易用且不打扰日常快捷栏。',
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
      title: 'Moklu 全部浏览器本地图片与创意工具目录 | 无痕消除、拼豆图纸、拼图、证件照',
      metaDescription:
        '一站浏览与检索 Moklu 全部 100% 浏览器本地工具：纯本地无痕消除笔（0MB 秒开 + 按需 LaMa AI）、拼豆图纸生成器（MARD 221 / Perler）、截图套壳、在线图片拼接、轮播切图、HEIC 压缩与证件照制作。',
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
            '高频 8 大图片工具保持顶部快捷标签极速切换，无痕消除笔与拼豆图纸等深度工具在扩展区获得完整操控空间。',
        },
        {
          title: '纯前端即时搜索与分类过滤',
          description:
            '支持按消除、去字、文件格式或拼豆色号品牌实时检索，搜索词不发送至任何外部服务器。',
        },
        {
          title: '统一的零上传本地隐私架构',
          description:
            '无论核心工具还是扩展创意应用，全部像素处理、PDF 生成与按需本地模型推理均在浏览器内存中完成。',
        },
      ],
      faqs: [
        {
          question: 'Moklu 的核心工具与扩展创意工具有什么区别？',
          answer:
            '核心工具是固定在快捷工作台中的 8 个日常高频图片处理模块（截图套壳、拼图合并、切图宫格、压缩转换、缩放裁剪、图片标注、证件照与证件水印）；扩展创意工具（如无痕消除笔、拼豆图纸生成器）拥有独立的专业画布与工具栏，让主工作台始终保持轻量整洁。',
        },
        {
          question: '目录中的扩展工具会上传图片到云端服务器吗？',
          answer:
            '不会。扩展工具与核心工具采用完全一致的 100% 浏览器本地计算架构，无痕修补、像素量化、分板 PDF 生成以及用户手动确认加载的本地模型均在本机设备内存中执行。',
        },
        {
          question: '全部工具目录里的所有浏览器工具都免费吗？',
          answer:
            '是的。目录中列出的全部核心图片工具和扩展创意应用均可免费在浏览器本地运行，标准导出不强制添加平台水印。',
        },
        {
          question: '使用无痕消除或拼豆图纸等扩展工具时如何返回全部工具目录？',
          answer:
            '每个扩展工具顶部均设有“全部工具”返回链接，桌面端顶栏的“更多”下拉菜单也可随时一键跳转回工具目录。',
        },
      ],
    },
    'magic-eraser': {
      navLabel: '无痕消除笔',
      title: '免费在线图片无痕消除笔 | 纯本地截图去文字、去水印与杂物擦除 | Moklu',
      metaDescription:
        '100% 浏览器本地运行的无痕消除工具：涂抹画笔或矩形框选一键擦除截图文字、隐私账号、角标水印与照片杂物。默认 0MB 多尺度边缘导向算法秒开无下载，可选手动开启本地 LaMa 512x512 ROI AI 纹理修补，未涂抹像素 100% 无损。',
      badge: '无痕消除笔 · 100% 本地',
      h1: '免费纯本地图片与截图无痕消除笔',
      subtitle:
        '涂抹或矩形框选即可干净抹除截图文字、隐私账号、角标水印与杂物，默认 0MB 秒开，可选开启本地 LaMa AI 纹理增强。',
      specTable: {
        heading: 'Moklu 双层本地无痕消除引擎 vs 传统马赛克与云端 AI 修图对比',
        subheading:
          '坚持大模型零静默自动下载原则，结合 512×512 局部 ROI 裁剪与 4px 余弦羽化，兼顾截图文字锐度与绝对隐私。',
        columns: ['消除方案', '模型下载体积', '界面截图与照片观感', '隐私与未涂抹区画质'],
        rows: [
          [
            '0 MB 极速多尺度边缘导向补全（默认）',
            '0 MB（打开即用，零网络请求）',
            '精准衔接纯色卡片、CSS 渐变横幅与直线分割线，比马赛克干净自然',
            '100% 本机内存运算；掩码外像素 100% 逐比特无损',
          ],
          [
            '按需本地 LaMa 512×512 ROI 模型',
            '约 101 MB（仅手动点击下载，离线缓存）',
            '基于傅里叶卷积还原实拍照片纹理、桌面壁纸与复杂背景结构',
            '100% 本地 WebGPU/WASM 推理；仅局部 ROI 贴回，周围字体零发虚',
          ],
          [
            '传统马赛克 / 高斯模糊打码',
            '0 MB',
            '留有明显色块或模糊团块，在对外展示的产品截图与海报中容易突兀',
            '100% 本地运算',
          ],
          [
            '云端生成式 AI 消除网站',
            '需上传至远程服务器排队',
            '常对全图重编码甚至产生虚假伪字幻觉，导致 2K/4K 截图文字变糊',
            '存在未公开界面、密钥与私人照片上传泄露风险',
          ],
        ],
      },
      steps: [
        {
          title: '拖入或粘贴截图与照片，或直接体验示例图',
          description:
            '支持拖入或 Cmd/Ctrl+V 粘贴 PNG、JPEG、WebP、AVIF 与 iPhone HEIC 原图，页面内置带渐变横幅与敏感字段的交互示例图可零门槛试涂。',
        },
        {
          title: '使用涂抹消除笔 (B) 或矩形框选擦除 (R)',
          description:
            '整行账号、密钥与角标水印可用矩形框选一拉即净；不规则杂物用涂抹画笔配合 [ / ] 键调节粗细，支持 50 步撤销重做与按住空格对比原图。',
        },
        {
          title: '按需切换本地 LaMa AI 并原分辨率导出',
          description:
            '普通 UI 截图与渐变底色用默认 0MB 引擎瞬间出图；遇到复杂实拍纹理可手动加载本地 LaMa AI，一键复制 PNG 或下载无水印高清图。',
        },
      ],
      highlights: [
        {
          title: '0 MB 多尺度 Pull-Push 与结构张量边缘补全',
          description:
            '结合精确二维欧氏距离场（EDT）膨胀吃掉字体抗锯齿残影，通过多尺度金字塔与结构张量各向异性扩散平滑延续卡片与渐变边界。',
        },
        {
          title: '严格用户授权的本地 LaMa 512×512 ROI AI',
          description:
            '绝不在后台偷偷下载几十 MB 模型；仅在你主动点击开启后分片校验写入浏览器 Cache API，支持随时取消下载或一键清理离线缓存。',
        },
        {
          title: '掩码外 2K/4K 像素 100% 逐比特无损保留',
          description:
            '仅在涂抹孔洞及外围 4px 余弦羽化环内合成新像素，周围未触碰的界面字体、图标边缘与色彩与原图保持 100% 比特级一致。',
        },
      ],
      faqs: [
        {
          question: '打开无痕消除页面时会自动在后台下载 100MB 的 AI 模型吗？',
          answer:
            '绝对不会。Moklu 严格遵循大模型不主动下载原则：打开页面默认运行 0 MB 数学多尺度边缘导向补全引擎，零模型下载、零等待即可干净抹除 UI 卡片和渐变背景上的文字。约 101 MB 的 Apache-2.0 LaMa FP16 模型仅在你主动点击“下载并启用本地 AI”按钮后才会分片拉取并缓存到浏览器本地，且随时可一键清除释放空间。',
        },
        {
          question: '为什么局部 ROI 裁剪修补比很多云端 AI 去水印工具更适合高清截图？',
          answer:
            '许多云端生成式修图工具会把整张 2K/4K 截图缩放到低分辨率网络中重绘，导致你根本没涂抹的相邻文字也变得发虚甚至变形。Moklu 仅围绕每个擦除区域截取 512×512 上下文窗口推理，并通过 4px 余弦羽化贴回掩码内部，未涂抹像素 100% 原样保留。',
        },
        {
          question: '涂抹消除笔 (B) 和矩形框选擦除 (R) 分别适合什么场景？',
          answer:
            '矩形框选擦除 (R) 非常适合一键框掉整行邮箱账号、API 密钥、订单号、表格数值或角落水印条，效率极高且边缘整齐；涂抹消除笔 (B) 则适合沿着不规则背景线条、照片路人或杂物自由涂抹。',
        },
        {
          question: '包含内部后台数据、密钥或私人照片的图片在这里擦除安全吗？',
          answer:
            '完全安全。无论使用 0 MB 极速引擎还是本地缓存后的 LaMa WebGPU/WASM 引擎，所有像素解码、修补推理与 PNG/WebP/JPEG 编码均 100% 在你本机浏览器内存中执行，零图片字节上传服务器，导出时还会自动剥离相机 EXIF 定位元数据。',
        },
      ],
    },
    'film-photo-editor': {
      navLabel: '胶片色彩与景深相框',
      title: '免费在线胶片滤镜、光学景深虚化与相机 EXIF 参数边框生成器 | Moklu',
      metaDescription:
        '100% 浏览器本地运行的摄影暗房与社媒美化工具：内置线性光 35mm 胶片模拟（Gold 200 / Portra 400 / Classic 400 / Cine 800T / Tri-X 黑白）、高光红层光晕、银盐颗粒、0MB 或按需本地 Depth Anything V2 AI 景深重对焦，以及自动读取光圈快门并剥离 GPS 的相机参数画廊相框。',
      badge: '物理胶片与景深 · 100% 本地',
      h1: '免费纯本地胶片色彩、光学景深虚化与相机 EXIF 画框工作台',
      subtitle:
        '在浏览器本地完成线性光胶片调色、霓虹高光红晕、点击重对焦光学散景与相机 EXIF 参数画廊装裱，零上传且自动清除 GPS 隐私。',
      specTable: {
        heading: 'Moklu 线性光胶片暗房与双层光学景深引擎技术规格对比',
        subheading:
          '告别死白过曝的普通伽马滤镜，采用真实线性光物理管线，兼顾 0MB 秒开体验、按需本地三维深度对焦与 EXIF 隐私安全。',
        columns: ['暗房核心模块', '模型下载体积', '底层光学与影像机制', '隐私与输出规格'],
        rows: [
          [
            '线性光 35mm 胶片与红层光晕',
            '0 MB（打开即用）',
            'sRGB 转线性光染料串扰矩阵、负片高光柔和肩部压缩、双尺度红敏层散射光晕与中间调银盐颗粒',
            '100% 本机内存运算；最高 8192px / 64MP 高清无水印直出',
          ],
          [
            '0 MB 人像光斑与移轴虚化',
            '0 MB（打开即用）',
            '画布点击定焦椭圆/移轴弥散圆场 + 线性高光点光源能量增强，模拟大光圈奶油散景',
            '零网络请求；点击拖拽焦点实时预览',
          ],
          [
            '按需本地 AI 单目景深重对焦',
            '约 27 MB（仅手动点击下载，离线缓存）',
            'Apache-2.0 Depth Anything V2 Small ONNX 生成相对三维深度图，点击前景或背景即可瞬时切换虚实平面',
            '100% 本地 WebGPU/WASM 推理；绝不后台静默下载',
          ],
          [
            '相机 EXIF 参数画廊相框',
            '0 MB（纯二进制解析）',
            '自动解析机身型号、光圈、快门、ISO 与日期，一键排版底部参数栏、拍立得画卡或四边画廊框',
            '导出文件 100% 自动清除原始 GPS 经纬度与定位隐患',
          ],
        ],
      },
      steps: [
        {
          title: '拖入相机 JPEG / iPhone HEIC 原片或体验夜景样张',
          description:
            '本地读取照片像素并在内存中自动解析机身品牌、光圈、快门与 ISO 参数（支持 iPhone HEIC 本地解码，零字节上传）。',
        },
        {
          title: '挑选物理胶片型号、红层光晕并点击画面对焦',
          description:
            '切换 Gold 200、Portra 400、Classic 400、Cine 800T 夜景或 Tri-X 黑白，调节高光红晕与颗粒，点击画面任意主体设定 0MB 或本地 AI 虚化焦点。',
        },
        {
          title: '套用相机 EXIF 画廊边框并无损剥离 GPS 导出',
          description:
            '选择暖白棉纸、纯白画廊或曜石暗房卡纸与参数排版，一键下载高画质 JPEG / PNG / WebP 或转入 Moklu Studio 排版小红书与公众号封面。',
        },
      ],
      highlights: [
        {
          title: '真实线性光胶片宽容度、霓虹红晕与中间调银盐颗粒',
          description:
            '先还原物理线性光再执行曝光补偿、红敏乳剂层散射光晕（Halation）与负片肩部软压缩，让路灯与逆光发丝呈现温润胶片过渡而非数码死白。',
        },
        {
          title: '0 MB 几何光学散景 + 严格授权的本地 AI 深度对焦',
          description:
            '默认提供零流量的 0 MB 人像光斑与移轴微缩虚化；仅在你主动点击授权后才分片缓存约 27 MB 本地深度模型，支持深度热力图查看与点击随意切换前后景焦点。',
        },
        {
          title: '自动提取相机参数且 100% 剔除 GPS 的画廊装裱框',
          description:
            '内置底部经典签名栏、拍立得留白画卡与四边画廊框三种社媒高赞版式，全部文字均可自由改写，且导出图像自动剥离住宅与旅途 GPS 坐标。',
        },
      ],
      faqs: [
        {
          question: '为什么线性光（Scene-Linear）胶片模拟和高光红晕比普通网页滤镜更有胶片质感？',
          answer:
            '普通网页滤镜直接在伽马压缩后的 sRGB 数值上叠加颜色，高光极易死白断层。Moklu 先将像素解算回真实物理线性光空间，在肩部软压缩前模拟强光穿透乳剂在底层红敏层反射形成的橙红光晕（Halation），并按中间调钟形曲线注入微相关银盐颗粒，光影过渡自然立体。',
        },
        {
          question: '打开胶片与景深相框页面时，会自动在后台下载 27MB 的深度 AI 模型吗？',
          answer:
            '绝对不会。页面加载时零模型网络请求，胶片色彩、高光红晕、EXIF 画框以及 0 MB 人像/移轴虚化全部秒开即用。约 27 MB 的 Apache-2.0 Depth Anything V2 Small 单目深度模型仅在你手动点击“下载并启用 AI 景深”后才会分片校验并缓存到浏览器本地，且随时可一键清除。',
        },
        {
          question: '使用自动读取 EXIF 相机参数边框发小红书或朋友圈，会泄露照片里的 GPS 定位吗？',
          answer:
            '不会泄露。Moklu 的二进制 EXIF 解析器仅提取安全的机身型号、光圈、快门、ISO 和日期文字绘制到画框上，而导出的 JPEG / PNG / WebP 由本地 Canvas 全新编码生成，原始文件中隐藏的 GPS 经纬度与设备序列号元数据会被 100% 彻底清除。',
        },
        {
          question: '如果我不想改变照片原本的色彩，只想加相机参数白边或景深虚化可以吗？',
          answer:
            '完全可以。在“胶片与光晕”面板中选中“数码原色（Neutral）”并将光晕、颗粒与暗角调为 0%，即可 100% 保持原片色彩，单独使用相机参数画廊相框或光学景深虚化功能。',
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
