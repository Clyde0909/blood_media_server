'use strict';

/* ============================================================
 * 유틸
 * ============================================================ */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const t = (key, vars) => I18n.t(key, vars);
const trError = (detail) => I18n.translateError(detail);
const trPresetName = (name) => I18n.translatePresetName(name);

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatBytes(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '-';
  let v = Number(n);
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${i === 0 ? v : v.toFixed(v >= 100 ? 0 : 1)} ${units[i]}`;
}

function formatDuration(sec) {
  if (!sec || sec <= 0) return '';
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const mm = String(m).padStart(h > 0 ? 2 : 1, '0');
  const sss = String(ss).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${sss}` : `${mm}:${sss}`;
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(I18n.locale(), {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

const KIND_ICON = { video: '▶', comic: '▤', image: '◫', file: '◆' };
const kindLabel = (k) => {
  const key = `kind.${k}`;
  const value = t(key);
  return value === key ? k : value;
};
const kindIcon = (k) => KIND_ICON[k] || '◆';
const statusLabel = (s) => {
  const key = `status.${s}`;
  const value = t(key);
  return value === key ? s : value;
};

/* ============================================================
 * 상태
 * ============================================================ */
const state = {
  started: false,
  authRequired: false,
  view: 'media',
  kind: 'all',
  tagId: null,
  q: '',
  media: { items: [], total: 0, loading: false, seq: 0 },
  comics: { items: [], total: 0, loading: false, seq: 0 },
  tags: [],
  settings: null,
  jobs: [],
  editingPreset: null,
  detail: null,
  modalVariant: 'original',
  reader: null,
  uploads: [],
  uploadSeq: 0,
  pollingStarted: false,
  loginError: null,
};

/* ============================================================
 * API / 토스트
 * ============================================================ */
async function api(path, opts = {}) {
  const init = { method: opts.method || (opts.body !== undefined ? 'POST' : 'GET'), headers: {} };
  if (opts.body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(opts.body);
  }
  const res = await fetch(path, init);
  if (res.status === 401) {
    const err = new Error(t('auth.required'));
    err.isAuth = true;
    showLogin();
    throw err;
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!res.ok) {
    let msg = t('error.requestFailed', { status: res.status });
    if (data && data.detail) {
      msg = typeof data.detail === 'string' ? trError(data.detail) : JSON.stringify(data.detail);
    }
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

function toast(message, type = 'error') {
  const root = $('#toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => el.remove(), type === 'error' ? 4200 : 2600);
}

/* ============================================================
 * 인증
 * ============================================================ */
async function checkAuthAndStart() {
  try {
    const res = await fetch('/api/auth/status');
    const status = await res.json();
    state.authRequired = !!status.required;
    if (status.required && !status.authenticated) {
      showLogin();
    } else {
      startApp();
    }
  } catch (e) {
    showLogin();
  }
}

function showLogin() {
  state.started = false;
  closeModal();
  closeReader();
  $('#app').classList.add('hidden');
  $('#login-screen').classList.remove('hidden');
  const input = $('#login-password');
  if (input) { input.value = ''; setTimeout(() => input.focus(), 30); }
}

function startApp() {
  if (state.started) return;
  state.started = true;
  $('#login-screen').classList.add('hidden');
  $('#app').classList.remove('hidden');
  $('#logout-btn').classList.toggle('hidden', !state.authRequired);
  renderKindFilters();
  refreshTags();
  setView(state.view);
  startPolling();
}

function setLoginError(error) {
  state.loginError = error || null;
  const errEl = $('#login-error');
  if (!errEl) return;
  if (!error) {
    errEl.textContent = '';
    errEl.classList.add('hidden');
    return;
  }
  errEl.textContent = error.key ? t(error.key) : trError(error.detail);
  errEl.classList.remove('hidden');
}

function bindLogin() {
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('#login-password');
    setLoginError(null);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: input.value }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setLoginError(data && data.detail ? { detail: data.detail } : { key: 'auth.loginFailed' });
        return;
      }
      input.value = '';
      state.started = false;
      startApp();
    } catch (err) {
      setLoginError({ key: 'auth.connectFailed' });
    }
  });
}

/* ============================================================
 * 미디어 목록 / 카드
 * ============================================================ */
function renderKindFilters() {
  const kinds = [
    ['all', t('kind.all')], ['video', t('kind.video')], ['comic', t('kind.comic')],
    ['image', t('kind.image')], ['file', t('kind.other')],
  ];
  const el = $('#kind-filters');
  el.innerHTML = kinds.map(([key, label]) =>
    `<button class="chip ${state.kind === key ? 'active' : ''}" data-kind="${key}">${label}</button>`
  ).join('');
}

function renderTagFilters() {
  const el = $('#tag-filters');
  if (!state.tags.length) { el.innerHTML = ''; return; }
  let html = `<button class="chip ${state.tagId === null ? 'active' : ''}" data-tag-id="">${esc(t('media.allTags'))}</button>`;
  html += state.tags.map((t) =>
    `<button class="chip ${state.tagId === t.id ? 'active' : ''}" data-tag-id="${t.id}">#${esc(t.name)} <span class="cnt">${t.count}</span></button>`
  ).join('');
  el.innerHTML = html;
}

async function refreshTags() {
  try {
    const data = await api('/api/tags');
    state.tags = data.items || [];
    if (state.tagId !== null && !state.tags.some((t) => t.id === state.tagId)) {
      state.tagId = null;
    }
    renderTagFilters();
    if (state.detail) updateTagSuggestions();
  } catch (e) { /* 인증 오류는 api()에서 처리 */ }
}

function cardHtml(m) {
  const kind = m.kind;
  const metaParts = [formatBytes(m.size)];
  if (kind === 'video' && m.width && m.height) metaParts.push(`${m.width}×${m.height}`);
  metaParts.push(formatDate(m.created_at));
  const tags = (m.tags || []).map((t) => `<span class="tag-pill">${esc(t.name)}</span>`).join('');
  const dur = kind === 'video' && m.duration ? `<span class="duration">${formatDuration(m.duration)}</span>` : '';
  const img = kind === 'image'
    ? `<img src="/api/media/${m.id}/stream/original" loading="lazy" alt="">`
    : '';
  const openLabel = kind === 'comic' ? t('media.action.read') : kind === 'file' ? t('media.action.info') : t('media.action.open');
  return `<div class="card" data-id="${m.id}" data-kind="${kind}">
    <div class="thumb kind-${kind}">
      ${img}
      <span class="kind-ico">${kindIcon(kind)}</span>
      <span class="kind-badge">${kindLabel(kind)}</span>
      ${dur}
    </div>
    <div class="card-body">
      <div class="card-title" title="${esc(m.name)}">${esc(m.name)}</div>
      <div class="card-meta">${metaParts.join(' · ')}</div>
      ${tags ? `<div class="card-tags">${tags}</div>` : ''}
    </div>
    <div class="card-actions">
      <button class="btn small" data-act="open">${openLabel}</button>
      <a class="btn small icon" data-act="download" href="/api/media/${m.id}/download" download title="${esc(t('common.download'))}">⬇</a>
      <button class="btn small icon danger" data-act="delete" title="${esc(t('common.delete'))}">✕</button>
    </div>
  </div>`;
}

function findMedia(id) {
  return state.media.items.find((m) => m.id === id) || state.comics.items.find((m) => m.id === id);
}

function openMediaItem(id, kind) {
  if (kind === 'comic') openReader(id);
  else openDetail(id);
}

async function deleteMedia(id) {
  const m = findMedia(id) || (state.detail && state.detail.id === id ? state.detail : null);
  const name = m ? m.name : `#${id}`;
  if (!confirm(t('media.deleteConfirm', { name }))) return;
  try {
    await api(`/api/media/${id}`, { method: 'DELETE' });
    toast(t('media.deleted'), 'success');
    if (state.detail && state.detail.id === id) closeModal();
    refreshTags();
    if (state.view === 'media') await loadMedia(true);
    else if (state.view === 'comics') await loadComics(true);
    else if (state.view === 'jobs') await loadJobs();
    poll();
  } catch (e) {
    if (!e.isAuth) toast(e.message);
  }
}

function bindMediaGrid(grid) {
  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    const id = Number(card.dataset.id);
    const kind = card.dataset.kind;
    const actEl = e.target.closest('[data-act]');
    const act = actEl ? actEl.dataset.act : 'open';
    if (act === 'download') return; // 기본 링크 동작
    e.preventDefault();
    if (act === 'delete') { deleteMedia(id); return; }
    openMediaItem(id, kind);
  });
}

