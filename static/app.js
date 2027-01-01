'use strict';

/* ============================================================
 * 유틸
 * ============================================================ */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const t = (key, vars) => I18n.t(key, vars);
const trError = (detail) => I18n.translateError(detail);
const trPresetName = (name) => I18n.translatePresetName(name);

const AUTH_HASH_KEY = 'media_server_access_hash';
const AUTH_EXPIRES_KEY = 'media_server_access_expires';
let deferredInstallPrompt = null;
let pwaSwRegistered = false;
let pwaSwActive = false;
let pwaSwError = false;

function isStandaloneApp() {
  try {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true;
  } catch (_) {
    return false;
  }
}

function pwaSwStatusText() {
  if (!('serviceWorker' in navigator)) return t('pwa.swUnsupported');
  if (pwaSwError) return t('pwa.swError');
  if (pwaSwActive || (navigator.serviceWorker && navigator.serviceWorker.controller)) return t('pwa.swActive');
  if (pwaSwRegistered) return t('pwa.swReady');
  return t('pwa.swNone');
}

function openInstallHelp() {
  const root = $('#picker-root');
  if (!root) return;
  const secure = !!window.isSecureContext;
  let body = '';
  if (isStandaloneApp()) {
    body = `<p>${esc(t('pwa.alreadyInstalled'))}</p>`;
  } else if (!secure) {
    body = `<p>${esc(t('pwa.httpsRequired'))}</p><p class="muted small">${esc(window.location.origin)}</p>`;
  } else {
    body = `<p>${esc(t('pwa.browserMenuHint'))}</p><p class="muted small">${esc(t('pwa.iosHint'))}</p>`;
  }
  root.innerHTML = `<div class="picker-backdrop" id="install-backdrop">
    <div class="picker-modal" role="dialog" aria-modal="true">
      <div class="picker-head">
        <strong>${esc(t('pwa.installTitle'))}</strong>
        <button class="icon-btn" id="install-close" title="${esc(t('common.close'))}">✕</button>
      </div>
      <div class="install-help">
        ${body}
        <div class="info-note" style="margin-top:10px;">
          ${esc(t('pwa.statusSecure'))}: ${secure ? '✅' : '❌'}<br>
          ${esc(t('pwa.statusSw'))}: ${esc(pwaSwStatusText())}
        </div>
      </div>
    </div>
  </div>`;
  $('#install-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'install-backdrop') closeMovePicker();
  });
  $('#install-close').addEventListener('click', () => closeMovePicker());
}

function bindPwa() {
  const installBtns = $$('#install-btn, #login-install-btn');
  const syncVisibility = () => {
    const hide = isStandaloneApp();
    installBtns.forEach((btn) => btn.classList.toggle('hidden', hide));
  };
  syncVisibility();
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    syncVisibility();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    installBtns.forEach((btn) => btn.classList.add('hidden'));
  });
  installBtns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        try { await deferredInstallPrompt.userChoice; } catch (_) { /* ignore */ }
        deferredInstallPrompt = null;
        syncVisibility();
        return;
      }
      openInstallHelp();
    });
  });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      pwaSwRegistered = true;
      if (reg.active) pwaSwActive = true;
    }).catch(() => {
      pwaSwError = true;
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      pwaSwActive = true;
    });
  }
}

bindPwa();

function getStoredAuth() {
  try {
    const hash = localStorage.getItem(AUTH_HASH_KEY);
    if (!hash) return null;
    const expiresAt = Number(localStorage.getItem(AUTH_EXPIRES_KEY) || '0');
    if (!Number.isFinite(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) {
      localStorage.removeItem(AUTH_HASH_KEY);
      localStorage.removeItem(AUTH_EXPIRES_KEY);
      return null;
    }
    return { hash, expiresAt };
  } catch (_) {
    return null;
  }
}

function saveStoredAuth(token, expiresAt) {
  if (!token) return;
  try {
    localStorage.setItem(AUTH_HASH_KEY, token);
    if (expiresAt) localStorage.setItem(AUTH_EXPIRES_KEY, String(expiresAt));
    else localStorage.removeItem(AUTH_EXPIRES_KEY);
  } catch (_) { /* storage unavailable */ }
}

function clearStoredAuth() {
  try {
    localStorage.removeItem(AUTH_HASH_KEY);
    localStorage.removeItem(AUTH_EXPIRES_KEY);
  } catch (_) { /* ignore */ }
}

function authHeaders() {
  const auth = getStoredAuth();
  if (!auth) return {};
  return { Authorization: `Bearer ${auth.hash}` };
}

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
  folders: [],
  currentFolderId: null,
  dragPayload: null,
  contextActions: [],
  uploadTargetFolderId: undefined,
  selection: new Set(),
  selectionAnchor: null,
  pickerResolve: null,
  sort: 'created',
  order: 'desc',
};

/* ============================================================
 * API / 토스트
 * ============================================================ */
async function api(path, opts = {}) {
  const init = {
    method: opts.method || (opts.body !== undefined ? 'POST' : 'GET'),
    headers: { ...authHeaders() },
  };
  if (opts.body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(opts.body);
  }
  const res = await fetch(path, init);
  if (res.status === 401) {
    clearStoredAuth();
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
    const res = await fetch('/api/auth/status', { headers: authHeaders() });
    const status = await res.json();
    state.authRequired = !!status.required;
    if (status.required && !status.authenticated) {
      clearStoredAuth();
      showLogin();
    } else {
      if (!status.required) clearStoredAuth();
      startApp();
    }
  } catch (e) {
    showLogin();
  }
}

async function refreshAuthStatus() {
  try {
    const res = await fetch('/api/auth/status', { headers: authHeaders() });
    const status = await res.json();
    state.authRequired = !!status.required;
    const logoutBtn = $('#logout-btn');
    if (logoutBtn) logoutBtn.classList.toggle('hidden', !state.authRequired);
    return status;
  } catch (_) {
    return null;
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
      if (data && data.token) {
        saveStoredAuth(data.token, data.expires_at);
      } else {
        clearStoredAuth();
      }
      input.value = '';
      state.started = false;
      startApp();
    } catch (err) {
      setLoginError({ key: 'auth.connectFailed' });
    }
  });
}


