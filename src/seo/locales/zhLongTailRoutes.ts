/**
 * [INPUT]: depends on LongTailRouteSlug and RouteCopy types from ../types.ts
 * [OUTPUT]: exports ZH_LONG_TAIL_ROUTES containing Simplified Chinese SEO copy and spec tables for ds-160-photo-tool, dv-lottery-photo-tool, compress-image-to-50kb, compress-image-to-100kb, and discord-emoji-resizer
 * [POS]: modular long-tail route-copy chunk for zh within src/seo/locales, spread into ZH_GROWTH_ROUTES by ./zhGrowthRoutes.ts to keep every file well under 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { LongTailRouteSlug, RouteCopy } from '../types.ts'

export const ZH_LONG_TAIL_ROUTES: Record<LongTailRouteSlug, RouteCopy> = {
  'ds-160-photo-tool': {
    navLabel: '美签 DS-160 照片',
    title: '免费美国签证 DS-160 照片在线制作 (600x600px, ≤240KB, 纯本地) | Moklu',
    metaDescription:
      '一键将人像裁剪为美签 DS-160 官方标准 600×600px、纯白底（#FFFFFF）且 ≤240KB 的 sRGB JPEG。100% 浏览器本地 AI 抠图，人脸照片零上传。',
    badge: '美签 DS-160 · 600×600px · ≤240KB',
    h1: '免费美国签证 DS-160 电子照片制作工具',
    subtitle:
      '自动裁剪为美签官方 600×600 像素正方形、本地 AI 换纯白底（#FFFFFF）并精准压缩至 240KB 以内标准 JPEG。全程浏览器本地运算，人脸照片绝不离开你的设备。',
    specTable: {
      heading: '美国签证（DS-160）官方电子照规格对照',
      subheading: '对照美国国务院 CEAC 网申系统硬性指标，打开页面即自动锁定参数。',
      columns: ['审核项目', '美国国务院官方规范', 'Moklu 自动预设'],
      rows: [
        ['像素尺寸', '正方形，600×600px 至 1200×1200px', '默认锁定 600×600px'],
        ['文件体积', '等于或小于 240 KB', '二分查找精准压缩 ≤ 240 KB'],
        ['文件格式', 'sRGB 色彩空间 JPEG（.jpg）', '标准 24 位 sRGB JPEG 导出'],
        ['背景颜色', '纯白或浅白背景，无杂物与明显阴影', '本地 AI 纯白换底（#FFFFFF）'],
        ['头部比例', '头顶至下巴占总高度 50% 至 69%', '内置人像比例对齐辅助线'],
      ],
    },
    steps: [
      {
        title: '拖入或粘贴正面清晰人像照片',
        description:
          '导入光线均匀的 JPG、PNG、WebP 或苹果 HEIC 正面照片。全部像素处理留在浏览器本机内存中，不上传任何服务器。',
      },
      {
        title: '核对 600×600px 头部比例与纯白底色',
        description:
          '对照 50%-69% 头高参考线居中微调，本地 MODNet FP16 发丝精抠自动将不均匀墙面替换为纯白背景（#FFFFFF）。',
      },
      {
        title: '确认全部合规绿标并下载 ≤240KB JPEG',
        description:
          '确认 600×600px、≤240KB、纯白底与 JPEG 徽章均为通过状态后无水印保存，直接上传 CEAC DS-160 官网。',
      },
    ],
    highlights: [
      {
        title: '内置 240KB 体积与压缩比双重平衡',
        description:
          '本地二分搜索画质严格守住 ≤240KB 上限，同时避免过度降质触发美签官网 20:1 压缩比拦截报错。',
      },
      {
        title: '发丝级纯白换底，拒绝头顶杂色毛边',
        description:
          'MODNet FP16 搭配导向滤波与前景色去污染算法，消除居家墙面偏色与阴影，自然过渡至 #FFFFFF 纯白底。',
      },
      {
        title: '纯浏览器离线处理，人脸生物信息零外泄',
        description:
          '模型首次加载缓存后即便断开 Wi-Fi 也能继续制作与导出，照片绝不经过任何第三方云端存储。',
      },
    ],
    faqs: [
      {
        question: '美签 DS-160 官网为什么总提示照片“压缩比过高”或“文件大小超限”？',
        answer:
          '美国国务院 CEAC 系统会直接驳回超过 240KB 或压缩比超过 20:1 的图片。Moklu 会通过本地二分搜索自动平衡 JPEG 编码质量，在严格低于 240KB 的前提下保留高清晰度，大幅提高一次过审率。',
      },
      {
        question: '在这里制作美签 DS-160 电子照片安全吗？人脸会上传服务器吗？',
        answer:
          '完全安全，因为你的照片根本没有上传到任何服务器。所有 AI 换白底、裁切与压缩都在本地浏览器通过 WebAssembly 和 Canvas 完成，页面加载后断开网络依然可以正常使用。',
      },
      {
        question: '美国签证 DS-160 照片可以戴眼镜或佩戴饰品吗？',
        answer:
          '不可以。美国签证照片严禁佩戴任何眼镜（除非持有医生签署的罕见医疗证明），拍摄时请保持面部受光均匀、双眼直视镜头、表情自然不露齿。',
      },
      {
        question: '电子照提交后，面签需要携带的 2×2 英寸纸质美签照怎么打印最省钱？',
        answer:
          '生成数字电子照后，可直接切换到六寸证件照排版工具（/zh/id-photo-print-sheet/），一键将 6 张美签 2×2 英寸照片满排到一张 300 DPI 标准六寸相纸上，网店晒图仅需约 1 元。',
      },
    ],
  },
  'dv-lottery-photo-tool': {
    navLabel: '美绿卡 DV 抽签照',
    title: '免费美国绿卡 DV 抽签照片制作工具 (600x600px, ≤240KB, 零上传) | Moklu',
    metaDescription:
      '几秒生成符合美国多元化移民签证（DV Lottery 绿卡抽签）官方标准的 600×600px 纯白底 ≤240KB 24 位 JPEG 照片。100% 浏览器本地处理，零上传免费无水印。',
    badge: 'DV 绿卡抽签 · 600×600px · ≤240KB',
    h1: '免费美国绿卡 DV 抽签照片生成工具',
    subtitle:
      '严格按照美国国务院 DV Lottery 多元化绿卡抽签规范，本地生成 600×600 像素、纯白底、≤240KB 的 24 位 sRGB JPEG 电子照片，免费无水印且绝不上传云端。',
    specTable: {
      heading: '美国绿卡 DV 抽签官方照片要求',
      subheading: '避免因格式、尺寸或过度修图导致抽签资格无效的核心技术指标。',
      columns: ['规格项', 'DV Lottery 官方要求', 'Moklu 自动预设'],
      rows: [
        ['像素尺寸', '600×600 像素（1:1 正方形）', '锁定 600×600px'],
        ['文件大小', '最大 240 KB', '自动压至 ≤ 240 KB'],
        ['格式与色彩', 'JPEG（.jpg），24 位 sRGB 彩色', '标准 24 位 JPEG 导出'],
        ['背景颜色', '纯白或浅白无花纹背景', '本地 AI 纯白背景（#FFFFFF）'],
        ['拍摄时效', '近 6 个月内新拍原图', '不篡改面部与 EXIF 特征'],
      ],
    },
    steps: [
      {
        title: '导入近 6 个月内拍摄的正面新照片',
        description:
          '选择在浅色墙面与均匀光线下拍摄的 JPG、PNG、WebP 或苹果 HEIC 原片，全程留在本地浏览器处理。',
      },
      {
        title: '按 600×600px 规范核对构图与背景',
        description:
          '借助头部对齐参考线居中裁切，仅做干净的纯白背景去阴影处理，绝不对五官轮廓做任何美颜变形。',
      },
      {
        title: '一键导出 ≤240KB 标准 24 位 JPEG',
        description:
          '核对上方全部绿色合规徽章后下载文件，直接上传至美国国务院 DV Program 报名官网。',
      },
    ],
    highlights: [
      {
        title: '自动解码苹果 HEIC 与 PNG 转标准 JPEG',
        description:
          '解决 iPhone 默认 HEIC 或截图 PNG 在 DV 官网直接报错的痛点，本地一步转成 24 位 sRGB JPEG。',
      },
      {
        title: '零美颜零换装，守住 DV 抽签反修图红线',
        description:
          '不提供任何瘦脸磨皮或 AI 贴图西装功能，完整保留真实肤色与五官细节，避免被官方算法判定违规修图。',
      },
      {
        title: '实时合规状态徽章，导出前一眼确认',
        description:
          '实时检测当前像素尺寸、输出 KB 体积、纯白底色与 JPEG 格式，任意参数偏离规范时即时提示。',
      },
    ],
    faqs: [
      {
        question: '美国绿卡 DV 抽签照片和美签 DS-160 照片的技术规格一样吗？',
        answer:
          '一致。两者均执行美国国务院数字照片规范：600×600 像素正方形彩色 JPEG，文件体积不超过 240KB，纯白或浅白背景且头部居中。',
      },
      {
        question: '给 DV 抽签照片做背景处理会不会导致中签审核被取消资格？',
        answer:
          '官方规定严禁通过数字修图改变人脸五官、肤色或头部轮廓。为获得最高稳妥度，建议在光线均匀的浅色纯白墙前实拍，仅用背景清理消除轻微暗影，切勿对脸部做任何美颜处理。',
      },
      {
        question: '为什么 iPhone 拍摄的 HEIC 照片上传 DV 抽签官网总是被拒？',
        answer:
          'DV 报名官网仅接受标准 .jpg / .jpeg 格式。Moklu 会在你的浏览器本地自动解码 iPhone HEIC 或 PNG 照片，并输出符合要求的 24 位 sRGB JPEG。',
      },
      {
        question: '今年参加 DV 抽签可以复用去年报过名或旧护照上的照片吗？',
        answer:
          '绝对不可以。美国国务院系统会自动比对往年历史提交记录，复用旧照或使用拍摄超过 6 个月的照片会直接导致该年度抽签资格作废。',
      },
    ],
  },
  'compress-image-to-50kb': {
    navLabel: '压缩图片到 50KB',
    title: '免费在线将图片压缩到 50KB 以内（公考/教资/报名照专用·纯本地）| Moklu',
    metaDescription:
      '浏览器本地二分查找画质，将 JPG、PNG、WebP 精准压缩到 50KB 以内。专为国考/省考/教资报名照、社保电子照与手写电子签名设计，零上传无水印支持批量打包。',
    badge: '严格 ≤50KB · 公考/教资/电子签名',
    h1: '在线将图片精准压缩到 50KB 以内',
    subtitle:
      '告别反复拉滑块试体积。一键将公考、教资、社保报名照片与电子签名扫描件在浏览器本地精准压缩至 50KB 以内，画面清晰不模糊，证件照绝不上传服务器。',
    specTable: {
      heading: '国内常见 50KB 图片上限场景参考',
      subheading: '针对考试报名与政务核验严苛字节上限的推荐导出方案。',
      columns: ['常见 50KB 限制场景', '典型体积要求', '推荐导出格式'],
      rows: [
        ['国考 / 省考 / 教资报名照片', '20KB - 50KB', 'JPEG (.jpg)'],
        ['电子签名 / 个人印章扫描件', '10KB - 50KB', 'JPEG (.jpg)'],
        ['社保卡 / 职称评审 / 校园网申头像', '≤ 50KB', 'JPEG (.jpg)'],
        ['政务旧系统附件 / 社区论坛头像', '≤ 50KB', 'JPEG 或 WebP'],
      ],
    },
    steps: [
      {
        title: '拖入超标的报名照、寸照或签名图',
        description:
          '支持单张或批量导入 JPG、PNG、WebP、HEIC 图片，全部留在浏览器本机内存处理，零上传等待。',
      },
      {
        title: '自动二分查找 ≤50KB 最高清晰画质',
        description:
          '页面默认锁定 50KB 目标上限，本地循环探测最优压缩质量，在守住 50KB 红线的同时尽量保留细节。',
      },
      {
        title: '确认绿色 ≤50KB 达标徽章并导出',
        description:
          '核对实际输出 KB 体积后单张保存或一键本地打包 ZIP，无水印且无每日次数限制。',
      },
    ],
    highlights: [
      {
        title: '确定性二分查找，拒绝盲猜画质滑块',
        description:
          '自动逼近 50KB 以内最清晰的编码质量，比随意压到低画质更锐利，人像五官和手写笔画依然清晰可辨。',
      },
      {
        title: '公考报名照可锁定像素宽高防变形',
        description:
          '若报名系统同时限制像素尺寸（如 295×413px）与 50KB 体积，可开启保持尺寸选项；普通高清大图则支持智能微缩确保必达标。',
      },
      {
        title: '敏感报名照与签名扫描件 100% 本地保密',
        description:
          '断网也能正常运行，所有压缩都在本地浏览器完成，关闭网页即彻底释放内存。',
      },
    ],
    faqs: [
      {
        question: 'Moklu 是如何把照片精准压缩到 50KB 以下又尽量不糊的？',
        answer:
          '不同于手动乱试滑块，Moklu 在你的浏览器本地运行自动化二分查找压缩循环，测试多档画质（超大原图必要时配合温和等比缩放），直到图片刚好落在 50KB 以下且保留最高清晰度。',
      },
      {
        question: '可以一次批量把多张照片或签名图同时压到 50KB 以内吗？',
        answer:
          '可以。直接一次拖入多张 JPG、PNG 或 WebP 文件，全部在本地并行压缩，完成后可逐张下载或一键保存为 ZIP 压缩包，不限次数。',
      },
      {
        question: '为什么有些 PNG 照片很难直接压到 50KB 以下？',
        answer:
          'PNG 属于无损压缩格式，对色彩丰富的人像照片或扫描件体积天生较大。遇到严格的 50KB 报名上限时，将输出格式切换为 JPEG 即可轻松达标且观感清晰。',
      },
      {
        question: '国考或教资报名要求固定像素宽高且 ≤50KB 时怎么设置？',
        answer:
          '先按考试要求的像素尺寸裁切好照片，再开启“保持原始尺寸”开关并选择 JPEG 输出，Moklu 会在不改动宽高的前提下寻找刚好低于 50KB 的最高画质。',
      },
    ],
  },
  'compress-image-to-100kb': {
    navLabel: '压缩图片到 100KB',
    title: '免费在线将图片压缩到 100KB 以内（简历/网申/博客 WebP·纯本地）| Moklu',
    metaDescription:
      '在浏览器本地一键将 JPG、PNG、WebP 图片精准压缩到 100KB 以下，适配求职简历证件照、高校网申表单、博客 SEO 配图与实名 KYC 扫描件，零上传无水印。',
    badge: '严格 ≤100KB · 零上传 · 即时出图',
    h1: '在线将图片精准压缩到 100KB 以内',
    subtitle:
      '一键将求职证件照、网申材料、博客配图与 KYC 实名扫描件压缩至 100KB 以下。100% 浏览器本地内存运行，无需登录、无水印、隐私零外泄。',
    specTable: {
      heading: '为什么经常卡 100KB？（高频场景指南）',
      subheading: '兼顾文字可读性与极速加载的 100KB 黄金体积参考。',
      columns: ['高频使用场景', '为什么卡 100KB？', '推荐导出设置'],
      rows: [
        ['求职简历照与校招网申表单', 'HR 招聘系统与高校网申常见硬性上限', 'JPEG, ≤ 100KB'],
        ['个人博客与 SEO 官网配图', '降低首屏带宽并显著提升 LCP 速度', 'WebP, ≤ 100KB'],
        ['邮件签名图与 EDM 订阅通讯', '避免邮件客户端折叠截断与加载缓慢', 'JPEG/PNG, ≤ 100KB'],
        ['银行 / 政务 KYC 实名证件扫描', '线上核验接口常见单图体积封顶', 'JPEG, ≤ 100KB'],
      ],
    },
    steps: [
      {
        title: '添加简历照片、博客配图或证件扫描件',
        description:
          '直接拖拽或粘贴 JPG、PNG、WebP、HEIC 文件，全部在你的设备内存中处理，绝不触碰云端。',
      },
      {
        title: '按场景选择 JPEG（网申/KYC）或 WebP（博客）',
        description:
          '本页已预设 100KB 目标上限，本地二分搜索自动锁定清晰度最高且严格小于 100KB 的编码结果。',
      },
      {
        title: '核对绿色 ≤100KB 徽章并无水印保存',
        description:
          '单张即时下载或批量打包本地 ZIP，关闭标签页后内存自动清空。',
      },
    ],
    highlights: [
      {
        title: '100KB 轻松保留清晰文字与人像细节',
        description:
          '通过智能 JPEG 与 WebP 码率控制，100KB 足以让简历寸照、学历扫描件和表格截图保持锐利易读。',
      },
      {
        title: '一键转 WebP 提速博客与独立站 LCP',
        description:
          '将几 MB 的文章头图与产品配图批量瘦身至 100KB 以内 WebP，直接改善网页首屏加载体验与 SEO 评分。',
      },
      {
        title: '纯本地内存压缩，严守实名证件隐私',
        description:
          '银行 KYC 材料、学历证明与个人简历照绝不上传第三方服务器，安全且零排队等待。',
      },
    ],
    faqs: [
      {
        question: '把带文字的证件扫描件或截图压到 100KB，字迹会变糊看不清吗？',
        answer:
          '不会。在智能 JPEG 或 WebP 二分压缩下，100KB 足够保留清晰的证件编号、表格文字和人像细节，Moklu 会在不突破 100KB 红线的前提下尽量保留最高画质。',
      },
      {
        question: '压缩简历照片或实名认证文件时，图片会上传到云端服务器吗？',
        answer:
          '绝不会。所有图像解码与重压缩均在你本地浏览器的内存中运行，关闭浏览器标签页后文件数据即彻底清除。',
      },
      {
        question: '如果对方系统要求的上限不是 100KB，而是 50KB 或 200KB 怎么办？',
        answer:
          '可以直接切换到压缩到 50KB（/zh/compress-image-to-50kb/）、压缩到 200KB（/zh/compress-image-to-200kb/）或通用图片压缩工具（/zh/compress-image/）自定义任意目标 KB 值。',
      },
      {
        question: '压到 100KB 时，求职网申和博客配图分别选 JPEG 还是 WebP 更合适？',
        answer:
          '求职网申、高校表单、邮件签名和银行 KYC 核验建议选兼容性最高的 JPEG（.jpg）；个人博客、文档站和官网宣传图建议选 WebP，同为 100KB 细节更锐利且有利于 LCP。',
      },
    ],
  },
  'discord-emoji-resizer': {
    navLabel: 'Discord 表情缩放',
    title: 'Discord 表情尺寸缩放工具 (128x128px, <256KB 透明 PNG·免费本地) | Moklu',
    metaDescription:
      '一键将任意图片缩放到 Discord 自定义表情标准 128×128px 并控制在 256KB 以内，完整保留透明 PNG 背景，支持一键本地去除纯色底。100% 免费零上传。',
    badge: '128×128px · 透明 PNG · <256KB',
    h1: 'Discord 表情尺寸缩放工具（128×128px · 小于 256KB）',
    subtitle:
      '自动将头像、梗图或插画调整为 Discord 推荐的 128×128 像素并控制在 256KB 上限以内，完整保留 PNG 透明背景，并支持一键本地去除纯色底。',
    specTable: {
      heading: 'Discord 官方表情、图标与贴纸规格上限',
      subheading: '服务器自定义素材一次上传通过的官方尺寸与体积限制。',
      columns: ['素材类型', '官方推荐尺寸', '体积硬上限', '支持格式'],
      rows: [
        ['自定义静态表情（Emoji）', '128×128 px', '< 256 KB', 'PNG, JPG'],
        ['服务器图标（Server Icon）', '512×512 px', '< 10 MB', 'PNG, JPG, GIF'],
        ['Discord 贴纸（Sticker）', '320×320 px', '< 512 KB', 'PNG, APNG'],
      ],
    },
    steps: [
      {
        title: '拖入表情原图、二次元头像或梗图',
        description:
          '支持 PNG、JPG、WebP 与 HEIC 图片。上传后自动锁定 128×128px 目标尺寸，不会被原图分辨率覆盖。',
      },
      {
        title: '保留透明通道或一键本地去除纯色底',
        description:
          '原本透明的 PNG 表情直接无损保留 Alpha 透明通道；若是白底或纯色背景贴图，可勾选“去除纯色背景”一键变透明。',
      },
      {
        title: '确认 <256KB 绿标并导出上传 Discord',
        description:
          '检查 128×128px、透明 PNG 与 <256KB 实时徽章全部通过后立即下载，秒传频道服务器。',
      },
    ],
    highlights: [
      {
        title: '预设 128×128px，聊天框与高分屏都锐利',
        description:
          '尽管 Discord 聊天中以 32×32px 显示，按官方推荐 128×128px 上传可确保 Retina 视网膜屏与放大预览依旧清晰不糊。',
      },
      {
        title: '完整保留透明 PNG + 一键去纯色底',
        description:
          '默认完整保留 PNG 透明背景不发黑，并提供可选的一键本地纯色背景抠除开关，轻松把白底表情包做成透明贴图。',
      },
      {
        title: '剥离冗余元数据，稳稳控制在 256KB 内',
        description:
          '浏览器 Canvas 重编码自动清理冗余 EXIF 与色彩配置块，告别 Discord 256KB 报错拦截。',
      },
    ],
    faqs: [
      {
        question: '为什么上传表情时 Discord 总提示“文件不能大于 256.0 kb”？',
        answer:
          'Discord 对所有服务器自定义表情设置了严格的 256KB 体积封顶。即使只有 128×128px，如果原图携带过多元数据或未优化调色板也可能超标。Moklu 会清理冗余信息并优化 PNG 导出，稳稳低于 256KB。',
      },
      {
        question: '缩放成 128×128px 后会保留透明 PNG 背景吗？白底图能抠透明吗？',
        answer:
          '会的。Moklu 默认完整保留 PNG 透明通道；如果你的素材带有一圈纯白或纯色背景，只要勾选工作台里的“去除纯色背景”开关，即可在本地一键抠成透明 PNG。',
      },
      {
        question: 'Discord 表情在聊天里那么小，为什么推荐按 128×128px 上传？',
        answer:
          '虽然聊天行内通常按 32×32px 渲染，但在手机高分屏、Retina 屏幕以及单独发送大表情或悬停预览时，128×128px 能保留清晰的线条与边缘质感。',
      },
      {
        question: '能用这个工具顺便调整 Discord 服务器图标（512×512）或贴纸（320×320）吗？',
        answer:
          '可以。本页默认锁定 128×128px 方便直接做自定义表情，你也可以直接在宽高框输入 512×512px 制作服务器图标或输入 320×320px 制作静态 PNG 贴纸，或前往图片缩放工具（/zh/resize-image/）。',
      },
    ],
  },
}