/* ============================================================
 * 미디어 뷰
 * ============================================================ */
async function loadMedia(reset = true) {
  const seq = ++state.media.seq;
  if (reset) state.media.loading = true;
  const offset = reset ? 0 : state.media.items.length;
  const params = new URLSearchParams();
  if (state.kind !== 'all') params.set('kind', state.kind);
  if (state.tagId !== null) params.set('tag_id', String(state.tagId));
  if (state.q.trim()) params.set('q', state.q.trim());
  params.set('limit', '60');
  params.set('offset', String(offset));
  try {
    const data = await api(`/api/media?${params.toString()}`);
    if (seq !== state.media.seq) return;
    if (reset) state.media.items = data.items;
    else state.media.items = state.media.items.concat(data.items);
    state.media.total = data.total;
    renderMediaView();
  } catch (e) {
    if (!e.isAuth) toast(e.message);
  } finally {
    if (seq === state.media.seq) state.media.loading = false;
  }
}

function renderMediaView() {
  const grid = $('#media-grid');
  const empty = $('#media-empty');
  const emptyText = $('#media-empty-text');
  const loadMore = $('#load-more');
  const meta = $('#media-meta');
  const items = state.media.items;
  meta.textContent = t('media.count', { count: state.media.total });
  if (!items.length) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    const filtered = state.q.trim() || state.kind !== 'all' || state.tagId !== null;
    emptyText.textContent = filtered ? t('media.emptyFiltered') : t('media.emptyAll');
    loadMore.classList.add('hidden');
    return;
  }
  empty.classList.add('hidden');
  grid.innerHTML = items.map(cardHtml).join('');
  loadMore.classList.toggle('hidden', items.length >= state.media.total);
}

async function loadComics(reset = true) {
  const seq = ++state.comics.seq;
  const offset = reset ? 0 : state.comics.items.length;
  const params = new URLSearchParams({ kind: 'comic', limit: '200', offset: String(offset) });
  if (state.q.trim()) params.set('q', state.q.trim());
  try {
    const data = await api(`/api/media?${params.toString()}`);
    if (seq !== state.comics.seq) return;
    state.comics.items = reset ? data.items : state.comics.items.concat(data.items);
    state.comics.total = data.total;
    renderComicsView();
  } catch (e) {
    if (!e.isAuth) toast(e.message);
  }
}

function renderComicsView() {
  const grid = $('#comics-grid');
  const empty = $('#comics-empty');
  const loadMore = $('#comics-load-more');
  const items = state.comics.items;
  if (!items.length) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    loadMore.classList.add('hidden');
    return;
  }
  empty.classList.add('hidden');
  grid.innerHTML = items.map(cardHtml).join('');
  loadMore.classList.toggle('hidden', items.length >= state.comics.total);
}

/* ============================================================
 * 업로드 (XHR 스트리밍, 용량 제한 없음)
 * ============================================================ */
function handleFiles(fileList, reopenAfterHidden = false) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  for (const file of files) {
    state.uploads.push({
      uid: ++state.uploadSeq,
      file,
      status: 'waiting',
      progress: 0,
      loaded: 0,
      total: file.size,
      speed: 0,
      error: '',
      xhr: null,
      result: null,
      el: null,
      startedAt: 0,
    });
  }
  $('#upload-panel').classList.remove('hidden');
  renderUploadList();
  pumpUploads();
}

function renderUploadList() {
  const list = $('#upload-list');
  list.innerHTML = state.uploads.map((u) => `
    <div class="upload-item" data-uid="${u.uid}">
      <div class="upload-name" title="${esc(u.file.name)}">${esc(u.file.name)}
        <span class="muted small">${formatBytes(u.file.size)}</span>
      </div>
      <div style="display:flex;align-items:center;gap:4px;">
        <span class="upload-status"></span>
        <button class="icon-btn" data-upload-cancel="${u.uid}" title="${esc(t('upload.cancelTitle'))}">✕</button>
      </div>
      <div class="upload-bar"><div></div></div>
    </div>`).join('');
  for (const u of state.uploads) {
    u.el = list.querySelector(`[data-uid="${u.uid}"]`);
    updateUploadRow(u);
  }
}

