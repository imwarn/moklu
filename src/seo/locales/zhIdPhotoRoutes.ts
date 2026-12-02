/**
 * [INPUT]: depends on IdPhotoRouteSlug and RouteCopy types from ../types.ts
 * [OUTPUT]: exports ZH_ID_PHOTO_ROUTES containing Simplified Chinese SEO copy for passport-photo-maker, id-photo-background-changer, and id-photo-print-sheet (including 4R print-sheet cost & spec comparison specTable)
 * [POS]: modular ID-photo route-copy chunk for zh within src/seo/locales, spread into ZH_GROWTH_ROUTES by ./zhGrowthRoutes.ts to keep every file well under 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { IdPhotoRouteSlug, RouteCopy } from '../types.ts'

export const ZH_ID_PHOTO_ROUTES: Record<IdPhotoRouteSlug, RouteCopy> = {
  'passport-photo-maker': {
    navLabel: '证件照制作',
    title: '免费在线证件照制作与一寸二寸生成器（纯本地零上传）| Moklu',
    metaDescription:
      '100% 浏览器本地 MODNet FP16 证件照制作，支持一寸（25×35mm）、二寸（35×49mm）、美签 2×2 英寸与 35×45mm 签证照，无上传零水印，精准控 KB 体积与六寸排版。',
    badge: '纯本地 AI · 一寸/二寸/签证照',
    h1: '免费在线证件照制作与一寸二寸生成器',
    subtitle:
      '手机随手拍正面半身照，在浏览器本地直接完成 MODNet FP16 发丝级人像抠图、标准一寸/二寸/护照签证尺寸裁切、白蓝红换底、报名照控 KB 体积与六寸冲印排版，照片绝不上传服务器。',
    steps: [
      {
        title: '拖入或粘贴正面清晰人像照片',
        description:
          '支持 JPG、PNG、WebP 与苹果 HEIC 照片。人像全程留在浏览器本机内存中处理，不经过任何云端服务器，保护人脸隐私。',
      },
      {
        title: '选择一寸、二寸或签证规格并核对头身比',
        description:
          '一键切换一寸（295×413px）、小一寸、二寸（413×579px）、美签 2×2 英寸、申根/日韩 35×45mm 及自定义毫米/像素，对照人像参考线微调居中与缩放。',
      },
      {
        title: '无水印下载单张、白蓝红三底色包或六寸排版',
        description:
          '导出 300 DPI 高清电子照，可开启公考/教资 ≤30KB/50KB/100KB/200KB 精准压缩，或一键生成六寸冲印拼版 PNG/PDF。',
      },
    ],
    highlights: [
      {
        title: '纯本地发丝精抠 + 导向滤波去毛边',
        description:
          '在浏览器内直接运行 MODNet FP16 模型并叠加导向滤波与前景色去污染算法，消除发丝边缘杂色毛边，换白底、蓝底、红底依然干净自然。',
      },
      {
        title: '覆盖公考报名控 KB 与国内外全尺寸',
        description:
          '内置国考/省考/教资/四六级/护照/美签/申根精确 300 DPI 尺寸，并通过二分查找精准将 JPG 体积控制在 30KB、50KB、100KB 或 200KB 以内。',
      },
      {
        title: '坚持真实五官与合规着装，拒绝无效 AI 换脸',
        description:
          '专为通过官方人脸比对与签证审核设计：忠实保留本人五官比例与真实衣物，不做会导致审核驳回的 AI 变形美颜或虚假贴图换西装。',
      },
    ],
    faqs: [
      {
        question: '用 Moklu 制作证件照会把人脸照片上传到服务器吗？',
        answer:
          '绝对不会。Moklu 通过浏览器本地 WebAssembly 运行 12.4 MB 的 MODNet FP16 人像抠图模型并在首次加载后缓存在本机浏览器，您的照片像素全程不离开设备，缓存后断网也可离线制作。',
      },
      {
        question: '支持一寸、二寸、国考报名和各国签证的标准尺寸吗？',
        answer:
          '支持。内置标准一寸（25×35mm / 295×413px）、小一寸、二寸（35×49mm / 413×579px）、小二寸、美签 2×2 英寸（600×600px）、申根/日本/韩国 35×45mm 与 30×40mm，并支持自定义毫米或像素（300 DPI）。',
      },
      {
        question: '公考、教资或网申系统要求照片小于 30KB、50KB 或 200KB 怎么办？',
        answer:
          '在导出面板开启“报名体积上限”并勾选 30KB、50KB、100KB、200KB 或自定义数值，Moklu 会在本地执行二分查找压缩，在严守字节上限的同时尽量保留面部清晰度。',
      },
      {
        question: '换完底色后头发丝边缘会出现白边、蓝边或锯齿吗？',
        answer:
          '不会。Moklu 在 AI 抠图后额外执行边缘保持的导向滤波（Guided Filter）与前景色去污染，剥离半透明发丝中残留的原背景偏色，再合成新底色，彻底告别廉价彩边。',
      },
      {
        question: '为什么不提供 AI 换西装或网红一键美颜瘦脸功能？',
        answer:
          '出入境护照、签证中心以及公务员/职称考试审核系统都会进行活体或证件人脸特征点比对，AI 篡改五官或生硬贴图换装极易被机器直接驳回。保持真实面貌与真实穿着才能稳过官方审核。',
      },
    ],
  },
  'id-photo-background-changer': {
    navLabel: '证件照换底色',
    title: '证件照换底色（白底/蓝底/红底无毛边发丝精抠·纯本地）| Moklu',
    metaDescription:
      '免费在线证件照换底色工具，100% 浏览器本地将蓝底、红底、白底或生活照背景无毛边替换为标准白底、政务蓝、证件红与高级灰，支持一键白蓝红三底色 ZIP 打包。',
    badge: '白底 · 蓝底 · 红底 · 发丝去毛边',
    h1: '证件照换底色：白底/蓝底/红底无毛边精抠',
    subtitle:
      '把已有蓝底/红底老证件照或家中白墙生活照在浏览器本地一键替换为标准白底、政务蓝、证件红、高级灰或简历淡渐变，借助前景色去污染消除发丝彩边，支持一键打包白/蓝/红三底色 ZIP。',
    steps: [
      {
        title: '导入现有证件照或普通正面生活照',
        description:
          '直接拖入手机相册照片或已有纯色背景证件照，全程浏览器本地解析，绝不上传云端。',
      },
      {
        title: '按场景选择 AI 人像精抠或纯色底极速替换',
        description:
          '复杂家居背景使用本地 MODNet FP16 智能抠图；已有干净蓝/红/白纯色底的旧证件照可切换“纯色底极速模式”，零模型下载秒级换底。',
      },
      {
        title: '微调边缘去污染并单张或三底色 ZIP 导出',
        description:
          '实时拖动边缘收缩、羽化与去溢色滑块检查发丝细节，可单张导出，也可一键生成白底/蓝底/红底三色合集 ZIP 备用。',
      },
    ],
    highlights: [
      {
        title: '前景色去污染：蓝底转白底告别蓝色发丝边',
        description:
          '普通抠图把蓝底或红底换成纯白时，头顶与肩部常留一圈显眼蓝红毛边。Moklu 通过估计原背景色并剥离前景溢色，让深色发丝干净贴合新底色。',
      },
      {
        title: '一键白/蓝/红三底色 ZIP 打包带走',
        description:
          '一次精修构图，同时输出纯白底、政务蓝底与标准红底三份高清电子照并打包成 ZIP，入职、社保、结婚登记与签证一次备齐。',
      },
      {
        title: '双引擎自由切换：AI 精抠与零下载纯色极速换底',
        description:
          '日常居家拍摄用本地 AI 模型准确分离背景；旧证件照已有纯色底则可开启纯色背景提取引擎，无需等待模型即可即时出图。',
      },
    ],
    faqs: [
      {
        question: '把原来的蓝底或红底证件照换成白底，边缘会有残留色边吗？',
        answer:
          '不会。Moklu 会自动估算原背景颜色并对半透明边缘执行前景色去污染（Color Decontamination），把发丝和衣领边缘沾染的蓝/红溢色剥离后再合成纯白底（#FFFFFF）。',
      },
      {
        question: '“一键白蓝红三底色 ZIP”包含哪些文件？',
        answer:
          '它会按您当前选定的证件照尺寸与构图，在本地一次性渲染纯白底、政务蓝底和证件红底三张高清成品，并自动打包为一个本地 ZIP 压缩包下载，无需重复操作三次。',
      },
      {
        question: '什么时候适合用“纯色底极速模式”，什么时候用“AI 抠图模式”？',
        answer:
          '在室内杂乱背景或光线不均的白墙前拍摄的照片建议使用本地 AI 抠图模式（MODNet FP16）；如果您手里已经是照相馆拍的均匀纯蓝/纯红/纯白底证件照，选纯色底极速模式即可瞬间换底。',
      },
      {
        question: '换底色时支持自定义底色色号或简历淡色渐变吗？',
        answer:
          '支持。除标准白、政务蓝、证件红和高级灰外，还内置职场简历常用的柔和淡蓝/淡灰渐变底色，并允许输入任意十六进制 HEX 色值精确匹配机构要求。',
      },
    ],
  },
  'id-photo-print-sheet': {
    navLabel: '六寸证件照排版',
    title: '免费六寸证件照排版冲印生成 (省下 ¥40 · 300DPI JPEG/PNG/PDF) | Moklu',
    metaDescription:
      '告别照相馆 ¥30-¥50 收费：一键将一寸 8 张、二寸 4 张或美签 2×2 寸 6 张满排至 300 DPI 六寸（4R）与 A4 冲印版，纯本地导出 JPEG/PNG/PDF，线上晒图约 ¥1 搞定。',
    badge: '300 DPI · 六寸 6张/8张满排 · JPEG/PNG/PDF',
    h1: '免费六寸（4R）与 A4 证件照冲印排版生成器',
    subtitle:
      '无需花 ¥30-¥50 去照相馆冲洗。按 300 DPI 真实毫米比例将一寸 8 张、二寸 4 张、护照 35×45mm 或美签 2×2 英寸 6 张满排到一张六寸（4R）相纸或 A4 PDF，本地导出 JPEG/PNG/PDF，网冲约 ¥1 印多张。',
    specTable: {
      heading: '六寸冲印排版规格与成本对比',
      subheading: '对比线下照相馆套餐与 Moklu 本地 300 DPI 六寸拼版网冲方案。',
      columns: ['对比项', '线下照相馆 / 实体冲印店', 'Moklu 六寸（4R）300 DPI 排版'],
      rows: [
        ['单次总花费', '¥30 - ¥50（通常仅给 4-8 张）', '约 ¥1 网冲（1 张六寸印多张）'],
        ['单张可排数量', '按套餐加价加印', '一寸 8 张 / 二寸 4 张 / 美签 2×2 寸 6 张满排'],
        ['精度与格式', '门店留存底片', '300 DPI（1200×1800px）JPEG / PNG / PDF'],
        ['人脸隐私安全', '需留存门店电脑或云端', '100% 浏览器本地合成，零上传'],
      ],
    },
    steps: [
      {
        title: '制作或直接导入已裁切好的证件照',
        description:
          '在同一工作台先完成本地抠图换底与尺寸裁切，或直接载入已有电子证件照切换到“冲印排版”标签页。',
      },
      {
        title: '选择六寸（满排/安全留白）或 A4 纸张并开启裁剪线',
        description:
          '美签 2×2 英寸自动按 3×2 满排 6 张并附带内部细虚线裁剪线，也可切换“安全留白模式”防止冲印机裁边；一寸自动 8 连版、二寸 4 连版。',
      },
      {
        title: '本地导出 300 DPI JPEG、PNG 或 A4 PDF 1.4',
        description:
          '下载兼容所有网店晒图与自助机的 300 DPI JPEG 或无损 PNG，或导出带精确物理页面尺寸的 A4 PDF 1.4 家用相片纸直打。',
      },
    ],
    highlights: [
      {
        title: '美签 2×2 寸 6 张满排 + 安全留白双模式切换',
        description:
          '六寸 4R 画布支持 3×2 无缝满排 6 张美签/护照 2×2 英寸照片并绘制内部虚线分割线，遇到强制裁边机器可一键切回安全留白布局。',
      },
      {
        title: '300 DPI JPEG / PNG / PDF 1.4 全格式本地直出',
        description:
          '新增 300 DPI JPEG 导出直连淘宝/拼多多网冲与便利店自助机，同时保留无损 PNG 与家用打印机 100% 原比例 A4 PDF 1.4。',
      },
      {
        title: '严格毫米级物理比例，零平台水印与广告边',
        description:
          '六寸 4R（102×152mm / 1200×1800px）与 A4（210×297mm / 2480×3508px）均按 300 DPI 精确计算，剪开后实测分毫不差。',
      },
    ],
    faqs: [
      {
        question: '一张标准六寸（4R / 102×152mm）相纸能排几张一寸、二寸或美签 2×2 寸照片？',
        answer:
          '在 300 DPI 真实物理比例下，六寸相纸支持美签 2×2 英寸（600×600px）满排 6 张（3×2 含内部裁剪虚线，亦可切换 2 张安全留白版）、标准一寸（25×35mm）8 张、二寸（35×49mm）4 张，以及申根/日韩 35×45mm 护照照 4 至 6 张。',
      },
      {
        question: '拿六寸排版图去淘宝网冲或实体照相馆晒图应该怎么下单不走样？',
        answer:
          '推荐直接导出 300 DPI JPEG 文件，在网冲页面选择普通的“标准 6 寸（4R）照片冲印”（而非高价证件照套餐），勾选“不裁剪 / 留白完整输出”并关闭自动调色，拿到后沿细裁剪线剪开即可。',
      },
      {
        question: '应该下载 JPEG、PNG 还是 A4 PDF 格式？',
        answer:
          '线上冲印小程序、淘宝晒图和线下自助照片机优先选 300 DPI JPEG（兼容性最广、几乎不拒收）；专业冲印店可选无损 300 DPI PNG；使用家用彩色打印机打相片纸时请选 A4 PDF 1.4 并设为“实际大小 100%”。',
      },
      {
        question: '满排模式和安全留白模式有什么区别？什么时候需要切换？',
        answer:
          '满排模式（Tight-Fit）让 6 张 2×2 英寸照片铺满 4×6 英寸画布，单张纸出片最多最省钱；如果你的冲印渠道会强制做无边距四周裁切，可切换安全留白模式（Safe-Margin）保留外圈白边避免切掉照片边缘。',
      },
    ],
  },
}
