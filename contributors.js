"use strict";
const IS_PREVIEW = window.CONTRIBUTORS_PREVIEW_REQUIRE_X === true;
const API_URL =
  window.NOVEL_PORTAL_API_BASE_URL.replace(/\/+$/, "") +
  "/api/public/contributors";
const root = document.getElementById("contributors");
function validUrl(v) {
  try {
    const raw = String(v || '').trim();

    if (!raw) return '';

    if (/^images\/contributors\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/i.test(raw)) {
      return new URL(
        raw,
        'https://novel-recommend.duckdns.org/'
      ).href;
    }

    const u = new URL(raw, document.baseURI);
    return ['https:', 'http:'].includes(u.protocol) ? u.href : '';
  } catch {
    return '';
  }
}
function validExternalUrl(value) {
  const raw = String(value || '').trim();
  if (!/^https?:\/\//i.test(raw)) return '';
  return validUrl(raw);
}
function line(parent, tag, text, cls) { const el = document.createElement(tag); if (cls) el.className = cls; el.textContent = text; parent.appendChild(el); return el }
function section(card, title, value) { if (!value) return; const s = line(card, "div", "", "contributor-section"); line(s, "h3", title); line(s, "p", value) }

async function loadContributors() {
  const token = IS_PREVIEW
    ? sessionStorage.getItem("authToken")
    : null;

  if (IS_PREVIEW && !token) {
    window.location.replace("./login.html");
    throw new Error("ログインが必要です");
  }

  const response = await fetch(API_URL, {
    cache: "no-store",
    headers: IS_PREVIEW
      ? { Authorization: `Bearer ${token}` }
      : {}
  });

  if (IS_PREVIEW && (response.status === 401 || response.status === 403)) {
    window.location.replace("./login.html");
    throw new Error("ログイン情報を確認してください");
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response.json();
}

async function init() {
  try {
    const data = await loadContributors();
    if (!Array.isArray(data.contributors)) throw new Error("協力者一覧データがありません。Apps Scriptを更新してください"); for (const c of data.contributors) {
      if (
        window.CONTRIBUTORS_PREVIEW_REQUIRE_X === true &&
        !String(c.xName || "").trim()
      ) continue;
      const card = line(root, "article", "", "contributor"); const header = line(card, "div", "", "contributor-header"); const avatar = document.createElement("img"); avatar.className = "contributor-avatar"; avatar.alt = ""; avatar.loading = "lazy"; avatar.src = validUrl(c.icon) || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect width='80' height='80' fill='%23e8eef7'/%3E%3C/svg%3E"; avatar.onerror = () => { avatar.onerror = null; avatar.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Ccircle cx='40' cy='40' r='40' fill='%23e8eef7'/%3E%3Ccircle cx='40' cy='30' r='13' fill='%23b6c6de'/%3E%3Cpath d='M15 75c2-20 12-29 25-29s23 9 25 29' fill='%23b6c6de'/%3E%3C/svg%3E"; }; header.appendChild(avatar); const info = line(header, "div", ""); line(info, "h2", c.name || "お名前未登録"); const handle = String(c.xName || "").trim().replace(/^@/, ""); const x = /^[A-Za-z0-9_]{1,15}$/.test(handle) ? "https://x.com/" + handle : ""; if (x) { const a = line(info, "a", c.xName || "Xプロフィール"); a.href = x; a.target = "_blank"; a.rel = "noopener noreferrer" } else if (c.xName) line(info, "span", c.xName); if (c.genres) { const s = line(card, "div", "", "contributor-section"); line(s, "h3", "好きなジャンル"); c.genres.split(/[、,，\n]/).map(v => v.trim()).filter(Boolean).forEach(v => line(s, "span", v, "genre-pill")) } section(card, "実績・活動歴", c.achievements); section(card, "一言", c.message);// Xの表示は既存のまま。外部リンクは1件のみ表示する。
      const externalUrl = validExternalUrl(c.externalUrl);
      if (externalUrl) {
        const block = line(card, "div", "", "contributor-section contributor-external");
        line(block, "h3", "外部リンク");
        const a = line(block, "a", String(c.externalLabel || "外部サイト").trim() || "外部サイト", "contributor-external-link");
        a.href = externalUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
    } if (!data.contributors.length) line(root, "p", "協力者情報は準備中です。")
  } catch (e) {
    console.error(e);
    const el = document.getElementById("error");
    el.hidden = false;
    el.textContent = "協力者情報を取得できませんでした。しばらくしてから再度お試しください。";
  } finally {
    document.getElementById("loading").hidden = true
  }
} init();