function isFileDragEvent(e) {
  return !!(e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files'));
}

function clearDragHighlight() {
  $$('.drag-over').forEach((el) => el.classList.remove('drag-over'));
}

/* ============================================================
 * 폴더 / 파일 관리
 * ============================================================ */
function folderById(id) {
  return state.folders.find((f) => f.id === id) || null;
}

function childFolders(parentId) {
  const pid = parentId ?? null;
  const list = state.folders.filter((f) => (f.parent_id ?? null) === pid);
  const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  const dir = state.order === 'asc' ? 1 : -1;
  if (state.sort === 'updated' || state.sort === 'created') {
    const field = state.sort === 'updated' ? 'updated_at' : 'created_at';
    return list.slice().sort((a, b) => {
      const av = a[field] || '';
      const bv = b[field] || '';
      if (av === bv) return byName(a, b);
      return (av < bv ? -1 : 1) * dir;
    });
  }
  return list.slice().sort((a, b) => byName(a, b) * dir);
}

function loadSortPrefs() {
  try {
    const savedSort = localStorage.getItem('media_server_sort');
    const savedOrder = localStorage.getItem('media_server_sort_order');
    const allowed = ['created', 'updated', 'name', 'size', 'kind', 'duration'];
    if (savedSort && allowed.includes(savedSort)) state.sort = savedSort;
    if (savedOrder === 'asc' || savedOrder === 'desc') state.order = savedOrder;
  } catch { /* ignore */ }
}

function saveSortPrefs() {
  try {
    localStorage.setItem('media_server_sort', state.sort);
    localStorage.setItem('media_server_sort_order', state.order);
  } catch { /* ignore */ }
}

function updateSortUi() {
  $$('[data-sort-select]').forEach((sel) => { sel.value = state.sort; });
  $$('[data-sort-order]').forEach((btn) => {
    btn.textContent = state.order === 'asc' ? '↑' : '↓';
    btn.title = t(state.order === 'asc' ? 'sort.asc' : 'sort.desc');
  });
}

function setSort(sort, order) {
  state.sort = sort;
  state.order = order;
  saveSortPrefs();
  updateSortUi();
  clearSelection();
  refreshCurrentList();
}

function folderTrail(id) {
  const trail = [];
  const seen = new Set();
  let cur = id ?? null;
  while (cur !== null && !seen.has(cur)) {
    seen.add(cur);
    const f = folderById(cur);
    if (!f) break;
    trail.unshift(f);
    cur = f.parent_id ?? null;
  }
  return trail;
}

function folderPathLabel(id) {
  const trail = folderTrail(id);
  if (!trail.length) return t('folders.root');
  return trail.map((f) => f.name).join(' / ');
}

function folderSubtreeIds(rootId) {
  const out = [];
  const queue = [rootId];
  while (queue.length) {
    const current = queue.shift();
    out.push(current);
    for (const f of state.folders) {
      if ((f.parent_id ?? null) === current) queue.push(f.id);
    }
  }
  return out;
}

function folderCardHtml(f) {
  return `<div class="folder-card selectable" data-folder-id="${f.id}" data-select-key="folder:${f.id}" draggable="true">
    <div class="folder-icon">▰</div>
    <div class="folder-body">
      <div class="folder-name" title="${esc(f.name)}">${esc(f.name)}</div>
      <div class="folder-meta">${esc(t('folders.count', { folders: f.folder_count, media: f.media_count }))}</div>
    </div>
    <button class="folder-menu" data-folder-menu="${f.id}" title="${esc(t('context.more'))}">⋮</button>
  </div>`;
}

function renderBreadcrumb() {
  const el = $('#folder-breadcrumb');
  if (!el) return;
  const trail = folderTrail(state.currentFolderId);
  let html = `<button class="crumb ${state.currentFolderId === null ? 'current' : ''}" data-crumb-folder="">${esc(t('folders.root'))}</button>`;
  for (const f of trail) {
    html += `<span class="crumb-sep">/</span><button class="crumb ${f.id === state.currentFolderId ? 'current' : ''}" data-crumb-folder="${f.id}">${esc(f.name)}</button>`;
  }
  el.innerHTML = html;
}

function renderFolders() {
  const grid = $('#folder-grid');
  if (!grid) return;
  const items = childFolders(state.currentFolderId);
  grid.innerHTML = items.map(folderCardHtml).join('');
  grid.classList.toggle('hidden', items.length === 0);
  updateSelectionUi();
}

function renderFolderArea() {
  renderBreadcrumb();
  renderFolders();
}

async function loadFolders() {
  try {
    const data = await api('/api/folders');
    state.folders = data.items || [];
    if (state.currentFolderId !== null && !state.folders.some((f) => f.id === state.currentFolderId)) {
      state.currentFolderId = null;
    }
    renderFolderArea();
    if (state.view === 'media') renderMediaView();
  } catch (e) {
    if (!e.isAuth) toast(e.message);
  }
}

function setCurrentFolder(id) {
  const next = id === null || id === undefined || id === '' ? null : Number(id);
  if (next === state.currentFolderId) return;
  state.currentFolderId = next;
  clearSelection();
  closeContextMenu();
  renderFolderArea();
  loadMedia(true);
}

async function refreshMediaArea() {
  await loadFolders();
  if (state.view === 'media') await loadMedia(true);
  else if (state.view === 'comics') await loadComics(true);
}



/* ============================================================
 * 다중 선택 (클릭 / Shift+클릭 / Ctrl+클릭 / 드래그 박스)
 * ============================================================ */
function selectionPayload() {
  const mediaIds = [];
  const folderIds = [];
  for (const key of state.selection) {
    const sep = key.indexOf(':');
    if (sep <= 0) continue;
    const kind = key.slice(0, sep);
    const id = Number(key.slice(sep + 1));
    if (!Number.isFinite(id)) continue;
    if (kind === 'media') mediaIds.push(id);
    else if (kind === 'folder') folderIds.push(id);
  }
  return { mediaIds, folderIds };
}

function clearSelection() {
  state.selection = new Set();
  state.selectionAnchor = null;
  updateSelectionUi();
}

function setSelectionOnly(keys) {
  state.selection = new Set(keys);
  updateSelectionUi();
}

function updateSelectionUi() {
  $$('.selectable').forEach((el) => {
    const key = el.dataset.selectKey;
    el.classList.toggle('selected', !!key && state.selection.has(key));
  });
  const bar = $('#selection-bar');
  if (!bar) return;
  const count = state.selection.size;
  const visible = state.started && (state.view === 'media' || state.view === 'comics') && count > 0;
  bar.classList.toggle('hidden', !visible);
  const countEl = $('#selection-count');
  if (countEl) countEl.textContent = visible ? t('selection.count', { count }) : '';
  const moveBtn = $('#selection-move');
  if (moveBtn) moveBtn.disabled = count === 0;
  const deleteBtn = $('#selection-delete');
  if (deleteBtn) deleteBtn.disabled = count === 0;
}

function handleSelectionClick(kind, id, e, container) {
  const key = `${kind}:${id}`;
  const multi = e.ctrlKey || e.metaKey;
  if (e.shiftKey && state.selectionAnchor && state.selectionAnchor.container === container.id) {
    const keys = Array.from(container.querySelectorAll('.selectable'))
      .map((el) => el.dataset.selectKey)
      .filter(Boolean);
    const anchorIdx = keys.indexOf(state.selectionAnchor.key);
    const clickIdx = keys.indexOf(key);
    if (anchorIdx !== -1 && clickIdx !== -1) {
      if (!multi) state.selection = new Set();
      const start = Math.min(anchorIdx, clickIdx);
      const end = Math.max(anchorIdx, clickIdx);
      for (let i = start; i <= end; i++) state.selection.add(keys[i]);
      updateSelectionUi();
      return;
    }
  }
  if (multi) {
    if (state.selection.has(key)) state.selection.delete(key);
    else state.selection.add(key);
    state.selectionAnchor = { key, container: container.id };
  } else {
    state.selection = new Set([key]);
    state.selectionAnchor = { key, container: container.id };
  }
  updateSelectionUi();
}

function startSelectionDrag(kind, id, e, containerId) {
  const key = `${kind}:${id}`;
  if (!state.selection.has(key)) {
    state.selection = new Set([key]);
    state.selectionAnchor = { key, container: containerId };
    updateSelectionUi();
  }
  const payload = selectionPayload();
  state.dragPayload = payload;
  try {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify(payload));
  } catch { /* ignore */ }
}