function updateUploadRow(u) {
  if (!u.el) return;
  const bar = u.el.querySelector('.upload-bar');
  const fill = bar.querySelector('div');
  const status = u.el.querySelector('.upload-status');
  const pct = Math.max(0, Math.min(100, Math.round((u.progress || 0) * 100)));
  fill.style.width = (u.status === 'done' ? 100 : pct) + '%';
  bar.classList.remove('done', 'error');
  status.classList.remove('done', 'error');
  let text = t('upload.waiting');
  if (u.status === 'uploading') {
    text = `${pct}%`;
    if (u.total > 0) text += ` · ${formatBytes(u.loaded)} / ${formatBytes(u.total)}`;
    if (u.speed > 0) text += ` · ${formatBytes(u.speed)}/s`;
  } else if (u.status === 'done') {
    text = t('upload.done');
    if (u.result && u.result.kind === 'comic') text = t('upload.doneComic');
    else if (u.result && u.result.kind === 'video' && (u.result.transcodes || []).length) text = t('upload.doneTranscode');
    bar.classList.add('done');
    status.classList.add('done');
  } else if (u.status === 'cancelled') {
    text = t('upload.cancelled');
  } else if (u.status === 'error') {
    text = u.error || t('upload.failed');
    bar.classList.add('error');
    status.classList.add('error');
  }
  status.textContent = text;
}

function pumpUploads() {
  const MAX = 2;
  let active = state.uploads.filter((u) => u.status === 'uploading').length;
  for (const u of state.uploads) {
    if (active >= MAX) break;
    if (u.status === 'waiting') {
      startUpload(u);
      active++;
    }
  }
}

function startUpload(u) {
  u.status = 'uploading';
  u.startedAt = performance.now();
  updateUploadRow(u);
  const xhr = new XMLHttpRequest();
  u.xhr = xhr;
  xhr.open('POST', '/api/media/upload');
  xhr.setRequestHeader('X-File-Name', encodeURIComponent(u.file.name));
  xhr.setRequestHeader('Content-Type', u.file.type || 'application/octet-stream');
  xhr.upload.onprogress = (e) => {
    if (!e.lengthComputable) return;
    u.loaded = e.loaded;
    u.total = e.total;
    u.progress = e.total > 0 ? e.loaded / e.total : 0;
    const elapsed = (performance.now() - u.startedAt) / 1000;
    if (elapsed > 0.3) u.speed = e.loaded / elapsed;
    updateUploadRow(u);
  };
  xhr.onload = () => {
    u.xhr = null;
    if (u.status === 'cancelled') { pumpUploads(); return; }
    if (xhr.status >= 200 && xhr.status < 300) {
      let result = null;
      try { result = JSON.parse(xhr.responseText); } catch { /* ignore */ }
      u.status = 'done';
      u.progress = 1;
      u.result = result;
      u.speed = 0;
      updateUploadRow(u);
      afterUploadSuccess(u, result);
    } else {
      let msg = t('upload.failedStatus', { status: xhr.status });
      try {
        const data = JSON.parse(xhr.responseText);
        if (data && data.detail && typeof data.detail === 'string') msg = trError(data.detail);
      } catch { /* ignore */ }
      if (xhr.status === 401) { showLogin(); return; }
      u.status = 'error';
      u.error = msg;
      updateUploadRow(u);
      toast(`${u.file.name}: ${msg}`);
    }
    pumpUploads();
  };
  xhr.onerror = () => {
    if (u.status === 'cancelled') return;
    u.xhr = null;
    u.status = 'error';
    u.error = t('upload.networkError');
    updateUploadRow(u);
    toast(`${u.file.name}: ${t('upload.networkError')}`);
    pumpUploads();
  };
  xhr.onabort = () => {
    u.xhr = null;
    if (u.status !== 'cancelled') {
      u.status = 'cancelled';
      updateUploadRow(u);
    }
    pumpUploads();
  };
  xhr.send(u.file);
}

function cancelUpload(uid) {
  const u = state.uploads.find((x) => x.uid === uid);
  if (!u) return;
  if (u.status === 'uploading' && u.xhr) {
    u.status = 'cancelled';
    try { u.xhr.abort(); } catch { /* ignore */ }
    updateUploadRow(u);
    pumpUploads();
  } else if (u.status === 'waiting') {
    u.status = 'cancelled';
    updateUploadRow(u);
    pumpUploads();
  } else {
    // 완료/실패 항목 제거
    state.uploads = state.uploads.filter((x) => x.uid !== uid);
    renderUploadList();
    if (!state.uploads.length) $('#upload-panel').classList.add('hidden');
  }
}

function afterUploadSuccess(u, data) {
  refreshTags();
  if (state.view === 'media') loadMedia(true);
  else if (state.view === 'comics' && data && data.kind === 'comic') loadComics(true);
  setTimeout(poll, 300);
}

function closeUploadPanel() {
  state.uploads = state.uploads.filter((u) => u.status === 'uploading' || u.status === 'waiting');
  $('#upload-panel').classList.add('hidden');
  if (!state.uploads.length) renderUploadList();
}

/* ============================================================
 * 상세 모달 (영상 / 이미지 / 파일)
 * ============================================================ */
async function openDetail(id, variant = null) {
  try {
    if (!state.settings) {
      try { state.settings = await api('/api/settings'); } catch { /* ignore */ }
    }
    const d = await api(`/api/media/${id}`);
    state.detail = d;
    state.modalVariant = variant !== null && variant !== undefined ? String(variant) : 'original';
    resolveSelectedVariant(d);
    renderModal();
  } catch (e) {
    if (!e.isAuth) toast(e.message);
  }
}

function resolveSelectedVariant(d) {
  if (state.modalVariant === 'original') return;
  const t = (d.transcodes || []).find(
    (x) => String(x.id) === String(state.modalVariant) && x.status === 'done'
  );
  if (!t) state.modalVariant = 'original';
}

function streamUrl(mediaId, variant) {
  return `/api/media/${mediaId}/stream/${variant || 'original'}`;
}

function previewHtml(d) {
  if (d.kind === 'video') {
    return `<video id="detail-video" controls preload="metadata" src="${streamUrl(d.id, state.modalVariant)}"></video>`;
  }
  if (d.kind === 'image') {
    return `<img src="${streamUrl(d.id, 'original')}" alt="${esc(d.name)}">`;
  }
  return `<div class="preview-placeholder">${kindIcon(d.kind)}<span>${esc(t('detail.noPreview'))}</span></div>`;
}

function infoHtml(d) {
  const rows = [
    [t('info.kind'), kindLabel(d.kind)],
    [t('info.size'), formatBytes(d.size)],
    [t('info.filename'), d.original_name],
  ];
  if (d.kind === 'video' || d.kind === 'image') {
    rows.push([t('info.resolution'), d.width && d.height ? `${d.width}×${d.height}` : '-']);
  }
  if (d.kind === 'video') rows.push([t('info.duration'), formatDuration(d.duration) || '-']);
  if (d.kind === 'comic') rows.push([t('info.pages'), d.page_count ? t('info.pageCount', { count: d.page_count }) : '-']);
  rows.push([t('info.uploaded'), formatDate(d.created_at)]);
  return `<dl class="info-list">${rows.map(([k, v]) =>
    `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}

