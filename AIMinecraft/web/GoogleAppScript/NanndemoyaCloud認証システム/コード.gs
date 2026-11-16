// デフォルトのリダイレクト先URL（pay.html の公開URLに合わせて変更可能）
const DEFAULT_RETURN_URL = 'https://9z2fqjckjv-bot.github.io/ColabTool/AIMinecraft/web/pay.html';
// NanndemoyaCloud 未利用者向けの利用登録フォームURL
const REGISTER_FORM_URL = 'https://forms.gle/sL9LdSRsmqAwroCGA';

/**
 * WebアプリにGETリクエストが来た際に実行されるメイン関数
 */
function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const baseReturnUrl = resolveSafeReturnUrl(params.returnUrl);
  const tier = params.tier || '';
  const sponsor = params.sponsor || '';

  // アクセスしてきたユーザーのGoogleアカウントのメールアドレスを取得
  const userEmail = Session.getActiveUser().getEmail();

  // メールアドレスの検証（nanndemoya.〇〇 のドメインかチェック）
  if (isAllowedDomain(userEmail)) {
    // 認証成功：pay.html へログイン情報と選択プラン情報を引き継ぐURLを生成
    const redirectUrl = appendQueryParams(baseReturnUrl, {
      auth: '1',
      email: userEmail,
      tier: tier,
      sponsor: sponsor,
      auth_ts: String(new Date().getTime())
    });

    const template = HtmlService.createTemplateFromFile('Index');
    template.email = userEmail;
    template.redirectUrl = redirectUrl;
    return template.evaluate()
      .setTitle('NanndemoyaCloud 認証完了 — ProjectZ')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  } else {
    // 認証失敗：アクセス拒否画面を表示（元の pay.html へ戻るリンクも保持）
    const backUrl = appendQueryParams(baseReturnUrl, {
      tier: tier,
      sponsor: sponsor
    });

    const errorTemplate = HtmlService.createTemplateFromFile('Error');
    errorTemplate.email = userEmail || '未ログイン（または取得不可）';
    errorTemplate.returnUrl = backUrl;
    errorTemplate.registerFormUrl = REGISTER_FORM_URL;
    return errorTemplate.evaluate()
      .setTitle('NanndemoyaCloud アクセス拒否')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
}

/**
 * メールアドレスが「@nanndemoya.任意のドメイン」に一致するか判定する関数
 * @param {string} email - 検証するメールアドレス
 * @return {boolean} 許可されていれば true
 */
function isAllowedDomain(email) {
  if (!email) {
    return false;
  }

  // @nanndemoya. に続けてドメイン語尾（com, jp, co.jp など）が続く形式を許可
  const domainRegex = /@nanndemoya\.[a-zA-Z0-9.-]+$/i;
  return domainRegex.test(email);
}

/**
 * オープンリダイレクト防止のためリダイレクト先URLを検証する関数
 * @param {string} rawUrl - クエリパラメータで渡されたURL
 * @return {string} 安全なリダイレクト先URL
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
 * @param {string} baseUrl - ベースURL
 * @param {Object} queryObj - 付与するキーと値のオブジェクト
 * @return {string} クエリ付与済みURL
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
