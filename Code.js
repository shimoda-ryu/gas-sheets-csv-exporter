/**
 * Google Sheets CSV Batch Exporter
 * * スプレッドシート内の全シートをCSVファイルとして一括エクスポートします。
 * 指数バックオフ（Exponential Backoff）により、API制限（429エラー）に
 * 対応した堅牢なエクスポート処理を実現します。
 * * @author Shimoda Ryu
 * @version 1.1.0
 * @license MIT
 * @see [https://github.com/shimoda-ryu/gas-sheets-csv-exporter](https://github.com/shimoda-ryu/gas-sheets-csv-exporter)
 */

// ============================================================
// 設定エリア（必要に応じて調整してください）
// ============================================================
const CONFIG = {
    MAX_RETRIES: 5,           // エラー時の最大再試行回数
    INITIAL_WAIT_MS: 5000,    // 初回待機時間（ミリ秒）
    SUCCESS_COOLDOWN_MS: 2000, // 成功後のクールダウン（ミリ秒）
    MAX_EXCEPTION_RETRIES: 3   // 例外発生時の最大リトライ回数
};

// ============================================================
// メイン関数
// ============================================================

/**
 * 全シートをCSVとしてエクスポートする（メニューから実行）
 */
function exportAllSheetsToCsv() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheets = ss.getSheets();
    const ssId = ss.getId();

    // 保存先フォルダ作成
    const folderName = ss.getName() + "_CSV_Export_" +
        Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd_HHmm");
    const folder = DriveApp.createFolder(folderName);

    Logger.log("========================================");
    Logger.log("CSV一括エクスポート開始");
    Logger.log("保存先フォルダ: " + folderName);
    Logger.log("対象シート数: " + sheets.length);
    Logger.log("========================================");

    const urlBase = "https://docs.google.com/spreadsheets/d/" + ssId + "/export?format=csv&gid=";
    const options = {
        headers: { "Authorization": "Bearer " + ScriptApp.getOAuthToken() },
        muteHttpExceptions: true
    };

    // 結果集計用
    const results = {
        success: [],
        failed: [],
        skipped: []
    };

    // 各シートを処理
    sheets.forEach(sheet => {
        const sheetId = sheet.getSheetId();
        const sheetName = sheet.getName();
        const safeFileName = sanitizeFileName(sheetName); // ファイル名サニタイズ
        const url = urlBase + sheetId;

        const result = fetchWithRetry(url, options, sheetName, CONFIG);

        if (result.success) {
            folder.createFile(result.blob.setName(safeFileName + ".csv"));
            Logger.log(`[成功] ${sheetName} → ${safeFileName}.csv 保存完了`);
            results.success.push(sheetName);
            Utilities.sleep(CONFIG.SUCCESS_COOLDOWN_MS);
        } else if (result.skipped) {
            results.skipped.push({ name: sheetName, reason: result.reason });
        } else {
            results.failed.push({ name: sheetName, reason: result.reason });
        }
    });

    // 結果サマリー出力
    logSummary(results, folder);
}

// ============================================================
// ヘルパー関数
// ============================================================

/**
 * 指数バックオフ付きリトライでURLを取得
 * @param {string} url - 取得するURL
 * @param {Object} options - UrlFetchApp.fetchのオプション
 * @param {string} sheetName - ログ用のシート名
 * @param {Object} config - 設定オブジェクト
 * @returns {Object} - { success: boolean, blob?: Blob, skipped?: boolean, reason?: string }
 */
function fetchWithRetry(url, options, sheetName, config) {
    let attempt = 0;
    let exceptionCount = 0;

    while (attempt < config.MAX_RETRIES) {
        attempt++;

        try {
            Logger.log(`[処理中] ${sheetName} (試行: ${attempt}/${config.MAX_RETRIES})`);

            const response = UrlFetchApp.fetch(url, options);
            const responseCode = response.getResponseCode();

            if (responseCode === 200) {
                return { success: true, blob: response.getBlob() };
            }

            if (responseCode === 429) {
                // 429エラー：指数バックオフで待機
                const waitTime = config.INITIAL_WAIT_MS * Math.pow(2, attempt - 1);
                Logger.log(`[待機] ${sheetName} - 429エラー。${waitTime / 1000}秒待機後に再試行...`);
                Utilities.sleep(waitTime);
                continue;
            }

            // その他のエラー（404等）はリトライしても無意味
            Logger.log(`[スキップ] ${sheetName} - HTTPエラー: ${responseCode}`);
            return { success: false, skipped: true, reason: `HTTP ${responseCode}` };

        } catch (e) {
            exceptionCount++;
            Logger.log(`[例外] ${sheetName} - ${e.message} (例外回数: ${exceptionCount})`);

            // 例外も指数バックオフで対応
            if (exceptionCount >= config.MAX_EXCEPTION_RETRIES) {
                Logger.log(`[中断] ${sheetName} - 例外が${config.MAX_EXCEPTION_RETRIES}回発生。スキップします。`);
                return { success: false, skipped: true, reason: `例外: ${e.message}` };
            }

            const waitTime = config.INITIAL_WAIT_MS * Math.pow(2, exceptionCount - 1);
            Utilities.sleep(waitTime);
        }
    }

    return { success: false, reason: `${config.MAX_RETRIES}回試行後も失敗` };
}

/**
 * ファイル名として安全な文字列に変換
 * @param {string} name - 元のシート名
 * @returns {string} - サニタイズ後のファイル名
 */
function sanitizeFileName(name) {
    // Windowsで問題になる文字を置換
    return name
        .replace(/[\/\\:*?"<>|]/g, '_')  // 禁止文字をアンダースコアに
        .replace(/\s+/g, '_')             // 連続スペースをアンダースコアに
        .substring(0, 100);               // 長すぎる名前を制限
}

/**
 * 処理結果のサマリーをログ出力
 * @param {Object} results - 結果オブジェクト
 * @param {Folder} folder - 保存先フォルダ
 */
function logSummary(results, folder) {
    Logger.log("========================================");
    Logger.log("処理完了サマリー");
    Logger.log("========================================");
    Logger.log(`✅ 成功: ${results.success.length}件`);
    Logger.log(`⚠️ スキップ: ${results.skipped.length}件`);
    Logger.log(`❌ 失敗: ${results.failed.length}件`);

    if (results.skipped.length > 0) {
        Logger.log("--- スキップ詳細 ---");
        results.skipped.forEach(s => Logger.log(`  - ${s.name}: ${s.reason}`));
    }

    if (results.failed.length > 0) {
        Logger.log("--- 失敗詳細 ---");
        results.failed.forEach(f => Logger.log(`  - ${f.name}: ${f.reason}`));
    }

    Logger.log("----------------------------------------");
    Logger.log("保存先: " + folder.getUrl());
    Logger.log("========================================");

    // ユーザーへの通知
    SpreadsheetApp.getUi().alert(
        '処理完了',
        `✅ 成功: ${results.success.length}件\n` +
        `⚠️ スキップ: ${results.skipped.length}件\n` +
        `❌ 失敗: ${results.failed.length}件\n\n` +
        `保存先フォルダがGoogleドライブに作成されました。`,
        SpreadsheetApp.getUi().ButtonSet.OK
    );
}

// ============================================================
// メニュー追加（スプレッドシートを開いたときに実行）
// ============================================================

/**
 * スプレッドシートを開いたときにカスタムメニューを追加
 */
function onOpen() {
    SpreadsheetApp.getUi()
        .createMenu('📁 CSV Export')
        .addItem('全シートをCSVでエクスポート', 'exportAllSheetsToCsv')
        .addToUi();
}
