/**
 * [INPUT]: none (leaf 4-locale dictionary and manifest metadata resolver for TemplatesModal)
 * [OUTPUT]: exports StudioTemplatesModalDictionary, EN/ZH/JA/KO_TEMPLATES_MODAL, TemplateManifestI18nEntry, resolveLocalizedTemplateMeta, and matchesTemplateSearch
 * [POS]: dedicated TemplatesModal i18n module within src/i18n/locales keeping every Studio locale dictionary well under the 800-line ceiling
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

export type TemplateLocaleKey = 'en' | 'zh' | 'ja' | 'ko'

export interface TemplateManifestLocalizedMeta {
  name?: string
  description?: string
  category?: string
}

export interface TemplateManifestI18nEntry {
  name: string
  description: string
  category?: string
  i18n?: Partial<Record<TemplateLocaleKey, TemplateManifestLocalizedMeta>>
}

export interface ResolvedTemplateManifestMeta {
  displayName: string
  displayDescription: string
  displayCategory?: string
}

export interface StudioTemplatesModalDictionary {
  title: string
  closeAria: string
  exportTitle: string
  importTitle: string
  footerHintPrefix: string
  footerHintSuffix: string
  exportIntroPrefix: string
  exportIntroSuffix: string
  nameRequired: string
  namePlaceholder: string
  category: string
  categoryPlaceholder: string
  description: string
  downloadTemplate: string
  loading: string
  loadFailed: string
  emptyTitle: string
  applyModeLegend: string
  layoutModeTitle: string
  layoutModeDesc: string
  styleOnlyTitle: string
  styleOnlyDesc: string
  restyleLegend: string
  restyleBg: string
  restyleBgDesc: string
  restyleFrame: string
  restyleFrameDesc: string
  restyleText: string
  restyleTextDesc: string
  selectOneWarning: string
  searchLabel: string
  searchPlaceholder: string
  allCategories: string
  noMatches: string
  slideCountOne: string
  slideCountOther: string
  applying: string
  applyStyleKeepLayers: string
  useOnCurrentCanvas: string
  applyLayoutTitle: string
  applyAppearanceTitle: string
  addSlidesToProject: string
  singleSlideOnlyError: string
  replaceCanvasConfirm: string
  applyFailedError: string
  importFailedError: string
}

/* ─── localized manifest metadata helpers ─────────────────────── */

export function resolveLocalizedTemplateMeta(
  entry: TemplateManifestI18nEntry,
  locale: TemplateLocaleKey,
): ResolvedTemplateManifestMeta {
  const locMeta = entry.i18n?.[locale]
  return {
    displayName: locMeta?.name || entry.name,
    displayDescription: locMeta?.description || entry.description,
    displayCategory: locMeta?.category || entry.category,
  }
}

export function matchesTemplateSearch(
  entry: TemplateManifestI18nEntry,
  locale: TemplateLocaleKey,
  normalizedSearch: string,
): boolean {
  if (!normalizedSearch) return true
  const { displayName, displayDescription, displayCategory } = resolveLocalizedTemplateMeta(entry, locale)
  return [
    displayName,
    displayDescription,
    displayCategory,
    entry.name,
    entry.description,
    entry.category,
  ].some((value) => value?.toLocaleLowerCase().includes(normalizedSearch))
}

/* ─── 4-locale TemplatesModal dictionaries ────────────────────── */

export const EN_TEMPLATES_MODAL: StudioTemplatesModalDictionary = {
  title: 'Templates',
  closeAria: 'Close templates',
  exportTitle: 'Export current project as a template',
  importTitle: 'Import a .template.json file',
  footerHintPrefix: 'Add templates to ',
  footerHintSuffix: ' to include them in the gallery',
  exportIntroPrefix: 'Export the current project as a shareable ',
  exportIntroSuffix: ' file. Screenshots and asset references are removed so each user can add their own.',
  nameRequired: 'Name *',
  namePlaceholder: 'e.g. Minimal Hero',
  category: 'Category',
  categoryPlaceholder: 'minimal, bold…',
  description: 'Description',
  downloadTemplate: 'Download .template.json',
  loading: 'Loading templates…',
  loadFailed: 'Failed to load templates',
  emptyTitle: 'No bundled templates yet',
  applyModeLegend: 'Apply template to current canvas',
  layoutModeTitle: 'Use template layout',
  layoutModeDesc:
    'New frame and composition. Keeps your main screenshot; replaces existing text and decorations.',
  styleOnlyTitle: 'Style only · keep content',
  styleOnlyDesc:
    'New colors, typography and frame effects. Keeps every layer, screenshot and its position.',
  restyleLegend: 'Choose what to restyle',
  restyleBg: 'Background',
  restyleBgDesc: 'Gradient, accents and texture',
  restyleFrame: 'Frame effects',
  restyleFrameDesc: 'Shadow and screen border; keeps device model',
  restyleText: 'Text style',
  restyleTextDesc: 'Font, weight and base color; keeps wording',
  selectOneWarning: 'Select at least one style option to continue.',
  searchLabel: 'Search templates',
  searchPlaceholder: 'Name, description or category',
  allCategories: 'All categories',
  noMatches: 'No matching templates. Try another search or category.',
  slideCountOne: '{count} slide',
  slideCountOther: '{count} slides',
  applying: 'Applying…',
  applyStyleKeepLayers: 'Apply style · keep layers',
  useOnCurrentCanvas: 'Use on current canvas',
  applyLayoutTitle: 'Use template composition, preserving the main screenshot',
  applyAppearanceTitle: 'Change appearance without replacing any content or geometry',
  addSlidesToProject: '+ Add slides to project',
  singleSlideOnlyError: 'Choose a single-slide canvas before applying a style.',
  replaceCanvasConfirm:
    'Apply this template? Existing text and decorations will be replaced, but your screenshot will be preserved.',
  applyFailedError: 'Unable to apply template.',
  importFailedError: 'Could not read template file.',
}

