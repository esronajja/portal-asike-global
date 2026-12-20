/* =========================================================================
 * ASIKE-OS v5.4 — Core Maritime Portal Engine
 * Autentikasi Edit   : Salted SHA-256 (1.000 putaran) + Brute-Force Lockout
 * Auto-Save Storage  : localStorage ('asike_global_portal_v42')
 * Developer          : ESRON STEPANUS (Second Officer — MV. ASIKE GLOBAL)
 * ========================================================================= */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'asike_global_portal_v42';
  const IDLE_LOCK_MS = 15 * 60 * 1000; // Auto-lock Edit Mode after 15 min idle
  let idleTimer = null;
  let lockoutInterval = null;

  // Official Embedded Maritime Assets (Uploaded by Esron Stepanus)
  const DEFAULT_ASSETS = {
    logo: 'assets/img/logo-msal.png',
    master: 'assets/img/ttd-master.png',
    secondOfficer: 'assets/img/ttd-second-officer.png',
    paraf: 'assets/img/paraf-esron.png'
  };

  let state = null;
  let isUnlocked = false;
  let currentModule = 'dashboard';
  let currentClearanceTab = 'checklist';
  let currentMedicineTab = 'inventory';

  // ---------- UTILITY HELPERS ----------
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatIndoDate(dateObj) {
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const d = dateObj || new Date();
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatTimestamp(dateObj) {
    const d = dateObj || new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function getActiveDocDate() {
    const custom = (state.meta.customDateOverride || '').trim();
    return custom || formatIndoDate(new Date());
  }

  function daysUntil(dateStr) {
    if (!dateStr || String(dateStr).trim().toUpperCase() === 'N/A' || String(dateStr).trim() === '-') {
      return 9999;
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 9999;
    return Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  }

  function showToast(msg, isError) {
    const box = document.getElementById('toastContainer');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast' + (isError ? ' err' : '');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  function addSecurityLog(event, status, detail) {
    state.securityLogs.unshift({
      time: formatTimestamp(new Date()),
      event,
      status,
      detail
    });
    if (state.securityLogs.length > 40) state.securityLogs.length = 40;
  }

  // ---------- STORAGE, INDEXEDDB MIRROR & REAL-TIME CLOUD SYNC ----------
  function toSafeArray(val) {
    if (Array.isArray(val)) return val.filter((x) => x != null);
    if (val && typeof val === 'object') {
      return Object.keys(val)
        .sort((a, b) => Number(a) - Number(b))
        .map((k) => val[k])
        .filter((x) => x != null);
    }
    return null;
  }

  function normalizeState(parsed, existingSecurityLogs) {
    const def = deepClone(global.ASIKE_DEFAULT_DATA);
    if (!parsed || typeof parsed !== 'object') return def;

    const flags = parsed._emptyFlags || {};
    const clArr = toSafeArray(parsed.clearanceChecklist);
    const vmArr = toSafeArray(parsed.voyageMemo);
    const nlArr = toSafeArray(parsed.nilList);
    const crArr = toSafeArray(parsed.crew);
    const medArr = toSafeArray(parsed.medicines);
    const mlArr = toSafeArray(parsed.medicineLogs);
    const waArr = toSafeArray(parsed.waContacts);
    const vhArr = toSafeArray(parsed.verifyHistory);
    const slArr = toSafeArray(parsed.securityLogs);

    // Ensure every medicine stock & minStock is a valid non-negative number
    const cleanMeds = (medArr && medArr.length ? medArr : def.medicines).map((m, idx) => Object.assign({
      id: idx + 1,
      name: 'OBAT',
      category: 'Umum',
      form: 'Tablet / Strip',
      stock: 0,
      minStock: 2,
      unit: 'Strip',
      exp: '2028-12-31',
      notes: ''
    }, m, {
      stock: Math.max(0, Number(m && m.stock) || 0),
      minStock: Math.max(0, Number(m && m.minStock) || 0)
    }));

    return {
      _syncMeta: Object.assign(
        { rev: 1, updatedAt: 0, deviceId: 'local', version: '5.4.0' },
        parsed._syncMeta || {}
      ),
      meta: Object.assign({}, def.meta, parsed.meta || {}),
      signatures: Object.assign({}, def.signatures, parsed.signatures || {}),
      location: Object.assign({}, def.location, parsed.location || {}),
      clearanceChecklist: clArr && clArr.length ? clArr : def.clearanceChecklist,
      shipParticulars: Object.assign({}, def.shipParticulars, parsed.shipParticulars || {}),
      masterSailingDeclaration: (function () {
        if (parsed.masterSailingDeclaration && parsed.masterSailingDeclaration.v51) {
          const base = Object.assign({}, def.masterSailingDeclaration, parsed.masterSailingDeclaration);
          const eqArr = toSafeArray(base.equipment);
          base.equipment = (eqArr && eqArr.length) ? eqArr : def.masterSailingDeclaration.equipment;
          return base;
        }
        return def.masterSailingDeclaration;
      })(),
      voyageMemo: vmArr && vmArr.length ? vmArr : def.voyageMemo,
      nilList: nlArr && nlArr.length ? nlArr : def.nilList,
      mdh: (parsed.mdh && parsed.mdh.v51) ? Object.assign({}, def.mdh, parsed.mdh) : def.mdh,
      crew: crArr && crArr.length ? crArr : def.crew,
      medicines: cleanMeds,
      medicineLogs: flags.medicineLogs ? [] : (mlArr !== null ? mlArr : def.medicineLogs),
      waContacts: flags.waContacts ? [] : (waArr !== null ? waArr : def.waContacts),
      verifyHistory: flags.verifyHistory ? [] : (vhArr !== null ? vhArr : def.verifyHistory),
      securityLogs: slArr !== null ? slArr : (Array.isArray(existingSecurityLogs) ? existingSecurityLogs : def.securityLogs)
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return normalizeState(null);
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      return normalizeState(null);
    }
  }

  function persistLocalOnly(stateObj) {
    let savedLs = false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateObj));
      savedLs = true;
    } catch (e) {
      // Fallback: if localStorage quota exceeded, save lean copy without huge uploaded base64 strings
      try {
        const lean = deepClone(stateObj);
        if (lean.verifyHistory && lean.verifyHistory.length > 25) lean.verifyHistory.length = 25;
        if (lean.securityLogs && lean.securityLogs.length > 20) lean.securityLogs.length = 20;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(lean));
        savedLs = true;
      } catch (e2) {}
    }
    if (global.AsikeCloud && global.AsikeCloud.saveIDB) {
      global.AsikeCloud.saveIDB(STORAGE_KEY, stateObj);
    }
    return savedLs;
  }

  function saveState(silent, immediateCloudPush) {
    if (!state) return;
    if (!state._syncMeta) {
      state._syncMeta = { rev: 1, updatedAt: Date.now(), deviceId: 'local', version: '5.4.0' };
    }
    const devId = (global.AsikeCloud && global.AsikeCloud.DEVICE_ID) || 'local';

    // Only bump authoritative revision & push to Firebase when Developer is authenticated
    if (isUnlocked) {
      state._syncMeta.rev = (Number(state._syncMeta.rev) || 1) + 1;
      state._syncMeta.updatedAt = Date.now();
      state._syncMeta.deviceId = devId;
      state._syncMeta.version = '5.4.0';
    }

    const ok = persistLocalOnly(state);
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const pill = document.getElementById('autosaveStatus');
    if (pill) {
      pill.textContent = ok
        ? `● SAVED ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
        : `● IDB SAVED ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    }

    if (!silent) {
      updateBadgesAndDashboard();
    }

    if (isUnlocked && global.AsikeCloud) {
      if (global.AsikeCloud.broadcastLocalUpdate) {
        global.AsikeCloud.broadcastLocalUpdate(state);
      }
      if (immediateCloudPush) {
        global.AsikeCloud.pushNow(state, false);
      } else {
        global.AsikeCloud.schedulePush(state, 500);
      }
    }
  }

  function applyRemoteState(remoteRaw, forceApply) {
    if (!remoteRaw || typeof remoteRaw !== 'object' || !remoteRaw.meta) return false;
    const localRev = (state && state._syncMeta && Number(state._syncMeta.rev)) || 0;
    const localTs = (state && state._syncMeta && Number(state._syncMeta.updatedAt)) || 0;
    const remoteMeta = remoteRaw._syncMeta || {};
    const remoteRev = Number(remoteMeta.rev) || 0;
    const remoteTs = Number(remoteMeta.updatedAt) || 0;
    const devId = (global.AsikeCloud && global.AsikeCloud.DEVICE_ID) || '';

    // Ignore our own echo unless forced
    if (!forceApply && remoteMeta.deviceId && remoteMeta.deviceId === devId && remoteRev <= localRev) {
      return false;
    }

    // Do not overwrite newer local data unless forced
    if (!forceApply) {
      const isNewer = (remoteRev > localRev) || (remoteRev === localRev && remoteTs > localTs);
      if (!isNewer) return false;
    }

    // Do not interrupt Developer if actively typing inside an input/textarea
    const activeEl = document.activeElement;
    const isTyping = isUnlocked && activeEl && ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName);
    if (!forceApply && isTyping) {
      return false;
    }

    const prevSecLogs = (state && Array.isArray(state.securityLogs)) ? state.securityLogs : [];
    state = normalizeState(remoteRaw, prevSecLogs);
    persistLocalOnly(state);
    renderAll();
    const pill = document.getElementById('autosaveStatus');
    if (pill) {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      pill.textContent = `● LIVE ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    }
    return true;
  }

  // ---------- HARDENED CRYPTOGRAPHIC AUTHENTICATION (SHA-256 + BRUTE-FORCE LOCKOUT) ----------
  function resetIdleAutoLock() {
    if (idleTimer) clearTimeout(idleTimer);
    if (!isUnlocked) return;
    idleTimer = setTimeout(() => {
      if (isUnlocked) {
        isUnlocked = false;
        applyEditLockUI();
        addSecurityLog('AUTO_IDLE_LOCK', 'OK', 'Sesi edit otomatis dikunci setelah 15 menit tidak aktif');
        saveState(true);
        renderAll();
        showToast('🔒 Sesi edit dikunci otomatis (tidak aktif 15 menit).');
      }
    }, IDLE_LOCK_MS);
  }

  function updateLockoutCountdownUI() {
    if (lockoutInterval) {
      clearInterval(lockoutInterval);
      lockoutInterval = null;
    }
    const err = document.getElementById('pinErrorMsg');
    const btn = document.getElementById('pinSubmitBtn');
    const input = document.getElementById('pinInput');
    const check = () => {
      const rem = global.AsikeSecurity ? global.AsikeSecurity.getLockoutRemainingSec() : 0;
      if (rem > 0) {
        if (err) err.textContent = `[TERKUNCI] Terlalu banyak percobaan salah. Coba lagi dalam ${rem} detik.`;
        if (btn) btn.disabled = true;
        if (input) input.disabled = true;
      } else {
        if (btn) btn.disabled = false;
        if (input) input.disabled = false;
        if (lockoutInterval) {
          clearInterval(lockoutInterval);
          lockoutInterval = null;
          if (err) err.textContent = '';
        }
      }
    };
    check();
    if (global.AsikeSecurity && global.AsikeSecurity.getLockoutRemainingSec() > 0) {
      lockoutInterval = setInterval(check, 1000);
    }
  }

  function handleAuthClick() {
    if (isUnlocked) {
      isUnlocked = false;
      if (idleTimer) clearTimeout(idleTimer);
      applyEditLockUI();
      addSecurityLog('LOCK_SESSION', 'OK', 'Sesi edit dikunci kembali ke Read-Only Mode');
      saveState(true);
      renderAll();
      showToast('🔒 Mode Edit Dikunci (Read-Only Safe Mode)');
    } else {
      const modal = document.getElementById('authModal');
      const input = document.getElementById('pinInput');
      const err = document.getElementById('pinErrorMsg');
      if (err) err.textContent = '';
      if (input) input.value = '';
      if (modal) modal.classList.add('show');
      updateLockoutCountdownUI();
      setTimeout(() => { if (input && !input.disabled) input.focus(); }, 60);
    }
  }

  function closeAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.remove('show');
    if (lockoutInterval) {
      clearInterval(lockoutInterval);
      lockoutInterval = null;
    }
  }

  function verifyPin() {
    const input = document.getElementById('pinInput');
    const err = document.getElementById('pinErrorMsg');
    const sec = global.AsikeSecurity;
    if (!sec) return showToast('Modul keamanan belum termuat.', true);

    const remLock = sec.getLockoutRemainingSec();
    if (remLock > 0) {
      updateLockoutCountdownUI();
      return;
    }

    const val = (input ? input.value : '').trim();
    if (sec.verifyOfficerPin(val)) {
      sec.resetLockout();
      isUnlocked = true;
      closeAuthModal();
      applyEditLockUI();
      resetIdleAutoLock();
      addSecurityLog('SUDO_UNLOCK', 'SUCCESS', 'Autentikasi SHA-256 berhasil — Akses ROOT EDIT aktif (auto-lock 15 mnt)');
      saveState(true, false);
      renderAll();
      if (global.AsikeCloud) {
        global.AsikeCloud.updateCloudPanelUI();
        if (global.AsikeCloud.isRemoteEmpty && global.AsikeCloud.isRemoteEmpty()) {
          global.AsikeCloud.pushNow(state, false);
        }
      }
      showToast('🔓 ROOT EDIT MODE AKTIF — Setiap perubahan otomatis tersinkron ke Firebase Real-Time!');
    } else {
      const failInfo = sec.recordFailedAttempt();
      if (failInfo.locked) {
        addSecurityLog('BRUTE_FORCE_LOCKOUT', 'ALERT', `5x gagal login — akses terkunci ${failInfo.lockSeconds} detik`);
        updateLockoutCountdownUI();
      } else {
        if (err) err.textContent = `[ACCESS DENIED] Kode login salah! Sisa percobaan: ${failInfo.remainingAttempts}x.`;
        addSecurityLog('SUDO_FAILED', 'ALERT', `Percobaan kode login salah (${val.length} karakter)`);
      }
      saveState(true);
      renderSecurityLogs();
      if (input) { input.value = ''; if (!input.disabled) input.focus(); }
    }
  }

  function applyEditLockUI() {
    document.body.classList.toggle('is-unlocked', isUnlocked);
    const btn = document.getElementById('authToggleBtn');
    const prompt = document.getElementById('linuxPrompt');
    if (btn) {
      if (isUnlocked) {
        btn.className = 'btn btn-emerald';
        btn.innerHTML = '🔓 ROOT EDIT AKTIF (KUNCI)';
      } else {
        btn.className = 'btn btn-amber';
        btn.innerHTML = '🔒 MODE BACA (UNLOCK)';
      }
    }
    if (prompt) {
      prompt.classList.toggle('root-mode', isUnlocked);
      const userPrefix = isUnlocked ? 'root@mv-asike-global:~#' : 'guest@mv-asike-global:~$';
      prompt.innerHTML = `${userPrefix} <span id="promptPath">~/${currentModule}</span>`;
    }
  }

  // ---------- NAVIGATION ----------
  function toggleSidebar(open) {
    const sb = document.getElementById('sidebar');
    const ov = document.getElementById('sidebarOverlay');
    const isOpen = !!open;
    if (sb) sb.classList.toggle('open', isOpen);
    if (ov) ov.classList.toggle('open', isOpen);
    document.body.classList.toggle('sidebar-open', isOpen);
  }

  function switchModule(modId) {
    currentModule = modId;
    document.querySelectorAll('.module-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === 'mod-' + modId);
    });
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.module === modId);
    });
    const pathEl = document.getElementById('promptPath');
    if (pathEl) pathEl.textContent = '~/' + modId;
    toggleSidebar(false);
    if (modId === 'dashboard') updateBadgesAndDashboard();
    else if (modId === 'clearance') renderClearance();
    else if (modId === 'medicines') renderMedicines();
    else if (modId === 'crewlist') renderCrewList();
    else if (modId === 'crewdocs') renderCrewDocs();
    else if (modId === 'system') renderSystemSettings();
    else if (modId === 'wabot' && global.AsikeWABot) global.AsikeWABot.refresh();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function switchClearanceTab(tabId) {
    currentClearanceTab = tabId;
    renderClearance();
    document.querySelectorAll('.clearance-subpanel').forEach((p) => {
      p.classList.toggle('active', p.id === 'cl-' + tabId);
    });
    document.querySelectorAll('[data-cltab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.cltab === tabId);
    });
  }

  function switchMedicineTab(tabId) {
    currentMedicineTab = tabId;
    renderMedicines();
    document.querySelectorAll('.med-subpanel').forEach((p) => {
      p.classList.toggle('active', p.id === 'med-' + tabId);
    });
    document.querySelectorAll('[data-medtab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.medtab === tabId);
    });
  }

  // ---------- REALTIME CLOCK (WIB & UTC) ----------
  function startRealtimeClock() {
    function tick() {
      const now = new Date();
      const dateStr = formatIndoDate(now);
      const wib = now.toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }).replace(/\./g, ':');
      const utc = now.toLocaleTimeString('en-GB', {
        timeZone: 'UTC',
        hour12: false,
        hour: '2-digit',
        minute: '2-digit'
      });
      const elDate = document.getElementById('liveDate');
      const elWib = document.getElementById('liveClockWib');
      const elUtc = document.getElementById('liveClockUtc');
      if (elDate) elDate.textContent = dateStr;
      if (elWib) elWib.textContent = wib;
      if (elUtc) elUtc.textContent = utc + ' UTC';
    }
    tick();
    setInterval(tick, 1000);
  }

  // ---------- ALERT SCANNER ----------
  function computeAlerts() {
    const docAlerts = [];
    state.crew.forEach((c) => {
      const fields = [
        ['Buku Pelaut', c.sbExp],
        ['CoC', c.cocExp],
        ['Endorse (CoE)', c.coeExp],
        ['BST', c.bstExp],
        ['MCU', c.mcuExp]
      ];
      fields.forEach(([label, dt]) => {
        const d = daysUntil(dt);
        if (d <= 90) {
          docAlerts.push({ crew: c.name, rank: c.rank, doc: label, date: dt, days: d });
        }
      });
    });

    const medAlerts = [];
    state.medicines.forEach((m) => {
      if (Number(m.stock) <= Number(m.minStock)) {
        medAlerts.push({ name: m.name, type: 'STOK MENIPIS', detail: `Sisa ${m.stock} ${m.unit}` });
      }
      const d = daysUntil(m.exp);
      if (d <= 90) {
        medAlerts.push({ name: m.name, type: d <= 0 ? 'OBAT EXPIRED' : 'OBAT EXP < 90 HARI', detail: m.exp });
      }
    });

    return { docAlerts, medAlerts };
  }

  // ---------- ASSET RESOLVER (CUSTOM UPLOAD OR EMBEDDED OFFICIAL PNG) ----------
  function getAssetSrc(slot) {
    const s = state.signatures || {};
    return s[slot] ? s[slot] : (DEFAULT_ASSETS[slot] || '');
  }

  // ---------- RENDER OFFICIAL KOP SURAT (NO QR) & TARGETED SIGNATURES ----------
  function renderLetterheadsAndSignatures() {
    const m = state.meta;
    const s = state.signatures;
    const docDate = getActiveDocDate();
    const printedAt = formatTimestamp(new Date());

    // Bind dynamic meta spans
    document.querySelectorAll('[data-bind="vesselName"]').forEach((el) => el.textContent = m.vesselName);
    document.querySelectorAll('[data-bind="flag"]').forEach((el) => el.textContent = m.flag);
    document.querySelectorAll('[data-bind="imo"]').forEach((el) => el.textContent = m.imo);
    document.querySelectorAll('[data-bind="docNumber"]').forEach((el) => el.textContent = m.docNumber);
    document.querySelectorAll('[data-bind="routeFull"]').forEach((el) => el.textContent = `${m.routeFrom} → ${m.routeTo}`);
    document.querySelectorAll('[data-bind="routeTo"]').forEach((el) => el.textContent = m.routeTo);
    document.querySelectorAll('[data-bind="gt"]').forEach((el) => el.textContent = m.gt);
    document.querySelectorAll('[data-bind="callSign"]').forEach((el) => el.textContent = m.callSign);
    document.querySelectorAll('[data-bind="crewCount"]').forEach((el) => el.textContent = state.crew.length);
    document.querySelectorAll('[data-bind="medicineLocation"]').forEach((el) => el.textContent = m.medicineLocation);
    document.querySelectorAll('[data-bind="secondOfficerName"]').forEach((el) => el.textContent = m.secondOfficerName);

    const loc = state.location || {};
    const hasGps = loc.lat != null && loc.lon != null && loc.includeOnPrint !== false;
    const gpsLineHtml = hasGps
      ? `<div class="lh-gps">Posisi Kapal: ${escHtml(loc.dmsLat)} / ${escHtml(loc.dmsLon)} — Dekat ${escHtml(loc.nearestPort)} (${escHtml(loc.nearestDistNm)} NM)</div>`
      : '';

    const logoSrc = getAssetSrc('logo');

    // Kop Surat Resmi (Tanpa QR Code)
    document.querySelectorAll('.doc-letterhead').forEach((lh) => {
      lh.innerHTML = `
        <div class="lh-logo-cell"><img src="${logoSrc}" alt="Logo PT. Mandiri Sejahtera Abadi Line" /></div>
        <div class="lh-center-cell">
          <div class="lh-company">${escHtml(m.company)}</div>
          <div class="lh-vessel">${escHtml(m.vesselName)} — ${escHtml(m.companyAddress)}</div>
          <div class="lh-meta">IMO: ${escHtml(m.imo)} | Call Sign: ${escHtml(m.callSign)} | Bendera: ${escHtml(m.flag)} | GT: ${escHtml(m.gt)} | No. Dok: ${escHtml(m.docNumber)}</div>
          ${gpsLineHtml}
        </div>
      `;
    });

    // Tanda Tangan Resmi Spesifik Per Dokumen:
    // - master_only (Berkas ke Padang) -> TTD & Stempel Kapten (Master) SAJA
    // - second_only (Obat, Pemakaian Obat, Crew List, Dokumen Crew) -> TTD & Stempel Mualim II (Esron Stepanus) SAJA
    const masterSrc = getAssetSrc('master');
    const secondSrc = getAssetSrc('secondOfficer');
    const docPlace = (global.AsikeGeo && global.AsikeGeo.getActiveDocPlace) ? global.AsikeGeo.getActiveDocPlace() : 'Di Kapal';
    const posFooterText = hasGps ? `GPS: ${loc.dmsLat} / ${loc.dmsLon} | ` : '';

    document.querySelectorAll('.doc-sig-footer').forEach((sf) => {
      const type = sf.dataset.sigType || 'second_only';
      const docKey = sf.dataset.docKey || 'CREW_LIST';
      const verifyBoxHtml = global.AsikeVerify ? global.AsikeVerify.buildVerifyBoxHTML(docKey) : '';
      let sigBoxHtml = '';
      let previewLabel = '';

      if (type === 'msd_authentic') {
        const msd = state.masterSailingDeclaration || {};
        const dis = isUnlocked ? '' : 'disabled';
        const signLine = (msd.signPlaceDate || '').trim() || `${docPlace}, ${docDate}`;
        sf.innerHTML = `
          <div class="msd-bottom-grid">
            <div class="msd-bottom-left">
              <div class="msd-notes-box">
                <div class="msd-notes-title">Catatan / Notes:</div>
                <input class="cell-input msd-note-inp" ${dis} value="${escHtml(msd.noteLine1 || '')}" oninput="AsikeApp.updateMsdField('noteLine1', this.value)" />
                <input class="cell-input msd-note-inp" ${dis} value="${escHtml(msd.noteLine2 || '')}" oninput="AsikeApp.updateMsdField('noteLine2', this.value)" />
              </div>
              <div class="msd-qr-wrap">${verifyBoxHtml}</div>
            </div>
            <div class="msd-bottom-right">
              <div class="msd-sign-place">
                <input class="cell-input msd-sign-place-inp" ${dis} value="${escHtml(signLine)}" oninput="AsikeApp.updateMsdField('signPlaceDate', this.value)" />
              </div>
              <div class="msd-sign-label">Nakhoda Kapal / Master's Signature,</div>
              <div class="msd-sign-img-wrap">
                <img class="sig-graphic" src="${masterSrc}" style="transform:scale(${(s.masterScale || 100) / 100});" alt="Tanda Tangan Nakhoda" />
              </div>
              <div class="msd-sign-name">${escHtml(msd.masterName || m.masterName)}</div>
              <div class="msd-sign-sub">NAKHODA — ${escHtml(msd.shipName || m.vesselName)}</div>
            </div>
          </div>
        `;
        return;
      }

      if (type === 'mdh_authentic') {
        const md = state.mdh || {};
        sf.innerHTML = `
          <div class="mdh-bottom-grid">
            <div class="mdh-bottom-left">${verifyBoxHtml}</div>
            <div class="mdh-bottom-right">
              <div class="mdh-sign-label">Tanda Tangan Nakhoda,</div>
              <div class="mdh-sign-img-wrap">
                <img class="sig-graphic" src="${masterSrc}" style="transform:scale(${(s.masterScale || 100) / 100});" alt="Tanda Tangan Nakhoda" />
              </div>
              <div class="mdh-sign-name">( ${escHtml(md.masterName || m.masterName)} )</div>
            </div>
          </div>
        `;
        return;
      }

      if (type === 'master_only') {
        previewLabel = '🖋️ PENGESAHAN & VERIFIKASI QR — TTD KAPTEN (MASTER)';
        sigBoxHtml = `
          <div class="sig-box-official">
            <div class="sig-role">${escHtml(docPlace)}, ${escHtml(docDate)}<br/>Mengetahui / Disahkan Oleh,<br/><strong>NAKHODA (MASTER)</strong></div>
            <div class="sig-img-wrap">
              <img class="sig-graphic" src="${masterSrc}" style="transform:scale(${(s.masterScale || 100) / 100});" alt="Tanda Tangan Nakhoda" />
            </div>
            <div class="sig-line">${escHtml(m.masterName)}</div>
            <div class="sig-sub-rank">Master — ${escHtml(m.vesselName)}</div>
          </div>
        `;
      } else {
        previewLabel = '🖋️ PENGESAHAN & VERIFIKASI QR — TTD MUALIM II (SECOND OFFICER)';
        sigBoxHtml = `
          <div class="sig-box-official">
            <div class="sig-role">${escHtml(docPlace)}, ${escHtml(docDate)}<br/>Dibuat / Mengetahui Oleh,<br/><strong>MUALIM II (SECOND OFFICER)</strong></div>
            <div class="sig-img-wrap">
              <img class="sig-graphic" src="${secondSrc}" style="transform:scale(${(s.secondScale || 100) / 100});" alt="Tanda Tangan Mualim II" />
            </div>
            <div class="sig-line">${escHtml(m.secondOfficerName)}</div>
            <div class="sig-sub-rank">Second Officer — ${escHtml(m.vesselName)}</div>
          </div>
        `;
      }

      sf.innerHTML = `
        <div class="sig-screen-bar">
          <span>${previewLabel}</span>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            <button type="button" class="btn btn-sm btn-emerald" onclick="AsikeVerify.previewCurrentVerify('${escHtml(docKey)}')">🔍 Lihat Halaman Scan QR</button>
            <button type="button" class="btn btn-sm btn-violet" onclick="AsikeVerify.regenerateSinglePreview('${escHtml(docKey)}')">🔄 Acak Kode</button>
            <button type="button" class="btn btn-sm btn-cyan" onclick="AsikeApp.switchModule('system')">Atur Logo &amp; TTD →</button>
          </div>
        </div>
        <div class="sig-footer-row">
          <div class="sig-footer-left">${verifyBoxHtml}</div>
          <div class="sig-footer-right">${sigBoxHtml}</div>
        </div>
        <div class="print-dev-credit">
          <span>${escHtml(posFooterText)}Cetak: ${escHtml(printedAt)} WIB</span>
          <span>${escHtml(m.vesselName)} // Developer: ESRON STEPANUS (Second Officer)</span>
        </div>
      `;
    });
  }

  // ---------- DASHBOARD & BADGES ----------
  function updateBadgesAndDashboard() {
    const { docAlerts, medAlerts } = computeAlerts();
    const readyCl = state.clearanceChecklist.filter((x) => x.status === 'READY').length;

    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('navBadgeClearance', `${readyCl}/${state.clearanceChecklist.length}`);
    setTxt('navBadgeMeds', state.medicines.length);
    setTxt('navBadgeCrew', state.crew.length);
    setTxt('navBadgeExpired', docAlerts.length);

    setTxt('statCrewCount', state.crew.length);
    setTxt('statClearanceReady', `${readyCl} / ${state.clearanceChecklist.length}`);
    setTxt('statRouteSub', `${state.meta.routeFrom} → ${state.meta.routeTo}`);
    setTxt('statMedCount', state.medicines.length);
    setTxt('statMedSub', medAlerts.length ? `⚠️ ${medAlerts.length} item perlu perhatian` : 'Kamar Mualim 2 — Semua Aman');
    setTxt('statDocAlerts', docAlerts.length);
    setTxt('statDocSub', docAlerts.length ? `⚠️ ${docAlerts.length} sertifikat < 90 hari` : '✅ Seluruh dokumen valid');

    const m = state.meta;
    const sumEl = document.getElementById('dashShipSummary');
    if (sumEl) {
      sumEl.innerHTML = `
        <tr><td style="width:36%; color:var(--text-muted);">Nama Kapal / Perusahaan</td><td><strong>${escHtml(m.vesselName)}</strong> — ${escHtml(m.company)}</td></tr>
        <tr><td style="color:var(--text-muted);">IMO / MMSI / Call Sign</td><td>${escHtml(m.imo)} / ${escHtml(m.mmsi)} / <strong>${escHtml(m.callSign)}</strong></td></tr>
        <tr><td style="color:var(--text-muted);">GT / NT / DWT</td><td>${escHtml(m.gt)} / ${escHtml(m.nt)} / ${escHtml(m.dwt)}</td></tr>
        <tr><td style="color:var(--text-muted);">Dimensi (LOA × B × D)</td><td>${escHtml(m.loa)} × ${escHtml(m.breadth)} × ${escHtml(m.depth)}</td></tr>
        <tr><td style="color:var(--text-muted);">Rute &amp; Jarak</td><td><strong style="color:var(--cyan)">${escHtml(m.routeFrom)} → ${escHtml(m.routeTo)}</strong> (${escHtml(m.distanceNm)} NM)</td></tr>
        <tr><td style="color:var(--text-muted);">Muatan / ETD – ETA</td><td>${escHtml(m.cargo)} (${escHtml(m.cargoQty)}) | ${escHtml(m.departureDate)} → ${escHtml(m.etaDate)}</td></tr>
        <tr><td style="color:var(--text-muted);">Nakhoda / Mualim II</td><td>Capt. ${escHtml(m.masterName)} / ${escHtml(m.secondOfficerName)}</td></tr>
      `;
    }

    const alertEl = document.getElementById('dashAlertsList');
    if (alertEl) {
      let html = '';
      if (!docAlerts.length && !medAlerts.length) {
        html = `<div class="pill pill-ok" style="padding:8px 12px; display:block;">✅ ALL SYSTEMS GREEN — Tidak ada dokumen kadaluarsa atau obat kritis.</div>`;
      } else {
        docAlerts.forEach((a) => {
          const cls = a.days <= 0 ? 'pill-danger' : 'pill-warn';
          html += `<div style="padding:7px 10px; border-bottom:1px solid rgba(255,255,255,0.06); display:flex; justify-content:space-between; gap:8px;">
            <span>🛂 <strong>${escHtml(a.crew)}</strong> — ${escHtml(a.doc)} (${escHtml(a.date)})</span>
            <span class="pill ${cls}">${a.days <= 0 ? 'EXPIRED' : a.days + ' HARI'}</span>
          </div>`;
        });
        medAlerts.forEach((a) => {
          html += `<div style="padding:7px 10px; border-bottom:1px solid rgba(255,255,255,0.06); display:flex; justify-content:space-between; gap:8px;">
            <span>💊 <strong>${escHtml(a.name)}</strong> — ${escHtml(a.detail)}</span>
            <span class="pill pill-danger">${escHtml(a.type)}</span>
          </div>`;
        });
      }
      alertEl.innerHTML = html;
    }
  }

  // ---------- RENDER CLEARANCE MODULE ----------
  function renderClearance() {
    const dis = isUnlocked ? '' : 'disabled';
    const m = state.meta;

    const metaBody = document.getElementById('clearanceVesselMetaBody');
    if (metaBody) {
      metaBody.innerHTML = `
        <tr>
          <td style="width:18%;"><strong>NAMA KAPAL</strong></td>
          <td style="width:32%;"><input class="cell-input" ${dis} value="${escHtml(m.vesselName)}" oninput="AsikeApp.updateMetaField('vesselName', this.value)" /></td>
          <td style="width:18%;"><strong>IMO / CALL SIGN</strong></td>
          <td style="width:32%;"><input class="cell-input" ${dis} value="${escHtml(m.imo)}" style="width:48%; display:inline-block;" oninput="AsikeApp.updateMetaField('imo', this.value)" /> / <input class="cell-input" ${dis} value="${escHtml(m.callSign)}" style="width:42%; display:inline-block;" oninput="AsikeApp.updateMetaField('callSign', this.value)" /></td>
        </tr>
        <tr>
          <td><strong>PELABUHAN ASAL</strong></td>
          <td><input class="cell-input" ${dis} value="${escHtml(m.routeFrom)}" oninput="AsikeApp.updateMetaField('routeFrom', this.value)" /></td>
          <td><strong>PELABUHAN TUJUAN</strong></td>
          <td><input class="cell-input" ${dis} value="${escHtml(m.routeTo)}" oninput="AsikeApp.updateMetaField('routeTo', this.value)" /></td>
        </tr>
        <tr>
          <td><strong>GT / NT / DWT</strong></td>
          <td><input class="cell-input" ${dis} value="${escHtml(m.gt)}" style="width:30%; display:inline-block;" oninput="AsikeApp.updateMetaField('gt', this.value)" /> / <input class="cell-input" ${dis} value="${escHtml(m.nt)}" style="width:30%; display:inline-block;" oninput="AsikeApp.updateMetaField('nt', this.value)" /> / <input class="cell-input" ${dis} value="${escHtml(m.dwt)}" style="width:32%; display:inline-block;" oninput="AsikeApp.updateMetaField('dwt', this.value)" /></td>
          <td><strong>MUATAN / TONASE</strong></td>
          <td><input class="cell-input" ${dis} value="${escHtml(m.cargo)}" style="width:62%; display:inline-block;" oninput="AsikeApp.updateMetaField('cargo', this.value)" /> (<input class="cell-input" ${dis} value="${escHtml(m.cargoQty)}" style="width:30%; display:inline-block;" oninput="AsikeApp.updateMetaField('cargoQty', this.value)" />)</td>
        </tr>
        <tr>
          <td><strong>ETD / ETA</strong></td>
          <td><input class="cell-input" ${dis} value="${escHtml(m.departureDate)}" style="width:45%; display:inline-block;" oninput="AsikeApp.updateMetaField('departureDate', this.value)" /> → <input class="cell-input" ${dis} value="${escHtml(m.etaDate)}" style="width:45%; display:inline-block;" oninput="AsikeApp.updateMetaField('etaDate', this.value)" /></td>
          <td><strong>NO. DOKUMEN</strong></td>
          <td><input class="cell-input" ${dis} value="${escHtml(m.docNumber)}" oninput="AsikeApp.updateMetaField('docNumber', this.value)" /></td>
        </tr>
      `;
    }

    const clBody = document.getElementById('clearanceChecklistBody');
    if (clBody) {
      clBody.innerHTML = state.clearanceChecklist.map((row, idx) => `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(row.code)}" oninput="AsikeApp.updateArr('clearanceChecklist', ${idx}, 'code', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.name)}" oninput="AsikeApp.updateArr('clearanceChecklist', ${idx}, 'name', this.value)" /></td>
          <td style="text-align:center;">
            ${isUnlocked
              ? `<select class="cell-input" onchange="AsikeApp.updateArr('clearanceChecklist', ${idx}, 'status', this.value)">
                  <option value="READY" ${row.status === 'READY' ? 'selected' : ''}>READY</option>
                  <option value="VERIFIKASI" ${row.status === 'VERIFIKASI' ? 'selected' : ''}>VERIFIKASI</option>
                  <option value="PENDING" ${row.status === 'PENDING' ? 'selected' : ''}>PENDING</option>
                </select>`
              : `<span class="pill ${row.status === 'READY' ? 'pill-ok' : (row.status === 'VERIFIKASI' ? 'pill-warn' : 'pill-danger')}">${escHtml(row.status)}</span>`
            }
          </td>
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(row.pic)}" oninput="AsikeApp.updateArr('clearanceChecklist', ${idx}, 'pic', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.notes)}" oninput="AsikeApp.updateArr('clearanceChecklist', ${idx}, 'notes', this.value)" /></td>
          <td class="edit-only-cell" style="text-align:center;">
            <button type="button" class="btn btn-sm btn-danger" onclick="AsikeApp.deleteArr('clearanceChecklist', ${idx})">✕</button>
          </td>
        </tr>
      `).join('');
    }


    // Ship Particulars (Lengkap 1 Lembar HVS)
    const spBody = document.getElementById('shipPartBody');
    if (spBody) {
      const sp = state.shipParticulars || {};
      const pairs = [
        ['NAMA KAPAL', 'vesselName', 'IMO NUMBER', 'imo'],
        ['NAMA SEBELUMNYA', 'exName', 'MMSI NUMBER', 'mmsi'],
        ['PEMILIK / OPERATOR', 'ownerOperator', 'CALL SIGN', 'callSign'],
        ['ALAMAT PERUSAHAAN', 'ownerAddress', 'KLASIFIKASI', 'classification'],
        ['BENDERA (FLAG)', 'flag', 'GALANGAN (BUILDER)', 'builder'],
        ['PELABUHAN DAFTAR', 'portOfRegistry', 'TAHUN PEMBUATAN', 'yearBuilt'],
        ['JENIS KAPAL', 'vesselType', 'GROSS TONNAGE (GT)', 'gt'],
        ['PANJANG (LOA)', 'loa', 'NET TONNAGE (NT)', 'nt'],
        ['PANJANG (LBP)', 'lbp', 'DEADWEIGHT (DWT)', 'dwt'],
        ['LEBAR (BREADTH)', 'breadth', 'MESIN UTAMA (M/E)', 'mainEngine'],
        ['DALAM (DEPTH)', 'depth', 'KECEPATAN DINAS', 'serviceSpeed'],
        ['SARAT MUSIM PANAS', 'summerDraft', 'PALKA / HATCHES', 'holdsHatches'],
        ['ALAT BONGKAR MUAT', 'cargoGear', 'JUMLAH AWAK KAPAL', 'crewComplement']
      ];
      spBody.innerHTML = pairs.map(([l1, k1, l2, k2]) => `
        <tr>
          <td><strong>${l1}</strong></td>
          <td><input class="cell-input" ${dis} value="${escHtml(sp[k1] || '')}" oninput="AsikeApp.updateShipPart('${k1}', this.value)" /></td>
          <td><strong>${l2}</strong></td>
          <td><input class="cell-input" ${dis} value="${escHtml(sp[k2] || '')}" oninput="AsikeApp.updateShipPart('${k2}', this.value)" /></td>
        </tr>
      `).join('');
    }

    // Master Sailing Declaration (Tampilan Asli 1000209626.jpg + Editable + QR)
    const msdHost = document.getElementById('msdAuthenticBody');
    if (msdHost) {
      const msd = state.masterSailingDeclaration || { equipment: [] };
      const rows12 = [
        ['Nama Nakhoda', 'Name of Master', 'masterName', 'Jumlah Muatan Diangkut', 'Total Cargo on Board', 'cargoOnBoard'],
        ['Nama Kapal', "Ship's Name", 'shipName', 'Muatan di Atas Deck', 'Cargo on Deck', 'cargoOnDeck'],
        ['Tanda Panggilan', 'Call Sign', 'callSign', 'Barang Berbahaya', 'Dangerous Goods', 'dangerousGoods'],
        ['Nomor IMO', 'IMO Number', 'imoNumber', 'Draft Kapal Tolak', 'Departure Draft', 'departureDraft'],
        ['Kebangsaan', 'Nationality / Flag', 'nationality', 'Tinggi Metasentris (GM)', 'Metacentric Height', 'gmHeight'],
        ['Ukuran Kapal (L × B × D)', "Ship's Dimensions", 'dimensions', 'Lashing Muatan', 'Cargo Securing', 'cargoSecuring'],
        ['GT / NT', 'Gross / Net Tonnage', 'gtNt', 'Jumlah Awak Kapal', "Total Ship's Crew", 'totalCrew'],
        ['Pelabuhan Asal', 'Port of Departure', 'portDeparture', 'Jumlah Perwira', 'Number of Officers', 'numOfficers'],
        ['Pelabuhan Tujuan', 'Next Port of Call', 'nextPort', 'Bawahan & Cadet Bersertifikat', 'Certified Ratings & Cadets', 'ratingsCadets']
      ];
      const eqRows = (msd.equipment || []).map((eq, idx) => `
        <tr>
          <td>
            <input class="cell-input msd-eq-id" ${dis} value="${escHtml(eq.nameId)}" oninput="AsikeApp.updateMsdItem(${idx}, 'nameId', this.value)" />
            <input class="cell-input msd-eq-en" ${dis} value="${escHtml(eq.nameEn)}" oninput="AsikeApp.updateMsdItem(${idx}, 'nameEn', this.value)" />
          </td>
          <td style="text-align:center;">
            <input class="cell-input msd-eq-time" ${dis} value="${escHtml(eq.testTime)}" oninput="AsikeApp.updateMsdItem(${idx}, 'testTime', this.value)" />
          </td>
          <td style="text-align:center;">
            <input class="cell-input msd-eq-rem" ${dis} value="${escHtml(eq.remarks)}" oninput="AsikeApp.updateMsdItem(${idx}, 'remarks', this.value)" />
          </td>
          <td class="edit-only-cell" style="text-align:center;">
            <button type="button" class="btn btn-sm btn-danger" onclick="AsikeApp.deleteMsdItem(${idx})">✕</button>
          </td>
        </tr>
      `).join('');

      msdHost.innerHTML = `
        <div class="msd-head">
          <div class="msd-head-co"><input class="cell-input msd-co-inp" ${dis} value="${escHtml(msd.companyTitle || m.company)}" oninput="AsikeApp.updateMsdField('companyTitle', this.value)" /></div>
          <div class="msd-head-title"><input class="cell-input msd-title-inp" ${dis} value="${escHtml(msd.docTitleId || '')}" oninput="AsikeApp.updateMsdField('docTitleId', this.value)" /></div>
          <div class="msd-head-sub"><input class="cell-input msd-sub-inp" ${dis} value="${escHtml(msd.docTitleEn || '')}" oninput="AsikeApp.updateMsdField('docTitleEn', this.value)" /></div>
          <div class="msd-head-rule"></div>
          <div class="msd-legal">
            <div><input class="cell-input msd-legal-inp" ${dis} value="${escHtml(msd.legalIntro1 || '')}" oninput="AsikeApp.updateMsdField('legalIntro1', this.value)" /></div>
            <div><input class="cell-input msd-legal-inp" ${dis} value="${escHtml(msd.legalIntro2 || '')}" oninput="AsikeApp.updateMsdField('legalIntro2', this.value)" /></div>
          </div>
        </div>

        <table class="msd-table msd-grid-12">
          <thead>
            <tr>
              <th colspan="2" style="width:50%;">I. DATA KAPAL &amp; NAKHODA / VESSEL &amp; MASTER PARTICULARS</th>
              <th colspan="2" style="width:50%;">II. PEMUATAN, STABILITAS &amp; PENGAWAKAN / STOWAGE &amp; MANNING</th>
            </tr>
          </thead>
          <tbody>
            ${rows12.map(([l1, e1, k1, l2, e2, k2]) => `
              <tr>
                <td class="msd-lbl-cell" style="width:22%;"><div class="msd-lbl-id">${l1}</div><div class="msd-lbl-en">${e1}</div></td>
                <td class="msd-val-cell" style="width:28%;"><input class="cell-input msd-val-inp" ${dis} value="${escHtml(msd[k1] || '')}" oninput="AsikeApp.updateMsdField('${k1}', this.value)" /></td>
                <td class="msd-lbl-cell" style="width:24%;"><div class="msd-lbl-id">${l2}</div><div class="msd-lbl-en">${e2}</div></td>
                <td class="msd-val-cell" style="width:26%;"><input class="cell-input msd-val-inp" ${dis} value="${escHtml(msd[k2] || '')}" oninput="AsikeApp.updateMsdField('${k2}', this.value)" /></td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="msd-sec3-heading">III. PERALATAN YANG TELAH DIPERIKSA DAN DIUJI SEBELUM KAPAL BERANGKAT <em>(Equipment Inspected &amp; Tested Before Departure)</em></div>
        <table class="msd-table msd-grid-3">
          <thead>
            <tr>
              <th style="width:44%;">Nama Peralatan / List of Equipment</th>
              <th style="width:28%;">Waktu Pemeriksaan &amp; Pengujian / Time of Testing</th>
              <th style="width:28%;">Keterangan / Remarks</th>
              <th class="edit-only-cell" style="width:6%;">AKSI</th>
            </tr>
          </thead>
          <tbody>${eqRows}</tbody>
        </table>

        <div class="msd-closing-callout">
          <div><input class="cell-input msd-close-id" ${dis} value="${escHtml(msd.closingId || '')}" oninput="AsikeApp.updateMsdField('closingId', this.value)" /></div>
          <div><input class="cell-input msd-close-en" ${dis} value="${escHtml(msd.closingEn || '')}" oninput="AsikeApp.updateMsdField('closingEn', this.value)" /></div>
        </div>
      `;
    }

    const vmBody = document.getElementById('voyageMemoBody');
    if (vmBody) {
      vmBody.innerHTML = state.voyageMemo.map((row, idx) => `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><input class="cell-input" ${dis} style="font-weight:700;" value="${escHtml(row.port)}" oninput="AsikeApp.updateArr('voyageMemo', ${idx}, 'port', this.value)" /></td>
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(row.arrival)}" oninput="AsikeApp.updateArr('voyageMemo', ${idx}, 'arrival', this.value)" /></td>
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(row.departure)}" oninput="AsikeApp.updateArr('voyageMemo', ${idx}, 'departure', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.cargo)}" oninput="AsikeApp.updateArr('voyageMemo', ${idx}, 'cargo', this.value)" /></td>
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(row.status)}" oninput="AsikeApp.updateArr('voyageMemo', ${idx}, 'status', this.value)" /></td>
          <td class="edit-only-cell" style="text-align:center;">
            <button type="button" class="btn btn-sm btn-danger" onclick="AsikeApp.deleteArr('voyageMemo', ${idx})">✕</button>
          </td>
        </tr>
      `).join('');
    }

    const nilBody = document.getElementById('nilListBody');
    if (nilBody) {
      nilBody.innerHTML = state.nilList.map((row, idx) => `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><input class="cell-input" ${dis} style="font-weight:700;" value="${escHtml(row.item)}" oninput="AsikeApp.updateArr('nilList', ${idx}, 'item', this.value)" /></td>
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center; font-weight:800;" value="${escHtml(row.declaration)}" oninput="AsikeApp.updateArr('nilList', ${idx}, 'declaration', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.remarks)}" oninput="AsikeApp.updateArr('nilList', ${idx}, 'remarks', this.value)" /></td>
        </tr>
      `).join('');
    }

    // Pernyataan Kesehatan Maritim / MDH Bahasa Indonesia (Tampilan Asli 1000209627.jpg + Editable + QR)
    const mdhHost = document.getElementById('mdhAuthenticBody');
    if (mdhHost) {
      const md = state.mdh || {};
      function ynSel(key, yesLabel) {
        const yL = yesLabel || 'Ya';
        const cur = md[key] || `${yL} / Tidak`;
        if (!isUnlocked) {
          if (cur === 'Tidak') return `<span class="mdh-yn-view"><del>${yL}</del> / <strong>Tidak</strong></span>`;
          if (cur === yL) return `<span class="mdh-yn-view"><strong>${yL}</strong> / <del>Tidak</del></span>`;
          return `<span class="mdh-yn-view">${escHtml(cur)}</span>`;
        }
        return `<select class="cell-input mdh-yn-sel" onchange="AsikeApp.updateMdh('${key}', this.value)">
          <option value="${yL} / Tidak" ${cur === `${yL} / Tidak` ? 'selected' : ''}>${yL} / Tidak</option>
          <option value="Tidak" ${cur === 'Tidak' ? 'selected' : ''}>Tidak (Coret ${yL})</option>
          <option value="${yL}" ${cur === yL ? 'selected' : ''}>${yL} (Coret Tidak)</option>
        </select>`;
      }

      mdhHost.innerHTML = `
        <div class="mdh-main-title">PERNYATAAN KESEHATAN MARITIM</div>

        <div class="mdh-intro-line">
          Untuk dilengkapi dan diserahkan kepada Karantina Kesehatan oleh nakhoda kapal di Pelabuhan
          <input class="cell-input mdh-inline-bold" ${dis} style="width:185px;" value="${escHtml(md.portSubmitted || '')}" oninput="AsikeApp.updateMdh('portSubmitted', this.value)" />
        </div>

        <table class="mdh-meta-tbl">
          <tr>
            <td style="width:21%;">Tanggal / Jam tiba</td>
            <td style="width:29%;">: <input class="cell-input mdh-meta-inp" ${dis} value="${escHtml(md.arrivalDateTime || '')}" oninput="AsikeApp.updateMdh('arrivalDateTime', this.value)" /></td>
            <td style="width:17%;">Nama kapal</td>
            <td style="width:33%;">: <input class="cell-input mdh-meta-inp" ${dis} value="${escHtml(md.shipName || '')}" oninput="AsikeApp.updateMdh('shipName', this.value)" /></td>
          </tr>
          <tr>
            <td>Nomor Registrasi / IMO</td>
            <td>: <input class="cell-input mdh-meta-inp" ${dis} value="${escHtml(md.regImo || '')}" oninput="AsikeApp.updateMdh('regImo', this.value)" /></td>
            <td>Bendera kapal</td>
            <td>: <input class="cell-input mdh-meta-inp" ${dis} value="${escHtml(md.flag || '')}" oninput="AsikeApp.updateMdh('flag', this.value)" /></td>
          </tr>
          <tr>
            <td>Datang dari pelabuhan</td>
            <td>: <input class="cell-input mdh-meta-inp" ${dis} value="${escHtml(md.arrivingFrom || '')}" oninput="AsikeApp.updateMdh('arrivingFrom', this.value)" /></td>
            <td>Berangkat ke</td>
            <td>: <input class="cell-input mdh-meta-inp" ${dis} value="${escHtml(md.sailingTo || '')}" oninput="AsikeApp.updateMdh('sailingTo', this.value)" /></td>
          </tr>
          <tr>
            <td>Gross tonnage (GT)</td>
            <td>: <input class="cell-input mdh-meta-inp" ${dis} value="${escHtml(md.grossTonnage || '')}" oninput="AsikeApp.updateMdh('grossTonnage', this.value)" /></td>
            <td>Nama Nakhoda</td>
            <td>: <input class="cell-input mdh-meta-inp" ${dis} value="${escHtml(md.masterName || '')}" oninput="AsikeApp.updateMdh('masterName', this.value)" /></td>
          </tr>
        </table>

        <div class="mdh-block">
          <div class="mdh-line-flex">
            <span>Apakah SSCEC / SSCC masih berlaku? ${ynSel('sscecValid', 'Ya')} &nbsp; Diterbitkan di</span>
            <input class="cell-input mdh-dot-inp" ${dis} style="width:155px;" value="${escHtml(md.sscecIssuedAt || '')}" placeholder="..........................." oninput="AsikeApp.updateMdh('sscecIssuedAt', this.value)" />
            <span>tanggal</span>
            <input class="cell-input mdh-dot-inp" ${dis} style="width:130px;" value="${escHtml(md.sscecIssuedDate || '')}" placeholder="..........................." oninput="AsikeApp.updateMdh('sscecIssuedDate', this.value)" />
          </div>
          <div class="mdh-q-row">
            <span>Diperlukan pemeriksaan ulang?</span>
            <span class="mdh-q-ans">${ynSel('reinspectionNeeded', 'Ya')}</span>
          </div>
          <div class="mdh-q-row">
            <span>Apakah kapal mengunjungi wilayah yang diidentifikasi terpapar penyakit oleh Organisasi Kesehatan Dunia (WHO)?</span>
            <span class="mdh-q-ans">${ynSel('visitedWhoArea', 'Yes')}</span>
          </div>
          <div class="mdh-line-flex">
            <span>Pelabuhan :</span>
            <input class="cell-input mdh-dot-inp" ${dis} style="flex:1; min-width:140px;" value="${escHtml(md.whoPort || '')}" placeholder="............................................" oninput="AsikeApp.updateMdh('whoPort', this.value)" />
            <span>Tanggal kunjungan</span>
            <input class="cell-input mdh-dot-inp" ${dis} style="flex:1; min-width:130px;" value="${escHtml(md.whoVisitDate || '')}" placeholder="............................................" oninput="AsikeApp.updateMdh('whoVisitDate', this.value)" />
          </div>
          <div class="mdh-para">
            Daftar pelabuhan sejak awal perjalanan dengan tanggal keberangkatan atau kurang dari 30 hari, mana yang lebih singkat :
            <div class="mdh-port-line">
              <input class="cell-input mdh-dot-inp mdh-full-inp" ${dis} value="${escHtml(md.portList30Days || '')}" oninput="AsikeApp.updateMdh('portList30Days', this.value)" />
            </div>
          </div>
          <div class="mdh-para">
            Atas permintaan institusi yang berwenang pada pelabuhan kedatangan, daftar ABK, daftar penumpang atau orang lain yang bergabung pada kapal sejak awal perjalanan atau dalam 30 hari terakhir, mana yang lebih singkat, termasuk semua pelabuhan yang dikunjungi selama jangka waktu tersebut (tambahkan nama tambahan pada jadwal terlampir berikut ini)
          </div>
          ${[1, 2, 3].map((n) => `
            <div class="mdh-joined-row">
              <span>(${n}) Nama</span>
              <input class="cell-input mdh-dot-inp" ${dis} style="width:210px; font-weight:600;" value="${escHtml(md['joined' + n + 'Name'] || '')}" oninput="AsikeApp.updateMdh('joined${n}Name', this.value)" />
              <span>bergabung dari (1)</span>
              <input class="cell-input mdh-dot-inp" ${dis} style="width:72px;" value="${escHtml(md['joined' + n + 'From1'] || '')}" oninput="AsikeApp.updateMdh('joined${n}From1', this.value)" />
              <span>(2)</span>
              <input class="cell-input mdh-dot-inp" ${dis} style="width:72px;" value="${escHtml(md['joined' + n + 'From2'] || '')}" oninput="AsikeApp.updateMdh('joined${n}From2', this.value)" />
              <span>(3)</span>
              <input class="cell-input mdh-dot-inp" ${dis} style="width:72px;" value="${escHtml(md['joined' + n + 'From3'] || '')}" oninput="AsikeApp.updateMdh('joined${n}From3', this.value)" />
            </div>
          `).join('')}

          <div class="mdh-counts-row">
            <span>Jumlah ABK di dalam kapal : <input class="cell-input mdh-dot-inp" ${dis} style="width:65px; text-align:center; font-weight:700;" value="${escHtml(md.crewCount || '21')}" oninput="AsikeApp.updateMdh('crewCount', this.value)" /> orang</span>
            <span>Jumlah penumpang : <input class="cell-input mdh-dot-inp" ${dis} style="width:75px; text-align:center; font-weight:700;" value="${escHtml(md.passengerCount || 'NIL')}" oninput="AsikeApp.updateMdh('passengerCount', this.value)" /> Orang</span>
          </div>
        </div>

        <div class="mdh-sec-title">Pertanyaan Mengenai Kesehatan</div>

        <table class="mdh-q-tbl">
          <tr>
            <td class="mdh-q-no">(1)</td>
            <td class="mdh-q-txt">
              Apakah ada orang yang meninggal di atas kapal selama dalam perjalanan yang bukan diakibatkan oleh kecelakaan ?
              <div class="mdh-q-sub">Bila ya, jelaskan pada tabel terlampir. Jumlah seluruh kematian <input class="cell-input mdh-dot-inp" ${dis} style="width:85px;" value="${escHtml(md.q1Deaths || '')}" oninput="AsikeApp.updateMdh('q1Deaths', this.value)" /></div>
            </td>
            <td class="mdh-q-col">${ynSel('q1', 'Ya')}</td>
          </tr>
          <tr>
            <td class="mdh-q-no">(2)</td>
            <td class="mdh-q-txt">
              Apakah di atas kapal selama dalam perjalanan terdapat kasus penyakit yang anda duga karena penyakit menular ? (Dengan gejala demam (≥38°C) atau riwayat demam, batuk pilek, sesak napas, sakit tenggorok)
              <div class="mdh-q-sub">Bila ya, jelaskan pada tabel terlampir.</div>
            </td>
            <td class="mdh-q-col">${ynSel('q2', 'Ya')}</td>
          </tr>
          <tr>
            <td class="mdh-q-no">(3)</td>
            <td class="mdh-q-txt">
              Apakah jumlah penumpang yang sakit selama pelayaran lebih besar dari biasanya/perkiraan?
              <div class="mdh-q-sub">Berapa banyak orang yang sakit ? <input class="cell-input mdh-dot-inp" ${dis} style="width:85px;" value="${escHtml(md.q3SickCount || '')}" oninput="AsikeApp.updateMdh('q3SickCount', this.value)" /></div>
            </td>
            <td class="mdh-q-col">${ynSel('q3', 'Ya')}</td>
          </tr>
          <tr>
            <td class="mdh-q-no">(4)</td>
            <td class="mdh-q-txt">
              Apakah ada orang yang sakit di atas kapal saat ini ?
              <div class="mdh-q-sub">Bila ya, jelaskan pada tabel terlampir</div>
            </td>
            <td class="mdh-q-col">${ynSel('q4', 'Ya')}</td>
          </tr>
          <tr>
            <td class="mdh-q-no">(5)</td>
            <td class="mdh-q-txt">
              Sudahkah dikonsultasikan dengan dokter praktek ?
              <div class="mdh-q-sub">Bila ya, Jelaskan pengobatan medis dan anjurannya pada tabel terlampir.</div>
            </td>
            <td class="mdh-q-col">${ynSel('q5', 'Ya')}</td>
          </tr>
          <tr>
            <td class="mdh-q-no">(6)</td>
            <td class="mdh-q-txt">
              Apakah anda mengetahui kondisi di atas kapal yang dapat menimbulkan infeksi atau penyebaran penyakit ?
              <div class="mdh-q-sub">Bila ya jelaskan pada table terlampir.</div>
            </td>
            <td class="mdh-q-col">${ynSel('q6', 'Ya')}</td>
          </tr>
          <tr>
            <td class="mdh-q-no">(7)</td>
            <td class="mdh-q-txt">
              Apakah tindakan sanitasi (karantina, isolasi, hapus hama, atau dekontaminasi) telah dilaksanakan di atas kapal ?
              <div class="mdh-q-sub">Bila ya, uraikan jenis, tempat dan tanggal <input class="cell-input mdh-dot-inp" ${dis} style="width:155px;" value="${escHtml(md.q7SanitaryDetail || '')}" oninput="AsikeApp.updateMdh('q7SanitaryDetail', this.value)" /></div>
            </td>
            <td class="mdh-q-col">${ynSel('q7', 'Ya')}</td>
          </tr>
          <tr>
            <td class="mdh-q-no">(8)</td>
            <td class="mdh-q-txt">
              Apakah ada penumpang gelap yang ditemukan di atas kapal ?
              <div class="mdh-q-sub">Bila ya, dimana mereka bergabung ke kapal (bila tahu) <input class="cell-input mdh-dot-inp" ${dis} style="width:140px;" value="${escHtml(md.q8StowawayDetail || '')}" oninput="AsikeApp.updateMdh('q8StowawayDetail', this.value)" /></div>
            </td>
            <td class="mdh-q-col">${ynSel('q8', 'Ya')}</td>
          </tr>
          <tr>
            <td class="mdh-q-no">(9)</td>
            <td class="mdh-q-txt">Apakah ada hewan atau hewan peliharaan yang sakit di atas kapal ?</td>
            <td class="mdh-q-col">${ynSel('q9', 'Ya')}</td>
          </tr>
        </table>

        <div class="mdh-notes-sec">
          <div>Catatan : bila tidak ada dokter kapal, nakhoda harus menganggap gejala-gejala berikut ini sebagai dasar untuk mencurigai adanya penyakit menular:</div>
          <div class="mdh-note-item">(a) Demam, menetap beberapa hari atau disertai (i) kelemahan; (ii) penurunan kesadaran; (iii) pembengkakan kelenjar; (iv) Ikterus; (v) batuk atau sesak nafas; (vi) perdarahan luar biasa; atau (vii) kelumpuhan.</div>
          <div class="mdh-note-item">(b) Dengan atau tanpa demam : (i) kemerahan atau kulit melepuh; (ii) muntah hebat (selain mabuk laut); (iii) diare berat; atau (iv) kejang berulang;</div>
        </div>

        <div class="mdh-decl-line">
          Dengan ini saya menyatakan bahwa penjelasan dan jawaban atas pertanyaan yang diberikan dalam Pernyataan Kesehatan Maritim ini (termasuk jawaban dalam table) adalah benar sesuai dengan pengetahuan dan keyakinan saya.
        </div>
      `;
    }

    const vacBody = document.getElementById('vaccineListBody');
    if (vacBody) {
      vacBody.innerHTML = state.crew.map((c, idx) => `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><strong>${escHtml(c.name)}</strong></td>
          <td>${escHtml(c.rank)}</td>
          <td style="text-align:center;">${escHtml(c.seamanBook)}</td>
          <td style="text-align:center;">${escHtml(c.nat)}</td>
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(c.vaccineStatus || 'COMPLETE')}" oninput="AsikeApp.updateArr('crew', ${idx}, 'vaccineStatus', this.value)" /></td>
        </tr>
      `).join('');
    }
  }

  // ---------- RENDER MEDICINES & USAGE LOGS ----------
  function buildMedStatusBadge(m) {
    const st = Math.max(0, Number(m.stock) || 0);
    const minSt = Math.max(0, Number(m.minStock) || 0);
    const expDays = daysUntil(m.exp);
    if (expDays <= 0) return `<span class="pill pill-danger">EXPIRED</span>`;
    if (st <= 0) return `<span class="pill pill-danger">STOK HABIS (0)</span>`;
    if (st <= minSt) return `<span class="pill pill-warn">STOK MENIPIS</span>`;
    return `<span class="pill pill-ok">AMAN</span>`;
  }

  function refreshMedicineDropdowns(keepMedIdx, keepCrewName) {
    const cSel = document.getElementById('logCrewSelect');
    if (cSel) {
      const prevCrew = keepCrewName !== undefined ? keepCrewName : cSel.value;
      cSel.innerHTML = state.crew
        .map((c) => `<option value="${escHtml(c.name)}">${escHtml(c.name)} (${escHtml(c.rank)})</option>`)
        .join('');
      if (prevCrew && state.crew.some((c) => c.name === prevCrew)) cSel.value = prevCrew;
    }

    const mSel = document.getElementById('logMedSelect');
    if (mSel) {
      const prevIdx = keepMedIdx !== undefined ? String(keepMedIdx) : mSel.value;
      mSel.innerHTML = state.medicines
        .map((m, i) => {
          const st = Math.max(0, Number(m.stock) || 0);
          const tag = st <= 0 ? ' [HABIS]' : (st <= Number(m.minStock) ? ' [MENIPIS]' : '');
          return `<option value="${i}">${escHtml(m.name)} (Stok: ${st} ${escHtml(m.unit)})${tag}</option>`;
        })
        .join('');
      if (prevIdx !== '' && state.medicines[Number(prevIdx)]) mSel.value = prevIdx;
    }
  }

  function renderMedicines() {
    const dis = isUnlocked ? '' : 'disabled';
    const q = ((document.getElementById('medSearch') || {}).value || '').trim().toLowerCase();
    const tbody = document.getElementById('medicinesBody');
    if (tbody) {
      tbody.innerHTML = state.medicines.map((m, idx) => {
        if (q && !(m.name + ' ' + m.category + ' ' + m.notes).toLowerCase().includes(q)) return '';
        const st = Math.max(0, Number(m.stock) || 0);
        const statusBadge = buildMedStatusBadge(m);
        return `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td><input class="cell-input" ${dis} style="font-weight:700;" value="${escHtml(m.name)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'name', this.value)" /></td>
            <td><input class="cell-input" ${dis} value="${escHtml(m.category)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'category', this.value)" /></td>
            <td><input class="cell-input" ${dis} value="${escHtml(m.form)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'form', this.value)" /></td>
            <td style="text-align:center;"><input type="number" min="0" class="cell-input" ${dis} style="text-align:center; font-weight:700;" value="${escHtml(st)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'stock', Math.max(0, Number(this.value) || 0))" /></td>
            <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(m.unit)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'unit', this.value)" /></td>
            <td class="nowrap-print" style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(m.exp)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'exp', this.value)" /></td>
            <td>
              <input class="cell-input" ${dis} value="${escHtml(m.notes)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'notes', this.value)" />
              <div class="no-print" id="medBadge_${idx}" style="margin-top:2px;">${statusBadge}</div>
            </td>
            <td class="edit-only-cell" style="text-align:center;">
              <button type="button" class="btn btn-sm btn-danger" onclick="AsikeApp.deleteArr('medicines', ${idx})">✕</button>
            </td>
          </tr>
        `;
      }).join('');
    }

    refreshMedicineDropdowns();

    const logBody = document.getElementById('medLogsBody');
    if (logBody) {
      if (!state.medicineLogs.length) {
        const span = isUnlocked ? 8 : 7;
        logBody.innerHTML = `<tr><td colspan="${span}" style="text-align:center; padding:14px; color:var(--text-muted);">Belum ada catatan pemakaian obat harian.</td></tr>`;
      } else {
        logBody.innerHTML = state.medicineLogs.map((l, idx) => `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="text-align:center;">${escHtml(l.date)}</td>
            <td><strong>${escHtml(l.crewName)}</strong></td>
            <td>${escHtml(l.medName)}</td>
            <td style="text-align:center;">${escHtml(l.qty)} ${escHtml(l.unit)}</td>
            <td>${escHtml(l.complaint)}</td>
            <td class="med-paraf-cell" style="text-align:center;" title="Petugas: ${escHtml(l.officer)}">
              <span class="med-paraf-wrap">
                <img class="med-paraf-img" src="${getAssetSrc('paraf')}" style="transform:scale(${((state.signatures && state.signatures.parafScale) || 100) / 100});" alt="Paraf ${escHtml(l.officer)}" />
              </span>
            </td>
            <td class="edit-only-cell" style="text-align:center;">
              <button type="button" class="btn btn-sm btn-danger" title="Hapus & Kembalikan Stok" onclick="AsikeApp.deleteArr('medicineLogs', ${idx})">✕</button>
            </td>
          </tr>
        `).join('');
      }
    }
  }

  function recordMedicineUsage() {
    if (!isUnlocked) return showToast('Buka Mode Edit (Login Developer) terlebih dahulu!', true);
    const crewEl = document.getElementById('logCrewSelect');
    const medEl = document.getElementById('logMedSelect');
    const qtyEl = document.getElementById('logMedQty');
    const compEl = document.getElementById('logMedComplaint');

    const crewName = crewEl ? crewEl.value : '';
    const medIdx = medEl ? parseInt(medEl.value, 10) : NaN;
    const qty = qtyEl ? parseInt(qtyEl.value, 10) : NaN;
    const complaint = ((compEl && compEl.value) || '').trim() || 'Pemakaian rutin';

    if (!crewName) return showToast('Pilih nama kru terlebih dahulu!', true);
    if (Number.isNaN(medIdx) || !state.medicines[medIdx]) return showToast('Pilih nama obat terlebih dahulu!', true);
    if (Number.isNaN(qty) || qty < 1) return showToast('Jumlah diambil minimal 1!', true);

    const med = state.medicines[medIdx];
    const curStock = Math.max(0, Number(med.stock) || 0);
    if (curStock <= 0) {
      return showToast(`Stok ${med.name} HABIS (0 ${med.unit})! Tambah stok di Daftar Inventaris Obat dahulu.`, true);
    }
    if (qty > curStock) {
      return showToast(`Stok ${med.name} tidak cukup! Sisa ${curStock} ${med.unit}, diminta ${qty} ${med.unit}.`, true);
    }

    const prevStock = curStock;
    med.stock = curStock - qty;

    state.medicineLogs.unshift({
      id: 'ml_' + Date.now(),
      date: formatTimestamp(new Date()).slice(0, 16),
      crewName,
      medId: med.id,
      medName: med.name,
      qty,
      unit: med.unit,
      prevStock,
      afterStock: med.stock,
      complaint,
      officer: state.meta.secondOfficerName
    });

    if (qtyEl) qtyEl.value = '1';
    if (compEl) compEl.value = '';

    saveState(false, true);
    renderMedicines();
    refreshMedicineDropdowns(medIdx, crewName);
    renderLetterheadsAndSignatures();
    showToast(`💊 ${med.name} (-${qty} ${med.unit}) tersimpan & LIVE! Stok: ${prevStock} → ${med.stock} ${med.unit}`);
  }

  // ---------- RENDER CREW LIST (21 CREW) ----------
  function renderCrewList() {
    const dis = isUnlocked ? '' : 'disabled';
    const q = ((document.getElementById('crewSearch') || {}).value || '').trim().toLowerCase();
    const tbody = document.getElementById('crewListBody');
    if (!tbody) return;
    tbody.innerHTML = state.crew.map((c, idx) => {
      if (q && !(c.name + ' ' + c.rank + ' ' + c.seamanBook).toLowerCase().includes(q)) return '';
      return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><input class="cell-input" ${dis} style="font-weight:700;" value="${escHtml(c.name)}" oninput="AsikeApp.updateCrewField(${idx}, 'name', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(c.rank)}" oninput="AsikeApp.updateCrewField(${idx}, 'rank', this.value)" /></td>
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(c.nat)}" oninput="AsikeApp.updateCrewField(${idx}, 'nat', this.value)" /></td>
          <td class="nowrap-print" style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(c.dob)}" oninput="AsikeApp.updateCrewField(${idx}, 'dob', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(c.pob)}" oninput="AsikeApp.updateCrewField(${idx}, 'pob', this.value)" /></td>
          <td class="nowrap-print" style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center; font-weight:700;" value="${escHtml(c.seamanBook)}" oninput="AsikeApp.updateCrewField(${idx}, 'seamanBook', this.value)" /></td>
          <td class="nowrap-print" style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(c.signOn)}" oninput="AsikeApp.updateCrewField(${idx}, 'signOn', this.value)" /></td>
          <td class="edit-only-cell" style="text-align:center;">
            <button type="button" class="btn btn-sm btn-danger" onclick="AsikeApp.deleteArr('crew', ${idx})">✕</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // ---------- RENDER DOKUMEN CREW ASIKE ----------
  function datePillClass(dateStr) {
    const d = daysUntil(dateStr);
    if (d === 9999) return '';
    if (d <= 0) return 'exp-danger';
    if (d <= 90) return 'exp-warn';
    return 'exp-ok';
  }

  function renderCrewDocs() {
    const dis = isUnlocked ? '' : 'disabled';
    const filter = (document.getElementById('docFilterMode') || {}).value || 'all';
    const tbody = document.getElementById('crewDocsBody');
    if (tbody) {
      tbody.innerHTML = state.crew.map((c, idx) => {
        const minDays = Math.min(daysUntil(c.sbExp), daysUntil(c.cocExp), daysUntil(c.coeExp), daysUntil(c.bstExp), daysUntil(c.mcuExp));
        if (filter === 'alert' && minDays > 90) return '';
        const overallBadge = minDays <= 0
          ? `<span class="pill pill-danger">EXPIRED</span>`
          : (minDays <= 90 ? `<span class="pill pill-warn">RENEW (${minDays}H)</span>` : `<span class="pill pill-ok">VALID</span>`);
        return `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td><strong>${escHtml(c.name)}</strong></td>
            <td>${escHtml(c.rank)}</td>
            <td class="nowrap-print" style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(c.seamanBook)}" oninput="AsikeApp.updateCrewField(${idx}, 'seamanBook', this.value)" /></td>
            <td class="nowrap-print ${datePillClass(c.sbExp)}" style="text-align:center;"><input class="cell-input ${datePillClass(c.sbExp)}" ${dis} style="text-align:center;" value="${escHtml(c.sbExp)}" oninput="AsikeApp.updateCrewField(${idx}, 'sbExp', this.value)" /></td>
            <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(c.cocType)}" oninput="AsikeApp.updateCrewField(${idx}, 'cocType', this.value)" /></td>
            <td class="nowrap-print ${datePillClass(c.cocExp)}" style="text-align:center;"><input class="cell-input ${datePillClass(c.cocExp)}" ${dis} style="text-align:center;" value="${escHtml(c.cocExp)}" oninput="AsikeApp.updateCrewField(${idx}, 'cocExp', this.value)" /></td>
            <td class="nowrap-print ${datePillClass(c.coeExp)}" style="text-align:center;"><input class="cell-input ${datePillClass(c.coeExp)}" ${dis} style="text-align:center;" value="${escHtml(c.coeExp)}" oninput="AsikeApp.updateCrewField(${idx}, 'coeExp', this.value)" /></td>
            <td class="nowrap-print ${datePillClass(c.bstExp)}" style="text-align:center;"><input class="cell-input ${datePillClass(c.bstExp)}" ${dis} style="text-align:center;" value="${escHtml(c.bstExp)}" oninput="AsikeApp.updateCrewField(${idx}, 'bstExp', this.value)" /></td>
            <td>
              <input class="cell-input" ${dis} value="${escHtml(c.ratingCert)}" oninput="AsikeApp.updateCrewField(${idx}, 'ratingCert', this.value)" />
              <div class="no-print" style="margin-top:2px;">${overallBadge}</div>
            </td>
          </tr>
        `;
      }).join('');
    }
    const nb = document.getElementById('crewDocsNoticeBox');
    if (nb) nb.textContent = state.meta.noticeText;
  }

  // ---------- RENDER SIGNATURES & SYSTEM SETTINGS ----------
  function renderSystemSettings() {
    const s = state.signatures;
    const setPrev = (id, src, alt) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = `<img src="${src}" alt="${alt}" />`;
    };
    setPrev('prevSigLogo', getAssetSrc('logo'), 'Logo Kop Surat Resmi');
    setPrev('prevSigMaster', getAssetSrc('master'), 'TTD Kapten Resmi');
    setPrev('prevSigSecond', getAssetSrc('secondOfficer'), 'TTD Mualim II Resmi');
    setPrev('prevSigParaf', getAssetSrc('paraf'), 'Paraf Petugas Resmi');

    const cBg = document.getElementById('chkAutoRemoveBg');
    if (cBg) { cBg.checked = s.autoRemoveWhiteBg !== false; cBg.disabled = !isUnlocked; }

    const sm = document.getElementById('scaleMaster'); if (sm) sm.value = s.masterScale || 100;
    const ss = document.getElementById('scaleSecond'); if (ss) ss.value = s.secondScale || 100;
    const sp = document.getElementById('scaleParaf'); if (sp) sp.value = s.parafScale || 100;

    const mn = document.getElementById('sysMasterName');
    const co = document.getElementById('sysChiefOfficer');
    const so = document.getElementById('sysSecondOfficer');
    const dn = document.getElementById('sysDistanceNm');
    const cd = document.getElementById('sysCustomDate');
    const nt = document.getElementById('sysNoticeText');
    if (mn) { mn.value = state.meta.masterName || ''; mn.disabled = !isUnlocked; }
    if (co) { co.value = state.meta.chiefOfficerName || ''; co.disabled = !isUnlocked; }
    if (so) { so.value = state.meta.secondOfficerName || ''; so.disabled = !isUnlocked; }
    if (dn) { dn.value = state.meta.distanceNm || ''; dn.disabled = !isUnlocked; }
    if (cd) { cd.value = state.meta.customDateOverride || ''; cd.disabled = !isUnlocked; }
    if (nt) { nt.value = state.meta.noticeText || ''; nt.disabled = !isUnlocked; }

    renderSecurityLogs();
    if (global.AsikeVerify) global.AsikeVerify.renderHistoryTable();
  }

  function renderSecurityLogs() {
    const body = document.getElementById('securityLogsBody');
    if (!body) return;
    body.innerHTML = state.securityLogs.map((l) => `
      <tr>
        <td style="font-family:var(--font-mono); font-size:11px;">${escHtml(l.time)}</td>
        <td style="font-family:var(--font-mono); font-size:11px;">${escHtml(l.event)}</td>
        <td><span class="pill ${l.status === 'ALERT' ? 'pill-danger' : 'pill-ok'}">${escHtml(l.status)}</span></td>
        <td style="font-size:11.5px;">${escHtml(l.detail)}</td>
      </tr>
    `).join('');
  }

  // ---------- INLINE MUTATIONS (AUTO-SAVED) ----------
  function updateMetaField(key, val) {
    if (!isUnlocked) return;
    state.meta[key] = val;
    saveState();
    renderLetterheadsAndSignatures();
    if (key === 'noticeText') {
      const nb = document.getElementById('crewDocsNoticeBox');
      if (nb) nb.textContent = val;
    }
  }


  function updateShipPart(key, val) {
    if (!isUnlocked) return;
    if (!state.shipParticulars) state.shipParticulars = {};
    state.shipParticulars[key] = val;
    saveState();
  }

  function updateMsdField(key, val) {
    if (!isUnlocked) return;
    if (!state.masterSailingDeclaration) state.masterSailingDeclaration = { v51: true, equipment: [] };
    state.masterSailingDeclaration[key] = val;
    saveState();
    if (key === 'masterName' || key === 'shipName') renderLetterheadsAndSignatures();
  }

  function updateMsdItem(idx, key, val) {
    if (!isUnlocked) return;
    if (state.masterSailingDeclaration && state.masterSailingDeclaration.equipment[idx]) {
      state.masterSailingDeclaration.equipment[idx][key] = val;
      saveState();
    }
  }

  function addMsdRow() {
    if (!isUnlocked) return;
    if (!state.masterSailingDeclaration) state.masterSailingDeclaration = { v51: true, equipment: [] };
    state.masterSailingDeclaration.equipment.push({
      id: 'eq_' + Date.now(),
      nameId: 'Peralatan Tambahan',
      nameEn: 'Additional Equipment',
      testTime: '16 Des 2026 / ......... WIB',
      remarks: 'BAIK & SIAP / GOOD'
    });
    saveState();
    renderClearance();
  }

  function deleteMsdItem(idx) {
    if (!isUnlocked) return;
    if (!confirm('Hapus baris peralatan ini?')) return;
    state.masterSailingDeclaration.equipment.splice(idx, 1);
    saveState();
    renderClearance();
  }

  function updateMdh(key, val) {
    if (!isUnlocked) return;
    state.mdh[key] = val;
    saveState();
    if (key === 'masterName') renderLetterheadsAndSignatures();
  }

  function updateArr(arrName, idx, key, val) {
    if (!isUnlocked) return;
    if (state[arrName] && state[arrName][idx]) {
      if (arrName === 'medicines' && (key === 'stock' || key === 'minStock')) {
        val = Math.max(0, Number(val) || 0);
      }
      state[arrName][idx][key] = val;
      saveState();
      if (arrName === 'medicines') {
        const badgeEl = document.getElementById(`medBadge_${idx}`);
        if (badgeEl) badgeEl.innerHTML = buildMedStatusBadge(state.medicines[idx]);
        refreshMedicineDropdowns();
      }
    }
  }

  function updateCrewField(idx, key, val) {
    if (!isUnlocked) return;
    if (state.crew[idx]) {
      state.crew[idx][key] = val;
      saveState();
    }
  }

  function deleteArr(arrName, idx) {
    if (!isUnlocked) return;
    if (!state[arrName] || !state[arrName][idx]) return;

    if (arrName === 'medicineLogs') {
      const log = state.medicineLogs[idx];
      const ok = confirm(
        `Hapus catatan pemakaian ${log.medName} (${log.qty} ${log.unit}) oleh ${log.crewName}?\n\nStok di Daftar Inventaris akan dikembalikan otomatis (+${log.qty} ${log.unit}).`
      );
      if (!ok) return;

      const targetMed = state.medicines.find(
        (m) => (log.medId !== undefined && m.id === log.medId) ||
               String(m.name || '').trim().toLowerCase() === String(log.medName || '').trim().toLowerCase()
      );
      if (targetMed) {
        targetMed.stock = Math.max(0, Number(targetMed.stock) || 0) + (Number(log.qty) || 0);
      }
      state.medicineLogs.splice(idx, 1);
      saveState(false, true);
      renderAll();
      showToast(
        targetMed
          ? `↩️ Log dihapus & stok ${targetMed.name} dikembalikan menjadi ${targetMed.stock} ${targetMed.unit} (LIVE).`
          : 'Log dihapus & tersimpan.'
      );
      return;
    }

    if (!confirm('Hapus baris ini?')) return;
    state[arrName].splice(idx, 1);
    saveState(false, true);
    renderAll();
    showToast('Baris berhasil dihapus & tersinkronisasi.');
  }

  function addClearanceRow() {
    if (!isUnlocked) return;
    const nextNum = state.clearanceChecklist.length + 1;
    state.clearanceChecklist.push({
      id: 'cl_' + Date.now(),
      code: 'DOC-' + String(nextNum).padStart(2, '0'),
      name: 'Dokumen Tambahan Clearance',
      status: 'READY',
      pic: 'Mualim II',
      notes: '-'
    });
    saveState();
    renderClearance();
  }

  function addVoyageRow() {
    if (!isUnlocked) return;
    state.voyageMemo.push({
      no: state.voyageMemo.length + 1,
      port: 'PELABUHAN BARU',
      arrival: '2026-12-20',
      departure: 'TBA',
      cargo: '-',
      status: 'SCHEDULED'
    });
    saveState();
    renderClearance();
  }

  function addMedicineRow() {
    if (!isUnlocked) return;
    state.medicines.push({
      id: Date.now(),
      name: 'OBAT BARU',
      category: 'Umum',
      form: 'Tablet / Strip',
      stock: 5,
      minStock: 2,
      unit: 'Strip',
      exp: '2028-12-31',
      notes: 'Kamar Mualim 2'
    });
    saveState();
    renderMedicines();
  }

  function addCrewRow() {
    if (!isUnlocked) return;
    state.crew.push({
      id: Date.now(),
      name: 'NAMA KRU BARU',
      rank: 'JURU MUDI (AB)',
      nat: 'INDONESIA',
      dob: '1998-01-01',
      pob: 'JAKARTA',
      seamanBook: 'M 000000',
      signOn: formatTimestamp(new Date()).slice(0, 10),
      phone: '6281200000000',
      vaccineStatus: 'COMPLETE',
      cocNo: '-',
      cocType: 'RATINGS',
      sbExp: '2029-01-01',
      cocExp: '2029-01-01',
      coeExp: 'N/A',
      bstExp: '2029-01-01',
      affExp: 'N/A',
      scrbExp: 'N/A',
      ratingCert: 'BST / RATINGS',
      mcuExp: '2027-12-01'
    });
    saveState();
    renderAll();
    showToast('Kru baru ditambahkan ke seluruh daftar (Crew List, Dokumen & Vaksinasi).');
  }

  // ---------- SIGNATURE UPLOAD & TOUCH DRAW PAD ----------
  function uploadImage(event, slot) {
    if (!isUnlocked) return showToast('Buka Mode Edit (Login Developer) terlebih dahulu!', true);
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        const maxW = 520;
        const scale = Math.min(1, maxW / img.width);
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * scale);
        cv.height = Math.round(img.height * scale);
        const ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        if (state.signatures.autoRemoveWhiteBg !== false && slot !== 'logo') {
          try {
            const imgData = ctx.getImageData(0, 0, cv.width, cv.height);
            const d = imgData.data;
            for (let i = 0; i < d.length; i += 4) {
              if (d[i] > 230 && d[i + 1] > 230 && d[i + 2] > 230) {
                d[i + 3] = 0;
              }
            }
            ctx.putImageData(imgData, 0, 0);
          } catch (e) {}
        }
        state.signatures[slot] = cv.toDataURL('image/png');
        saveState();
        renderSystemSettings();
        renderLetterheadsAndSignatures();
        if (slot === 'paraf') renderMedicines();
        showToast('🖋️ Gambar berhasil diupload & tersimpan otomatis!');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  function updateSigScale(slot, val) {
    if (!isUnlocked) return;
    const map = { master: 'masterScale', secondOfficer: 'secondScale', paraf: 'parafScale' };
    if (map[slot]) {
      state.signatures[map[slot]] = Number(val) || 100;
      saveState(true);
      renderLetterheadsAndSignatures();
      if (slot === 'paraf') renderMedicines();
    }
  }

  function updateSigOption(key, val) {
    if (!isUnlocked) return;
    state.signatures[key] = !!val;
    saveState();
    renderLetterheadsAndSignatures();
    showToast('⚙️ Pengaturan gambar berhasil diperbarui.');
  }

  function clearSig(slot) {
    if (!isUnlocked) return;
    state.signatures[slot] = '';
    saveState();
    renderSystemSettings();
    renderLetterheadsAndSignatures();
    if (slot === 'paraf') renderMedicines();
    showToast('↺ Dikembalikan ke gambar resmi bawaan.');
  }

  function initDrawPad() {
    const canvas = document.getElementById('sigDrawCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let drawing = false;

    function getPos(e) {
      const r = canvas.getBoundingClientRect();
      const src = e.touches ? e.touches[0] : e;
      return {
        x: (src.clientX - r.left) * (canvas.width / r.width),
        y: (src.clientY - r.top) * (canvas.height / r.height)
      };
    }

    function start(e) {
      e.preventDefault();
      drawing = true;
      const inkEl = document.getElementById('sigInkColor');
      ctx.strokeStyle = (inkEl && inkEl.value) ? inkEl.value : '#0b1d51';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    }
    function move(e) {
      if (!drawing) return;
      e.preventDefault();
      const p = getPos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    function stop() { drawing = false; }

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', stop);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', stop);
  }

  function clearCanvas() {
    const canvas = document.getElementById('sigDrawCanvas');
    if (!canvas) return;
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  }

  function saveCanvasTo(slot) {
    if (!isUnlocked) return;
    const canvas = document.getElementById('sigDrawCanvas');
    if (!canvas) return;
    state.signatures[slot] = canvas.toDataURL('image/png');
    saveState();
    renderSystemSettings();
    renderLetterheadsAndSignatures();
    if (slot === 'paraf') renderMedicines();
    showToast('✍️ Tanda tangan / paraf dari kanvas tersimpan otomatis!');
  }

  // ---------- PRINT CONTROLLER v5.0 (ANTI-HILANG, PRE-DECODE GAMBAR, 1 DOKUMEN = 1 HVS) ----------
  let lastPrintGenTs = 0;
  let savedFilters = null;
  let cleanupTimer = null;
  let printPrepared = false;

  function getActivePrintDocKeys(mode) {
    if (mode === 'all') {
      return Array.from(document.querySelectorAll('.printable-module .doc-sig-footer'))
        .map((el) => el.dataset.docKey)
        .filter(Boolean);
    }
    if (mode === 'clearance_all') {
      return Array.from(document.querySelectorAll('#mod-clearance .doc-sig-footer'))
        .map((el) => el.dataset.docKey)
        .filter(Boolean);
    }
    const activeMod = document.querySelector('.module-section.active');
    if (!activeMod) return [];
    let activeFooter = activeMod.querySelector('.clearance-subpanel.active .doc-sig-footer, .med-subpanel.active .doc-sig-footer');
    if (!activeFooter) activeFooter = activeMod.querySelector('.doc-sig-footer');
    return activeFooter && activeFooter.dataset.docKey ? [activeFooter.dataset.docKey] : [];
  }

  function temporarilyClearFilters() {
    const ms = document.getElementById('medSearch');
    const cs = document.getElementById('crewSearch');
    const df = document.getElementById('docFilterMode');
    savedFilters = {
      med: ms ? ms.value : '',
      crew: cs ? cs.value : '',
      doc: df ? df.value : 'all'
    };
    if (ms) ms.value = '';
    if (cs) cs.value = '';
    if (df) df.value = 'all';
  }

  function restoreFiltersAndStaging() {
    printPrepared = false;
    document.body.classList.remove('print-staging-all', 'print-staging-clearance');
    if (savedFilters) {
      const ms = document.getElementById('medSearch');
      const cs = document.getElementById('crewSearch');
      const df = document.getElementById('docFilterMode');
      if (ms) ms.value = savedFilters.med;
      if (cs) cs.value = savedFilters.crew;
      if (df) df.value = savedFilters.doc;
      savedFilters = null;
      renderMedicines();
      renderCrewList();
      renderCrewDocs();
    }
  }

  function preparePrintMirrors(mode) {
    // 1. Ensure ALL sheets have 100% up-to-date unfiltered rows before printing!
    if (mode === 'all' || mode === 'clearance_all') {
      temporarilyClearFilters();
      renderClearance();
      if (mode === 'all') {
        renderMedicines();
        renderCrewList();
        renderCrewDocs();
      }
    }

    // 2. Generate brand-new 16-char cryptographic QR code for EVERY printed sheet
    const nowTs = Date.now();
    if (global.AsikeVerify && (nowTs - lastPrintGenTs > 1500)) {
      lastPrintGenTs = nowTs;
      global.AsikeVerify.regenerateAllForPrint(getActivePrintDocKeys(mode));
      global.AsikeVerify.renderHistoryTable();
    }
    renderLetterheadsAndSignatures();

    // 3. Mirror all <input>/<select> into clean wrapped text spans (zero clipping)
    document.querySelectorAll('.print-sheet .print-val').forEach((sp) => sp.remove());
    document.querySelectorAll('.print-sheet input.cell-input, .print-sheet select.cell-input, .print-sheet textarea.cell-input').forEach((el) => {
      const sp = document.createElement('span');
      sp.className = 'print-val';
      if (el.tagName === 'SELECT') {
        if (el.classList.contains('mdh-yn-sel')) {
          const val = el.value;
          const firstOpt = el.options[0] ? el.options[0].value : 'Ya / Tidak';
          const yWord = firstOpt.startsWith('Yes') ? 'Yes' : 'Ya';
          if (val === 'Tidak') sp.innerHTML = `<del>${yWord}</del> / <strong>Tidak</strong>`;
          else if (val === yWord) sp.innerHTML = `<strong>${yWord}</strong> / <del>Tidak</del>`;
          else sp.textContent = val;
        } else {
          const opt = el.options[el.selectedIndex];
          sp.textContent = opt ? opt.textContent : el.value;
        }
      } else {
        sp.textContent = el.value || '';
      }
      if (el.style && el.style.fontWeight) sp.style.fontWeight = el.style.fontWeight;
      el.insertAdjacentElement('afterend', sp);
    });

    // 4. Mark page breaks ONLY before sheets 2..N of the target print set (Zero blank pages!)
    const allSheets = Array.from(document.querySelectorAll('.printable-module .print-sheet'));
    allSheets.forEach((sh) => sh.classList.remove('print-break-before'));

    if (mode === 'all') {
      allSheets.forEach((sh, i) => { if (i > 0) sh.classList.add('print-break-before'); });
    } else if (mode === 'clearance_all') {
      const clSheets = Array.from(document.querySelectorAll('#mod-clearance .print-sheet'));
      clSheets.forEach((sh, i) => { if (i > 0) sh.classList.add('print-break-before'); });
    }
  }

  function waitForImagesAndPrint(containerSelector, modeLabel) {
    const imgs = Array.from(document.querySelectorAll(`${containerSelector} img`));
    const promises = imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) {
        return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      }
      return new Promise((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        setTimeout(done, 700);
      });
    });

    Promise.all(promises).then(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.print();
        });
      });
    });
  }

  function printCurrentDoc() {
    if (cleanupTimer) { clearTimeout(cleanupTimer); cleanupTimer = null; }
    if (['dashboard', 'wabot', 'system'].includes(currentModule)) {
      switchModule('crewlist');
      showToast('Membuka Crew List untuk cetak 1 lembar HVS...');
    }
    toggleSidebar(false);
    document.body.dataset.printMode = 'single';
    printPrepared = true;
    preparePrintMirrors('single');
    waitForImagesAndPrint('.module-section.active', 'single');
  }

  function printClearanceBundle() {
    if (cleanupTimer) { clearTimeout(cleanupTimer); cleanupTimer = null; }
    toggleSidebar(false);
    document.body.dataset.printMode = 'clearance_all';
    document.body.classList.add('print-staging-clearance');
    printPrepared = true;
    preparePrintMirrors('clearance_all');
    showToast('📑 Menyiapkan 7 lembar lengkap Berkas Clearance ke Padang...');
    waitForImagesAndPrint('#mod-clearance', 'clearance_all');
  }

  function printAllBundle() {
    if (cleanupTimer) { clearTimeout(cleanupTimer); cleanupTimer = null; }
    toggleSidebar(false);
    document.body.dataset.printMode = 'all';
    document.body.classList.add('print-staging-all');
    printPrepared = true;
    preparePrintMirrors('all');
    showToast('📑 Menyiapkan seluruh 11 dokumen lengkap MV. ASIKE GLOBAL...');
    waitForImagesAndPrint('.printable-module', 'all');
  }

  // ---------- KALKULATOR NAVIGASI PERWIRA (ETA & UKC / SQUAT KAPAL) ----------
  function calcNavTools() {
    const dist = parseFloat((document.getElementById('navDistNm') || {}).value) || 0;
    const spd = parseFloat((document.getElementById('navSpeedKt') || {}).value) || 0;
    const depth = parseFloat((document.getElementById('navDepthM') || {}).value) || 0;
    const draft = parseFloat((document.getElementById('navDraftM') || {}).value) || 0;
    const cb = parseFloat((document.getElementById('navCbVal') || {}).value) || 0.72;

    const etaRes = document.getElementById('navEtaResult');
    const ukcRes = document.getElementById('navUkcResult');

    if (etaRes) {
      if (dist > 0 && spd > 0) {
        const hrs = dist / spd;
        const d = Math.floor(hrs / 24);
        const h = Math.floor(hrs % 24);
        const mins = Math.round((hrs - Math.floor(hrs)) * 60);
        const arr = new Date(Date.now() + hrs * 3600000);
        const wib = arr.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' });
        etaRes.innerHTML = `Durasi: <strong>${d} Hari ${h} Jam ${mins} Mnt</strong> (${hrs.toFixed(1)} jam) • Est. Tiba: <strong style="color:var(--cyan)">${wib} WIB</strong>`;
      } else {
        etaRes.textContent = 'Masukkan jarak (NM) dan kecepatan (Knots) untuk menghitung ETA.';
      }
    }

    if (ukcRes) {
      if (depth > 0 && draft > 0) {
        // Barrass Formula (Open/Confined conservative factor = 1.5 for shallow channel)
        const squat = (cb * spd * spd) / 100;
        const staticUkc = depth - draft;
        const dynUkc = staticUkc - squat;
        const pct = (dynUkc / draft) * 100;
        const safe = dynUkc >= Math.max(0.6, draft * 0.1);
        const pill = safe
          ? `<span class="pill pill-ok">AMAN (${pct.toFixed(1)}% Draft)</span>`
          : `<span class="pill pill-danger">WASPADA DANGKAL (${pct.toFixed(1)}% Draft)</span>`;
        ukcRes.innerHTML = `Squat: <strong>${squat.toFixed(2)} m</strong> | Static UKC: <strong>${staticUkc.toFixed(2)} m</strong> | Dynamic UKC: <strong>${dynUkc.toFixed(2)} m</strong> ${pill}`;
      } else {
        ukcRes.textContent = 'Masukkan kedalaman air & draft kapal untuk menghitung Squat dan UKC.';
      }
    }
  }

  // ---------- EKSPOR DATA EXCEL / CSV (1-KLIK UTF-8 BOM) ----------
  function csvCell(v) {
    const s = String(v == null ? '' : v).replace(/"/g, '""');
    return `"${s}"`;
  }

  function exportCSV(kind) {
    let rows = [];
    let filename = 'mv-asike-global.csv';

    if (kind === 'crew') {
      filename = 'CrewList_MV_ASIKE_GLOBAL.csv';
      rows.push(['NO', 'NAMA LENGKAP', 'JABATAN', 'KEBANGSAAN', 'TGL LAHIR', 'TEMPAT LAHIR', 'NO. BUKU PELAUT', 'SIGN ON', 'NO. WA']);
      state.crew.forEach((c, i) => {
        rows.push([i + 1, c.name, c.rank, c.nat, c.dob, c.pob, c.seamanBook, c.signOn, c.phone || '']);
      });
    } else if (kind === 'docs') {
      filename = 'DokumenCrew_MV_ASIKE_GLOBAL.csv';
      rows.push(['NO', 'NAMA KRU', 'JABATAN', 'BUKU PELAUT', 'EXP B.P.', 'IJAZAH/CoC', 'EXP CoC', 'EXP CoE', 'EXP BST', 'EXP MCU', 'SERTIFIKAT LAIN']);
      state.crew.forEach((c, i) => {
        rows.push([i + 1, c.name, c.rank, c.seamanBook, c.sbExp, c.cocType, c.cocExp, c.coeExp, c.bstExp, c.mcuExp, c.ratingCert]);
      });
    } else if (kind === 'medicines') {
      filename = 'InventarisObat_MV_ASIKE_GLOBAL.csv';
      rows.push(['NO', 'NAMA OBAT', 'KATEGORI', 'SEDIAAN', 'STOK', 'MIN STOK', 'SATUAN', 'EXPIRED', 'KETERANGAN']);
      state.medicines.forEach((m, i) => {
        rows.push([i + 1, m.name, m.category, m.form, m.stock, m.minStock, m.unit, m.exp, m.notes]);
      });
    } else {
      return;
    }

    const csvStr = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`📊 File Excel/CSV (${filename}) berhasil diunduh!`);
  }

  // ---------- JSON BACKUP / RESTORE / RESET ----------
  function exportBackupJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'asike-data.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('⬇️ File backup asike-data.json berhasil diunduh!');
  }

  function importBackupJSON(event) {
    if (!isUnlocked) return;
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed.meta || !Array.isArray(parsed.crew)) throw new Error('Format JSON tidak valid');
        state = normalizeState(parsed, state && state.securityLogs);
        saveState(false, true);
        renderAll();
        showToast('⬆️ Backup data berhasil direstore & dikirim ke Firebase Real-Time!');
      } catch (e) {
        showToast('Gagal restore file JSON: ' + e.message, true);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  function resetFactoryData() {
    if (!isUnlocked) return;
    if (!confirm('Reset seluruh data kapal ke pengaturan awal default (21 Crew, 24 Obat, Clearance Padang)?')) return;
    localStorage.removeItem(STORAGE_KEY);
    state = normalizeState(null);
    addSecurityLog('FACTORY_RESET', 'OK', 'Data direset ke default MV. ASIKE GLOBAL');
    saveState(false, true);
    renderAll();
    showToast('♻️ Data dikembalikan ke bawaan awal & disinkron ke Firebase.');
  }

  // ---------- MASTER RENDER ----------
  function renderAll() {
    applyEditLockUI();
    updateBadgesAndDashboard();
    renderClearance();
    renderMedicines();
    renderCrewList();
    renderCrewDocs();
    renderSystemSettings();
    renderLetterheadsAndSignatures();
    if (global.AsikeGeo) global.AsikeGeo.renderUI();
    if (global.AsikeWABot) global.AsikeWABot.refresh();
    if (global.AsikeCloud && global.AsikeCloud.updateCloudPanelUI) global.AsikeCloud.updateCloudPanelUI();
  }

  // ---------- BOOTSTRAP ----------
  document.addEventListener('DOMContentLoaded', function () {
    state = loadState();
    startRealtimeClock();
    initDrawPad();
    renderAll();

    // Check IndexedDB backup (recovers data if localStorage was cleared or full)
    if (global.AsikeCloud && global.AsikeCloud.loadIDB) {
      global.AsikeCloud.loadIDB(STORAGE_KEY).then(function (idbState) {
        if (idbState && idbState.meta) {
          applyRemoteState(idbState, false);
        }
      }).catch(function () {});
    }

    // Cross-tab localStorage listener (same device multi-tab instant sync)
    window.addEventListener('storage', function (ev) {
      if (ev.key === STORAGE_KEY && ev.newValue) {
        try {
          applyRemoteState(JSON.parse(ev.newValue), false);
        } catch (e) {}
      }
    });

    // Connect Real-Time Firebase Cloud Sync
    if (global.AsikeCloud && global.AsikeCloud.init) {
      global.AsikeCloud.init();
    }
    const navDist = document.getElementById('navDistNm');
    if (navDist && state && state.meta && state.meta.distanceNm) {
      navDist.value = state.meta.distanceNm;
    }
    calcNavTools();
    window.addEventListener('beforeprint', function () {
      const pm = document.body.dataset.printMode || 'single';
      if (pm !== 'certificate' && !printPrepared) preparePrintMirrors(pm);
    });
    window.addEventListener('afterprint', function () {
      if (cleanupTimer) clearTimeout(cleanupTimer);
      cleanupTimer = setTimeout(function () {
        document.body.dataset.printMode = 'single';
        restoreFiltersAndStaging();
      }, 1200);
    });
    ['click', 'keydown', 'input', 'touchstart'].forEach((evt) => {
      document.addEventListener(evt, () => { if (isUnlocked) resetIdleAutoLock(); }, { passive: true });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeAuthModal();
        toggleSidebar(false);
        if (global.AsikeVerify) { global.AsikeVerify.closeVerifyOverlay(); global.AsikeVerify.closeQrZoom(); }
        if (global.AsikeScanner) global.AsikeScanner.closeScanner();
      }
    });
  });

  // Expose Public API
  global.AsikeApp = {
    getState: () => state,
    isUnlocked: () => isUnlocked,
    saveState,
    applyRemoteState,
    showToast,
    daysUntil,
    computeAlerts,
    escHtml,
    toggleSidebar,
    switchModule,
    switchClearanceTab,
    switchMedicineTab,
    handleAuthClick,
    closeAuthModal,
    verifyPin,
    updateMetaField,
    updateShipPart,
    updateMsdField,
    updateMsdItem,
    addMsdRow,
    deleteMsdItem,
    updateMdh,
    updateArr,
    updateCrewField,
    deleteArr,
    addClearanceRow,
    addVoyageRow,
    addMedicineRow,
    addCrewRow,
    recordMedicineUsage,
    renderMedicines,
    renderCrewList,
    renderCrewDocs,
    uploadImage,
    updateSigScale,
    updateSigOption,
    renderLetterheadsAndSignatures,
    getAssetSrc,
    clearSig,
    clearCanvas,
    saveCanvasTo,
    printCurrentDoc,
    printClearanceBundle,
    printAllBundle,
    calcNavTools,
    exportCSV,
    exportBackupJSON,
    importBackupJSON,
    resetFactoryData
  };
})(window);
