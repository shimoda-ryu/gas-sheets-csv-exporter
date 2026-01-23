# gas-sheets-csv-exporter

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Platform: GAS](https://img.shields.io/badge/Platform-Google%20Apps%20Script-4285F4.svg)](https://developers.google.com/apps-script)

> Export all sheets from a Google Spreadsheet to individual CSV files with automatic retry on API rate limits.

Googleスプレッドシート内の全シートを、個別のCSVファイルとしてGoogleドライブに一括エクスポートするツールです。
API制限（HTTP 429）で途中停止しがちな処理を、指数バックオフで自動リトライして最後まで完了させます。

## 📖 こんな時に役立ちます

- シート数が多く、手作業で1枚ずつCSVダウンロードするのが面倒なとき
- `UrlFetchApp.fetch` で自作したスクリプトが、HTTP 429 エラーでよく止まってしまうとき
- 毎日・毎週、同じスプレッドシートのバックアップCSVを取りたいとき

## ✨ 特徴

- **指数バックオフ** — 429エラー発生時、待機時間を `5秒 → 10秒 → 20秒...` と倍増させながら最大5回リトライ
- **エラー分類** — 429（リトライ価値あり）と404等（リトライ無意味）を区別し、効率的に処理
- **自動フォルダ作成** — `{スプレッドシート名}_CSV_Export_yyyyMMdd_HHmm` 形式で整理
- **ファイル名サニタイズ** — シート名に含まれる禁止文字（`/\:*?"<>|`）を自動置換
- **処理結果サマリー** — 成功/スキップ/失敗件数をログとダイアログで報告

## 📦 インストール

1. 対象のGoogleスプレッドシートを開く
2. **拡張機能** → **Apps Script** をクリック
3. `Code.gs` の内容をすべて削除し、このリポジトリの `Code.js` を貼り付け
4. 保存（Ctrl+S）してスプレッドシートを再読み込み

## 🚀 使い方

1. スプレッドシートのメニューに **📁 CSV Export** が追加されます
2. **📁 CSV Export** → **全シートをCSVでエクスポート** をクリック
3. 初回実行時は認証ダイアログが出るので許可
4. 処理完了後、Googleドライブのルートにフォルダが作成され、各シートのCSVが保存されます

詳しい使い方は [USER_GUIDE.md](./USER_GUIDE.md) をご覧ください。

## ⚙️ 設定

`Code.js` の先頭にある `CONFIG` オブジェクトで動作を調整できます。

| 設定項目 | 説明 | 初期値 |
|---------|------|--------|
| `MAX_RETRIES` | 429エラー時の最大リトライ回数 | 5 |
| `INITIAL_WAIT_MS` | 初回待機時間（ミリ秒） | 5000 |
| `SUCCESS_COOLDOWN_MS` | 成功後のクールダウン（ミリ秒） | 2000 |
| `MAX_EXCEPTION_RETRIES` | 例外発生時の最大リトライ回数 | 3 |

## ❓ よくある質問

**Q. 処理中に HTTP 429 エラーが出ました。失敗ですか？**
A. いいえ。このツールは429エラーを前提に設計されており、自動で再試行します。ログに「リトライ中」と表示されていれば正常です。

**Q. いくつかのシートだけCSVが出力されていません。**
A. 実行中にブラウザを閉じたか、ネットワークが切れた可能性があります。もう一度実行してください。

**Q. clasp で管理したいです。**
A. `clasp clone <SCRIPT_ID>` でプロジェクトを取得し、`Code.js` を `Code.gs` として配置してください。

## 🔗 関連プロジェクト

同じ作者による関連ツール：

- [google-sheet-color-analyzer](https://github.com/shimoda-ryu/google-sheet-color-analyzer) — 商品画像から主要色を自動判定してスプレッドシートに書き戻す

## 🤝 コントリビュート

Issue や Pull Request を歓迎します。バグ報告・機能提案はお気軽にどうぞ。

## 📄 ライセンス

[MIT License](./LICENSE)

商用・非商用問わず自由に利用できます。