function renderModal() {
  const d = state.detail;
  if (!d) return;
  const root = $('#modal-root');
  const isVideo = d.kind === 'video';
  root.innerHTML = `<div class="modal-backdrop" id="modal-backdrop">
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-head">
        <div class="modal-title" id="modal-title">${esc(d.name)}</div>
        <button class="btn small" id="modal-rename">${esc(t('detail.rename'))}</button>
        <button class="icon-btn" id="modal-close" title="${esc(t('common.close'))}">✕</button>
      </div>
      <div class="modal-body">
        <div class="modal-preview">
          <div id="modal-preview">${previewHtml(d)}</div>
          ${isVideo ? '<div class="variant-row" id="variant-buttons"></div>' : ''}
        </div>
        <div class="modal-side">
          <div class="panel-box">${infoHtml(d)}</div>
          <div class="panel-box">
            <h3>${esc(t('detail.tags'))}</h3>
            <div class="tag-editor" id="modal-tags"></div>
            <form class="tag-add" id="modal-tag-form">
              <input id="modal-tag-input" list="tag-suggest" maxlength="50" placeholder="${esc(t('detail.tagPlaceholder'))}">
              <datalist id="tag-suggest"></datalist>
              <button class="btn small" type="submit">${esc(t('detail.add'))}</button>
            </form>
          </div>
          ${isVideo ? `
          <div class="panel-box">
            <h3>${esc(t('detail.encoding'))}</h3>
            <div id="modal-transcodes"></div>
            <form class="inline-form" id="modal-transcode-form">
              <select id="modal-preset-select"></select>
              <button class="btn small primary" type="submit">${esc(t('detail.startEncoding'))}</button>
            </form>
          </div>` : ''}
        </div>
      </div>
      <div class="modal-footer">
        <a class="btn small" href="/api/media/${d.id}/download" download>${esc(t('detail.downloadOriginal'))}</a>
        <span class="spacer"></span>
        <button class="btn small danger" id="modal-delete">${esc(t('common.delete'))}</button>
      </div>
    </div>
  </div>`;

  $('#modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
  $('#modal-close').addEventListener('click', closeModal);
  $('#modal-delete').addEventListener('click', () => deleteMedia(d.id));
  $('#modal-rename').addEventListener('click', async () => {
    const next = prompt(t('detail.renamePrompt'), state.detail.name);
    if (!next || !next.trim() || next.trim() === state.detail.name) return;
    try {
      const updated = await api(`/api/media/${state.detail.id}`, {
        method: 'PATCH', body: { name: next.trim() },
      });
      state.detail = updated;
      const title = $('#modal-title');
      if (title) title.textContent = updated.name;
      toast(t('detail.renamed'), 'success');
      refreshCurrentList();
    } catch (e) { if (!e.isAuth) toast(e.message); }
  });

  bindModalTags();
  updateModalTags();
  updateTagSuggestions();

  if (isVideo) {
    const video = $('#detail-video');
    if (video) {
      video.addEventListener('error', () => {
        toast(t('detail.playbackWarning'));
      });
    }
    renderVariantButtons();
    renderModalTranscodes();
    populatePresetSelect();
    $('#modal-transcode-form').addEventListener('submit', startTranscodeFromModal);
  }
}

function refreshCurrentList() {
  if (state.view === 'media') loadMedia(true);
  else if (state.view === 'comics') loadComics(true);
  else if (state.view === 'jobs') loadJobs();
}

function closeModal() {
  const root = $('#modal-root');
  if (root) root.innerHTML = '';
  state.detail = null;
  state.modalVariant = 'original';
}

function renderVariantButtons() {
  const container = $('#variant-buttons');
  const d = state.detail;
  if (!container || !d) return;
  const done = (d.transcodes || []).filter((t) => t.status === 'done');
  const variants = [{ key: 'original', label: t('common.original') }].concat(done.map((job) => ({
    key: String(job.id),
    label: `${trPresetName(job.preset_name)} · ${job.out_height ? job.out_height + 'p' : t('common.original')}`,
  })));
  container.innerHTML = variants.map((v) =>
    `<button class="variant-btn ${String(state.modalVariant) === v.key ? 'active' : ''}" data-variant="${v.key}">${esc(v.label)}</button>`
  ).join('');
  container.onclick = (e) => {
    const btn = e.target.closest('.variant-btn');
    if (!btn || !state.detail) return;
    const key = btn.dataset.variant;
    if (key === state.modalVariant) return;
    state.modalVariant = key;
    const video = $('#detail-video');
    if (video) {
      video.src = streamUrl(state.detail.id, key);
      video.load();
      video.play().catch(() => {});
    }
    renderVariantButtons();
  };
}

function jobItemHtml(t, opts = {}) {
  const active = t.status === 'pending' || t.status === 'processing';
  const pct = Math.round((t.progress || 0) * 100);
  const title = opts.showMedia ? esc(t.media_name) : esc(trPresetName(t.preset_name));
  const metaParts = [];
  if (opts.showMedia) metaParts.push(trPresetName(t.preset_name));
  metaParts.push(t.target_height ? `${t.target_height}p` : t('common.originalResolution'));
  metaParts.push(`CRF ${t.crf}`);
  metaParts.push(t('jobs.audio', { kbps: t.audio_bitrate }));
  if (t.status === 'done') {
    if (t.out_width && t.out_height) metaParts.push(`${t.out_width}×${t.out_height}`);
    if (t.size) metaParts.push(formatBytes(t.size));
  }
  metaParts.push(formatDate(t.created_at));
  let actions = '';
  if (active) {
    actions += `<button class="btn small danger" data-job-act="cancel">${esc(t('jobs.cancel'))}</button>`;
  }
  if (t.status === 'failed' || t.status === 'cancelled') {
    actions += `<button class="btn small" data-job-act="retry">${esc(t('jobs.retry'))}</button>`;
  }
  if (t.status === 'done') {
    if (opts.showPreview) actions += `<button class="btn small" data-job-act="preview">${esc(t('jobs.open'))}</button>`;
    actions += `<a class="btn small" href="/api/media/${t.media_id}/download?variant=${t.id}" download>${esc(t('jobs.download'))}</a>`;
  }
  if (!active) actions += `<button class="btn small danger" data-job-act="delete">${esc(t('jobs.delete'))}</button>`;
  return `<div class="job-item" data-job-id="${t.id}" data-media-id="${t.media_id}">
    <div class="job-top">
      <div class="job-name">${title}</div>
      <span class="status-badge status-${t.status}">${statusLabel(t.status)}</span>
    </div>
    <div class="job-meta">${metaParts.map(esc).join(' · ')}</div>
    ${active ? `<div class="progress"><div style="width:${pct}%"></div></div>` : ''}
    ${t.status === 'failed' && t.error ? `<div class="job-error">${esc(trError(t.error))}</div>` : ''}
    <div class="job-actions">${actions}</div>
  </div>`;
}

function renderModalTranscodes() {
  const container = $('#modal-transcodes');
  const d = state.detail;
  if (!container || !d) return;
  const list = (d.transcodes || []).slice().sort((a, b) => b.id - a.id);
  container.innerHTML = list.length
    ? list.map((t) => jobItemHtml(t, { showMedia: false })).join('')
    : `<div class="muted small" style="margin-bottom:10px;">${esc(t('detail.noTranscodes'))}</div>`;
  container.onclick = (e) => {
    const btn = e.target.closest('[data-job-act]');
    if (!btn) return;
    const item = btn.closest('.job-item');
    handleJobAction(btn.dataset.jobAct, Number(item.dataset.jobId), Number(item.dataset.mediaId), false);
  };
}

function populatePresetSelect() {
  const select = $('#modal-preset-select');
  const btn = $('#modal-transcode-form button[type="submit"]');
  if (!select) return;
  const presets = (state.settings && state.settings.presets) || [];
  const defId = state.settings ? state.settings.default_preset_id : null;
  if (!presets.length) {
    select.innerHTML = `<option value="">${esc(t('detail.noPresets'))}</option>`;
    if (btn) btn.disabled = true;
    return;
  }
  select.innerHTML = presets.map((p) =>
    `<option value="${p.id}" ${p.id === defId ? 'selected' : ''}>${esc(trPresetName(p.name))} (${p.height ? p.height + 'p' : esc(t('common.original'))}, CRF ${p.crf})</option>`
  ).join('');
  if (btn) btn.disabled = false;
}

async function startTranscodeFromModal(e) {
  e.preventDefault();
  const d = state.detail;
  if (!d) return;
  const select = $('#modal-preset-select');
  const presetId = select ? Number(select.value) : 0;
  if (!presetId) { toast(t('jobs.presetRequired')); return; }
  const btn = e.target.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    await api(`/api/media/${d.id}/transcode`, { method: 'POST', body: { preset_id: presetId } });
    toast(t('jobs.startedToast'), 'success');
    await refreshDetailSilent();
    setTimeout(poll, 200);
  } catch (err) {
    if (!err.isAuth) toast(err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function refreshDetailSilent() {
  const current = state.detail;
  if (!current) return;
  try {
    const data = await api(`/api/media/${current.id}`);
    if (!state.detail || state.detail.id !== data.id) return;
    const beforeVariant = String(state.modalVariant);
    state.detail = data;
    resolveSelectedVariant(data);
    if (data.kind === 'video') {
      renderVariantButtons();
      renderModalTranscodes();
      if (String(state.modalVariant) !== beforeVariant) {
        const video = $('#detail-video');
        if (video) {
          video.src = streamUrl(data.id, state.modalVariant);
          video.load();
        }
      }
    }
    updateModalTags();
  } catch (e) { /* 무시 */ }
}

/* ---- 태그 편집 (모달) ---- */
function bindModalTags() {
  const form = $('#modal-tag-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#modal-tag-input');
      const name = input.value.trim();
      if (!name) return;
      addTagToDetail(name, input);
    });
  }
  const container = $('#modal-tags');
  if (container) {
    container.onclick = (e) => {
      const el = e.target.closest('[data-tag-remove]');
      if (!el) return;
      removeTagFromDetail(Number(el.dataset.tagRemove));
    };
  }
}

