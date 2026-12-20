/* =========================================================================
 * ASIKE-OS v5.4 — Real-Time Cloud Sync Engine
 * Primary  : Firebase Realtime Database (REST PUT + SSE EventSource Stream)
 * Backup   : GitHub Repository Contents API (live-data.json)
 * Offline  : IndexedDB Mirror + BroadcastChannel Cross-Tab Sync
 * Developer: ESRON STEPANUS (Second Officer — MV. ASIKE GLOBAL)
 * ========================================================================= */
(function (global) {
  'use strict';

  const SECRETS_KEY = 'asike_cloud_secrets_v54';
  const IDB_NAME = 'AsikePortalDB_v54';
  const IDB_STORE = 'kv';
  const DEVICE_ID = 'dev_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);

  let config = {
    firebaseUrl: 'https://esron-c68d6-default-rtdb.firebaseio.com',
    firebasePath: 'asike_global_live',
    githubOwner: 'esronajja',
    githubRepo: 'portal-asike-global',
    githubBranch: 'main',
    githubDataPath: 'live-data.json',
    pollIntervalSec: 30
  };

  let sseSource = null;
  let sseReconnectTimer = null;
  let pollTimer = null;
  let pushTimer = null;
  let ghShaCache = null;
  let pendingPush = false;
  let isPushing = false;
  let remoteConfirmedEmpty = false;
  let lastCloudError = '';
  let lastSyncTimeStr = '--:--:--';
  let bcChannel = null;

  function loadSecrets() {
    try {
      return JSON.parse(localStorage.getItem(SECRETS_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  function saveSecrets(obj) {
    try {
      localStorage.setItem(SECRETS_KEY, JSON.stringify(obj || {}));
    } catch (e) {}
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function nowClock() {
    const d = new Date();
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }

  function uint8ToBase64(bytes) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function encodeUtf8Base64(str) {
    return uint8ToBase64(new TextEncoder().encode(str));
  }

  // ---------- INDEXEDDB MIRROR (ANTI-QUOTA-FULL & ANTI-HILANG) ----------
  function openIDB() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) return reject(new Error('IndexedDB tidak didukung'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = function () {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  async function saveIDB(key, value) {
    try {
      const db = await openIDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(value, key);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      });
    } catch (e) {}
  }

  async function loadIDB(key) {
    try {
      const db = await openIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { reject(req.error); };
      });
    } catch (e) {
      return null;
    }
  }

  // ---------- CROSS-TAB BROADCAST CHANNEL ----------
  function initBroadcastChannel() {
    if (!global.BroadcastChannel) return;
    try {
      bcChannel = new BroadcastChannel('asike_global_portal_sync_v54');
      bcChannel.onmessage = function (ev) {
        const msg = ev && ev.data;
        if (msg && msg.type === 'STATE_UPDATED' && msg.deviceId !== DEVICE_ID && msg.payload) {
          if (global.AsikeApp && global.AsikeApp.applyRemoteState) {
            global.AsikeApp.applyRemoteState(msg.payload, false);
          }
        }
      };
    } catch (e) {}
  }

  function broadcastLocalUpdate(stateObj) {
    if (!bcChannel || !stateObj) return;
    try {
      bcChannel.postMessage({
        type: 'STATE_UPDATED',
        deviceId: DEVICE_ID,
        payload: buildPublicPayload(stateObj)
      });
    } catch (e) {}
  }

  // ---------- UI STATUS BADGES & SYSTEM PANEL ----------
  function getActiveFirebaseUrl() {
    const sec = loadSecrets();
    const raw = (sec.firebaseUrl && sec.firebaseUrl.trim()) ? sec.firebaseUrl.trim() : (config.firebaseUrl || '').trim();
    return raw.replace(/\/+$/, '');
  }

  function getActiveFirebaseAuthQuery() {
    const sec = loadSecrets();
    const auth = (sec.firebaseAuth || '').trim();
    return auth ? `?auth=${encodeURIComponent(auth)}` : '';
  }

  function setStatusBadge(text, mode) {
    const el = document.getElementById('cloudSyncBadge');
    if (el) {
      el.textContent = text;
      el.dataset.syncMode = mode || 'local';
    }
    const sideEl = document.getElementById('sidebarStorageStatus');
    if (sideEl) {
      if (mode === 'live') {
        sideEl.textContent = 'FIREBASE LIVE SYNC';
        sideEl.style.color = 'var(--emerald)';
      } else if (mode === 'syncing') {
        sideEl.textContent = 'MENYINKRONKAN...';
        sideEl.style.color = 'var(--cyan)';
      } else if (mode === 'warn') {
        sideEl.textContent = 'OFFLINE / RETRY';
        sideEl.style.color = 'var(--amber)';
      } else {
        sideEl.textContent = 'LOCAL + IDB READY';
        sideEl.style.color = 'var(--emerald)';
      }
    }
    updateCloudPanelUI();
  }

  function updateCloudPanelUI() {
    const fbUrl = getActiveFirebaseUrl();
    const sec = loadSecrets();
    const fbInp = document.getElementById('cloudFirebaseUrlInput');
    const ghInp = document.getElementById('cloudGithubTokenInput');
    const stBox = document.getElementById('cloudStatusDetail');
    const unlocked = global.AsikeApp && global.AsikeApp.isUnlocked();

    if (fbInp && document.activeElement !== fbInp) {
      fbInp.value = fbUrl;
      fbInp.disabled = !unlocked;
    }
    if (ghInp && document.activeElement !== ghInp) {
      ghInp.value = sec.githubToken || '';
      ghInp.disabled = !unlocked;
    }
    if (stBox) {
      const stateRef = global.AsikeApp && global.AsikeApp.getState ? global.AsikeApp.getState() : null;
      const rev = (stateRef && stateRef._syncMeta && stateRef._syncMeta.rev) || 1;
      const errTxt = lastCloudError ? ` | ⚠️ ${lastCloudError}` : '';
      const modeTxt = fbUrl ? 'Firebase RTDB Real-Time (SSE + REST)' : (sec.githubToken ? 'GitHub Live Sync' : 'Local Only');
      stBox.textContent = `Mode: ${modeTxt} | Revisi Data: #${rev} | Sinkron Terakhir: ${lastSyncTimeStr}${errTxt}`;
    }
  }

  // ---------- SANITIZE PAYLOAD FOR PUBLIC REAL-TIME SYNC ----------
  function buildPublicPayload(stateObj) {
    const clone = JSON.parse(JSON.stringify(stateObj));
    // Never publish local login security audit logs to public cloud
    delete clone.securityLogs;
    // Mark explicit empty flags so Firebase RTDB null-stripping never restores deleted logs
    clone._emptyFlags = {
      medicineLogs: !Array.isArray(clone.medicineLogs) || clone.medicineLogs.length === 0,
      waContacts: !Array.isArray(clone.waContacts) || clone.waContacts.length === 0,
      verifyHistory: !Array.isArray(clone.verifyHistory) || clone.verifyHistory.length === 0
    };
    return clone;
  }

  // ---------- FIREBASE REALTIME DATABASE REST PUT ----------
  async function pushToFirebase(payload) {
    const fbUrl = getActiveFirebaseUrl();
    if (!fbUrl) return false;
    const url = `${fbUrl}/${config.firebasePath}.json${getActiveFirebaseAuthQuery()}`;
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.status === 401 || res.status === 403) {
      throw new Error('Firebase Rules ditolak (HTTP ' + res.status + '). Aktifkan .read/.write di Firebase Console.');
    }
    if (!res.ok) {
      throw new Error('Firebase HTTP ' + res.status);
    }
    remoteConfirmedEmpty = false;
    return true;
  }

  // ---------- GITHUB REPO BACKUP SYNC (OPTIONAL) ----------
  async function pushToGitHub(payload, retry) {
    const sec = loadSecrets();
    const token = (sec.githubToken || '').trim();
    if (!token) return false;

    const apiBase = `https://api.github.com/repos/${config.githubOwner}/${config.githubRepo}/contents/${config.githubDataPath}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    };

    if (!ghShaCache) {
      const metaRes = await fetch(`${apiBase}?ref=${config.githubBranch}&_t=${Date.now()}`, { headers });
      if (metaRes.ok) {
        const meta = await metaRes.json();
        ghShaCache = meta.sha || null;
      }
    }

    const body = {
      message: `Live Sync v5.4 rev #${(payload._syncMeta && payload._syncMeta.rev) || 1}`,
      content: encodeUtf8Base64(JSON.stringify(payload)),
      branch: config.githubBranch
    };
    if (ghShaCache) body.sha = ghShaCache;

    const putRes = await fetch(apiBase, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body)
    });

    if (putRes.status === 409 && !retry) {
      ghShaCache = null;
      return pushToGitHub(payload, true);
    }
    if (!putRes.ok) throw new Error('GitHub HTTP ' + putRes.status);
    const out = await putRes.json();
    if (out && out.content && out.content.sha) ghShaCache = out.content.sha;
    return true;
  }

  // ---------- PUSH COORDINATOR (DEBOUNCED + AUTO-RETRY) ----------
  async function pushNow(stateObj, showFeedback) {
    if (!stateObj) return false;
    if (isPushing) {
      pendingPush = true;
      return false;
    }

    const fbUrl = getActiveFirebaseUrl();
    const hasGh = Boolean((loadSecrets().githubToken || '').trim());
    if (!fbUrl && !hasGh) {
      setStatusBadge('● LOCAL SAVED', 'local');
      return false;
    }

    isPushing = true;
    pendingPush = false;
    lastCloudError = '';
    setStatusBadge('● SYNCING CLOUD...', 'syncing');

    try {
      const payload = buildPublicPayload(stateObj);
      let okCount = 0;
      if (fbUrl) {
        if (await pushToFirebase(payload)) okCount++;
      }
      if (hasGh) {
        try {
          if (await pushToGitHub(payload, false)) okCount++;
        } catch (ghErr) {
          if (!fbUrl) throw ghErr;
        }
      }
      if (okCount > 0) {
        lastSyncTimeStr = nowClock();
        setStatusBadge(`● LIVE ${lastSyncTimeStr}`, 'live');
        broadcastLocalUpdate(stateObj);
        if (showFeedback && global.AsikeApp) {
          global.AsikeApp.showToast('☁️ Data berhasil dikirim ke Firebase Real-Time! Semua perangkat langsung terupdate.');
        }
        return true;
      }
      return false;
    } catch (e) {
      pendingPush = true;
      lastCloudError = e && e.message ? e.message : 'Gagal terhubung ke Cloud';
      setStatusBadge('● SYNC RETRY', 'warn');
      if (showFeedback && global.AsikeApp) {
        global.AsikeApp.showToast('⚠️ ' + lastCloudError, true);
      }
      return false;
    } finally {
      isPushing = false;
      if (pendingPush) {
        schedulePush(stateObj, 4000);
      }
    }
  }

  function schedulePush(stateObj, delayMs) {
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(function () {
      pushNow(stateObj, false);
    }, delayMs || 450);
  }

  // ---------- PULL FROM CLOUD (FIREBASE PRIMARY -> LIVE-DATA.JSON FALLBACK) ----------
  async function pullFromCloud(forceApply, showFeedback) {
    const fbUrl = getActiveFirebaseUrl();
    try {
      let remote = null;
      if (fbUrl) {
        const sep = getActiveFirebaseAuthQuery() ? '&' : '?';
        const url = `${fbUrl}/${config.firebasePath}.json${getActiveFirebaseAuthQuery()}${sep}_t=${Date.now()}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (res.status === 401 || res.status === 403) {
          throw new Error('Firebase Rules ditolak (HTTP ' + res.status + '). Izinkan .read di Firebase Console.');
        }
        if (!res.ok) throw new Error('Firebase HTTP ' + res.status);
        remote = await res.json();
        if (remote === null) {
          remoteConfirmedEmpty = true;
          lastCloudError = '';
          lastSyncTimeStr = nowClock();
          setStatusBadge('● CLOUD READY', 'live');
          if (showFeedback && global.AsikeApp) {
            global.AsikeApp.showToast('☁️ Firebase terhubung (database masih kosong). Login Developer lalu klik Upload ke Cloud.');
          }
          return false;
        }
        remoteConfirmedEmpty = false;
      } else {
        const apiUrl = `https://api.github.com/repos/${config.githubOwner}/${config.githubRepo}/contents/${config.githubDataPath}?ref=${config.githubBranch}&_t=${Date.now()}`;
        const res = await fetch(apiUrl, { headers: { Accept: 'application/vnd.github.raw+json' } });
        if (res.ok) {
          remote = await res.json();
        } else {
          const fbRes = await fetch(`${config.githubDataPath}?_t=${Date.now()}`, { cache: 'no-store' });
          if (fbRes.ok) remote = await fbRes.json();
        }
      }

      if (remote && remote.meta && global.AsikeApp && global.AsikeApp.applyRemoteState) {
        const applied = global.AsikeApp.applyRemoteState(remote, Boolean(forceApply));
        lastCloudError = '';
        lastSyncTimeStr = nowClock();
        setStatusBadge(`● LIVE ${lastSyncTimeStr}`, 'live');
        if (showFeedback && global.AsikeApp) {
          global.AsikeApp.showToast(applied ? '🔄 Data terbaru dari Firebase berhasil dimuat!' : '✅ Data Anda sudah paling terbaru (Real-Time).');
        }
        return applied;
      }
      return false;
    } catch (e) {
      lastCloudError = e && e.message ? e.message : 'Mode Offline';
      setStatusBadge('● OFFLINE / LOCAL', 'warn');
      if (showFeedback && global.AsikeApp) {
        global.AsikeApp.showToast('⚠️ ' + lastCloudError, true);
      }
      return false;
    }
  }

  // ---------- FIREBASE REAL-TIME SSE STREAM (< 1 DETIK TANPA REFRESH) ----------
  function connectFirebaseStream() {
    const fbUrl = getActiveFirebaseUrl();
    if (!fbUrl || !global.EventSource) return;
    if (sseSource) {
      try { sseSource.close(); } catch (e) {}
      sseSource = null;
    }
    if (sseReconnectTimer) {
      clearTimeout(sseReconnectTimer);
      sseReconnectTimer = null;
    }

    try {
      const streamUrl = `${fbUrl}/${config.firebasePath}.json${getActiveFirebaseAuthQuery()}`;
      sseSource = new EventSource(streamUrl);

      sseSource.addEventListener('put', function (ev) {
        try {
          const msg = JSON.parse(ev.data);
          if (!msg) return;
          if (msg.path === '/' && msg.data === null) {
            remoteConfirmedEmpty = true;
            setStatusBadge('● CLOUD READY', 'live');
            return;
          }
          if (msg.path === '/' && msg.data && msg.data.meta) {
            remoteConfirmedEmpty = false;
            lastCloudError = '';
            lastSyncTimeStr = nowClock();
            if (global.AsikeApp && global.AsikeApp.applyRemoteState) {
              global.AsikeApp.applyRemoteState(msg.data, false);
            }
            setStatusBadge(`● LIVE ${lastSyncTimeStr}`, 'live');
          } else if (msg.path && msg.path !== '/') {
            // Partial child update — pull full clean snapshot
            pullFromCloud(false, false);
          }
        } catch (e) {}
      });

      sseSource.addEventListener('patch', function () {
        pullFromCloud(false, false);
      });

      sseSource.onopen = function () {
        lastCloudError = '';
        if (!lastSyncTimeStr || lastSyncTimeStr === '--:--:--') lastSyncTimeStr = nowClock();
        setStatusBadge(`● LIVE ${lastSyncTimeStr}`, 'live');
      };

      sseSource.onerror = function () {
        if (sseSource) {
          try { sseSource.close(); } catch (e) {}
          sseSource = null;
        }
        if (!sseReconnectTimer) {
          sseReconnectTimer = setTimeout(function () {
            sseReconnectTimer = null;
            if (!document.hidden) connectFirebaseStream();
          }, 12000);
        }
      };
    } catch (e) {}
  }

  // ---------- USER ACTIONS FROM SYSTEM PANEL & TOPBAR ----------
  function saveCloudConfigFromUI() {
    if (!global.AsikeApp || !global.AsikeApp.isUnlocked()) {
      return global.AsikeApp && global.AsikeApp.showToast('Buka Mode Edit (Login Developer) terlebih dahulu!', true);
    }
    const fbInp = document.getElementById('cloudFirebaseUrlInput');
    const ghInp = document.getElementById('cloudGithubTokenInput');
    const fbVal = ((fbInp && fbInp.value) || '').trim().replace(/\/+$/, '');
    const ghVal = ((ghInp && ghInp.value) || '').trim();

    if (fbVal && !/^https:\/\/.+\.(firebaseio\.com|firebasedatabase\.app)$/i.test(fbVal)) {
      return global.AsikeApp.showToast('URL Firebase harus berakhiran .firebaseio.com atau .firebasedatabase.app', true);
    }

    const sec = loadSecrets();
    sec.firebaseUrl = fbVal;
    sec.githubToken = ghVal;
    saveSecrets(sec);
    ghShaCache = null;
    connectFirebaseStream();
    pullFromCloud(false, true);
  }

  function forcePushLocalToCloud() {
    if (!global.AsikeApp || !global.AsikeApp.isUnlocked()) {
      return global.AsikeApp && global.AsikeApp.showToast('Buka Mode Edit (Login Developer) terlebih dahulu!', true);
    }
    const st = global.AsikeApp.getState();
    if (st) {
      if (!st._syncMeta) st._syncMeta = { rev: 1, updatedAt: Date.now(), deviceId: DEVICE_ID, version: '5.4.0' };
      st._syncMeta.rev = (Number(st._syncMeta.rev) || 1) + 1;
      st._syncMeta.updatedAt = Date.now();
      st._syncMeta.deviceId = DEVICE_ID;
      global.AsikeApp.saveState(true, false);
      pushNow(st, true);
    }
  }

  function manualSync() {
    pullFromCloud(true, true);
  }

  function isRemoteEmpty() {
    return remoteConfirmedEmpty;
  }

  // ---------- BOOTSTRAP ----------
  async function init() {
    initBroadcastChannel();
    try {
      const cfgRes = await fetch(`cloud-config.json?_t=${Date.now()}`, { cache: 'no-store' });
      if (cfgRes.ok) {
        const loaded = await cfgRes.json();
        config = Object.assign({}, config, loaded || {});
      }
    } catch (e) {}

    updateCloudPanelUI();
    await pullFromCloud(false, false);
    connectFirebaseStream();

    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(function () {
      if (!document.hidden && !pendingPush && !isPushing) {
        pullFromCloud(false, false);
      }
    }, Math.max(20, Number(config.pollIntervalSec) || 30) * 1000);

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        if (!pendingPush && !isPushing) pullFromCloud(false, false);
        if (!sseSource) connectFirebaseStream();
      }
    });

    window.addEventListener('online', function () {
      if (pendingPush && global.AsikeApp && global.AsikeApp.isUnlocked()) {
        pushNow(global.AsikeApp.getState(), false);
      } else {
        pullFromCloud(false, false);
      }
      connectFirebaseStream();
    });
  }

  global.AsikeCloud = {
    DEVICE_ID,
    init,
    saveIDB,
    loadIDB,
    loadSecrets,
    saveSecrets,
    schedulePush,
    pushNow,
    pullFromCloud,
    manualSync,
    saveCloudConfigFromUI,
    forcePushLocalToCloud,
    updateCloudPanelUI,
    broadcastLocalUpdate,
    isRemoteEmpty
  };
})(window);
