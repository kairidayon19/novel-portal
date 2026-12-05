'use strict';
const $ = id => document.getElementById(id);
let books = [], visible = [], shown = 0;
const FAVORITES_KEY = "novel-portal-favorites-v1";
let favorites = new Set();
try { favorites = new Set(JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]")); } catch (e) { console.warn("お気に入りの読み込みに失敗", e); }
function bookKey(b) { return [b.title, b.author, b.label].map(v => String(v || "").trim().normalize("NFKC")).join("|釁|"); }
function toggleFavorite(key) { if (favorites.has(key)) favorites.delete(key); else favorites.add(key); try { localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites])); } catch (e) { console.warn("お気に入りの保存に失敗", e); } update(); }
const PAGE_SIZE = 24;
const collator = new Intl.Collator('ja', { numeric: true, sensitivity: 'base' });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function safeUrl(url) { try { const u = new URL(url); return ['https:', 'http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } }
function genreTags(value) {
  // 明示的な区切り文字のみ分割。例: 「青春ラブコメ」は1ジャンルとして保持。
  const genres = String(value ?? '').split(/[、,，\n／/]+/).map(x => x.trim()).filter(Boolean);
  return genres.length ? genres.map(g => `<span class="genre-pill">${esc(g)}</span>`).join('') : '—';
}
function makeCard(b) {
  const card = document.createElement('article');
  card.className = 'book';
  const links = [['BOOK☆WALKER', b.bookwalker, ''], ['Amazon', b.amazon, 'amazon']]
    .filter(x => safeUrl(x[1]))
    .map(([name, url, cls]) => `<a class="${cls}" href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer sponsored">${name} ↗</a>`).join('');
  const coverUrl = safeUrl(b.cover || '');
  const coverHtml = coverUrl
    ? `<img class="book-cover-image" src="${esc(coverUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
    : '<span class="book-cover-placeholder">NO IMAGE</span>';
  const date = b.date ? `${b.date.slice(0, 4)}年${Number(b.date.slice(5))}月` : '未設定';
  const key = bookKey(b);
  const isFavorite = favorites.has(key);
  card.innerHTML = `
    <h3 class="book-title"><span class="book-title-text">${esc(b.title)}</span>${b.isNew ? '<span class="new-badge new-badge-inline">NEW</span>' : ''}</h3>
    <div class="book-body">
      <button class="book-cover favorite-cover ${isFavorite ? 'is-favorite' : ''}" type="button"
        aria-pressed="${isFavorite}" aria-label="${esc(b.title)}を${isFavorite ? 'お気に入りから解除' : 'お気に入りに登録'}">
        ${coverHtml}<span class="favorite-check" aria-hidden="true">${isFavorite ? '♥' : '♡'}</span>
      </button>
      <div class="book-details">
        <dl class="meta">
          <dt>著者</dt><dd>${esc(b.author) || '—'}</dd>
          <dt>イラスト</dt><dd>${esc(b.illustrator) || '—'}</dd>
          <dt>レーベル</dt><dd>${esc(b.label) || '—'}</dd>
          <dt>発売日</dt><dd>${esc(date)}</dd>
          <dt>刊行状況</dt><dd>${esc(b.publication) || '未設定'}</dd>
          <dt>ジャンル</dt><dd class="book-genres">${genreTags(b.genre)}</dd>
        </dl>
      </div>
    </div>${links ? `<div class="links">${links}</div>` : ''}`;
  card.querySelector('.favorite-cover').addEventListener('click', () => toggleFavorite(key));
  const image = card.querySelector('.book-cover-image');
  if (image) image.addEventListener('error', () => {
    image.replaceWith(Object.assign(document.createElement('span'), {
      className: 'book-cover-placeholder', textContent: 'NO IMAGE'
    }));
  }, { once: true });
  return card;
}

function appendPage() { const fragment = document.createDocumentFragment(); visible.slice(shown, shown + PAGE_SIZE).forEach(b => fragment.appendChild(makeCard(b))); $('cards').appendChild(fragment); shown = Math.min(shown + PAGE_SIZE, visible.length); $('more').hidden = shown >= visible.length; }
const norm = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase();
let genreOptions = [];
function selectedGenres() {
  return [...document.querySelectorAll('#genre-checkboxes input[type="checkbox"]:checked')].map(el => el.value);
}

function matchesGenre(filterGenres, selected) {
  if (!selected.length) return true;

  const genres = Array.isArray(filterGenres)
    ? filterGenres.map(norm)
    : [];

  return selected.some(genre =>
    genres.includes(norm(genre))
  );
}
function renderGenres(genres) {
  genreOptions = [...new Set(genres.map(v => String(v).trim()).filter(Boolean))];
  const root = $('genre-checkboxes');
  root.replaceChildren();
  genreOptions.forEach((genre, i) => {
    const label = document.createElement('label');
    label.className = 'genre-option';
    const input = document.createElement('input');
    input.type = 'checkbox'; input.name = 'genre'; input.value = genre;
    input.id = 'genre-check-' + i;
    input.addEventListener('change', update);
    const span = document.createElement('span'); span.textContent = genre;
    label.append(input, span); root.append(label);
  });
}
function markSelections() {
  ['year', 'month', 'status'].forEach(id => $(id).classList.toggle('is-selected', Boolean($(id).value)));
  $('sort').classList.toggle('is-selected', $('sort').value !== 'title');
  const active = ['year', 'month', 'status'].filter(id => Boolean($(id).value)).length + selectedGenres().length;
  const badge = $('filter-active-count');
  badge.textContent = `${active}件選択中`;
  badge.hidden = active === 0;
  const count = selectedGenres().length;
  $('genre-selected-count').textContent = count ? `（${count}件選択中）` : '';
  $('genre-checkboxes').classList.toggle('has-selection', count > 0);
}
function update() {
  const query = norm($('search').value.trim());
  const field = document.querySelector('input[name="field"]:checked').value;
  const year = $('year').value, month = $('month').value;
  const status = $('status').value, genre = selectedGenres(), sort = $('sort').value;
  visible = books.filter(b => {
    const date = String(b.date ?? '');
    if (year && date.slice(0, 4) !== year) return false;
    if (month && Number(date.slice(5, 7)) !== Number(month)) return false;
    if (status) {
      const statusMap = {
        '刊行中': 'ONGOING',
        '完結': 'COMPLETED',
        '打ち切り': 'DISCONTINUED'
      };

      if (b.status !== (statusMap[status] || status)) {
        return false;
      }
    }
    if (!matchesGenre(b.filterGenres, genre)) return false;
    if ($('favorites-only').checked && !favorites.has(bookKey(b))) return false;
    if ($('new-only').checked && !b.isNew) return false;
    if (!query) return true;
    const fields = field === 'all' ? ['title', 'author', 'illustrator', 'label'] : [field];
    return fields.some(k => norm(b[k]).includes(query));
  });
  visible.sort((a, b) => sort === 'date-desc'
    ? String(b.date ?? '').localeCompare(String(a.date ?? '')) || collator.compare(a.title, b.title)
    : sort === 'date-asc'
      ? String(a.date ?? '').localeCompare(String(b.date ?? '')) || collator.compare(a.title, b.title)
      : collator.compare(a[sort] ?? '', b[sort] ?? ''));
  $('count').textContent = visible.length.toLocaleString('ja-JP');
  $('hint').textContent = `全${books.length.toLocaleString('ja-JP')}作品から検索`;
  $('loading').hidden = true;
  $('cards').replaceChildren(); $('empty').hidden = visible.length !== 0;
  shown = 0; markSelections(); appendPage();
}

// 同一オリジンが標準。別ドメインでAPIを公開した場合のみ設定を使用する。
function publicBooksApiUrl() {
  const base = window.NOVEL_PORTAL_API_BASE_URL;
  if (typeof base !== 'string' || !base.trim()) return '/api/public/books';
  try {
    const url = new URL(base.trim());
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) {
      throw new Error('API接続先はHTTPSを使用してください');
    }
    return url.href.replace(/\/+$/, '') + '/api/public/books';
  } catch (error) {
    console.error('API接続先の設定が不正です', error);
    throw new Error('API接続先の設定を確認してください');
  }
}


function convertApiBook(b) {
  const publicationLabels = {
    ONGOING: '刊行中',
    COMPLETED: '完結',
    DISCONTINUED: '打ち切り',
  };

  const genreNames = Array.isArray(b.genres)
    ? b.genres.map(g => g.name).filter(Boolean)
    : [];

  return {
    title: b.title,
    author: b.author,
    illustrator: b.illustrator || '',
    label: b.label,
    date: `${b.releaseYear}-${String(b.releaseMonth).padStart(2, '0')}`,
    status: b.publicationStatus,
    publication: publicationLabels[b.publicationStatus] || '未設定',
    genre: b.displayGenres || '',
    filterGenres: genreNames,
    bookwalker: b.bookwalkerUrl || '',
    amazon: b.amazonUrl || '',
    cover: b.coverUrl || '',
    isNew: (() => {
      if (!b.publishedAt) return false;

      // 2026年11月11日に初期登録した411作品はNEW対象外
      if (b.publishedAt === '2026-11-10T15:00:00.000Z') return false;

      const publishedTime = new Date(b.publishedAt).getTime();
      const now = Date.now();
      const fourteenDays = 14 * 24 * 60 * 60 * 1000;

      return Number.isFinite(publishedTime)
        && now >= publishedTime
        && now - publishedTime < fourteenDays;
    })(),
  };
}

async function init() {
  try {
    const res = await fetch(publicBooksApiUrl(), {
      cache: 'no-store'
    });

    if (!res.ok) {
      throw new Error('HTTP ' + res.status);
    }

    const response = await res.json();

    if (!Array.isArray(response.books)) {
      throw new Error('作品データの形式が不正です');
    }

    books = response.books.map(convertApiBook);

    // ジャンル検索候補は有効なジャンルマスタから取得
    const genreUrl = publicBooksApiUrl().replace(
      /\/books$/,
      '/books/genres'
    );

    const genreResponse = await fetch(genreUrl, {
      cache: 'no-store'
    });

    if (!genreResponse.ok) {
      throw new Error('ジャンル一覧の取得に失敗しました');
    }

    const genreData = await genreResponse.json();

    if (!Array.isArray(genreData.genres)) {
      throw new Error('ジャンル一覧の形式が不正です');
    }

    renderGenres(genreData.genres.map(genre => genre.name));

    const years = [
      ...new Set(
        books
          .map(b => String(b.date ?? '').slice(0, 4))
          .filter(y => /^\d{4}$/.test(y))
      )
    ].sort((a, b) => b.localeCompare(a));

    const yearSelect = $('year');
    yearSelect.replaceChildren(new Option('すべての年', ''));

    years.forEach(y => {
      yearSelect.add(new Option(`${y}年`, y));
    });

    const monthSelect = $('month');
    monthSelect.replaceChildren(new Option('すべての月', ''));

    for (let m = 1; m <= 12; m++) {
      monthSelect.add(new Option(`${m}月`, String(m)));
    }

    $('loading').hidden = true;
    update();

  } catch (e) {
    $('loading').hidden = true;
    $('hint').textContent = 'データの読み込みに失敗しました';
    $('empty').hidden = false;
    $('empty').textContent =
      'データを読み込めませんでした。APIへの接続を確認してください。';
    console.error(e);
  }
}

$('search').addEventListener('input', update);
document.querySelectorAll('input[name="field"]').forEach(x => x.addEventListener('change', update));
['year', 'month', 'status', 'sort'].forEach(id => $(id).addEventListener('change', update));
$('clear').addEventListener('click', () => {
  $('search').value = '';
  document.querySelector('input[name="field"][value="all"]').checked = true;
  ['year', 'month', 'status'].forEach(id => $(id).value = '');
  $('favorites-only').checked = false;
  $('new-only').checked = false;
  document.querySelectorAll('#genre-checkboxes input').forEach(el => el.checked = false);
  $('sort').value = 'title'; update();
});
$('more').addEventListener('click', appendPage);
$('favorites-only').addEventListener('change', update);
$('new-only').addEventListener('change', update);
init();