function updateModalTags() {
  const container = $('#modal-tags');
  const d = state.detail;
  if (!container || !d) return;
  const tags = d.tags || [];
  container.innerHTML = tags.length
    ? tags.map((tag) => `<span class="tag-pill">${esc(tag.name)}<span class="x" data-tag-remove="${tag.id}" title="${esc(t('detail.removeTagTitle'))}">✕</span></span>`).join('')
    : `<span class="muted small">${esc(t('detail.noTags'))}</span>`;
}

function updateTagSuggestions() {
  const dl = $('#tag-suggest');
  if (!dl) return;
  const attached = new Set(((state.detail && state.detail.tags) || []).map((t) => t.id));
  dl.innerHTML = state.tags
    .filter((t) => !attached.has(t.id))
    .map((t) => `<option value="${esc(t.name)}"></option>`).join('');
}

async function addTagToDetail(name, inputEl) {
  const d = state.detail;
  if (!d) return;
  try {
    let tag = state.tags.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (!tag) {
      try {
        tag = await api('/api/tags', { method: 'POST', body: { name } });
      } catch (err) {
        if (err.status === 409) {
          await refreshTags();
          tag = state.tags.find((t) => t.name.toLowerCase() === name.toLowerCase());
        }
        if (!tag) throw err;
      }
    }
    const ids = (d.tags || []).map((t) => t.id);
    if (!ids.includes(tag.id)) ids.push(tag.id);
    const updated = await api(`/api/media/${d.id}/tags`, { method: 'PUT', body: { tag_ids: ids } });
    if (state.detail && state.detail.id === d.id) {
      state.detail = updated;
      updateModalTags();
    }
    if (inputEl) inputEl.value = '';
    await refreshTags();
    updateTagSuggestions();
    refreshCurrentList();
  } catch (err) {
    if (!err.isAuth) toast(err.message);
  }
}

async function removeTagFromDetail(tagId) {
  const d = state.detail;
  if (!d) return;
  try {
    const ids = (d.tags || []).map((t) => t.id).filter((id) => id !== tagId);
    const updated = await api(`/api/media/${d.id}/tags`, { method: 'PUT', body: { tag_ids: ids } });
    if (state.detail && state.detail.id === d.id) {
      state.detail = updated;
      updateModalTags();
    }
    await refreshTags();
    updateTagSuggestions();
    refreshCurrentList();
  } catch (err) {
    if (!err.isAuth) toast(err.message);
  }
}

/* ============================================================
 * 만화 리더 (ZIP 즉시 조회)
 * ============================================================ */
async function openReader(id) {
  try {
    const info = await api(`/api/comics/${id}`);
    state.reader = {
      id, name: info.name, page_count: info.page_count,
      pages: info.pages || [], index: 0, fit: 'width',
    };
    renderReader();
    showPage(0);
  } catch (e) {
    if (!e.isAuth) toast(e.message);
  }
}

