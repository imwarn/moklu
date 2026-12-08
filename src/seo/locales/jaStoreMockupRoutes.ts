/**
 * [INPUT]: depends on StoreMockupRouteSlug and RouteCopy types from ../types.ts
 * [OUTPUT]: exports JA_STORE_MOCKUP_ROUTES containing Japanese SEO copy and semantic spec tables for macbook-mockup and android-store-screenshots
 * [POS]: modular desktop-mockup and Android/CN store-screenshot route-copy chunk for ja within src/seo/locales, spread into JA_GROWTH_ROUTES by ./jaGrowthRoutes.ts to keep every file well under 800 lines
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */

import type { RouteCopy, StoreMockupRouteSlug } from '../types.ts'

export const JA_STORE_MOCKUP_ROUTES: Record<StoreMockupRouteSlug, RouteCopy> = {
  'macbook-mockup': {
    navLabel: 'MacBook モックアップ',
    title: '無料 MacBook Pro / Air・デスクトップモックアップ生成（ローカル SVG）| Moklu',
    metaDescription:
      'Web アプリや SaaS 管理画面、macOS App Store 2880x1800 画面を MacBook Pro 16:10 ノッチ枠・MacBook Air・Studio Display・iMac 24"・Chromebook・Surface 枠に配置。Dark/Silver/Gold 質感対応、100% ブラウザ内ローカル生成。',
    badge: 'MacBook Pro・デスクトップベクター枠 · 16:10',
    h1: 'MacBook Pro / Air・Studio Display モックアップ生成ツール',
    subtitle:
      'macOS アプリや SaaS 画面を MacBook Pro・Air・Studio Display のベクター枠へ 100% ローカル配置します。',
    specTable: {
      heading: 'デスクトップ・ノート PC ベクターモックアップ仕様一覧',
      subheading:
        'ブラウザ内で直接描画する 16:10・16:9 ハードウェア SVG 枠と macOS App Store 推奨仕様。',
      columns: ['端末 / 用途', '画面比率・推奨サイズ', 'ベクター質感・プリセット仕様'],
      rows: [
        [
          'MacBook Pro / Air 16:10',
          '16:10（2880x1800 / 2560x1600）',
          'MacBook Pro ノッチ付き / MacBook Air クリーン 16:10 ベゼル切替',
        ],
        [
          'macOS App Store 2880x1800',
          '2880x1800px（16:10 申請枠）',
          '24-bit 不透過 PNG/JPEG 出力と均整スタジオ余白に対応',
        ],
        [
          'Studio Display / iMac 16:9',
          '16:9（1920x1080 / 2560x1440）',
          'Studio Display 27" スタンド枠・iMac 24" デスクトップ枠を標準搭載',
        ],
        [
          'Chromebook / Surface 16:9',
          '16:9 ワイドノート・2-in-1 端末',
          'Google Play Chromebook や Windows SaaS 紹介向けの中立 16:9 枠',
        ],
        [
          'Dark / Silver / Gold メタル仕上げ',
          '解像度非依存のベクター SVG 描画',
          'ダーク・シルバー・ゴールドの筐体仕上げとカメラ切り欠き表示を即切替',
        ],
      ],
    },
    steps: [
      {
        title: 'デスクトップや SaaS のスクショを貼り付け',
        description:
          'Cmd/Ctrl+V またはドロップで macOS ウィンドウや Web ダッシュボード画像を MacBook Pro 16:10 枠へ読み込みます。',
      },
      {
        title: 'ノート・モニター枠とメタリック仕上げを選択',
        description:
          'MacBook Pro（16:10 ノッチ）、MacBook Air（16:10）、Studio Display、iMac 24"、Chromebook、Surface を切替え、Dark/Silver/Gold 仕上げを調整します。',
      },
      {
        title: 'PNG 保存、または Studio で複数端末ヒーロー作成',
        description:
          '透かしなしの 2K PNG を即座に保存するか、Moklu Studio で 2880x1800 申請画像や iPhone 併記ヒーローを作成します。',
      },
    ],
    highlights: [
      {
        title: '高精細ベクター SVG 筐体と 3 種のメタリック質感',
        description:
          'ノッチやアルミ筐体・スタンドをすべてローカル SVG で描画するため、Dark・Silver・Gold のいずれでも拡大時ににじみません。',
      },
      {
        title: 'macOS App Store 2880x1800 と LP ヒーローに最適',
        description:
          '16:10 ノート枠と 16:9 デスクトップ枠が Mac ストア申請、Zenn/Note 記事、SaaS 公式サイトのアイキャッチにそのまま収まります。',
      },
      {
        title: '未公開デスクトップアプリの機密を保持',
        description:
          '社内管理画面や開発中 macOS ビルドもブラウザのローカルメモリ上のみで描画され、サーバー送信は一切ありません。',
      },
    ],
    faqs: [
      {
        question: 'MacBook モックアップで利用できるノート PC・デスクトップ枠は何種類ありますか？',
        answer:
          'MacBook Pro（16:10 ノッチ）、MacBook Air（16:10）、Studio Display、iMac 24"、Chromebook 16:9、Surface 16:9 に加え、同一ワークスペース内で全 23 種のスマホ・タブレット・ウォッチ・ブラウザ枠へ即座に切り替えられます。',
      },
      {
        question: 'Dark・Silver・Gold の筐体カラーを切り替えられますか？',
        answer:
          'はい。画像を再読み込みせずにメタリックなダーク・シルバー・ゴールド仕上げとノッチ/カメラ表示をワンクリックで比較できます。',
      },
      {
        question: 'macOS App Store 規定の 2880x1800 ピクセルで書き出せますか？',
        answer:
          'はい。「Studio で編集」へ進むと macOS App Store 2880x1800 キャンバス規格を選択でき、24-bit 不透過 PNG または JPEG で書き出せます。',
      },
      {
        question: 'MacBook Pro と iPhone・iPad を 1 枚の LP 画像に並べて合成できますか？',
        answer:
          'はい。Moklu Studio の多層キャンバスで MacBook Pro・Studio Display・iPhone 16 Pro・iPad を自由に重ねて見出しを配置できます。',
      },
    ],
  },
  'android-store-screenshots': {
    navLabel: 'Android ストアスクショ',
    title: 'Google Play・HarmonyOS・Xiaomi / OPPO / vivo ストア申請スクショ生成 | Moklu',
    metaDescription:
      'Google Play Console、Huawei AppGallery（HarmonyOS NEXT）、Xiaomi、OPPO、vivo の審査規定に準拠したストア申請画像をブラウザ内ローカル生成。中立ベゼルレス CN フラッグシップ枠、24-bit 不透過 PNG/JPEG、1MB/2MB 自動圧縮に対応。',
    badge: 'Google Play・中国 Android ストア準拠 · 9:16',
    h1: 'Google Play・HarmonyOS・Android ストア申請スクショ生成ツール',
    subtitle:
      'Google Play・HarmonyOS NEXT・Xiaomi・OPPO・vivo 審査準拠のストア画像をアップロード不要でローカル作成します。',
    specTable: {
      heading: 'Google Play・HarmonyOS NEXT・中国主要 Android ストア仕様一覧',
      subheading:
        '各アプリストアの必須解像度、比率、ファイル容量上限、ハードウェア枠に関する審査ルール対応表。',
      columns: ['ストア・枠種別', '推奨解像度・ファイル形式', '審査ルールと Moklu の対応'],
      rows: [
        [
          'Google Play スマートフォン',
          '1080x1920（比率 1:1〜2:1）、24-bit 不透過 PNG/JPEG',
          '透過チャンネル禁止。Pixel 9 または中立 CN フラッグシップ枠対応',
        ],
        [
          'Google Play ゲーム・タブレット',
          '1920x1080（16:9 横）、1200x1920（7"）、2560x1600（10"）、1024x500 フィーチャー画像',
          'Studio に横向きゲーム・7"/10" タブレット・1024x500 プリセット内蔵',
        ],
        [
          'Google Play Wear OS',
          '480x480（1:1 正方形）、24-bit PNG/JPEG',
          'フレームレス UI 必須 - 時計ハードウェア枠の使用は審査禁止',
        ],
        [
          'HarmonyOS NEXT / Huawei AppGallery',
          '1080x1920 スマホ、2000x2200 折りたたみ内画面、<2MB',
          '折りたたみ内画面キャンバスと 2MB 以下自動圧縮プリセット対応',
        ],
        [
          'Xiaomi / OPPO / vivo 中国ストア',
          '1080x1920 不透過 JPEG（OPPO <1MB / vivo <2MB）',
          '競合や iOS 要素のない中立ベゼルレス CN フラッグシップ枠 + 自動 KB 制限',
        ],
      ],
    },
    steps: [
      {
        title: 'Android / HarmonyOS の画面キャプチャを読み込み',
        description:
          'スマホ・折りたたみ端末・タブレット・Wear OS の画面を 9:16 キャンバスへ読み込みます。初期枠は審査安全な中立 CN フラッグシップです。',
      },
      {
        title: '提出先ストアの枠ルールに合わせて選択',
        description:
          'Xiaomi・OPPO・vivo・Huawei 向けには中立 CN フラッグシップ枠、Google Play には Pixel 9、Wear OS 480x480 にはフレームレスを選択します。',
      },
      {
        title: '24-bit 不透過 PNG または 1MB/2MB 以下 JPEG を出力',
        description:
          'そのまま 1080x1920 を保存するか、Studio で多言語見出し・2000x2200 折りたたみ枠・1024x500 フィーチャー画像と容量上限圧縮を一括適用します。',
      },
    ],
    highlights: [
      {
        title: '他社端末・iOS ノッチ混入による審査リジェクトを防止',
        description:
          'Huawei・Xiaomi・OPPO・vivo ストアでは iPhone 枠や競合端末ロゴが審査却下対象になります。中立ベゼルレス枠で全ストアを安全に通過できます。',
      },
      {
        title: '24-bit 不透過出力と OPPO <1MB / Huawei・vivo <2MB 自動調整',
        description:
          'Studio 書き出し時に透過アルファを確実に除去し、二分探索 JPEG 圧縮で 1MB / 2MB 上限以内に画質を保ったまま収めます。',
      },
      {
        title: '折りたたみ・横画面・タブレット・Wear OS・Feature Graphic 網羅',
        description:
          '1080x1920 縦長に加え、1920x1080 横向きゲーム、2000x2200 折りたたみ内画面、7"/10" タブレット、480x480 Wear OS、1024x500 フィーチャー画像に対応。',
      },
    ],
    faqs: [
      {
        question: '中国 Android ストアや Huawei AppGallery で iPhone 枠を使うとなぜ却下されるのですか？',
        answer:
          'Xiaomi・OPPO・vivo・Huawei などの審査ガイドラインでは、iOS のノッチや Dynamic Island、競合ハードウェア意匠の混入が禁止されています。本ページはブランド中立のベゼルレス CN フラッグシップ枠を初期適用しています。',
      },
      {
        question: 'Google Play の Wear OS スクリーンショットにウォッチ端末枠を付けてよいですか？',
        answer:
          'いいえ。Google Play の審査規約上、Wear OS 申請画像に時計ハードウェア枠や透過角丸、宣伝テキストを重ねることは禁止されています。フレームレスモードと 480x480（1:1）規格で純粋な UI 画面を出力してください。',
      },
      {
        question: 'OPPO の 1MB 未満や Huawei / vivo の 2MB 未満の容量制限にどう合わせますか？',
        answer:
          'Moklu Studio のエクスポート設定で OPPO（<1MB）または Huawei/vivo（<2MB）プリセットを選ぶと、ローカル二分探索 JPEG 圧縮により文字の鮮明さを保ちながら確実に制限容量以下へ収めます。',
      },
      {
        question: 'Google Play 1024x500 フィーチャーグラフィックや 2000x2200 折りたたみ画面も作れますか？',
        answer:
          'はい。Studio に搭載された 18 種のストアキャンバス規格から、1024x500 フィーチャーグラフィック、7"/10" タブレット、1920x1080 横向きゲーム、HarmonyOS 2000x2200 折りたたみ内画面を直接選択できます。',
      },
    ],
  },
}