export const ZH_TEMPLATES_MODAL: StudioTemplatesModalDictionary = {
  title: '模板库',
  closeAria: '关闭模板库',
  exportTitle: '将当前项目导出为可复用模板',
  importTitle: '导入 .template.json 模板文件',
  footerHintPrefix: '将模板放入 ',
  footerHintSuffix: ' 即可在模板库中展示',
  exportIntroPrefix: '将当前项目导出为可分享的 ',
  exportIntroSuffix: ' 文件。截图与素材引用会自动剥离，方便他人套用版式。',
  nameRequired: '模板名称 *',
  namePlaceholder: '例如：极简首屏',
  category: '分类',
  categoryPlaceholder: '例如：SaaS、多设备…',
  description: '简介',
  downloadTemplate: '下载 .template.json',
  loading: '正在加载模板…',
  loadFailed: '模板加载失败',
  emptyTitle: '暂无内置模板',
  applyModeLegend: '应用到当前画布方式',
  layoutModeTitle: '套用模板完整版式',
  layoutModeDesc: '应用新边框与排版，保留你的主截图，替换原有文字与装饰。',
  styleOnlyTitle: '仅套用风格 · 保留内容',
  styleOnlyDesc: '更新配色、字体与阴影质感，完整保留所有图层、截图与位置。',
  restyleLegend: '选择要更新的样式项',
  restyleBg: '背景',
  restyleBgDesc: '渐变、柔光与纹理',
  restyleFrame: '外框质感',
  restyleFrameDesc: '阴影与边框，保持原机型',
  restyleText: '文字样式',
  restyleTextDesc: '字体、字重与基础色，保留原文字',
  selectOneWarning: '请至少勾选一项样式选项。',
  searchLabel: '搜索模板',
  searchPlaceholder: '搜索名称、描述或分类',
  allCategories: '全部分类',
  noMatches: '未找到匹配模板，请尝试其他关键词或分类。',
  slideCountOne: '{count} 张画布',
  slideCountOther: '{count} 张画布',
  applying: '应用中…',
  applyStyleKeepLayers: '应用风格 · 保留图层',
  useOnCurrentCanvas: '应用到当前画布',
  applyLayoutTitle: '使用模板排版构图，同时保留当前主截图',
  applyAppearanceTitle: '仅更换视觉外观，不替换任何内容或几何排版',
  addSlidesToProject: '+ 追加到当前项目',
  singleSlideOnlyError: '应用样式前请先切换到单页画布。',
  replaceCanvasConfirm: '确认套用此模板？现有文字和装饰图层将被替换，你的主截图会保留。',
  applyFailedError: '无法套用该模板。',
  importFailedError: '无法读取该模板文件。',
}