function renderReader() {
  const r = state.reader;
  if (!r) return;
  const root = $('#reader-root');
  root.innerHTML = `<div class="reader">
    <div class="reader-bar">
      <button class="btn small" id="reader-close">${esc(t('reader.close'))}</button>
      <div class="reader-title">${esc(r.name)}</div>
      <div class="reader-controls">
        <button class="btn small" id="reader-prev">${esc(t('reader.prev'))}</button>
        <input id="reader-jump" type="number" min="1" max="${r.page_count}" value="1" title="${esc(t('reader.jumpTitle'))}">
        <span class="reader-count" id="reader-count">/ ${r.page_count}</span>
        <button class="btn small" id="reader-next">${esc(t('reader.next'))}</button>
        <button class="btn small" id="reader-fit">${esc(t('reader.fitScreen'))}</button>
        <a class="btn small" href="/api/media/${r.id}/download" download>⬇ ZIP</a>
      </div>
    </div>
    <div class="reader-stage" id="reader-stage">
      <img id="reader-img" class="fit-width" alt="${esc(t('reader.pageAlt'))}">
      <div id="reader-msg" class="reader-msg hidden">${esc(t('reader.pageError'))}</div>
    </div>
  </div>`;

  const img = $('#reader-img');
  const msg = $('#reader-msg');
  img.addEventListener('load', () => {
    img.classList.remove('loading', 'hidden');
    msg.classList.add('hidden');
  });
  img.addEventListener('error', () => {
    if (!state.reader) return;
    img.classList.add('hidden');
    msg.classList.remove('hidden');
  });

  $('#reader-close').addEventListener('click', closeReader);
  $('#reader-prev').addEventListener('click', () => showPage(state.reader.index - 1));
  $('#reader-next').addEventListener('click', () => showPage(state.reader.index + 1));
  $('#reader-jump').addEventListener('change', (e) => {
    const r = state.reader;
    if (!r) return;
    let n = parseInt(e.target.value, 10);
    if (Number.isNaN(n)) n = 1;
    showPage(n - 1);
    e.target.blur();
  });
  $('#reader-fit').addEventListener('click', () => {
    const r = state.reader;
    if (!r) return;
    r.fit = r.fit === 'width' ? 'height' : 'width';
    const imgEl = $('#reader-img');
    imgEl.classList.remove('fit-width', 'fit-height');
    imgEl.classList.add(r.fit === 'width' ? 'fit-width' : 'fit-height');
    $('#reader-fit').textContent = r.fit === 'width' ? t('reader.fitScreen') : t('reader.fitWidth');
  });

  // 모바일 스와이프
  const stage = $('#reader-stage');
  let touchX = 0, touchY = 0;
  stage.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (!state.reader || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      showPage(state.reader.index + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });
}

function showPage(index) {
  const r = state.reader;
  if (!r || !r.page_count) return;
  let i = Number(index);
  if (Number.isNaN(i)) i = 0;
  i = Math.max(0, Math.min(r.page_count - 1, i));
  r.index = i;
  const img = $('#reader-img');
  const stage = $('#reader-stage');
  if (!img) return;
  img.classList.add('loading');
  img.src = `/api/comics/${r.id}/pages/${i}`;
  const jump = $('#reader-jump');
  if (jump) jump.value = String(i + 1);
  const count = $('#reader-count');
  if (count) count.textContent = `/ ${r.page_count}`;
  const prev = $('#reader-prev');
  const next = $('#reader-next');
  if (prev) prev.disabled = i === 0;
  if (next) next.disabled = i === r.page_count - 1;
  if (stage) stage.scrollTop = 0;
  // 다음 페이지 미리 로드
  for (const j of [i + 1, i + 2]) {
    if (j < r.page_count) {
      const pre = new Image();
      pre.src = `/api/comics/${r.id}/pages/${j}`;
    }
  }
}

function closeReader() {
  const root = $('#reader-root');
  if (root) root.innerHTML = '';
  state.reader = null;
}

/* ============================================================
 * 인코딩 작업 뷰 & 폴링
 * ============================================================ */
async function loadJobs() {
  try {
    const data = await api('/api/transcodes');
    state.jobs = data.items || [];
    updateJobBadge(state.jobs);
    renderJobs();
  } catch (e) {
    if (!e.isAuth) toast(e.message);
  }
}

function renderJobs() {
  const list = $('#jobs-list');
  const empty = $('#jobs-empty');
  const items = state.jobs.slice().sort((a, b) => {
    const rank = (s) => (s === 'processing' ? 0 : s === 'pending' ? 1 : 2);
    const d = rank(a.status) - rank(b.status);
    return d !== 0 ? d : b.id - a.id;
  });
  if (!items.length) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  list.innerHTML = items.map((t) => jobItemHtml(t, { showMedia: true, showPreview: true })).join('');
}

function bindJobsList() {
  $('#jobs-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-job-act]');
    if (!btn) return;
    const item = btn.closest('.job-item');
    handleJobAction(btn.dataset.jobAct, Number(item.dataset.jobId), Number(item.dataset.mediaId), true);
  });
}

async function handleJobAction(action, transcodeId, mediaId, fromJobsView) {
  try {
    if (action === 'cancel') {
      await api(`/api/transcodes/${transcodeId}/cancel`, { method: 'POST' });
      toast(t('jobs.cancelToast'), 'success');
    } else if (action === 'retry') {
      await api(`/api/transcodes/${transcodeId}/retry`, { method: 'POST' });
      toast(t('jobs.retryToast'), 'success');
    } else if (action === 'delete') {
      if (!confirm(t('jobs.deleteConfirm'))) return;
      await api(`/api/transcodes/${transcodeId}`, { method: 'DELETE' });
      toast(t('jobs.deleteToast'), 'success');
    } else if (action === 'preview') {
      openDetail(mediaId, transcodeId);
      return;
    }
    await loadJobs();
    if (state.detail) await refreshDetailSilent();
  } catch (e) {
    if (!e.isAuth) toast(e.message);
  }
}

function updateJobBadge(items) {
  const active = items.filter((t) => t.status === 'pending' || t.status === 'processing').length;
  const badge = $('#job-badge');
  if (!badge) return;
  badge.textContent = String(active);
  badge.classList.toggle('hidden', active === 0);
}

function startPolling() {
  if (state.pollingStarted) return;
  state.pollingStarted = true;
  setInterval(poll, 2500);
  poll();
}

async function poll() {
  if (!state.started || document.hidden) return;
  try {
    const data = await api('/api/transcodes');
    state.jobs = data.items || [];
    updateJobBadge(state.jobs);
    if (state.view === 'jobs') renderJobs();
    if (state.detail && state.detail.kind === 'video') {
      const d = state.detail;
      const mine = state.jobs.filter((j) => j.media_id === d.id);
      const current = d.transcodes || [];
      const sig = (arr) => arr.map((x) => `${x.id}:${x.status}:${Math.round((x.progress || 0) * 100)}`).sort().join('|');
      const activeCurrent = current.some((t) => t.status === 'pending' || t.status === 'processing');
      if ((mine.length > 0 || activeCurrent) && sig(mine) !== sig(current)) {
        refreshDetailSilent();
      }
    }
  } catch (e) { /* 인증 오류는 api()에서 처리 */ }
}

