// プラン情報取得元の pay.html URL（GitHub Pages 等の公開URLに合わせて変更可能）
const EXTERNAL_PLAN_URL = 'https://9z2fqjckjv-bot.github.io/ColabTool/AIMinecraft/web/pay.html';
// 手続き完了後のデフォルト戻り先URL
const DEFAULT_RETURN_URL = 'https://9z2fqjckjv-bot.github.io/ColabTool/AIMinecraft/web/pay.html';

// 外部ページ未公開時や通信エラー時でも pay.html と同じ4プランを表示するためのフォールバック定義
const DEFAULT_PROJECTZ_PLANS = [
  { id: 'iron-spectator', name: 'Iron Spectator (アイアン・スペクテイター)', price: 1500 },
  { id: 'gold-sponsor', name: 'Gold Sponsor (ゴールド・スポンサー)', price: 5000 },
  { id: 'diamond-overseer', name: 'Diamond Overseer (ダイヤモンド・オーバーシアー)', price: 15000 },
  { id: 'netherite-partner', name: 'Netherite Research Partner (ネザライト・リサーチパートナー)', price: 50000 }
];

/**
 * Webアプリとしてアクセスされた際のエントリーポイント
 * pay.html からのクエリパラメータ (?planId=...&email=...&sponsor=...&returnUrl=...) を受け取ります
 */
function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const plans = fetchSubscriptionPlans();

  let activeEmail = '';
  try {
    activeEmail = Session.getActiveUser().getEmail() || '';
  } catch (err) {
    Logger.log('ActiveUser Email 取得スキップ: ' + err.toString());
  }

  const initialEmail = params.email || (isAllowedDomain(activeEmail) ? activeEmail : '');
  const initialPlanId = params.planId || params.tier || '';
  const initialSponsor = params.sponsor || 'YourName';
  const returnUrl = resolveSafeReturnUrl(params.returnUrl);

  const template = HtmlService.createTemplateFromFile('index');
  template.plans = plans;
  template.initialPlanId = initialPlanId;
  template.initialEmail = initialEmail;
  template.initialSponsor = initialSponsor;
  template.returnUrl = returnUrl;

  return template.evaluate()
    .setTitle('ProjectZ × Nanndemoya サブスクリプション購入手続き')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * 外部Webページ（pay.html 内の <div class="plan" ...>）からプラン情報を取得する関数
 */
function fetchSubscriptionPlans() {
  try {
    const response = UrlFetchApp.fetch(EXTERNAL_PLAN_URL, { muteHttpExceptions: true });
    const statusCode = response.getResponseCode();

    if (statusCode !== 200) {
      throw new Error('外部ページの取得に失敗しました (Status: ' + statusCode + ')');
    }

    const html = response.getContentText('UTF-8');

    // pay.html 内の <div class="plan" data-id="..." data-name="..." data-price="..."> を抽出
    const plans = [];
    const regex = /<div class="plan"[^>]*data-id="([^"]+)"[^>]*data-name="([^"]+)"[^>]*data-price="([^"]+)"[^>]*>/g;
    let match;

    while ((match = regex.exec(html)) !== null) {
      plans.push({
        id: match[1],
        name: match[2],
        price: Number(match[3])
      });
    }

    if (plans.length === 0) {
      return DEFAULT_PROJECTZ_PLANS;
    }

    return plans;
  } catch (error) {
    Logger.log('Fetch Error (フォールバックプランを使用します): ' + error.toString());
    return DEFAULT_PROJECTZ_PLANS;
  }
}

/**
 * フォーム送信時（購入手続き受付）にフロントエンドから呼び出される関数
 */
