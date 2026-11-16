const SHEET_NAME = '受付';
const VALID_STATUS_LIST = ['支払い受付', '支払い処理', '適用済み'];

/**
 * 紐付け済みのスプレッドシート内「受付」シートに購入手続き情報を追記する関数
 * @param {Object} recordData - 記録するデータオブジェクト
 */
function exportToReceiptSheet(recordData) {
  // 排他制御（複数人が同時に申し込んだ際の行ズレ防止）
  const lock = LockService.getScriptLock();

  try {
    // 最大10秒間ロック取得を待機
    lock.waitLock(10000);

    // プロジェクトに紐付けられているスプレッドシートを直接取得
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) {
      throw new Error('紐付けられたスプレッドシートが見つかりません。');
    }

    let sheet = ss.getSheetByName(SHEET_NAME);

    // 「受付」シートが存在しない場合は自動作成し、ヘッダー行を追加（既存8列＋9列目スポンサー名）
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow([
        '受付日時',
        '取引ID',
        'お名前',
        'メールアドレス',
        'プランID',
        '選択プラン',
        '月額料金（円）',
        'ステータス',
        'スポンサーID設定'
      ]);
      sheet.getRange(1, 1, 1, 9).setFontWeight('bold').setBackground('#e8f0fe');
    } else if (!sheet.getRange(1, 9).getValue()) {
      // 既存シートが8列構成だった場合も列順を崩さず9列目ヘッダーを補完
      sheet.getRange(1, 9).setValue('スポンサーID設定').setFontWeight('bold').setBackground('#e8f0fe');
    }

    const statusValue = recordData.status || '支払い受付';

    // データの追記（支払い受付 → 支払い処理 → 適用済み）
    sheet.appendRow([
      recordData.timestamp,
      recordData.transactionId,
      recordData.name,
      recordData.email,
      recordData.planId,
      recordData.planName,
      recordData.price,
      statusValue,
      recordData.sponsorName || '-'
    ]);

    // 追記した行の「ステータス」セル（8列目）にプルダウン入力規則を設定
    const lastRow = sheet.getLastRow();
    const validationRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(VALID_STATUS_LIST, true)
      .setAllowInvalid(true)
      .build();
    sheet.getRange(lastRow, 8).setDataValidation(validationRule);

  } catch (error) {
    Logger.log('スプレッドシート書き込みエラー: ' + error.toString());
    throw new Error('受付データの保存に失敗しました。管理者にお問い合わせください。');
  } finally {
    // 処理完了後、必ずロックを解放
    lock.releaseLock();
  }
}

/**
 * 進行ステップ（支払い受付 / 支払い処理 / 適用済み）に応じたメール通知を送信する関数
 * 「適用済み」では pay.html の記載に合わせて領収書を含めます。
 *
 * @param {Object} recordData - 取引データ
 * @param {string} status - 現在のステータス
 * @return {boolean} メール送信に成功した場合は true
 */