/* ============================================================
 * 설정 뷰
 * ============================================================ */
async function loadSettings() {
  try {
    const [settings, tags] = await Promise.all([api('/api/settings'), api('/api/tags')]);
    state.settings = settings;
    state.tags = tags.items || [];
    if (state.tagId !== null && !state.tags.some((t) => t.id === state.tagId)) state.tagId = null;
    renderTagFilters();
    renderSettings();
  } catch (e) {
    if (!e.isAuth) toast(e.message);
  }
}

function renderSettings() {
  const root = $('#settings-root');
  const s = state.settings;
  if (!s) { root.innerHTML = `<div class="muted">${esc(t('common.loading'))}</div>`; return; }
  const presets = s.presets || [];
  let editing = state.editingPreset ? presets.find((p) => p.id === state.editingPreset) : null;
  if (state.editingPreset && !editing) { state.editingPreset = null; editing = null; }
  const formValues = editing || { name: '', height: 720, crf: 23, audio_bitrate: 128 };
  const defaultOptions = `<option value="">${esc(t('common.none'))}</option>` + presets.map((p) =>
    `<option value="${p.id}" ${s.default_preset_id === p.id ? 'selected' : ''}>${esc(trPresetName(p.name))}${p.height ? ` (${p.height}p)` : ` (${esc(t('common.original'))})`}</option>`
  ).join('');

  const presetRows = presets.map((p) => `
    <div class="preset-item">
      <div style="min-width:0; flex:1;">
        <div class="pname">${esc(trPresetName(p.name))}</div>
        <div class="pmeta">${p.height ? p.height + 'p' : esc(t('common.originalResolution'))} · CRF ${p.crf} · ${esc(t('jobs.audio', { kbps: p.audio_bitrate }))}</div>
      </div>
      <button class="btn small" data-preset-edit="${p.id}">${esc(t('common.edit'))}</button>
      <button class="btn small danger" data-preset-del="${p.id}">${esc(t('common.delete'))}</button>
    </div>`).join('');

  const tagRows = state.tags.map((tag) => `
    <div class="tag-manage-item">
      <span class="tname">#${esc(tag.name)}</span>
      <span class="muted small">${esc(t('media.count', { count: tag.count }))}</span>
      <button class="btn small danger" data-tag-del="${tag.id}">${esc(t('common.delete'))}</button>
    </div>`).join('');

  root.innerHTML = `<div class="settings-grid">
    <div class="settings-card">
      <h2>${esc(t('settings.encodingDefaults'))}</h2>
      <label class="check"><input type="checkbox" id="set-auto" ${s.auto_transcode ? 'checked' : ''}> ${esc(t('settings.autoTranscode'))}</label>
      <div class="row">
        <label class="field">${esc(t('settings.defaultPreset'))}
          <select id="set-preset">${defaultOptions}</select>
        </label>
        <label class="field">${esc(t('settings.concurrency'))}
          <input id="set-conc" type="number" min="1" max="8" value="${s.transcode_concurrency}">
        </label>
        <label class="field">${esc(t('settings.language'))}
          <select data-lang-select id="settings-lang-select"></select>
        </label>
      </div>
      <div style="margin-top:12px;">
        <button class="btn primary" id="set-save">${esc(t('settings.save'))}</button>
      </div>
      <p class="info-note" style="margin-top:12px;">${esc(t('settings.saveNote'))}</p>
    </div>

    <div class="settings-card">
      <h2>${esc(t('settings.presets'))}</h2>
      <div class="preset-list">${presetRows || `<div class="muted small">${esc(t('settings.noPresets'))}</div>`}</div>
      <form id="preset-form">
        <div class="row">
          <label class="field">${esc(t('settings.name'))}
            <input id="pf-name" type="text" maxlength="50" value="${esc(formValues.name)}" placeholder="${esc(t('settings.namePlaceholder'))}" required>
          </label>
          <label class="field">${esc(t('settings.height'))}
            <input id="pf-height" type="number" min="0" max="4320" step="2" value="${formValues.height}">
          </label>
        </div>
        <div class="row" style="margin-top:8px;">
          <label class="field">${esc(t('settings.crf'))}
            <input id="pf-crf" type="number" min="0" max="51" value="${formValues.crf}">
          </label>
          <label class="field">${esc(t('settings.audio'))}
            <input id="pf-audio" type="number" min="32" max="512" step="32" value="${formValues.audio_bitrate}">
          </label>
        </div>
        <div style="margin-top:10px; display:flex; gap:8px;">
          <button class="btn primary small" type="submit">${editing ? esc(t('settings.saveEdit')) : esc(t('settings.addPreset'))}</button>
          ${editing ? `<button class="btn small" type="button" id="pf-cancel">${esc(t('common.cancel'))}</button>` : ''}
        </div>
      </form>
    </div>

    <div class="settings-card">
      <h2>${esc(t('settings.tags'))}</h2>
      <div class="tag-manage-list">${tagRows || `<div class="muted small">${esc(t('settings.noTags'))}</div>`}</div>
      <form id="tag-manage-form" class="tag-add">
        <input id="tag-manage-input" type="text" maxlength="50" placeholder="${esc(t('settings.newTagPlaceholder'))}">
        <button class="btn small primary" type="submit">${esc(t('common.add'))}</button>
      </form>
    </div>

    <div class="settings-card">
      <h2>${esc(t('settings.serverInfo'))}</h2>
      <p class="info-note">
        ${t('settings.infoUpload')}<br>
        ${t('settings.infoComic')}<br>
        ${t('settings.infoTranscode')}<br>
        ${t('settings.infoStream')}
      </p>
    </div>
  </div>`;

  populateLanguageSelects();

  // 이벤트 바인딩
  $('#set-save').addEventListener('click', async () => {
    const auto = $('#set-auto').checked;
    const presetVal = $('#set-preset').value;
    const conc = Number($('#set-conc').value);
    try {
      const res = await api('/api/settings', {
        method: 'PUT',
        body: {
          auto_transcode: auto,
          default_preset_id: presetVal ? Number(presetVal) : null,
          transcode_concurrency: conc,
        },
      });
      state.settings = res;
      toast(t('settings.saved'), 'success');
      renderSettings();
      setTimeout(poll, 200);
    } catch (e) { if (!e.isAuth) toast(e.message); }
  });

  $('#preset-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      name: $('#pf-name').value.trim(),
      height: Number($('#pf-height').value),
      crf: Number($('#pf-crf').value),
      audio_bitrate: Number($('#pf-audio').value),
    };
    if (!body.name) { toast(t('settings.presetNameRequired')); return; }
    try {
      if (state.editingPreset) {
        await api(`/api/presets/${state.editingPreset}`, { method: 'PUT', body });
        toast(t('settings.presetUpdated'), 'success');
      } else {
        await api('/api/presets', { method: 'POST', body });
        toast(t('settings.presetAdded'), 'success');
      }
      state.editingPreset = null;
      await loadSettings();
    } catch (err) { if (!err.isAuth) toast(err.message); }
  });

  const cancelBtn = $('#pf-cancel');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      state.editingPreset = null;
      renderSettings();
    });
  }

  $$('[data-preset-edit]', root).forEach((btn) => {
    btn.addEventListener('click', () => {
      state.editingPreset = Number(btn.dataset.presetEdit);
      renderSettings();
      const form = $('#preset-form');
      if (form) form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  $$('[data-preset-del]', root).forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm(t('settings.presetDeleteConfirm'))) return;
      try {
        await api(`/api/presets/${btn.dataset.presetDel}`, { method: 'DELETE' });
        if (state.editingPreset === Number(btn.dataset.presetDel)) state.editingPreset = null;
        toast(t('settings.presetDeleted'), 'success');
        await loadSettings();
      } catch (e) { if (!e.isAuth) toast(e.message); }
    });
  });

  $('#tag-manage-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('#tag-manage-input');
    const name = input.value.trim();
    if (!name) return;
    try {
      await api('/api/tags', { method: 'POST', body: { name } });
      input.value = '';
      toast(t('settings.tagAdded'), 'success');
      await loadSettings();
    } catch (err) { if (!err.isAuth) toast(err.message); }
  });

  $$('[data-tag-del]', root).forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm(t('settings.tagDeleteConfirm'))) return;
      try {
        await api(`/api/tags/${btn.dataset.tagDel}`, { method: 'DELETE' });
        toast(t('settings.tagDeleted'), 'success');
        await loadSettings();
      } catch (e) { if (!e.isAuth) toast(e.message); }
    });
  });
}

