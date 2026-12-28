/**
 * [INPUT]: depends on ExtendedLocaleBundle type from ../../types.ts
 * [OUTPUT]: exports JA_EXTENDED_LOCALE containing Japanese /ja/tools/ directory UI labels and full SEO RouteCopy for tools and perler-bead-pattern-generator
 * [POS]: lazy-loaded Japanese extended locale chunk within src/seo/locales/extended, dynamically imported only on /ja/tools/ and extended tool routes (eagerly loaded in SSR/Node/Vitest)
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { ExtendedLocaleBundle } from '../../types.ts'

export const JA_EXTENDED_LOCALE: ExtendedLocaleBundle = {
  code: 'ja',
  directoryUi: {
    searchPlaceholder: '用途・形式・ブランドで検索（例: ビーズ、Perler、HEIC、PDF、証明写真）...',
    searchAriaLabel: 'Moklu のツールを検索',
    clearSearch: '検索をクリア',
    clearFilters: '絞り込みをリセット',
    emptyTitle: '該当するローカルツールが見つかりません',
    emptyDescription: '別のキーワードを入力するか、カテゴリ絞り込みを解除して全ツールを表示してください。',
    resultsCountLabel: '件のツール',
    categoryAll: 'すべて',
    categoryExtended: '拡張・クリエイティブ',
    categoryMockups: 'モックアップ',
    categoryMergeSplit: '結合・分割',
    categoryOptimizeResize: '圧縮・リサイズ',
    categoryAnnotateId: '注釈・証明写真',
    extendedSectionHeading: '拡張・クリエイティブツール',
    extendedSectionSubheading:
      'アイロンビーズ図案などクラフト・制作向けの専用ローカルアプリ。普段の主要バーをすっきり保ったまま利用できます。',
    coreSectionHeading: '主要画像・モックアップツール',
    coreSectionSubheading:
      'スクショ枠合成、画像結合、分割、圧縮、リサイズ、画像注釈、証明写真、身分証透かしをブラウザ内で完結。',
    openToolCta: 'ツールを開く',
    localBadge: '完全ローカル',
    extendedBadge: '拡張ツール',
    backToAllTools: 'すべてのツール',
    studioCardTitle: 'Moklu Studio 多層レイヤー編集',
    studioCardDescription:
      '複数端末のストア画像、見出し文字、メッシュ背景、多言語スライドを Konva キャンバスで一括デザインできます。',
    popularPresetsHeading: '人気の用途プリセット',
  },
  routes: {
    tools: {
      navLabel: '全ツール一覧',
      title: 'Moklu ローカル画像＆クリエイティブツール一覧ディレクトリ | 完全無料',
      metaDescription:
        'Moklu の完全ブラウザ内ツールを一覧検索。アイロンビーズ図案メーカー（Perler / Hama / Artkal / MARD 221）、モックアップ、画像結合、カルーセル分割、HEIC 圧縮、証明写真、Moklu Studio を網羅。',
      badge: '全ツール一覧 · 完全ローカル',
      h1: 'Moklu ローカル画像＆クリエイティブツール一覧',
      subtitle:
        '主要画像ツールから拡張クリエイティブアプリまで、すべてサーバー送信ゼロのブラウザ内処理で検索・起動できます。',
      steps: [
        {
          title: 'キーワードやカテゴリで絞り込み',
          description:
            '拡張・クリエイティブ、モックアップ、結合・分割、圧縮・リサイズ、注釈・証明写真から瞬時に探せます。',
        },
        {
          title: '登録不要でそのままワークスペースを起動',
          description:
            '各カードをクリックすると用途別プリセット済みのローカルツールが開き、すぐに画像を読み込めます。',
        },
        {
          title: 'ローカル書き出し、または Studio へ連携',
          description:
            'PNG・JPEG・WebP・複数ページ A4 PDF・CSV・ZIP を端末内で生成し、必要に応じて Moklu Studio で仕上げられます。',
        },
      ],
      highlights: [
        {
          title: '主要ツールと拡張アプリを明快に整理',
          description:
            '毎日使う 8 つの基本ツールを高速に保ちつつ、アイロンビーズ図案などの専用アプリを迷わず見つけられます。',
        },
        {
          title: '即時クライアント内検索・カテゴリフィルタ',
          description:
            'ファイル形式やブランド名でリアルタイム絞り込みが可能。検索語が外部サーバーへ送られることはありません。',
        },
        {
          title: '一貫したゼロアップロード設計',
          description:
            '主要・拡張を問わず全ツールが HTML5 Canvas とオンデマンドのローカル WASM で動作し、画像データは端末外に出ません。',
        },
      ],
      faqs: [
        {
          question: 'Moklu の主要ツールと拡張ツールの違いは何ですか？',
          answer:
            '主要ツールは 8 タブのクイック作業台に並ぶ日常の画像処理機能です。拡張ツールはアイロンビーズ図案メーカーのように専用キャンバスと専門機能を持つクリエイティブアプリで、独立画面として提供しています。',
        },
        {
          question: '全ツール一覧にある拡張アプリもサーバーへ画像を送信しませんか？',
          answer:
            'はい。拡張アプリも主要ツールと同じ 100% ブラウザ内処理で設計されており、色変換・図案 PDF 作成・ローカル背景切り抜きまですべて端末メモリ内で完結します。',
        },
        {
          question: 'ディレクトリに掲載されているツールはすべて無料で使えますか？',
          answer:
            'はい。主要ツールも拡張クリエイティブツールもアカウント登録不要・無料で利用でき、標準書き出しに強制透かしは入りません。',
        },
        {
          question: '拡張ツールの作業画面から全ツール一覧に戻るにはどうすればよいですか？',
          answer:
            '拡張ツール上部の「すべてのツール」リンク、またはヘッダーの「その他」メニューからいつでもディレクトリへ戻れます。',
        },
      ],
    },
    'perler-bead-pattern-generator': {
      navLabel: 'アイロンビーズ図案メーカー',
      title: '無料アイロンビーズ図案メーカー（Perler / Hama / Artkal / MARD 221 対応）| Moklu',
      metaDescription:
        '写真をパーラービーズ（Perler）・ハマビーズ（Hama）・Artkal・MARD 221 のアイロンビーズ図案へローカル変換。OKLab 知覚色マッチング、背景除去、ドット編集、プレート自動分割 A4 PDF 図案、色別リスト CSV を完全ブラウザ内で生成。',
      badge: 'アイロンビーズ図案 · 完全ローカル',
      h1: '無料アイロンビーズ図案メーカー（Perler / Hama / Artkal / MARD）',
      subtitle:
        '写真やイラストから Perler・Hama・Artkal・MARD 221 のビーズ図案と印刷用プレート分割 A4 PDF をローカル作成。',
      specTable: {
        heading: '対応アイロンビーズブランド色見本＆プレート仕様',
        subheading:
          '主要 4 ブランドの公開色見本を内蔵し、OKLab 知覚色差マッチング・欠品色除外・複数プレート自動分割に対応します。',
        columns: ['ビーズブランド', '初期プレートサイズ', '主なビーズ径と用途'],
        rows: [
          ['Perler', '29 × 29 マス', '5mm ミディビーズ、定番パーラービーズの正方形プレート向け'],
          ['MARD 221', '52 × 52 マス', '2.6mm ミニビーズ（透明 H1 除外）、高精細な人物・イラスト図案向け'],
          ['Hama', '29 × 29 マス', '5mm ミディ / 2.5mm ミニ、欧州定番ハマビーズ配色'],
          ['Artkal', '52 × 52 マス', '2.6mm ミニ / 5mm ミディ、繊細なグラデーション表現向けの多色展開'],
        ],
      },
      steps: [
        {
          title: '画像をドロップ、または内蔵デモで試す',
          description:
            'PNG・JPEG・WebP・HEIC を読み込み、必要に応じてワンクリックの輪郭塗りつぶし背景除去やローカル AI 人物切り抜きを適用します。',
        },
        {
          title: 'ブランド・プレートサイズを選びドットを微調整',
          description:
            'Perler / Hama / Artkal / MARD 221 と最大色数を設定し、在庫切れ色を除外。ペン・消しゴム・スポイトで 1 マス単位の修正も可能です。',
        },
        {
          title: '図案 PNG・複数ページ A4 PDF・色別 CSV を保存',
          description:
            '立体ビーズプレビュー、5 マス座標目盛りと色番号付きの印刷用図案 PNG、A/B/C/D 分割 A4 PDF、必要個数 CSV を一括書き出しできます。',
        },
      ],
      highlights: [
        {
          title: 'OKLab 知覚マッチング＆欠品色の自動置換',
          description:
            '線形 sRGB から OKLab 空間で近いビーズ色を計算。手元にない色番号をリストから除外すると、残りの色へ自動で最適置換します。',
        },
        {
          title: 'A/B/C/D プレート自動分割＆印刷用 A4 PDF',
          description:
            '29×29 や 52×52 のプレート境界をオレンジ線で明示し、4 辺座標目盛りとミニマップ付きの全体図＋各プレート別 A4 PDF を出力します。',
        },
        {
          title: 'ローカル背景除去と 50 段階 Undo ドット編集',
          description:
            '単色背景フラッドフィル除去とローカル MODNet FP16 人物切り抜きに対応し、ペン描画・色一括置換・50 段階の元に戻すを備えています。',
        },
      ],
      faqs: [
        {
          question: 'どのアイロンビーズブランドのカラーパレットに対応していますか？',
          answer:
            'Perler（パーラービーズ）、Hama（ハマビーズ）、Artkal、MARD 221（透明 H1 除外）の 4 ブランドを内蔵しています。日本語ページでは Perler を初期選択し、ワンクリックで他ブランドへ切り替え可能です。',
        },
        {
          question: '手元に在庫がないビーズ色を除外して図案を作り直せますか？',
          answer:
            'はい。色別リスト（BOM）から欠品している色番号をオフにするだけで、該当マスを OKLab 色差が最も近い残り色へ自動リマップし、必要個数も即座に再計算されます。',
        },
        {
          question: '大きな図案を複数枚のプレートに分けて印刷できますか？',
          answer:
            'プレートサイズ（29×29、52×52、または 10〜64 の任意サイズ）を指定すると、自動で A・B・C・D のプレート区画に分割されます。複数ページ A4 PDF では 1 ページ目に全体図、2 ページ目以降に各プレート専用図案が出力されます。',
        },
        {
          question: 'イラスト・写真・ドット絵の 3 つの変換モードはどう使い分けますか？',
          answer:
            'イラストモードは輪郭のにじみを抑えて線をくっきり保ち、写真モードは中央重み付け平均で滑らかな階調を再現、ドット絵モードは各マスの中心色をそのまま拾って元ドットを忠実に保ちます。',
        },
      ],
    },
  },
}
