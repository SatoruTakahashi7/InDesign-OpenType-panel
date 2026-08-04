# InDesign OpenType Panel

InDesignでプロポーショナルメトリクスや各種OpenType機能をすばやく操作できるCEPパネルです。

A CEP panel for quickly controlling proportional metrics and OpenType features in Adobe InDesign.

## 対応バージョン / Compatibility

- Adobe InDesign 2024（19.x）
- Adobe InDesign 2025（20.x）
- Adobe InDesign 2026（21.x）
- macOSでパッケージと署名を検証済み

## 主な機能 / Features

- 選択文字またはテキストカーソル位置のプロポーショナルメトリクスをオン・オフ
- カーニングが「メトリクス」の範囲だけを自動的にオンにする自動モード
- 選択範囲内でカーニング方式が異なる場合は、文字スタイル範囲ごとに判定
- InDesign側で変更した状態をパネル表示へ反映
- InDesignのUI明るさに合わせて配色を更新
- オプション欄を表示・非表示にできるコンパクトなパネルUI
- OpenType機能アイコンのツールヒント表示

The panel controls proportional metrics for the current text selection or insertion point, provides an automatic mode linked to Metrics kerning, follows changes made in InDesign, and offers quick access to common OpenType features.

## 操作できるOpenType機能

- 数字：デフォルト、プロポーショナル／等幅、ライニング／オールドスタイル
- 位置：デフォルト、OpenType上付き／下付き、分子、分母
- 欧文合字、任意の合字、前後関係に依存する字形
- スワッシュ字形、デザインの異なる字形、タイトル用字形
- 上付き序数表記、分数、スラッシュ付きゼロ
- 横または縦組み用かな、欧文イタリック

## インストール / Installation

1. GitHubのReleasesから `OpenTypePanel-1.2.0.zxp` をダウンロードします。
2. AdobeのUnified Plugin Installer Agentなど、ZXPに対応したインストーラーでインストールします。
3. InDesignを再起動します。
4. `ウィンドウ → エクステンション → OpenType` を選択します。

Download `OpenTypePanel-1.2.0.zxp` from Releases, install it with a ZXP-compatible installer, restart InDesign, and choose `Window → Extensions → OpenType`.

### macOSでAdobeのインストーラーを直接使う場合

環境にUnified Plugin Installer Agentが入っている場合は、ターミナルから次のように実行できます。`/path/to/` はダウンロード先へ置き換えてください。

```sh
"/Library/Application Support/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.app/Contents/MacOS/UnifiedPluginInstallerAgent" --install "/path/to/OpenTypePanel-1.2.0.zxp"
```

### 開発用フォルダーとして配置する場合

このリポジトリの内容を、CEP拡張機能のフォルダーへ配置できます。

```text
~/Library/Application Support/Adobe/CEP/extensions/InDesign-OpenType-panel/
```

未署名フォルダーの読み込みには、CEPのデバッグ設定が別途必要です。通常利用ではReleasesの署名済みZXPを使用してください。

## 使用方法 / Usage

- テキストを選択するか、テキスト内にカーソルを置きます。
- チェックボックスでプロポーショナルメトリクスを切り替えます。
- 青い `A` がオンのときは、カーニング方式が「メトリクス」の範囲だけ自動的にオンになります。
- 右端の矢印またはパネルメニューから、OpenType機能の操作欄を展開できます。
- 自動モード中にチェックボックスを手動操作すると、自動モードはオフになります。

## 現在の制限 / Limitations

- InDesign 2022と2023は対象外です。
- 対象フォントが該当するOpenType機能を持たない場合、見た目が変化しないことがあります。
- 「上付き文字」「下付き文字」はOpenTypeの対応字形を使用します。
- InDesignのOpenTypeメニューにある「すべてスモールキャップス」「スタイルセット」「位置依存形」は現在未搭載です。
- 実ドキュメント上の動作は、必ず複製データで確認してください。

## 検証範囲 / Verification

JavaScript、ExtendScript、XML、ZXPの構成と自己署名を検証しています。ただし、構文・パッケージ・署名の検証は、実際のInDesignドキュメント上でのDOM動作を保証するものではありません。

The JavaScript, ExtendScript, XML, package structure, and self-signature have been checked. These checks do not guarantee behavior on every InDesign document or environment.

## 免責事項 / Disclaimer

本スクリプトの使用は、利用者自身の責任で行ってください。本スクリプトの使用により生じたデータ損失、文字化け、レイアウト崩れ、その他一切の損害について、制作者・提供者は責任を負いません。

Use this software at your own risk. The author and distributor assume no responsibility for data loss, corrupted text, layout changes, or any other damages arising from its use.

## ライセンス / License

[MIT License](LICENSE)

Copyright © 2026 Satoru Takahashi / GYAHTEI Design Laboratory