/* ============================================================
 * 언어 설정 / 뷰 전환 / 전역 이벤트
 * ============================================================ */
function populateLanguageSelects() {
  const languages = I18n.languages();
  const current = I18n.language();
  $$('[data-lang-select]').forEach((select) => {
    select.innerHTML = languages.map((lang) =>
      `<option value="${esc(lang.code)}">${esc(lang.label)}</option>`
    ).join('');
    select.value = current;
    select.onchange = () => {
      I18n.setLanguage(select.value);
      applyLanguage();
    };
  });
}

function applyLanguage() {
  I18n.apply(document);
  populateLanguageSelects();
  renderKindFilters();
  renderTagFilters();
  if (state.loginError) setLoginError(state.loginError);
  if (state.started) {
    if (state.view === 'media') renderMediaView();
    else if (state.view === 'comics') renderComicsView();
    else if (state.view === 'jobs') renderJobs();
    else if (state.view === 'settings') renderSettings();
  }
  if (state.uploads.length) renderUploadList();
  if (state.detail) renderModal();
  if (state.reader) {
    const index = state.reader.index;
    renderReader();
    showPage(index);
  }
}

function setView(view) {
  state.view = view;
  $$('.view').forEach((el) => el.classList.toggle('hidden', el.id !== `view-${view}`));
  $$('#nav button').forEach((btn) => btn.classList.toggle('active', btn.dataset.view === view));
  if (view !== 'media') $('#load-more').classList.add('hidden');
  if (view === 'media') loadMedia(true);
  else if (view === 'comics') loadComics(true);
  else if (view === 'jobs') loadJobs();
  else if (view === 'settings') loadSettings();
}

function bindGlobalEvents() {
  // 네비게이션
  $('#nav').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-view]');
    if (!btn) return;
    setView(btn.dataset.view);
  });

  // 종류 필터
  $('#kind-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('.chip[data-kind]');
    if (!btn) return;
    state.kind = btn.dataset.kind;
    renderKindFilters();
    loadMedia(true);
  });

  // 태그 필터
  $('#tag-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('.chip[data-tag-id]');
    if (!btn) return;
    state.tagId = btn.dataset.tagId ? Number(btn.dataset.tagId) : null;
    renderTagFilters();
    loadMedia(true);
  });

  // 검색
  let searchTimer = null;
  $('#search').addEventListener('input', (e) => {
    state.q = e.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if (state.view === 'media') loadMedia(true);
      else if (state.view === 'comics') loadComics(true);
    }, 260);
  });

  // 업로드
  $('#upload-btn').addEventListener('click', () => $('#file-input').click());
  $('#file-input').addEventListener('change', (e) => {
    handleFiles(e.target.files);
    e.target.value = '';
  });
  $('#upload-close').addEventListener('click', closeUploadPanel);
  $('#upload-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-upload-cancel]');
    if (btn) cancelUpload(Number(btn.dataset.uploadCancel));
  });

  // 드래그 앤 드롭
  let dragDepth = 0;
  const overlay = $('#drop-overlay');
  const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
  window.addEventListener('dragenter', (e) => {
    if (!state.started || !hasFiles(e)) return;
    dragDepth++;
    overlay.classList.remove('hidden');
  });
  window.addEventListener('dragover', (e) => {
    if (!state.started || !hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', (e) => {
    if (!state.started) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) overlay.classList.add('hidden');
  });
  window.addEventListener('drop', (e) => {
    if (!state.started || !hasFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    overlay.classList.add('hidden');
    if (e.dataTransfer.files && e.dataTransfer.files.length) {
      handleFiles(e.dataTransfer.files);
    }
  });

  // 그리드 클릭
  bindMediaGrid($('#media-grid'));
  bindMediaGrid($('#comics-grid'));

  // 더 불러오기
  $('#load-more').addEventListener('click', () => loadMedia(false));
  $('#comics-load-more').addEventListener('click', () => loadComics(false));

  // 작업
  $('#jobs-refresh').addEventListener('click', () => loadJobs());
  bindJobsList();

  // 로그아웃
  $('#logout-btn').addEventListener('click', async () => {
    try {
      await fetch('/api/logout', { method: 'POST' });
    } catch { /* ignore */ }
    location.reload();
  });

  // 키보드
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (state.reader) {
      if (e.key === 'Escape') { e.preventDefault(); closeReader(); return; }
      if (typing) return;
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        showPage(state.reader.index - 1);
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        showPage(state.reader.index + 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        showPage(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        showPage(state.reader.page_count - 1);
      }
      return;
    }
    if (state.detail && e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    }
  });
}

/* ============================================================
 * 초기화
 * ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  I18n.apply(document);
  populateLanguageSelects();
  bindLogin();
  bindGlobalEvents();
  checkAuthAndStart();
});
