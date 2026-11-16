/**
 * pay.js - ProjectZ 支払い確認ページ（pay.html）＆ Google Apps Script 連携スクリプト
 *
 * 1. crowdfunding.html で選択されたプラン情報を URL パラメータ (?tier=...&sponsor=...)
 *    または sessionStorage / localStorage から読み込み、画面に描画します。
 * 2. GoogleAppScript/NanndemoyaCloud認証システム へのログインURL生成と、
 *    リダイレクト後のログイン情報（@nanndemoya.* メールアドレス）の取得・sessionStorage 一時保存を行います。
 * 3. GoogleAppScript/購入手続きフォーム へ選択プラン・スポンサー名・認証済みメールアドレスを引き継ぎます。
 *
 * ©︎ ProjectZ Powerd by zuyasi & Nanndemoya
 */

(function () {
  // ===========================================================================
  // Google Apps Script Webアプリ連携設定
  // ===========================================================================
  // Step 1: NanndemoyaCloud認証システム（デプロイ済みURL）
  const NANNDEMOYA_AUTH_GAS_URL =
    "https://script.google.com/macros/s/AKfycbwCyf9E3XHo4xTPHifWFLKaH4b1mYc505yc7tfwp4ffjgUDW76WUTKKjovh0pIWrbZhhg/exec";

  // Step 3: 購入手続きフォーム（デプロイ済みURL）
  const PURCHASE_FORM_GAS_URL =
    "https://script.google.com/macros/s/AKfycbyTQ_9Q4xE7SlcWzXpYU1J2fHk-maW9du_y8Q3DEQxKD3fphD_r3DksZ10Wu6LhU7aeEQ/exec";

  const STORAGE_KEY = "PROJECTZ_ASSIST_OVERRIDE_V2";
  const SELECTED_PLAN_STORAGE_KEY = "PROJECTZ_SELECTED_PLAN";
  const AUTH_SESSION_STORAGE_KEY = "PROJECTZ_NANNDEMOYA_AUTH";
  const NANNDEMOYA_DOMAIN_REGEX = /@nanndemoya\.[a-zA-Z0-9.-]+$/i;

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isValidNanndemoyaEmail(email) {
    return Boolean(email && NANNDEMOYA_DOMAIN_REGEX.test(String(email).trim()));
  }

  function isPlaceholderGasUrl(url) {
    if (!url || typeof url !== "string") return true;
    const trimmed = url.trim();
    return (
      !trimmed ||
      trimmed === "#" ||
      trimmed.includes("YOUR_PURCHASE_FORM_DEPLOYMENT_ID")
    );
  }

  /**
   * 購入手続きフォームの有効なベースURLを取得（pay.js 定数 または pay.html の data-gas-url）
   */
  function resolvePurchaseFormBaseUrl() {
    if (!isPlaceholderGasUrl(PURCHASE_FORM_GAS_URL)) {
      return PURCHASE_FORM_GAS_URL.trim();
    }
    const linkEl = document.getElementById("purchase-form-link");
    const attrUrl = linkEl ? linkEl.getAttribute("data-gas-url") : "";
    if (!isPlaceholderGasUrl(attrUrl)) {
      return attrUrl.trim();
    }
    return "";
  }

  /**
   * 現在の pay.html のクリーンな戻り先URLを取得（http/https 環境のみ）
   */
  function getCleanReturnUrl(plan) {
    if (!window.location.protocol.startsWith("http")) {
      return "";
    }
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    if (plan && plan.tierId) {
      url.searchParams.set("tier", plan.tierId);
    }
    if (plan && plan.sponsorName) {
      url.searchParams.set("sponsor", plan.sponsorName);
    }
    return url.toString();
  }

  /**
   * assist_data.js（および localStorage の Assist 上書きデータ）からティア一覧を取得
   */
  function getTiersCatalog() {
    const baseTiers =
      window.PROJECTZ_DATA && Array.isArray(window.PROJECTZ_DATA.crowdfundingTiers)
        ? window.PROJECTZ_DATA.crowdfundingTiers
        : [];

    try {
      const savedOverride = localStorage.getItem(STORAGE_KEY);
      if (savedOverride) {
        const parsed = JSON.parse(savedOverride);
        if (Array.isArray(parsed.crowdfundingTiers) && parsed.crowdfundingTiers.length > 0) {
          return parsed.crowdfundingTiers;
        }
      }
    } catch (e) {
      console.warn("Assist override read skipped:", e);
    }

    return baseTiers;
  }

  /**
   * URLパラメータ (?auth=1&email=...) または sessionStorage から NanndemoyaCloud 認証状態を取得・一時保存
   */
  function consumeAndLoadAuthSession() {
    const params = new URLSearchParams(window.location.search);
    const emailParam = (params.get("email") || "").trim();
    const authParam = params.get("auth");

    let authSession = null;

    if (emailParam && isValidNanndemoyaEmail(emailParam)) {
      authSession = {
        email: emailParam,
        authenticatedAt: new Date().toLocaleString("ja-JP"),
        fromRedirect: authParam === "1"
      };
      try {
        sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(authSession));
      } catch (e) {
        console.warn("Auth sessionStorage save skipped:", e);
      }

      // アドレスバーから一時認証パラメータを除去し、クリーンなURLを保つ
      if (window.history && window.history.replaceState) {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("email");
        cleanUrl.searchParams.delete("auth");
        cleanUrl.searchParams.delete("auth_ts");
        window.history.replaceState({}, document.title, cleanUrl.toString());
      }
      return authSession;
    }

    try {
      const raw = sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && isValidNanndemoyaEmail(parsed.email)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Auth sessionStorage read skipped:", e);
    }

    return null;
  }

  /**
   * 購入手続きフォーム完了後のリダイレクトパラメータ (?purchase=completed&txId=...) を検出して表示
   */
  function renderPurchaseCompletionIfPresent(catalog) {
    const banner = document.getElementById("purchase-complete-banner");
    if (!banner) return;

    const params = new URLSearchParams(window.location.search);
    if (params.get("purchase") !== "completed") {
      banner.style.display = "none";
      return;
    }

    const txId = params.get("txId") || "-";
    const planId = params.get("planId") || params.get("tier") || "";
    const matchedPlan = catalog.find((t) => t.tierId === planId);
    const planLabel = params.get("planName") || (matchedPlan ? matchedPlan.name : planId || "選択プラン");

    banner.style.display = "block";
    banner.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.5rem;">
        <span class="tag">✅ 購入手続き受付完了</span>
        <code style="color: #34d399; font-weight: 700;">取引ID: ${escapeHtml(txId)}</code>
      </div>
      <h3 style="color: #34d399; margin-bottom: 0.4rem;">購入手続きを受け付けました（現在ステータス：支払い受付）</h3>
      <p style="font-size: 0.92rem; color: var(--text-primary);">
        対象プラン：<strong>${escapeHtml(planLabel)}</strong><br>
        今後、<strong>支払い受付 → 支払い処理 → 適用済み</strong> の順に進行し、ステップごとに NanndemoyaCloud のメールアドレスへ通知が送信されます。
      </p>
    `;

    if (window.history && window.history.replaceState) {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete("purchase");
      cleanUrl.searchParams.delete("txId");
      cleanUrl.searchParams.delete("planId");
      cleanUrl.searchParams.delete("planName");
      window.history.replaceState({}, document.title, cleanUrl.toString());
    }
  }

  /**
   * URLパラメータ (?tier=...) または sessionStorage / localStorage から選択済みプランを特定
   */
  function resolveSelectedPlan() {
    const params = new URLSearchParams(window.location.search);
    const tierParam = params.get("tier") || params.get("planId");
    const sponsorParam = params.get("sponsor");
    const catalog = getTiersCatalog();

    let storedPlan = null;
    try {
      const raw =
        sessionStorage.getItem(SELECTED_PLAN_STORAGE_KEY) ||
        localStorage.getItem(SELECTED_PLAN_STORAGE_KEY);
      if (raw) {
        storedPlan = JSON.parse(raw);
      }
    } catch (e) {
      console.warn("Selected plan storage read skipped:", e);
    }

    if (tierParam) {
      const fromCatalog = catalog.find((t) => t.tierId === tierParam);
      if (fromCatalog) {
        const cleanSponsor =
          (sponsorParam || (storedPlan && storedPlan.sponsorName) || "YourName")
            .trim()
            .replace(/[^a-zA-Z0-9_]/g, "") || "YourName";

        const resolved = {
          tierId: fromCatalog.tierId,
          name: fromCatalog.name,
          priceJpy: fromCatalog.priceJpy,
          billingCycle:
            fromCatalog.billingCycle ||
            `月額 (¥${Number(fromCatalog.priceJpy).toLocaleString()} / month)`,
          limit: fromCatalog.limit,
          badge: fromCatalog.badge,
          perks: fromCatalog.perks || [],
          valueAnalysis: fromCatalog.valueAnalysis || "",
          sponsorName: cleanSponsor,
          sponsorIdPreview: `AZ-104_${cleanSponsor}`,
          selectedAt: (storedPlan && storedPlan.selectedAt) || new Date().toLocaleString("ja-JP")
        };

        saveSelectedPlan(resolved);
        return resolved;
      }
    }

    if (storedPlan && storedPlan.name) {
      if (sponsorParam) {
        const cleanSponsor = sponsorParam.trim().replace(/[^a-zA-Z0-9_]/g, "") || "YourName";
        storedPlan.sponsorName = cleanSponsor;
        storedPlan.sponsorIdPreview = `AZ-104_${cleanSponsor}`;
        saveSelectedPlan(storedPlan);
      }
      return storedPlan;
    }

    return null;
  }

  function saveSelectedPlan(plan) {
    if (!plan) return;
    try {
      const serialized = JSON.stringify(plan);
      sessionStorage.setItem(SELECTED_PLAN_STORAGE_KEY, serialized);
      localStorage.setItem(SELECTED_PLAN_STORAGE_KEY, serialized);
    } catch (e) {
      console.warn("Save selected plan skipped:", e);
    }
  }

  /**
   * Step 1（NanndemoyaCloud認証システム）および Step 2（ログイン情報一時保存）・Step 3（購入手続きフォーム）のURL・UIを更新
   */
  function syncGasStepsUi(plan, authSession) {
    // 1. Step 1 ログインURL組み立て
    const loginUrlObj = new URL(NANNDEMOYA_AUTH_GAS_URL);
    const cleanReturn = getCleanReturnUrl(plan);
    if (cleanReturn) {
      loginUrlObj.searchParams.set("returnUrl", cleanReturn);
    }
    if (plan && plan.tierId) {
      loginUrlObj.searchParams.set("tier", plan.tierId);
    }
    if (plan && plan.sponsorName) {
      loginUrlObj.searchParams.set("sponsor", plan.sponsorName);
    }
    const fullLoginUrl = loginUrlObj.toString();

    const loginLink = document.getElementById("nanndemoya-login-link");
    const loginBtn = document.getElementById("nanndemoya-login-btn");
    if (loginLink) loginLink.href = fullLoginUrl;
    if (loginBtn) {
      loginBtn.href = fullLoginUrl;
      loginBtn.textContent = authSession
        ? "🔄 別のNanndemoyaCloudアカウントで再認証する"
        : "🔑 NanndemoyaCloudで認証・ログインする";
    }

    // 2. Step 1 & Step 2 ステータスバッジ・一時保存情報表示
    const step1Badge = document.getElementById("step-1-badge");
    const step2Badge = document.getElementById("step-2-badge");
    const step3Badge = document.getElementById("step-3-badge");
    const authStatusBox = document.getElementById("nanndemoya-auth-status");

    if (authSession && authSession.email) {
      if (step1Badge) {
        step1Badge.className = "tag";
        step1Badge.textContent = "✅ ログイン済み";
      }
      if (step2Badge) {
        step2Badge.className = "tag";
        step2Badge.textContent = "✅ 一時保存済み";
      }
      if (step3Badge) {
        step3Badge.className = plan ? "tag" : "tag amber";
        step3Badge.textContent = plan ? "✅ 購入手続き可能" : "プランを選択してください";
      }
      if (authStatusBox) {
        authStatusBox.style.borderColor = "var(--accent-emerald)";
        authStatusBox.style.background = "rgba(16, 185, 129, 0.1)";
        authStatusBox.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem;">
            <div>
              <strong style="color: #34d399;">✅ NanndemoyaCloud ログイン情報を取得・一時保存中</strong><br>
              <span>認証アカウント：<code style="color: #fbbf24; font-weight: 700;">${escapeHtml(authSession.email)}</code></span>
              <span style="font-size: 0.82rem; color: var(--text-secondary); margin-left: 0.5rem;">（取得日時: ${escapeHtml(authSession.authenticatedAt || "-")} / ブラウザセッション内のみ保持）</span>
            </div>
            <button id="clear-auth-session-btn" type="button" class="btn btn-outline" style="font-size: 0.82rem; padding: 0.35rem 0.75rem;">
              一時保存情報をクリア
            </button>
          </div>
        `;
        const clearBtn = document.getElementById("clear-auth-session-btn");
        if (clearBtn) {
          clearBtn.addEventListener("click", () => {
            try {
              sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
            } catch (_) {}
            renderPage();
          });
        }
      }
    } else {
      if (step1Badge) {
        step1Badge.className = "tag amber";
        step1Badge.textContent = "未ログイン";
      }
      if (step2Badge) {
        step2Badge.className = "tag amber";
        step2Badge.textContent = "待機中";
      }
      if (step3Badge) {
        step3Badge.className = "tag amber";
        step3Badge.textContent = "ステップ1のログイン後に手続き可能";
      }
      if (authStatusBox) {
        authStatusBox.style.borderColor = "var(--border-color)";
        authStatusBox.style.background = "rgba(9, 13, 22, 0.7)";
        authStatusBox.innerHTML = `
          現在のステータス：NanndemoyaCloud（<code>@nanndemoya.*</code>）のログイン情報はまだ読み込まれていません。上の「1.NanndemoyaCloudにログイン」から認証を行ってください。
        `;
      }
    }

    // 3. Step 3 購入手続きフォームURL組み立て＆クリックハンドラ制御
    const purchaseBaseUrl = resolvePurchaseFormBaseUrl();
    const purchaseLink = document.getElementById("purchase-form-link");
    const purchaseBtn = document.getElementById("purchase-form-btn");
    const noticeBox = document.getElementById("purchase-step-notice");

    if (noticeBox) {
      noticeBox.style.display = "none";
      noticeBox.innerHTML = "";
    }

    let targetPurchaseUrl = "#step-3-purchase";
    if (purchaseBaseUrl) {
      try {
        const pUrl = new URL(purchaseBaseUrl);
        if (plan && plan.tierId) {
          pUrl.searchParams.set("planId", plan.tierId);
        }
        if (plan && plan.sponsorName) {
          pUrl.searchParams.set("sponsor", plan.sponsorName);
        }
        if (authSession && authSession.email) {
          pUrl.searchParams.set("email", authSession.email);
        }
        if (cleanReturn) {
          pUrl.searchParams.set("returnUrl", cleanReturn);
        }
        targetPurchaseUrl = pUrl.toString();
      } catch (e) {
        console.warn("Invalid PURCHASE_FORM_GAS_URL:", e);
      }
    }

    if (purchaseBtn && plan) {
      purchaseBtn.textContent = `💳 「${plan.name}（¥${Number(plan.priceJpy).toLocaleString()}/月）」の購入手続きフォームへ進む`;
    } else if (purchaseBtn) {
      purchaseBtn.textContent = "💳 購入手続きフォームへ進む";
    }

    [purchaseLink, purchaseBtn].forEach((el) => {
      if (!el) return;
      el.href = targetPurchaseUrl;
      el.onclick = function (e) {
        if (!plan) {
          e.preventDefault();
          showPurchaseNotice(
            "amber",
            "⚠️ まだ支援プランが選択されていません。ページ上部からご希望のプランを選択してください。"
          );
          const card = document.getElementById("selected-plan-card");
          if (card) card.scrollIntoView({ behavior: "smooth" });
          return;
        }

        if (!authSession || !authSession.email) {
          e.preventDefault();
          showPurchaseNotice(
            "amber",
            "⚠️ 購入手続きへ進む前に、「1. NanndemoyaCloudにログイン」から @nanndemoya.* アカウントで認証を行ってください。"
          );
          const step1 = document.getElementById("step-1-login");
          if (step1) step1.scrollIntoView({ behavior: "smooth" });
          return;
        }

        if (!purchaseBaseUrl) {
          e.preventDefault();
          const previewParams = new URLSearchParams({
            planId: plan.tierId,
            sponsor: plan.sponsorName || "YourName",
            email: authSession.email
          });
          showPurchaseNotice(
            "cyan",
            `ℹ️ <strong>購入手続きフォーム（GAS Webアプリ）のデプロイURLが未設定（プレースホルダー）です。</strong><br>` +
              `<code>GoogleAppScript/購入手続きフォーム</code> をGoogle Apps Scriptでデプロイ後、発行された <code>.../exec</code> URLを ` +
              `<code>pay.html</code> の <code>data-gas-url</code> または <code>pay.js</code> の <code>PURCHASE_FORM_GAS_URL</code> に設定してください。<br>` +
              `<small style="color: var(--text-secondary);">引き継ぎ予定パラメータ: <code>?${escapeHtml(previewParams.toString())}</code></small>`
          );
        }
      };
    });
  }

  function showPurchaseNotice(variant, htmlMsg) {
    const noticeBox = document.getElementById("purchase-step-notice");
    if (!noticeBox) return;
    noticeBox.style.display = "block";
    if (variant === "amber") {
      noticeBox.style.background = "rgba(245, 158, 11, 0.14)";
      noticeBox.style.border = "1px solid var(--accent-amber)";
      noticeBox.style.color = "#fbbf24";
    } else {
      noticeBox.style.background = "rgba(6, 182, 212, 0.14)";
      noticeBox.style.border = "1px solid var(--accent-cyan)";
      noticeBox.style.color = "var(--text-primary)";
    }
    noticeBox.innerHTML = htmlMsg;
  }

  /**
   * プラン未選択時のフォールバックUIを描画
   */
  function renderEmptyState(container, catalog) {
    const tierLinksHtml = catalog
      .map(
        (t) => `
          <a href="./pay.html?tier=${encodeURIComponent(t.tierId)}" class="btn btn-amber" style="justify-content: center;">
            💳 ${escapeHtml(t.name)} (¥${Number(t.priceJpy).toLocaleString()}/月)
          </a>
        `
      )
      .join("");

    container.innerHTML = `
      <div style="margin-bottom: 1rem;">
        <span class="tag amber">⚠️ プラン未選択</span>
      </div>
      <h2 style="font-size: 1.35rem; margin-bottom: 0.5rem;">まだプランが選択されていません</h2>
      <p style="color: var(--text-secondary); margin-bottom: 1.25rem;">
        クラウドファンディングページ（<code>crowdfunding.html</code>）で支援プランのボタンを押すか、以下から直接プランを選択してください。
      </p>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.65rem; margin-bottom: 1.25rem;">
        ${tierLinksHtml}
      </div>
      <a href="./crowdfunding.html#cf-tiers" class="btn btn-outline">← crowdfunding.html のプラン一覧へ戻る</a>
    `;
  }

  /**
   * 選択されたプラン情報およびGASステップ連携を描画
   */
  function renderPage() {
    const container = document.getElementById("selected-plan-card");
    const catalog = getTiersCatalog();
    const authSession = consumeAndLoadAuthSession();
    const plan = resolveSelectedPlan();

    renderPurchaseCompletionIfPresent(catalog);
    syncGasStepsUi(plan, authSession);

    if (!container) return;

    if (!plan) {
      renderEmptyState(container, catalog);
      return;
    }

    const priceNum = Number(plan.priceJpy) || 0;
    const annualNum = priceNum * 12;
    const hasNamingPerk =
      plan.tierId === "gold-sponsor" ||
      plan.tierId === "diamond-overseer" ||
      plan.tierId === "netherite-partner";

    const namingCardHtml = hasNamingPerk
      ? `
        <div class="kpi-card">
          <div class="kpi-label">AIPlayer 命名（Player ID 結合）設定</div>
          <div class="kpi-value" style="color: #fbbf24; font-size: 1.25rem;">
            <code id="pay-sponsor-id-preview">${escapeHtml(plan.sponsorIdPreview || "AZ-104_YourName")}</code>
          </div>
          <div style="margin-top: 0.45rem;">
            <input
              type="text"
              id="pay-sponsor-name-input"
              value="${escapeHtml(plan.sponsorName || "YourName")}"
              placeholder="半角英数字でスポンサー名を入力"
              style="width: 100%; padding: 0.35rem 0.55rem; background: #111827; color: #fff; border: 1px solid var(--border-color); border-radius: 6px; font-size: 0.85rem;"
            >
          </div>
          <div class="kpi-sub" style="margin-top: 0.3rem;">ルール12連動：購入フォームへ自動引き継ぎ</div>
        </div>
      `
      : "";

    const perksListHtml = (plan.perks || [])
      .map((p) => `<li style="margin-bottom: 0.4rem;">${escapeHtml(p)}</li>`)
      .join("");

    const valueAnalysisHtml = plan.valueAnalysis
      ? `
        <div style="background: rgba(9, 13, 22, 0.65); border-left: 3px solid var(--accent-cyan); padding: 0.85rem 1rem; border-radius: 6px; font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 1.5rem;">
          <strong style="color: #22d3ee;">💡 見返り価値の分析:</strong><br>
          ${escapeHtml(plan.valueAnalysis)}
        </div>
      `
      : "";

    const nextStepAnchor = authSession ? "#step-3-purchase" : "#step-1-login";
    const nextStepLabel = authSession
      ? `💳 ステップ3：購入手続きへ進む（¥${priceNum.toLocaleString()}/月）`
      : "🔑 ステップ1：NanndemoyaCloudにログインして手続きへ進む";

    container.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.75rem;">
        <div>
          <span class="tag amber">${escapeHtml(plan.badge || "選択済みプラン")}</span>
          <span class="tag cyan">Mojang EULA 100%準拠</span>
          <span class="tag purple">プランID: ${escapeHtml(plan.tierId)}</span>
        </div>
        <span style="font-size: 0.85rem; color: var(--text-secondary);">
          募集上限: ${escapeHtml(plan.limit || "無制限")} | 選択日時: ${escapeHtml(plan.selectedAt || "-")}
        </span>
      </div>

      <h2 style="font-size: 1.65rem; margin-bottom: 0.5rem;">${escapeHtml(plan.name)}</h2>

      <div class="kpi-grid" style="margin-top: 0.75rem; margin-bottom: 1.25rem;">
        <div class="kpi-card">
          <div class="kpi-label">お支払い金額（月額サブスクリプション）</div>
          <div class="kpi-value" style="color: #34d399;">
            ¥${priceNum.toLocaleString()}
            <span style="font-size: 0.9rem; font-weight: 500; color: var(--text-secondary);">/ 月 (税込)</span>
          </div>
          <div class="kpi-sub">${escapeHtml(plan.billingCycle)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">12ヶ月継続時の年間支援換算</div>
          <div class="kpi-value">
            ¥${annualNum.toLocaleString()}
            <span style="font-size: 0.9rem; font-weight: 500; color: var(--text-secondary);">/ 年</span>
          </div>
          <div class="kpi-sub">ProjectZ 24/7/365 インフラ維持へ100%充当</div>
        </div>
        ${namingCardHtml}
      </div>

      <h3 style="font-size: 1.05rem; margin-bottom: 0.5rem;">🎁 選択プランに含まれるリターン（特典）内容</h3>
      <ul style="padding-left: 1.25rem; font-size: 0.95rem; margin-bottom: 1.25rem;">
        ${perksListHtml}
      </ul>

      ${valueAnalysisHtml}

      <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center;">
        <a href="${nextStepAnchor}" class="btn btn-primary">
          ${escapeHtml(nextStepLabel)}
        </a>
        <a href="./crowdfunding.html#cf-tiers" class="btn btn-outline">
          ← crowdfunding.html に戻ってプランを変更する
        </a>
      </div>
    `;

    // スポンサー名のリアルタイム編集＆GAS引き継ぎURL更新
    const sponsorInput = document.getElementById("pay-sponsor-name-input");
    const sponsorPreview = document.getElementById("pay-sponsor-id-preview");
    if (sponsorInput && sponsorPreview) {
      sponsorInput.addEventListener("input", () => {
        const clean = sponsorInput.value.trim().replace(/[^a-zA-Z0-9_]/g, "") || "YourName";
        plan.sponsorName = clean;
        plan.sponsorIdPreview = `AZ-104_${clean}`;
        sponsorPreview.textContent = plan.sponsorIdPreview;
        saveSelectedPlan(plan);
        syncGasStepsUi(plan, authSession);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", renderPage);
})();