function selectionContextMenu(x, y) {
  openContextMenu(x, y, [
    { header: t('selection.count', { count: state.selection.size }) },
    { icon: '➜', label: t('folders.moveTo'), action: () => openSelectionMovePicker() },
    { icon: '✕', label: t('common.delete'), danger: true, action: () => deleteSelection() },
    { separator: true },
    { icon: '○', label: t('selection.clear'), action: () => clearSelection() },
  ]);
}

async function moveSelectionToFolder(payload, targetFolderId) {
  const target = targetFolderId ?? null;
  let moved = 0;
  let failed = 0;
  let lastError = null;
  for (const fid of payload.folderIds) {
    if (fid === target) continue;
    if (target !== null && folderSubtreeIds(fid).includes(target)) {
      failed++;
      lastError = t('error.folderMoveInvalid');
      continue;
    }
    const f = folderById(fid);
    if (f && (f.parent_id ?? null) === target) continue;
    try {
      await api(`/api/folders/${fid}/move`, { method: 'POST', body: { parent_id: target } });
      moved++;
    } catch (e) {
      if (e.isAuth) { clearSelection(); return; }
      failed++;
      lastError = e.message;
    }
  }
  for (const mid of payload.mediaIds) {
    const m = findMedia(mid);
    if (m && (m.folder_id ?? null) === target) continue;
    try {
      await api(`/api/media/${mid}/move`, { method: 'POST', body: { folder_id: target } });
      moved++;
    } catch (e) {
      if (e.isAuth) { clearSelection(); return; }
      failed++;
      lastError = e.message;
    }
  }
  if (moved === 0 && failed === 0) return;
  if (moved > 0) toast(t('folders.moved'), 'success');
  if (failed > 0 && lastError) toast(lastError);
  clearSelection();
  await refreshMediaArea();
}

async function openSelectionMovePicker() {
  const payload = selectionPayload();
  if (!payload.mediaIds.length && !payload.folderIds.length) return;
  const currentLocations = [];
  const invalidIds = new Set();
  for (const fid of payload.folderIds) {
    const f = folderById(fid);
    if (f) currentLocations.push(f.parent_id ?? null);
    for (const id of folderSubtreeIds(fid)) invalidIds.add(id);
  }
  for (const mid of payload.mediaIds) {
    const m = findMedia(mid);
    if (m) currentLocations.push(m.folder_id ?? null);
  }
  const targetId = await pickMoveTarget({ currentLocations, invalidIds });
  if (targetId === undefined) return;
  await moveSelectionToFolder(payload, targetId);
}

async function deleteSelection() {
  const payload = selectionPayload();
  const count = payload.mediaIds.length + payload.folderIds.length;
  if (!count) return;
  if (!confirm(t('selection.deleteConfirm', { count }))) return;
  let deleted = 0;
  let failed = 0;
  let lastError = null;
  for (const mid of payload.mediaIds) {
    try {
      await api(`/api/media/${mid}`, { method: 'DELETE' });
      deleted++;
    } catch (e) {
      if (e.isAuth) { clearSelection(); return; }
      if (e.status !== 404) { failed++; lastError = e.message; }
    }
  }
  for (const fid of payload.folderIds) {
    const f = folderById(fid);
    const subtree = new Set(folderSubtreeIds(fid));
    const parentId = f ? (f.parent_id ?? null) : null;
    try {
      await api(`/api/folders/${fid}`, { method: 'DELETE' });
      deleted++;
      if (state.currentFolderId !== null && subtree.has(state.currentFolderId)) {
        state.currentFolderId = parentId;
      }
    } catch (e) {
      if (e.isAuth) { clearSelection(); return; }
      if (e.status !== 404) { failed++; lastError = e.message; }
    }
  }
  if (deleted > 0) toast(t('selection.deleted'), 'success');
  if (failed > 0 && lastError) toast(lastError);
  clearSelection();
  refreshTags();
  await refreshMediaArea();
  poll();
}

function beginMarquee(e, container) {
  if (e.button !== 0) return;
  if (e.target.closest('.card, .folder-card, button, a, input, select, textarea, .upload-panel, .filters, .folder-bar, .selection-bar')) return;
  e.preventDefault();
  const startX = e.clientX;
  const startY = e.clientY;
  const baseSelection = (e.ctrlKey || e.metaKey) ? new Set(state.selection) : new Set();
  let moved = false;
  const box = document.createElement('div');
  box.className = 'marquee-box';
  box.style.display = 'none';
  document.body.appendChild(box);

  function onMove(ev) {
    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;
    if (!moved && Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    if (!moved) return;
    const left = Math.min(startX, ev.clientX);
    const top = Math.min(startY, ev.clientY);
    const width = Math.abs(ev.clientX - startX);
    const height = Math.abs(ev.clientY - startY);
    box.style.display = 'block';
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
    box.style.width = `${width}px`;
    box.style.height = `${height}px`;
    const next = new Set(baseSelection);
    container.querySelectorAll('.selectable').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.left < left + width && r.right > left && r.top < top + height && r.bottom > top) {
        const key = el.dataset.selectKey;
        if (key) next.add(key);
      }
    });
    state.selection = next;
    updateSelectionUi();
  }

  function onUp(ev) {
    document.removeEventListener('mousemove', onMove, true);
    document.removeEventListener('mouseup', onUp, true);
    box.remove();
    if (!moved) {
      if (!(ev.ctrlKey || ev.metaKey)) clearSelection();
      return;
    }
    const first = container.querySelector('.selectable.selected');
    if (first) state.selectionAnchor = { key: first.dataset.selectKey, container: container.id };
    updateSelectionUi();
  }

  document.addEventListener('mousemove', onMove, true);
  document.addEventListener('mouseup', onUp, true);
}

