# gas-sheets-csv-exporter

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-4285F4?logo=google&logoColor=white)](https://developers.google.com/apps-script)

Googleスプレッドシート内の全シートを、個別のCSVファイルとしてGoogleドライブに一括エクスポートするGoogle Apps Script。

**指数バックオフ（Exponential Backoff）** を実装し、API制限（HTTP 429）による処理中断を防止します。

## 🎯 解決する課題

Googleスプレッドシートを `UrlFetchApp.fetch` で連続エクスポートすると、APIレート制限により **HTTP 429 (Too Many Requests)** エラーが発生し、20シート中3〜5シートが欠損することがあります。

単純な固定待機 `Utilities.sleep(5000)` では不十分なケースがあり、本スクリプトはそれを解決します。

## ✨ 特徴

| 機能 | 説明 |
|------|------|
| **指数バックオフ** | 429エラー発生時、待機時間を `5秒 → 10秒 → 20秒 → 40秒 → 80秒` と倍増させながら最大5回リトライ |
| **エラー分類** | 429（リトライ価値あり）と404等（リトライ無意味）を区別し、効率的に処理 |
| **自動フォルダ作成** | `{スプレッドシート名}_CSV_Export_yyyyMMdd_HHmm` 形式で整理 |
| **ファイル名サニタイズ** | シート名に含まれる禁止文字（`/\:*?"<>|`）を自動置換 |
| **処理結果サマリー** | 成功/スキップ/失敗件数をログとダイアログで報告 |
| **例外対応** | 予期せぬエラーでもスクリプト全体が停止しない堅牢設計 |

## 📦 インストール

### 方法1：スクリプトエディタに直接コピー

1. 対象のGoogleスプレッドシートを開く
2. **拡張機能** → **Apps Script** をクリック
3. `Code.gs` の内容を全て削除し、本リポジトリの `Code.js` の内容を貼り付け
4. **保存**（Ctrl+S / Cmd+S）
5. スプレッドシートを**再読み込み**（メニューが追加される）

### 方法2：clasp を使用

```bash
clasp clone <YOUR_SCRIPT_ID>
# Code.js を Code.gs としてプッシュ
clasp push

```

## 🚀 使い方

1. スプレッドシートのメニューバーに **📁 CSV Export** が表示されます
2. **📁 CSV Export** → **全シートをCSVでエクスポート** をクリック
3. 初回実行時は認証を求められるので許可
4. 処理完了後、Googleドライブのルートにフォルダが作成されます

詳しい使い方は [USER_GUIDE.md](./USER_GUIDE.md) をご覧ください。

## ⚙️ 設定

`CONFIG` オブジェクトで動作をカスタマイズできます：

```javascript
const CONFIG = {
  MAX_RETRIES: 5,            // 429エラー時の最大リトライ回数
  INITIAL_WAIT_MS: 5000,     // 初回待機時間（ミリ秒）
  SUCCESS_COOLDOWN_MS: 2000, // 成功後のクールダウン（ミリ秒）
  MAX_EXCEPTION_RETRIES: 3   // 例外発生時の最大リトライ回数
};

```

## 📝 ログ出力例

```
========================================
CSV一括エクスポート開始
保存先フォルダ: 売上管理_CSV_Export_20250618_1430
対象シート数: 15
========================================
[処理中] 月次サマリー (試行: 1/5)
[成功] 月次サマリー → 月次サマリー.csv 保存完了
...

```

## 📄 ライセンス

MIT License