function processMockPurchase(formData) {
  if (!formData || !formData.planId || !formData.name || !formData.email) {
    throw new Error('必須項目（プラン・お名前・メールアドレス）を入力してください。');
  }

  const email = String(formData.email).trim();
  if (!isAllowedDomain(email)) {
    throw new Error('メールアドレスは NanndemoyaCloud（@nanndemoya.*）のアドレスを入力してください。');
  }

  // 擬似的な処理遅延（決済受付通信のシミュレーション）
  Utilities.sleep(800);

  // カタログから正式なプラン名・金額を照合
  const catalog = fetchSubscriptionPlans();
  let matchedPlan = null;
  for (let i = 0; i < catalog.length; i++) {
    if (catalog[i].id === formData.planId) {
      matchedPlan = catalog[i];
      break;
    }
  }

  const planId = matchedPlan ? matchedPlan.id : String(formData.planId);
  const planName = matchedPlan ? matchedPlan.name : String(formData.planName || formData.planId);
  const price = matchedPlan ? Number(matchedPlan.price) : Number(formData.price || 0);

  const hasNamingPerk =
    planId === 'gold-sponsor' ||
    planId === 'diamond-overseer' ||
    planId === 'netherite-partner';

  const cleanSponsor = String(formData.sponsorName || '')
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, '');
  const sponsorDisplay = hasNamingPerk
    ? ('AZ-104_' + (cleanSponsor || 'YourName'))
    : '-';

  const transactionId = 'PZ-' + Utilities.getUuid().slice(0, 8).toUpperCase();
  const timestamp = new Date();
  const initialStatus = '支払い受付';

  // スプレッドシート出力用データの組み立て
  const recordData = {
    timestamp: timestamp,
    transactionId: transactionId,
    name: String(formData.name).trim(),
    email: email,
    planId: planId,
    planName: planName,
    price: price,
    status: initialStatus,
    sponsorName: sponsorDisplay
  };

  // 別ファイル（SpreadsheetExporter.gs）の関数を実行して「受付」シートへ保存
  exportToReceiptSheet(recordData);

  // ステップ1「支払い受付」のメール通知を送信（権限未承認のテスト環境でも受付自体は成功させる）
  const mailSent = sendStepNotificationEmail(recordData, initialStatus);

  const safeReturnBase = resolveSafeReturnUrl(formData.returnUrl);
  const completionReturnUrl = appendQueryParams(safeReturnBase, {
    purchase: 'completed',
    txId: transactionId,
    tier: planId,
    planName: planName,
    sponsor: cleanSponsor || 'YourName'
  });

  Logger.log('購入手続き受付・シート記録完了: ID=' + transactionId + ', User=' + email + ', MailSent=' + mailSent);

  return {
    success: true,
    transactionId: transactionId,
    planId: planId,
    planName: planName,
    price: price,
    sponsorName: sponsorDisplay,
    status: initialStatus,
    mailSent: mailSent,
    returnUrl: completionReturnUrl,
    message: '購入手続きを受け付け、「受付」シートに記録しました。今後「支払い受付 → 支払い処理 → 適用済み」の順に進行し、NanndemoyaCloudのメールアドレスへ通知が届きます。'
  };
}

/**
 * メールアドレスが「@nanndemoya.任意のドメイン」に一致するか判定
 */
function isAllowedDomain(email) {
  if (!email) return false;
  return /@nanndemoya\.[a-zA-Z0-9.-]+$/i.test(String(email).trim());
}

/**
 * オープンリダイレクト防止のため戻り先URLを検証
 */
function resolveSafeReturnUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return DEFAULT_RETURN_URL;
  }
  const trimmed = rawUrl.trim();
  if (/^https:\/\/[a-zA-Z0-9.-]+(\/.*)?$/i.test(trimmed) ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(trimmed)) {
    return trimmed;
  }
  return DEFAULT_RETURN_URL;
}

/**
 * GAS V8環境向けにURLへクエリパラメータを安全に付与するヘルパー関数
 */
function appendQueryParams(baseUrl, queryObj) {
  const pairs = [];
  const keys = Object.keys(queryObj || {});
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = queryObj[k];
    if (v !== undefined && v !== null && String(v) !== '') {
      pairs.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v)));
    }
  }
  if (pairs.length === 0) {
    return baseUrl;
  }
  const separator = baseUrl.indexOf('?') === -1 ? '?' : '&';
  return baseUrl + separator + pairs.join('&');
}