function promptNameModal(opts) {
  return new Promise((resolve) => {
    const root = $('#name-modal-root');
    if (!root) { resolve(null); return; }
    const maxLength = opts.maxLength || 100;
    const initial = opts.value ?? '';
    const confirmLabel = opts.confirmLabel || t('common.save');
    root.innerHTML = `<div class="name-modal-backdrop" id="name-modal-backdrop">
      <form class="name-modal" id="name-modal-form" role="dialog" aria-modal="true">
        <div class="name-modal-head">
          <strong>${esc(opts.title || '')}</strong>
          <button class="icon-btn" type="button" id="name-modal-close" title="${esc(t('common.close'))}">✕</button>
        </div>
        <div class="name-modal-body">
          <label class="field">${esc(opts.label || t('folders.nameLabel'))}
            <input id="name-modal-input" type="text" maxlength="${maxLength}" value="${esc(initial)}" placeholder="${esc(opts.placeholder || '')}" autocomplete="off" required>
          </label>
          <div id="name-modal-error" class="form-error hidden"></div>
        </div>
        <div class="name-modal-footer">
          <button type="button" class="btn small" id="name-modal-cancel">${esc(t('common.cancel'))}</button>
          <button type="submit" class="btn primary small" id="name-modal-submit">${esc(confirmLabel)}</button>
        </div>
      </form>
    </div>`;

    const input = $('#name-modal-input');
    const errorEl = $('#name-modal-error');
    const submitBtn = $('#name-modal-submit');
    let settled = false;
    let submitting = false;

    function cleanup(result) {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onKeyDown, true);
      root.innerHTML = '';
      resolve(result);
    }

    function showError(message) {
      errorEl.textContent = message;
      errorEl.classList.remove('hidden');
      input.focus();
      input.select();
    }

    async function submit() {
      if (submitting) return;
      const value = input.value.trim();
      if (!value) {
        showError(t(opts.requiredKey || 'error.folderNameRequired'));
        return;
      }
      if (value.length > maxLength) {
        showError(t(opts.tooLongKey || 'error.folderNameTooLong'));
        return;
      }
      if (opts.onSubmit) {
        submitting = true;
        submitBtn.disabled = true;
        let failure = null;
        try {
          failure = await opts.onSubmit(value);
        } catch (e) {
          failure = (e && e.message) ? e.message : String(e);
        }
        submitting = false;
        submitBtn.disabled = false;
        if (failure) {
          showError(failure);
          return;
        }
      }
      cleanup(value);
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cleanup(null);
      }
    }

    document.addEventListener('keydown', onKeyDown, true);
    $('#name-modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'name-modal-backdrop') cleanup(null);
    });
    $('#name-modal-close').addEventListener('click', () => cleanup(null));
    $('#name-modal-cancel').addEventListener('click', () => cleanup(null));
    $('#name-modal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      submit();
    });
    input.addEventListener('input', () => errorEl.classList.add('hidden'));
    setTimeout(() => { input.focus(); input.select(); }, 20);
  });
}

async function createFolder(parentId = state.currentFolderId) {
  let succeeded = false;
  const value = await promptNameModal({
    title: t('folders.new'),
    label: t('folders.nameLabel'),
    placeholder: t('folders.namePlaceholder'),
    value: '',
    maxLength: 100,
    confirmLabel: t('folders.create'),
    requiredKey: 'error.folderNameRequired',
    tooLongKey: 'error.folderNameTooLong',
    onSubmit: async (name) => {
      try {
        await api('/api/folders', { method: 'POST', body: { name, parent_id: parentId ?? null } });
        succeeded = true;
        return null;
      } catch (e) {
        if (e.isAuth) return null;
        return e.message;
      }
    },
  });
  if (value === null || !succeeded) return;
  toast(t('folders.created'), 'success');
  await loadFolders();
}

async function renameFolderAction(folder) {
  let changed = false;
  const value = await promptNameModal({
    title: t('folders.rename'),
    label: t('folders.nameLabel'),
    value: folder.name,
    maxLength: 100,
    confirmLabel: t('common.save'),
    requiredKey: 'error.folderNameRequired',
    tooLongKey: 'error.folderNameTooLong',
    onSubmit: async (name) => {
      if (name === folder.name) return null;
      try {
        await api(`/api/folders/${folder.id}`, { method: 'PATCH', body: { name } });
        changed = true;
        return null;
      } catch (e) {
        if (e.isAuth) return null;
        return e.message;
      }
    },
  });
  if (value === null || !changed) return;
  toast(t('folders.renamed'), 'success');
  await refreshMediaArea();
}

async function renameMediaAction(m) {
  let changed = false;
  const value = await promptNameModal({
    title: t('detail.rename'),
    label: t('settings.name'),
    value: m.name,
    maxLength: 200,
    confirmLabel: t('common.save'),
    requiredKey: 'error.nameRequired',
    tooLongKey: 'error.nameTooLong',
    onSubmit: async (name) => {
      if (name === m.name) return null;
      try {
        const updated = await api(`/api/media/${m.id}`, { method: 'PATCH', body: { name } });
        changed = true;
        if (state.detail && state.detail.id === m.id) {
          state.detail = updated;
          const title = $('#modal-title');
          if (title) title.textContent = updated.name;
        }
        return null;
      } catch (e) {
        if (e.isAuth) return null;
        return e.message;
      }
    },
  });
  if (value === null || !changed) return;
  toast(t('detail.renamed'), 'success');
  await refreshCurrentList();
}

async function deleteFolderAction(folder) {
  if (!confirm(t('folders.deleteConfirm', { name: folder.name }))) return;
  const parentId = folder.parent_id ?? null;
  const subtree = new Set(folderSubtreeIds(folder.id));
  try {
    await api(`/api/folders/${folder.id}`, { method: 'DELETE' });
    if (state.currentFolderId !== null && subtree.has(state.currentFolderId)) {
      state.currentFolderId = parentId;
    }
    toast(t('folders.deleted'), 'success');
    await refreshMediaArea();
  } catch (e) {
    if (!e.isAuth) toast(e.message);
  }
}

async function handleInternalDrop(payload, targetFolderId) {
  if (!payload) return;
  const mediaIds = payload.mediaIds ? payload.mediaIds.slice() : [];
  const folderIds = payload.folderIds ? payload.folderIds.slice() : [];
  if (payload.type === 'media') mediaIds.push(payload.id);
  if (payload.type === 'folder') folderIds.push(payload.id);
  if (!mediaIds.length && !folderIds.length) return;
  await moveSelectionToFolder({ mediaIds, folderIds }, targetFolderId);
}

/* ---------- 커스텀 우클릭 메뉴 ---------- */
function closeContextMenu() {
  const menu = $('#context-menu');
  if (!menu) return;
  menu.classList.add('hidden');
  menu.innerHTML = '';
  state.contextActions = [];
}