function sendStepNotificationEmail(recordData, status) {
  try {
    const email = recordData.email;
    if (!email) return false;

    const formattedPrice = '¥' + Number(recordData.price || 0).toLocaleString();
    const issuedDateStr = Utilities.formatDate(
      recordData.timestamp instanceof Date ? recordData.timestamp : new Date(),
      'Asia/Tokyo',
      'yyyy/MM/dd HH:mm:ss'
    );

    let subject = '';
    let bodyLines = [
      recordData.name + ' 様',
      '',
      'ProjectZ × Nanndemoya クラウドファンディングをご利用いただきありがとうございます。',
      ''
    ];

    if (status === '支払い受付') {
      subject = '【ProjectZ × Nanndemoya】[1/3 支払い受付] サブスクリプションお申し込み受付のお知らせ (' + recordData.transactionId + ')';
      bodyLines.push(
        '以下の内容でサブスクリプション購入手続きを受け付けました。',
        '現在ステータス：【支払い受付】（支払い受付 → 支払い処理 → 適用済み の順に進みます）',
        '',
        '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
        '取引ID: ' + recordData.transactionId,
        '受付日時: ' + issuedDateStr,
        '選択プラン: ' + recordData.planName + ' (' + recordData.planId + ')',
        '月額料金: ' + formattedPrice + ' / 月（税込）',
        'AIPlayer ID設定: ' + (recordData.sponsorName || '-'),
        '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
        '',
        '次のステップ（支払い処理）に進み次第、改めて本メールアドレス宛にご連絡いたします。'
      );
    } else if (status === '支払い処理') {
      subject = '【ProjectZ × Nanndemoya】[2/3 支払い処理] 決済処理開始のお知らせ (' + recordData.transactionId + ')';
      bodyLines.push(
        'お申し込みいただいたプランの【支払い処理】を開始いたしました。',
        '特典およびアカウント権限の適用完了（適用済み）まで今しばらくお待ちください。',
        '',
        '取引ID: ' + recordData.transactionId,
        '選択プラン: ' + recordData.planName,
        '月額料金: ' + formattedPrice + ' / 月（税込）'
      );
    } else if (status === '適用済み') {
      subject = '【ProjectZ × Nanndemoya】[3/3 適用済み・領収書] 特典適用完了のお知らせ (' + recordData.transactionId + ')';
      bodyLines.push(
        'お支払い処理が完了し、プラン特典が【適用済み】となりました！',
        '※Minecraftサーバー等にアクセスできない場合は、クラウドファンディング目標金額が満たされているか、または一時的なメンテナンス中でないかをご確認ください。',
        '',
        '＝＝＝＝＝＝＝＝＝＝＝＝ 領 収 書 ＝＝＝＝＝＝＝＝＝＝＝＝',
        '発行日: ' + Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy年MM月dd日'),
        '宛名: ' + recordData.name + ' 様（' + email + '）',
        '取引ID: ' + recordData.transactionId,
        '但し書き: ProjectZ × Nanndemoya 継続支援（' + recordData.planName + '）として',
        '領収金額: ' + formattedPrice + '（税込）',
        'AIPlayer ID設定: ' + (recordData.sponsorName || '-'),
        '発行元: ProjectZ Powered by zuyasi & Nanndemoya',
        '＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝＝',
        '',
        '※本メールは領収書を兼ねておりますので、大切に保管してください。'
      );
    } else {
      return false;
    }

    bodyLines.push(
      '',
      '──────────────────────────────────',
      '©︎ ProjectZ Powerd by zuyasi & Nanndemoya'
    );

    MailApp.sendEmail({
      to: email,
      subject: subject,
      body: bodyLines.join('\n')
    });
    return true;
  } catch (mailError) {
    Logger.log('メール通知送信スキップ（権限未承認またはテスト環境）: ' + mailError.toString());
    return false;
  }
}

/**
 * 【任意・管理用】スプレッドシートの「ステータス」列（8列目）を手動変更した際に自動メール通知する関数
 * GASエディタの「トリガー」画面から「関数: handleStatusEditNotification / イベント: スプレッドシートから - 編集時」
 * としてインストール型トリガーを登録すると、「支払い処理」「適用済み（領収書付き）」メールが自動送信されます。
 */
function handleStatusEditNotification(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  if (sheet.getName() !== SHEET_NAME) return;

  const row = e.range.getRow();
  const col = e.range.getColumn();
  if (row <= 1 || col !== 8) return;

  const newStatus = String(e.range.getValue() || '').trim();
  if (VALID_STATUS_LIST.indexOf(newStatus) === -1) return;

  const rowValues = sheet.getRange(row, 1, 1, 9).getValues()[0];
  const recordData = {
    timestamp: rowValues[0],
    transactionId: rowValues[1],
    name: rowValues[2],
    email: rowValues[3],
    planId: rowValues[4],
    planName: rowValues[5],
    price: rowValues[6],
    status: newStatus,
    sponsorName: rowValues[8] || '-'
  };

  sendStepNotificationEmail(recordData, newStatus);
}