export const JA_TEMPLATES_MODAL: StudioTemplatesModalDictionary = {
  title: 'テンプレート',
  closeAria: 'テンプレートを閉じる',
  exportTitle: '現在のプロジェクトをテンプレートとして書き出し',
  importTitle: '.template.json ファイルを読み込み',
  footerHintPrefix: 'テンプレートを ',
  footerHintSuffix: ' に追加するとギャラリーに表示されます',
  exportIntroPrefix: '現在のプロジェクトを共有可能な ',
  exportIntroSuffix:
    ' ファイルとして書き出します。スクリーンショットと素材参照は自動で除外されるため、各自の素材を差し替えて使えます。',
  nameRequired: '名前 *',
  namePlaceholder: '例：ミニマルヒーロー',
  category: 'カテゴリ',
  categoryPlaceholder: '例：SaaS、マルチデバイス…',
  description: '説明',
  downloadTemplate: '.template.json をダウンロード',
  loading: 'テンプレートを読み込み中…',
  loadFailed: 'テンプレートの読み込みに失敗しました',
  emptyTitle: '同梱テンプレートがありません',
  applyModeLegend: '現在のキャンバスへの適用方法',
  layoutModeTitle: 'テンプレートのレイアウトを使用',
  layoutModeDesc: '新しい枠と構成を適用。メインスクショは保持し、既存の文字と装飾を置き換えます。',
  styleOnlyTitle: 'スタイルのみ適用 · 内容を保持',
  styleOnlyDesc: '配色・フォント・枠効果のみ更新。全レイヤー、スクショ、配置をそのまま維持します。',
  restyleLegend: '更新するスタイル項目を選択',
  restyleBg: '背景',
  restyleBgDesc: 'グラデーション・アクセント・質感',
  restyleFrame: '枠エフェクト',
  restyleFrameDesc: '影と縁取り（端末モデルは維持）',
  restyleText: 'テキストスタイル',
  restyleTextDesc: 'フォント・太さ・基本色（文言は維持）',
  selectOneWarning: '続行するには 1 つ以上のスタイル項目を選択してください。',
  searchLabel: 'テンプレート検索',
  searchPlaceholder: '名前・説明・カテゴリ',
  allCategories: 'すべてのカテゴリ',
  noMatches: '該当するテンプレートがありません。',
  slideCountOne: '{count} スライド',
  slideCountOther: '{count} スライド',
  applying: '適用中…',
  applyStyleKeepLayers: 'スタイル適用 · レイヤー維持',
  useOnCurrentCanvas: '現在のキャンバスに適用',
  applyLayoutTitle: 'メインスクリーンショットを保持したままテンプレート構成を適用',
  applyAppearanceTitle: '内容や配置を変えずに見た目のみを変更',
  addSlidesToProject: '+ プロジェクトへスライド追加',
  singleSlideOnlyError: 'スタイルを適用する前に、単一スライドのキャンバスを選択してください。',
  replaceCanvasConfirm:
    'このテンプレートを適用しますか？既存のテキストと装飾は置き換えられますが、スクリーンショットは保持されます。',
  applyFailedError: 'テンプレートを適用できませんでした。',
  importFailedError: 'テンプレートファイルを読み込めませんでした。',
}

export const KO_TEMPLATES_MODAL: StudioTemplatesModalDictionary = {
  title: '템플릿',
  closeAria: '템플릿 닫기',
  exportTitle: '현재 프로젝트를 템플릿으로 내보내기',
  importTitle: '.template.json 파일 가져오기',
  footerHintPrefix: '템플릿을 ',
  footerHintSuffix: ' 에 추가하면 갤러리에 표시됩니다',
  exportIntroPrefix: '현재 프로젝트를 공유 가능한 ',
  exportIntroSuffix:
    ' 파일로 내보냅니다. 스크린샷과 에셋 참조는 자동으로 제거되어 각자의 이미지를 넣어 활용할 수 있습니다.',
  nameRequired: '이름 *',
  namePlaceholder: '예: 미니멀 히어로',
  category: '카테고리',
  categoryPlaceholder: '예: SaaS, 멀티 디바이스…',
  description: '설명',
  downloadTemplate: '.template.json 다운로드',
  loading: '템플릿 불러오는 중…',
  loadFailed: '템플릿을 불러오지 못했습니다',
  emptyTitle: '기본 템플릿이 없습니다',
  applyModeLegend: '현재 캔버스 적용 방식',
  layoutModeTitle: '템플릿 레이아웃 사용',
  layoutModeDesc: '새 프레임과 구도를 적용합니다. 메인 스크린샷은 유지하고 기존 텍스트·장식을 교체합니다.',
  styleOnlyTitle: '스타일만 적용 · 내용 유지',
  styleOnlyDesc: '색상·글꼴·프레임 효과만 업데이트하며 모든 레이어, 스크린샷, 위치를 유지합니다.',
  restyleLegend: '변경할 스타일 항목 선택',
  restyleBg: '배경',
  restyleBgDesc: '그라디언트, 포인트, 질감',
  restyleFrame: '프레임 효과',
  restyleFrameDesc: '그림자와 테두리(기기 모델 유지)',
  restyleText: '텍스트 스타일',
  restyleTextDesc: '글꼴, 굵기, 기본색(문구 유지)',
  selectOneWarning: '계속하려면 스타일 옵션을 하나 이상 선택하세요.',
  searchLabel: '템플릿 검색',
  searchPlaceholder: '이름, 설명 또는 카테고리',
  allCategories: '모든 카테고리',
  noMatches: '일치하는 템플릿이 없습니다.',
  slideCountOne: '{count}장 슬라이드',
  slideCountOther: '{count}장 슬라이드',
  applying: '적용 중…',
  applyStyleKeepLayers: '스타일 적용 · 레이어 유지',
  useOnCurrentCanvas: '현재 캔버스에 적용',
  applyLayoutTitle: '메인 스크린샷을 유지하면서 템플릿 구성을 적용',
  applyAppearanceTitle: '콘텐츠나 배치를 바꾸지 않고 스타일만 변경',
  addSlidesToProject: '+ 프로젝트에 슬라이드 추가',
  singleSlideOnlyError: '스타일을 적용하기 전에 단일 슬라이드 캔버스를 선택하세요.',
  replaceCanvasConfirm:
    '이 템플릿을 적용할까요? 기존 텍스트와 장식은 교체되지만 스크린샷은 유지됩니다.',
  applyFailedError: '템플릿을 적용할 수 없습니다.',
  importFailedError: '템플릿 파일을 읽을 수 없습니다.',
}