function openContextMenu(x, y, items) {
  const menu = $('#context-menu');
  if (!menu) return;
  state.contextActions = items;
  menu.innerHTML = items.map((item, idx) => {
    if (item.separator) return '<div class="cm-sep"></div>';
    if (item.header) return `<div class="cm-header">${esc(item.header)}</div>`;
    return `<button class="cm-item ${item.danger ? 'danger' : ''}" data-cm-idx="${idx}">${item.icon ? `<span class="cm-icon">${item.icon}</span>` : ''}<span>${esc(item.label)}</span></button>`;
  }).join('');
  menu.classList.remove('hidden');
  const rect = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(6, Math.min(x, window.innerWidth - rect.width - 6))}px`;
  menu.style.top = `${Math.max(6, Math.min(y, window.innerHeight - rect.height - 6))}px`;
}

function mediaContextItems(m) {
  const openLabel = m.kind === 'comic' ? t('media.action.read') : m.kind === 'file' ? t('media.action.info') : t('media.action.open');
  return [
    { icon: '▶', label: openLabel, action: () => openMediaItem(m.id, m.kind) },
    { icon: '⬇', label: t('common.download'), action: () => { window.location.href = `/api/media/${m.id}/download`; } },
    { separator: true },
    { icon: '✎', label: t('folders.rename'), action: () => renameMediaAction(m) },
    { icon: '➜', label: t('folders.moveTo'), action: () => openMovePicker('media', m) },
    { separator: true },
    { icon: '✕', label: t('common.delete'), danger: true, action: () => deleteMedia(m.id) },
  ];
}

function mediaContextMenu(m, x, y) {
  openContextMenu(x, y, mediaContextItems(m));
}

function folderContextItems(f) {
  return [
    { icon: '▰', label: t('common.open'), action: () => setCurrentFolder(f.id) },
    { icon: '＋', label: t('folders.uploadHere'), action: () => { state.uploadTargetFolderId = f.id; $('#file-input').click(); } },
    { separator: true },
    { icon: '✎', label: t('folders.rename'), action: () => renameFolderAction(f) },
    { icon: '➜', label: t('folders.moveTo'), action: () => openMovePicker('folder', f) },
    { separator: true },
    { icon: '✕', label: t('common.delete'), danger: true, action: () => deleteFolderAction(f) },
  ];
}

function folderContextMenu(f, x, y) {
  openContextMenu(x, y, folderContextItems(f));
}

function backgroundContextMenu(x, y) {
  openContextMenu(x, y, [
    { icon: '＋', label: t('folders.new'), action: () => createFolder(state.currentFolderId) },
    { icon: '⬆', label: t('folders.uploadHere'), action: () => { state.uploadTargetFolderId = state.currentFolderId; $('#file-input').click(); } },
    { icon: '↻', label: t('common.refresh'), action: () => { loadFolders(); loadMedia(true); } },
  ]);
}

/* ---------- 이동 대상 폴더 선택 ---------- */
function closeMovePicker(result) {
  const root = $('#picker-root');
  if (root) root.innerHTML = '';
  if (state.pickerResolve) {
    const resolve = state.pickerResolve;
    state.pickerResolve = null;
    resolve(result);
  }
}

async function pickMoveTarget(opts) {
  try {
    await loadFolders();
  } catch (e) {
    if (!e.isAuth) toast(e.message);
    return undefined;
  }
  const currentLocations = opts.currentLocations || [];
  const invalidIds = opts.invalidIds || new Set();
  const single = currentLocations.length === 1;
  const currentLocation = single ? currentLocations[0] : undefined;
  const allAtRoot = currentLocations.length > 0 && currentLocations.every((x) => x === null);
  const sorted = state.folders.slice().sort((a, b) =>
    folderPathLabel(a.id).localeCompare(folderPathLabel(b.id), undefined, { numeric: true, sensitivity: 'base' })
  );
  let listHtml = `<button class="picker-item" data-move-target="" ${allAtRoot ? 'disabled' : ''}>
    <span class="picker-icon">▰</span><span>${esc(t('folders.root'))}</span>
  </button>`;
  for (const f of sorted) {
    const disabled = invalidIds.has(f.id) || (single && f.id === currentLocation);
    listHtml += `<button class="picker-item" data-move-target="${f.id}" ${disabled ? 'disabled' : ''}>
      <span class="picker-icon">▰</span><span>${esc(folderPathLabel(f.id))}</span>
    </button>`;
  }
  const root = $('#picker-root');
  root.innerHTML = `<div class="picker-backdrop" id="picker-backdrop">
    <div class="picker-modal" role="dialog" aria-modal="true">
      <div class="picker-head">
        <strong>${esc(t('folders.moveTitle'))}</strong>
        <button class="icon-btn" id="picker-close" title="${esc(t('common.close'))}">✕</button>
      </div>
      <div class="picker-list">${listHtml}</div>
    </div>
  </div>`;
  return await new Promise((resolve) => {
    state.pickerResolve = resolve;
    $('#picker-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'picker-backdrop') closeMovePicker();
    });
    $('#picker-close').addEventListener('click', () => closeMovePicker());
    $$('[data-move-target]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        const raw = btn.dataset.moveTarget;
        closeMovePicker(raw === '' ? null : Number(raw));
      });
    });
  });
}

async function openMovePicker(kind, item) {
  const currentLocation = kind === 'media' ? (item.folder_id ?? null) : (item.parent_id ?? null);
  const invalidIds = new Set();
  if (kind === 'folder') {
    for (const id of folderSubtreeIds(item.id)) invalidIds.add(id);
  }
  const targetId = await pickMoveTarget({ currentLocations: [currentLocation], invalidIds });
  if (targetId === undefined) return;
  try {
    if (kind === 'media') {
      await api(`/api/media/${item.id}/move`, { method: 'POST', body: { folder_id: targetId } });
    } else {
      await api(`/api/folders/${item.id}/move`, { method: 'POST', body: { parent_id: targetId } });
    }
    toast(t('folders.moved'), 'success');
    await refreshMediaArea();
  } catch (e) {
    if (!e.isAuth) toast(e.message);
  }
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
    ? `<img src="/api/media/${m.id}/stream/original" loading="lazy" alt="" draggable="false">`
    : '';
  const openLabel = kind === 'comic' ? t('media.action.read') : kind === 'file' ? t('media.action.info') : t('media.action.open');
  return `<div class="card selectable" data-id="${m.id}" data-media-id="${m.id}" data-kind="${kind}" data-folder-id="${m.folder_id ?? ''}" data-select-key="media:${m.id}" draggable="true">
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
      <button class="btn small icon" data-act="menu" title="${esc(t('context.more'))}">⋮</button>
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
    state.selection.delete(`media:${id}`);
    updateSelectionUi();
    toast(t('media.deleted'), 'success');
    if (state.detail && state.detail.id === id) closeModal();
    refreshTags();
    if (state.view === 'media') {
      await loadFolders();
      await loadMedia(true);
    } else if (state.view === 'comics') await loadComics(true);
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
    const act = actEl ? actEl.dataset.act : null;
    if (act === 'download') return; // 기본 링크 동작
    if (act === 'menu') {
      e.preventDefault();
      e.stopPropagation();
      const m = findMedia(id);
      if (m) {
        if (!state.selection.has(`media:${id}`)) {
          state.selection = new Set([`media:${id}`]);
          state.selectionAnchor = { key: `media:${id}`, container: grid.id };
          updateSelectionUi();
        }
        const rect = actEl.getBoundingClientRect();
        if (state.selection.size > 1) selectionContextMenu(rect.left, rect.bottom + 4);
        else mediaContextMenu(m, rect.left, rect.bottom + 4);
      }
      return;
    }
    if (act === 'delete') { e.preventDefault(); deleteMedia(id); return; }
    if (act === 'open') { e.preventDefault(); openMediaItem(id, kind); return; }
    e.preventDefault();
    handleSelectionClick('media', id, e, grid);
  });

  grid.addEventListener('dblclick', (e) => {
    const card = e.target.closest('.card');
    if (!card) return;
    if (e.target.closest('[data-act]')) return;
    e.preventDefault();
    openMediaItem(Number(card.dataset.id), card.dataset.kind);
  });

  grid.addEventListener('contextmenu', (e) => {
    const card = e.target.closest('.card[data-media-id]');
    if (!card) return;
    e.preventDefault();
    e.stopPropagation();
    const id = Number(card.dataset.mediaId);
    const key = `media:${id}`;
    if (!state.selection.has(key)) {
      state.selection = new Set([key]);
      state.selectionAnchor = { key, container: grid.id };
      updateSelectionUi();
    }
    if (state.selection.size > 1) {
      selectionContextMenu(e.clientX, e.clientY);
    } else {
      const m = findMedia(id);
      if (m) mediaContextMenu(m, e.clientX, e.clientY);
    }
  });

  grid.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.card[data-media-id]');
    if (!card) return;
    startSelectionDrag('media', Number(card.dataset.mediaId), e, grid.id);
    card.classList.add('dragging');
  });
  grid.addEventListener('dragend', (e) => {
    const card = e.target.closest('.card');
    if (card) card.classList.remove('dragging');
    state.dragPayload = null;
    clearDragHighlight();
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
  if (state.currentFolderId === null) params.set('folder_id', 'root');
  else params.set('folder_id', String(state.currentFolderId));
  params.set('sort', state.sort);
  params.set('order', state.order);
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
  renderFolderArea();
  const hasFolders = childFolders(state.currentFolderId).length > 0;
  const filtered = state.q.trim() || state.kind !== 'all' || state.tagId !== null;
  meta.textContent = t('media.count', { count: state.media.total });
  if (!items.length) {
    grid.innerHTML = '';
    if (!hasFolders || filtered) {
      empty.classList.remove('hidden');
      emptyText.textContent = filtered ? t('media.emptyFiltered') : t('media.emptyAll');
    } else {
      empty.classList.add('hidden');
    }
    loadMore.classList.add('hidden');
    updateSelectionUi();
    return;
  }
  empty.classList.add('hidden');
  grid.innerHTML = items.map(cardHtml).join('');
  loadMore.classList.toggle('hidden', items.length >= state.media.total);
  updateSelectionUi();
}

async function loadComics(reset = true) {
  const seq = ++state.comics.seq;
  const offset = reset ? 0 : state.comics.items.length;
  const params = new URLSearchParams({
    kind: 'comic', sort: state.sort, order: state.order, limit: '200', offset: String(offset),
  });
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
    updateSelectionUi();
    return;
  }
  empty.classList.add('hidden');
  grid.innerHTML = items.map(cardHtml).join('');
  loadMore.classList.toggle('hidden', items.length >= state.comics.total);
  updateSelectionUi();
}

/* ============================================================
 * 업로드 (XHR 스트리밍, 용량 제한 없음)
 * ============================================================ */
function handleFiles(fileList, targetFolderId) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  const folderId = targetFolderId === undefined ? state.currentFolderId : targetFolderId;
  for (const file of files) {
    state.uploads.push({
      uid: ++state.uploadSeq,
      file,
      folderId,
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

function updateUploadClearButton() {
  const btn = $('#upload-clear-finished');
  if (!btn) return;
  btn.disabled = !state.uploads.some((u) => u.status !== 'uploading' && u.status !== 'waiting');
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
  updateUploadClearButton();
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
  updateUploadClearButton();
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
  xhr.setRequestHeader('X-Folder-Id', u.folderId === null || u.folderId === undefined ? 'root' : String(u.folderId));
  xhr.setRequestHeader('Content-Type', u.file.type || 'application/octet-stream');
  const auth = getStoredAuth();
  if (auth) xhr.setRequestHeader('Authorization', `Bearer ${auth.hash}`);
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
  loadFolders();
  if (state.view === 'media') loadMedia(true);
  else if (state.view === 'comics' && data && data.kind === 'comic') loadComics(true);
  setTimeout(poll, 300);
}

function clearFinishedUploads() {
  state.uploads = state.uploads.filter((u) => u.status === 'uploading' || u.status === 'waiting');
  renderUploadList();
  if (!state.uploads.length) $('#upload-panel').classList.add('hidden');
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
  $('#modal-rename').addEventListener('click', () => {
    if (state.detail) renameMediaAction(state.detail);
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

  const maxConfigured = s.max_storage_bytes || 0;
  const limitBytes = s.storage_limit_bytes || (maxConfigured > 0 ? maxConfigured : (s.fs_total_bytes || 0));
  const usedBytes = s.storage_used_bytes || 0;
  const remainingBytes = s.storage_remaining_bytes || 0;
  const usagePct = limitBytes > 0 ? Math.min(100, Math.max(0, (usedBytes / limitBytes) * 100)) : 0;
  const maxGb = maxConfigured > 0 ? Math.round((maxConfigured / (1024 * 1024 * 1024)) * 100) / 100 : 0;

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
      <h2>${esc(t('settings.storageTitle'))}</h2>
      <div class="storage-summary">
        <div class="storage-row">
          <span>${esc(t('settings.storageServerUsage'))}</span>
          <strong>${esc(formatBytes(usedBytes))}${limitBytes > 0 ? ` / ${esc(formatBytes(limitBytes))}` : ''}</strong>
        </div>
        <div class="progress storage-progress"><div style="width:${usagePct.toFixed(1)}%"></div></div>
        <div class="storage-row muted">
          <span>${esc(t('settings.storageRemaining'))}: ${esc(formatBytes(remainingBytes))}</span>
          <span>${usagePct.toFixed(1)}%</span>
        </div>
      </div>
      <div class="storage-summary" style="margin-top:10px;">
        <div class="storage-row">
          <span>${esc(t('settings.storageSystem'))}</span>
          <strong>${esc(s.fs_mount || '/')}</strong>
        </div>
        <div class="storage-row muted">
          <span>${esc(t('settings.storageTotal'))}: ${esc(formatBytes(s.fs_total_bytes || 0))}</span>
          <span>${esc(t('settings.storageUsed'))}: ${esc(formatBytes(s.fs_used_bytes || 0))}</span>
          <span>${esc(t('settings.storageAvailable'))}: ${esc(formatBytes(s.fs_available_bytes || 0))}</span>
        </div>
      </div>
      <div class="row" style="margin-top:14px;">
        <label class="field">${esc(t('settings.storageMax'))}
          <input id="storage-max-gb" type="number" min="0" step="0.1" value="${maxGb}">
        </label>
        <button class="btn primary small" type="button" id="storage-save">${esc(t('common.save'))}</button>
        <button class="btn small" type="button" id="storage-refresh">${esc(t('settings.storageRefresh'))}</button>
      </div>
      <p class="info-note" style="margin-top:10px;">${esc(t('settings.storageMaxNote'))}</p>
    </div>

    <div class="settings-card">
      <h2>${esc(t('settings.authTitle'))}</h2>
      <p class="info-note" style="margin-bottom:12px;">
        <span class="status-badge ${s.auth_enabled ? 'status-done' : 'status-cancelled'}">${esc(s.auth_enabled ? t('settings.authEnabled') : t('settings.authDisabled'))}</span>
      </p>
      <form id="auth-password-form">
        <div class="row">
          <label class="field">${esc(t('settings.authNewPassword'))}
            <input id="auth-password" type="password" maxlength="200" autocomplete="new-password" placeholder="${esc(t('auth.newPasswordPlaceholder'))}">
          </label>
        </div>
        <div style="margin-top:10px; display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn primary small" type="submit" id="auth-set-password">${esc(s.auth_enabled ? t('settings.authChangePassword') : t('settings.authSetPassword'))}</button>
          ${s.auth_enabled ? `<button class="btn small danger" type="button" id="auth-clear-password">${esc(t('settings.authRemove'))}</button>` : ''}
        </div>
      </form>
      <div class="row" style="margin-top:14px;">
        <label class="field">${esc(t('settings.authTimeout'))}
          <input id="auth-timeout" type="number" min="1" max="10080" value="${s.auth_timeout_minutes}">
        </label>
        <button class="btn small" type="button" id="auth-save-timeout">${esc(t('common.save'))}</button>
      </div>
      <p class="info-note" style="margin-top:10px;">${esc(t('settings.authTimeoutNote'))}</p>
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

  // 저장공간 설정
  $('#storage-save').addEventListener('click', async () => {
    const input = $('#storage-max-gb');
    const gb = Number(input.value);
    if (!Number.isFinite(gb) || gb < 0) {
      toast(t('error.storageLimitInvalid'));
      if (input) input.focus();
      return;
    }
    const bytes = gb === 0 ? 0 : Math.round(gb * 1024 * 1024 * 1024);
    if (!Number.isSafeInteger(bytes) || bytes < 0) {
      toast(t('error.storageLimitInvalid'));
      return;
    }
    const btn = $('#storage-save');
    if (btn) btn.disabled = true;
    try {
      const res = await api('/api/settings', { method: 'PUT', body: { max_storage_bytes: bytes } });
      state.settings = res;
      toast(t('settings.storageSaved'), 'success');
      renderSettings();
    } catch (err) {
      if (!err.isAuth) toast(err.message);
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  $('#storage-refresh').addEventListener('click', async () => {
    const btn = $('#storage-refresh');
    if (btn) btn.disabled = true;
    try {
      const storage = await api('/api/storage');
      state.settings = Object.assign({}, state.settings, storage);
      renderSettings();
    } catch (err) {
      if (!err.isAuth) toast(err.message);
      if (btn) btn.disabled = false;
    }
  });

  // 비밀번호 / 접속 유지 시간 설정
  $('#auth-password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('#auth-password');
    const pwd = input.value;
    if (!pwd) {
      toast(t('error.passwordRequired'));
      if (input) input.focus();
      return;
    }
    const btn = $('#auth-set-password');
    if (btn) btn.disabled = true;
    try {
      const res = await api('/api/auth/password', { method: 'POST', body: { password: pwd } });
      if (res && res.token) saveStoredAuth(res.token, res.expires_at);
      state.authRequired = true;
      const logoutBtn = $('#logout-btn');
      if (logoutBtn) logoutBtn.classList.remove('hidden');
      input.value = '';
      toast(t('settings.authSaved'), 'success');
      await loadSettings();
    } catch (err) {
      if (!err.isAuth) toast(err.message);
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  const clearPwdBtn = $('#auth-clear-password');
  if (clearPwdBtn) {
    clearPwdBtn.addEventListener('click', async () => {
      if (!confirm(t('settings.authRemoveConfirm'))) return;
      try {
        await api('/api/auth/password', { method: 'DELETE' });
        clearStoredAuth();
        const status = await refreshAuthStatus();
        if (status && status.required && !status.authenticated) {
          showLogin();
          return;
        }
        toast(t('settings.authRemoved'), 'success');
        await loadSettings();
      } catch (err) {
        if (!err.isAuth) toast(err.message);
      }
    });
  }

  $('#auth-save-timeout').addEventListener('click', async () => {
    const input = $('#auth-timeout');
    const val = Number(input.value);
    if (!Number.isInteger(val) || val < 1 || val > 10080) {
      toast(t('error.timeoutRange'));
      if (input) input.focus();
      return;
    }
    const btn = $('#auth-save-timeout');
    if (btn) btn.disabled = true;
    try {
      const res = await api('/api/settings', { method: 'PUT', body: { auth_timeout_minutes: val } });
      state.settings = res;
      toast(t('settings.authTimeoutSaved'), 'success');
      renderSettings();
    } catch (err) {
      if (!err.isAuth) toast(err.message);
    } finally {
      if (btn) btn.disabled = false;
    }
  });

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
  closeContextMenu();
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
  updateSortUi();
  updateSelectionUi();
}

function setView(view) {
  state.view = view;
  $$('.view').forEach((el) => el.classList.toggle('hidden', el.id !== `view-${view}`));
  $$('#nav button').forEach((btn) => btn.classList.toggle('active', btn.dataset.view === view));
  clearSelection();
  closeContextMenu();
  if (view !== 'media') $('#load-more').classList.add('hidden');
  if (view === 'media') {
    loadFolders();
    loadMedia(true);
  }
  else if (view === 'comics') loadComics(true);
  else if (view === 'jobs') loadJobs();
  else if (view === 'settings') loadSettings();
}


function bindFolderArea() {
  const grid = $('#folder-grid');
  const crumb = $('#folder-breadcrumb');

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.folder-card');
    if (!card) return;
    const id = Number(card.dataset.folderId);
    const menuBtn = e.target.closest('[data-folder-menu]');
    if (menuBtn) {
      e.stopPropagation();
      const f = folderById(id);
      if (f) {
        if (!state.selection.has(`folder:${id}`)) {
          state.selection = new Set([`folder:${id}`]);
          state.selectionAnchor = { key: `folder:${id}`, container: grid.id };
          updateSelectionUi();
        }
        const rect = menuBtn.getBoundingClientRect();
        if (state.selection.size > 1) selectionContextMenu(rect.left, rect.bottom + 4);
        else folderContextMenu(f, rect.left, rect.bottom + 4);
      }
      return;
    }
    handleSelectionClick('folder', id, e, grid);
  });

  grid.addEventListener('dblclick', (e) => {
    const card = e.target.closest('.folder-card');
    if (!card) return;
    if (e.target.closest('[data-folder-menu]')) return;
    e.preventDefault();
    setCurrentFolder(Number(card.dataset.folderId));
  });

  grid.addEventListener('contextmenu', (e) => {
    const card = e.target.closest('.folder-card');
    if (!card) return;
    e.preventDefault();
    e.stopPropagation();
    const id = Number(card.dataset.folderId);
    const key = `folder:${id}`;
    if (!state.selection.has(key)) {
      state.selection = new Set([key]);
      state.selectionAnchor = { key, container: grid.id };
      updateSelectionUi();
    }
    if (state.selection.size > 1) {
      selectionContextMenu(e.clientX, e.clientY);
    } else {
      const f = folderById(id);
      if (f) folderContextMenu(f, e.clientX, e.clientY);
    }
  });

  grid.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.folder-card');
    if (!card) return;
    startSelectionDrag('folder', Number(card.dataset.folderId), e, grid.id);
    card.classList.add('dragging');
  });
  grid.addEventListener('dragend', (e) => {
    const card = e.target.closest('.folder-card');
    if (card) card.classList.remove('dragging');
    state.dragPayload = null;
    clearDragHighlight();
  });

  grid.addEventListener('dragover', (e) => {
    const card = e.target.closest('.folder-card');
    if (!card) return;
    const fileDrag = isFileDragEvent(e);
    if (!state.dragPayload && !fileDrag) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = state.dragPayload ? 'move' : 'copy';
    card.classList.add('drag-over');
  });
  grid.addEventListener('dragleave', (e) => {
    const card = e.target.closest('.folder-card');
    if (card) card.classList.remove('drag-over');
  });
  grid.addEventListener('drop', async (e) => {
    const card = e.target.closest('.folder-card');
    if (!card) return;
    const fileDrag = isFileDragEvent(e);
    if (!state.dragPayload && !fileDrag) return;
    e.preventDefault();
    e.stopPropagation();
    card.classList.remove('drag-over');
    clearDragHighlight();
    $('#drop-overlay').classList.add('hidden');
    const targetId = Number(card.dataset.folderId);
    const payload = state.dragPayload;
    state.dragPayload = null;
    if (payload) {
      await handleInternalDrop(payload, targetId);
    } else if (e.dataTransfer.files && e.dataTransfer.files.length) {
      handleFiles(e.dataTransfer.files, targetId);
    }
  });

  crumb.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-crumb-folder]');
    if (!btn) return;
    const raw = btn.dataset.crumbFolder;
    setCurrentFolder(raw === '' ? null : Number(raw));
  });
  crumb.addEventListener('dragover', (e) => {
    const btn = e.target.closest('[data-crumb-folder]');
    if (!btn) return;
    const fileDrag = isFileDragEvent(e);
    if (!state.dragPayload && !fileDrag) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = state.dragPayload ? 'move' : 'copy';
    btn.classList.add('drag-over');
  });
  crumb.addEventListener('dragleave', (e) => {
    const btn = e.target.closest('[data-crumb-folder]');
    if (btn) btn.classList.remove('drag-over');
  });
  crumb.addEventListener('drop', async (e) => {
    const btn = e.target.closest('[data-crumb-folder]');
    if (!btn) return;
    const fileDrag = isFileDragEvent(e);
    if (!state.dragPayload && !fileDrag) return;
    e.preventDefault();
    e.stopPropagation();
    btn.classList.remove('drag-over');
    clearDragHighlight();
    $('#drop-overlay').classList.add('hidden');
    const raw = btn.dataset.crumbFolder;
    const targetId = raw === '' ? null : Number(raw);
    const payload = state.dragPayload;
    state.dragPayload = null;
    if (payload) {
      await handleInternalDrop(payload, targetId);
    } else if (e.dataTransfer.files && e.dataTransfer.files.length) {
      handleFiles(e.dataTransfer.files, targetId);
    }
  });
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
    clearSelection();
    renderKindFilters();
    loadMedia(true);
  });

  // 태그 필터
  $('#tag-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('.chip[data-tag-id]');
    if (!btn) return;
    state.tagId = btn.dataset.tagId ? Number(btn.dataset.tagId) : null;
    clearSelection();
    renderTagFilters();
    loadMedia(true);
  });

  // 정렬
  $$('[data-sort-select]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const next = e.target.value;
      const order = (next === 'name' || next === 'kind') ? 'asc' : 'desc';
      setSort(next, order);
    });
  });
  $$('[data-sort-order]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setSort(state.sort, state.order === 'asc' ? 'desc' : 'asc');
    });
  });

  // 검색
  let searchTimer = null;
  $('#search').addEventListener('input', (e) => {
    state.q = e.target.value;
    clearSelection();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if (state.view === 'media') loadMedia(true);
      else if (state.view === 'comics') loadComics(true);
    }, 260);
  });

  // 업로드
  $('#upload-btn').addEventListener('click', () => {
    state.uploadTargetFolderId = undefined;
    $('#file-input').click();
  });
  $('#file-input').addEventListener('change', (e) => {
    const target = state.uploadTargetFolderId;
    state.uploadTargetFolderId = undefined;
    handleFiles(e.target.files, target === undefined ? (state.view === 'media' ? state.currentFolderId : null) : target);
    e.target.value = '';
  });
  $('#upload-close').addEventListener('click', closeUploadPanel);
  $('#upload-clear-finished').addEventListener('click', clearFinishedUploads);
  $('#upload-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-upload-cancel]');
    if (btn) cancelUpload(Number(btn.dataset.uploadCancel));
  });

  // 드래그 앤 드롭 (OS 파일 업로드 + 내부 카드 이동)
  let dragDepth = 0;
  const overlay = $('#drop-overlay');
  window.addEventListener('dragenter', (e) => {
    if (!state.started || !isFileDragEvent(e) || state.dragPayload) return;
    dragDepth++;
    overlay.classList.remove('hidden');
  });
  window.addEventListener('dragover', (e) => {
    if (!state.started) return;
    if (isFileDragEvent(e) && !state.dragPayload) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  });
  window.addEventListener('dragleave', (e) => {
    if (!state.started || !isFileDragEvent(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) overlay.classList.add('hidden');
  });
  window.addEventListener('drop', (e) => {
    if (!state.started || !isFileDragEvent(e) || state.dragPayload) return;
    e.preventDefault();
    dragDepth = 0;
    overlay.classList.add('hidden');
    if (e.dataTransfer.files && e.dataTransfer.files.length) {
      handleFiles(e.dataTransfer.files, state.view === 'media' ? state.currentFolderId : null);
    }
  });

  // 그리드 / 폴더 영역
  bindMediaGrid($('#media-grid'));
  bindMediaGrid($('#comics-grid'));
  bindFolderArea();
  $('#new-folder-btn').addEventListener('click', () => createFolder(state.currentFolderId));

  // 다중 선택 도구 모음
  $('#selection-move').addEventListener('click', () => openSelectionMovePicker());
  $('#selection-delete').addEventListener('click', () => deleteSelection());
  $('#selection-clear').addEventListener('click', () => clearSelection());

  // 드래그 박스 선택 (빈 영역 드래그)
  const startMarqueeFrom = (e) => {
    if (!state.started) return;
    const container = e.target.closest('#folder-grid, #media-grid, #comics-grid')
      || e.target.closest('#view-media, #view-comics');
    if (!container) return;
    beginMarquee(e, container);
  };
  $('#view-media').addEventListener('mousedown', startMarqueeFrom);
  $('#view-comics').addEventListener('mousedown', startMarqueeFrom);

  // 커스텀 우클릭 메뉴
  const contextMenu = $('#context-menu');
  contextMenu.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cm-idx]');
    if (!btn) return;
    const item = state.contextActions[Number(btn.dataset.cmIdx)];
    closeContextMenu();
    if (item && item.action) item.action();
  });
  contextMenu.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('click', (e) => {
    if (e.target.closest('#context-menu')) return;
    closeContextMenu();
  });
  window.addEventListener('scroll', closeContextMenu, true);
  window.addEventListener('resize', closeContextMenu);

  // 빈 영역 우클릭
  $('#view-media').addEventListener('contextmenu', (e) => {
    if (!state.started) return;
    if (e.target.closest('.card, .folder-card, .crumb, button, input, select, a, #upload-panel, .filters')) return;
    e.preventDefault();
    backgroundContextMenu(e.clientX, e.clientY);
  });

  // 더 불러오기
  $('#load-more').addEventListener('click', () => loadMedia(false));
  $('#comics-load-more').addEventListener('click', () => loadComics(false));

  // 작업
  $('#jobs-refresh').addEventListener('click', () => loadJobs());
  bindJobsList();

  // 로그아웃
  $('#logout-btn').addEventListener('click', async () => {
    try {
      await fetch('/api/logout', { method: 'POST', headers: authHeaders() });
    } catch { /* ignore */ }
    clearStoredAuth();
    location.reload();
  });

  // 키보드
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const menu = $('#context-menu');
      if (menu && !menu.classList.contains('hidden')) {
        closeContextMenu();
        return;
      }
      const picker = $('#picker-root');
      if (picker && picker.innerHTML) {
        closeMovePicker();
        return;
      }
    }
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
  loadSortPrefs();
  updateSortUi();
  populateLanguageSelects();
  bindLogin();
  bindGlobalEvents();
  checkAuthAndStart();
});
