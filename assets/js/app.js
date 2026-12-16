/* =========================================================================
 * ASIKE-OS v4.2 — Core Maritime Portal Engine
 * Password Edit Mode : 301298
 * Auto-Save Storage  : localStorage ('asike_global_portal_v42')
 * Developer          : ESRON STEPANUS (Second Officer — MV. ASIKE GLOBAL)
 * ========================================================================= */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'asike_global_portal_v42';
  const MASTER_PIN = '301298';

  let state = null;
  let isUnlocked = false;
  let currentModule = 'dashboard';
  let currentClearanceTab = 'checklist';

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

  // ---------- STORAGE & AUTO-SAVE ----------
  function loadState() {
    const def = deepClone(global.ASIKE_DEFAULT_DATA);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return {
        meta: Object.assign({}, def.meta, parsed.meta || {}),
        signatures: Object.assign({}, def.signatures, parsed.signatures || {}),
        clearanceChecklist: Array.isArray(parsed.clearanceChecklist) ? parsed.clearanceChecklist : def.clearanceChecklist,
        voyageMemo: Array.isArray(parsed.voyageMemo) ? parsed.voyageMemo : def.voyageMemo,
        nilList: Array.isArray(parsed.nilList) ? parsed.nilList : def.nilList,
        mdh: Object.assign({}, def.mdh, parsed.mdh || {}),
        crew: Array.isArray(parsed.crew) && parsed.crew.length ? parsed.crew : def.crew,
        medicines: Array.isArray(parsed.medicines) && parsed.medicines.length ? parsed.medicines : def.medicines,
        medicineLogs: Array.isArray(parsed.medicineLogs) ? parsed.medicineLogs : def.medicineLogs,
        waContacts: Array.isArray(parsed.waContacts) ? parsed.waContacts : def.waContacts,
        securityLogs: Array.isArray(parsed.securityLogs) ? parsed.securityLogs : def.securityLogs
      };
    } catch (e) {
      return def;
    }
  }

  function saveState(silent) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const pill = document.getElementById('autosaveStatus');
      if (pill) {
        pill.textContent = `● AUTOSAVE ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      }
      if (!silent) {
        updateBadgesAndDashboard();
      }
    } catch (e) {
      showToast('Gagal auto-save (storage penuh). Gunakan Export Backup JSON.', true);
    }
  }

  // ---------- AUTHENTICATION (PIN: 301298) ----------
  function handleAuthClick() {
    if (isUnlocked) {
      isUnlocked = false;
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
      setTimeout(() => { if (input) input.focus(); }, 60);
    }
  }

  function closeAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.remove('show');
  }

  function verifyPin() {
    const input = document.getElementById('pinInput');
    const err = document.getElementById('pinErrorMsg');
    const val = (input ? input.value : '').trim();
    if (val === MASTER_PIN) {
      isUnlocked = true;
      closeAuthModal();
      applyEditLockUI();
      addSecurityLog('SUDO_UNLOCK', 'SUCCESS', 'Akses ROOT EDIT dibuka oleh Perwira (PIN Valid)');
      saveState(true);
      renderAll();
      showToast('🔓 ROOT EDIT MODE AKTIF — Semua berkas siap diedit & Auto-Save!');
    } else {
      if (err) err.textContent = '[ACCESS DENIED] Password salah! Percobaan dicatat di Security Log.';
      addSecurityLog('SUDO_FAILED', 'ALERT', `Percobaan PIN salah (${val.length} digit)`);
      saveState(true);
      renderSecurityLogs();
      if (input) { input.value = ''; input.focus(); }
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
    if (sb) sb.classList.toggle('open', !!open);
    if (ov) ov.classList.toggle('open', !!open);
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
    if (modId === 'wabot' && global.AsikeWABot) {
      global.AsikeWABot.refresh();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function switchClearanceTab(tabId) {
    currentClearanceTab = tabId;
    document.querySelectorAll('.clearance-subpanel').forEach((p) => {
      p.classList.toggle('active', p.id === 'cl-' + tabId);
    });
    document.querySelectorAll('.subtab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.cltab === tabId);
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

  // ---------- RENDER LETTERHEADS & SIGNATURES (FOR PRINT) ----------
  function defaultLogoSvg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="52" height="52">
      <circle cx="32" cy="32" r="29" fill="none" stroke="#000" stroke-width="2.5"/>
      <circle cx="32" cy="32" r="23" fill="none" stroke="#000" stroke-width="1"/>
      <path d="M32 14 v32 M22 24 h20 M19 38 c3 8 23 8 26 0" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="32" cy="14" r="3" fill="#000"/>
    </svg>`;
  }

  function renderLetterheadsAndSignatures() {
    const m = state.meta;
    const s = state.signatures;
    const docDate = getActiveDocDate();
    const printedAt = formatTimestamp(new Date());

    // Bind text spans
    document.querySelectorAll('[data-bind="vesselName"]').forEach((el) => el.textContent = m.vesselName);
    document.querySelectorAll('[data-bind="flag"]').forEach((el) => el.textContent = m.flag);
    document.querySelectorAll('[data-bind="imo"]').forEach((el) => el.textContent = m.imo);
    document.querySelectorAll('[data-bind="docNumber"]').forEach((el) => el.textContent = m.docNumber);
    document.querySelectorAll('[data-bind="routeFull"]').forEach((el) => el.textContent = `${m.routeFrom} → ${m.routeTo}`);
    document.querySelectorAll('[data-bind="gt"]').forEach((el) => el.textContent = m.gt);
    document.querySelectorAll('[data-bind="callSign"]').forEach((el) => el.textContent = m.callSign);
    document.querySelectorAll('[data-bind="crewCount"]').forEach((el) => el.textContent = state.crew.length);

    // Letterheads with real offline QR code
    document.querySelectorAll('.doc-letterhead').forEach((lh) => {
      const titleTag = lh.dataset.lhTitle || 'OFFICIAL DOC';
      const qrText = `${m.portalUrl}?doc=${encodeURIComponent(titleTag)}&vessel=${encodeURIComponent(m.vesselName)}&no=${encodeURIComponent(m.docNumber)}&date=${encodeURIComponent(docDate)}`;
      const qrSvg = global.AsikeQR ? global.AsikeQR.renderSVG(qrText, 54) : '';
      const logoHtml = s.logo
        ? `<img src="${s.logo}" alt="Logo" />`
        : defaultLogoSvg();
      lh.innerHTML = `
        <div class="lh-logo-cell">${logoHtml}</div>
        <div class="lh-center-cell">
          <div class="lh-company">${escHtml(m.company)}</div>
          <div class="lh-vessel">${escHtml(m.vesselName)} — ${escHtml(m.companyAddress)}</div>
          <div class="lh-meta">IMO: ${escHtml(m.imo)} | Call Sign: ${escHtml(m.callSign)} | Flag: ${escHtml(m.flag)} | GT: ${escHtml(m.gt)} | No. Dok: ${escHtml(m.docNumber)}</div>
        </div>
        <div class="lh-qr-cell">${qrSvg}</div>
      `;
    });

    // Signature blocks
    const masterImg = s.master
      ? `<img src="${s.master}" style="transform:scale(${(s.masterScale || 100) / 100});" alt="Master Sig" />`
      : '';
    const secondImg = s.secondOfficer
      ? `<img src="${s.secondOfficer}" style="transform:scale(${(s.secondScale || 100) / 100});" alt="2/O Sig" />`
      : '';
    const chiefImg = s.chiefOfficer
      ? `<img src="${s.chiefOfficer}" style="transform:scale(${(s.chiefScale || 100) / 100});" alt="C/O Sig" />`
      : '';

    document.querySelectorAll('.doc-sig-footer').forEach((sf) => {
      const type = sf.dataset.sigType || 'standard';
      let cols = '';
      if (type === 'medicine') {
        cols = `
          <div class="sig-col-print">
            <div class="sig-role">Mengetahui / Disetujui Oleh,<br/><strong>NAKHODA (MASTER)</strong></div>
            <div class="sig-img-wrap">${masterImg}</div>
            <div class="sig-line">${escHtml(m.masterName)}</div>
          </div>
          <div class="sig-col-print">
            <div class="sig-role">Diperiksa Oleh,<br/><strong>MUALIM I (CHIEF OFFICER)</strong></div>
            <div class="sig-img-wrap">${chiefImg}</div>
            <div class="sig-line">${escHtml(m.chiefOfficerName)}</div>
          </div>
          <div class="sig-col-print">
            <div class="sig-role">Di Kapal, ${escHtml(docDate)}<br/><strong>MUALIM II (SECOND OFFICER)</strong></div>
            <div class="sig-img-wrap">${secondImg}</div>
            <div class="sig-line">${escHtml(m.secondOfficerName)}</div>
          </div>
        `;
      } else {
        cols = `
          <div class="sig-col-print">
            <div class="sig-role">Mengetahui / Disahkan Oleh,<br/><strong>NAKHODA (MASTER)</strong></div>
            <div class="sig-img-wrap">${masterImg}</div>
            <div class="sig-line">${escHtml(m.masterName)}</div>
          </div>
          <div class="sig-col-print">
            <div class="sig-role">Di Kapal, ${escHtml(docDate)}<br/><strong>DIBUAT OLEH — MUALIM II (2ND OFFICER)</strong></div>
            <div class="sig-img-wrap">${secondImg}</div>
            <div class="sig-line">${escHtml(m.secondOfficerName)}</div>
          </div>
        `;
      }
      sf.innerHTML = `
        <div class="sig-grid-print">${cols}</div>
        <div class="print-dev-credit">Digital Maritime Document System — Developer: ESRON STEPANUS (2/O MV. ASIKE GLOBAL) | Printed: ${escHtml(printedAt)} WIB</div>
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
        <tr><td style="color:var(--text-muted);">Rute & Jarak</td><td><strong style="color:var(--cyan)">${escHtml(m.routeFrom)} → ${escHtml(m.routeTo)}</strong> (${escHtml(m.distanceNm)} NM)</td></tr>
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

    // Vessel Meta Table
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

    // Checklist Table
    const clBody = document.getElementById('clearanceChecklistBody');
    if (clBody) {
      clBody.innerHTML = state.clearanceChecklist.map((row, idx) => `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.code)}" oninput="AsikeApp.updateArr('clearanceChecklist', ${idx}, 'code', this.value)" /></td>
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
          <td><input class="cell-input" ${dis} value="${escHtml(row.pic)}" oninput="AsikeApp.updateArr('clearanceChecklist', ${idx}, 'pic', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.notes)}" oninput="AsikeApp.updateArr('clearanceChecklist', ${idx}, 'notes', this.value)" /></td>
          <td class="edit-only-cell" style="text-align:center;">
            <button class="btn btn-sm btn-danger" onclick="AsikeApp.deleteArr('clearanceChecklist', ${idx})">✕</button>
          </td>
        </tr>
      `).join('');
    }

    // Voyage Memo
    const vmBody = document.getElementById('voyageMemoBody');
    if (vmBody) {
      vmBody.innerHTML = state.voyageMemo.map((row, idx) => `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.port)}" oninput="AsikeApp.updateArr('voyageMemo', ${idx}, 'port', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.arrival)}" oninput="AsikeApp.updateArr('voyageMemo', ${idx}, 'arrival', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.departure)}" oninput="AsikeApp.updateArr('voyageMemo', ${idx}, 'departure', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.cargo)}" oninput="AsikeApp.updateArr('voyageMemo', ${idx}, 'cargo', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.status)}" oninput="AsikeApp.updateArr('voyageMemo', ${idx}, 'status', this.value)" /></td>
          <td class="edit-only-cell" style="text-align:center;">
            <button class="btn btn-sm btn-danger" onclick="AsikeApp.deleteArr('voyageMemo', ${idx})">✕</button>
          </td>
        </tr>
      `).join('');
    }

    // General Nil List
    const nilBody = document.getElementById('nilListBody');
    if (nilBody) {
      nilBody.innerHTML = state.nilList.map((row, idx) => `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.item)}" oninput="AsikeApp.updateArr('nilList', ${idx}, 'item', this.value)" /></td>
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center; font-weight:700;" value="${escHtml(row.declaration)}" oninput="AsikeApp.updateArr('nilList', ${idx}, 'declaration', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(row.remarks)}" oninput="AsikeApp.updateArr('nilList', ${idx}, 'remarks', this.value)" /></td>
        </tr>
      `).join('');
    }

    // MDH
    const mdhBody = document.getElementById('mdhBody');
    if (mdhBody) {
      const md = state.mdh;
      const qs = [
        ['q1_death', '1. Apakah ada kematian di atas kapal selama pelayaran selain kecelakaan?'],
        ['q2_infectious', '2. Apakah terdapat kasus penyakit menular (wabah/karantina) di atas kapal?'],
        ['q3_sick', '3. Apakah jumlah awak kapal yang sakit melebihi kondisi normal?'],
        ['q4_medicalConsult', '4. Apakah ada awak kapal sakit saat ini di atas kapal?'],
        ['q5_sanitary', '5. Apakah ada tindakan sanitasi / karantina khusus selama pelayaran?'],
        ['q6_stowaways', '6. Apakah ditemukan penumpang gelap (stowaways) di atas kapal?'],
        ['q7_sickAnimals', '7. Apakah ada hewan sakit / pembawa penyakit di atas kapal?']
      ];
      mdhBody.innerHTML = `
        <tr>
          <td style="width:25%;"><strong>Pelabuhan Tiba</strong></td>
          <td style="width:25%;"><input class="cell-input" ${dis} value="${escHtml(md.portArrival)}" oninput="AsikeApp.updateMdh('portArrival', this.value)" /></td>
          <td style="width:25%;"><strong>Pelabuhan Terakhir</strong></td>
          <td style="width:25%;"><input class="cell-input" ${dis} value="${escHtml(md.lastPort)}" oninput="AsikeApp.updateMdh('lastPort', this.value)" /></td>
        </tr>
        <tr>
          <td><strong>No. Sertifikat SSCC / SSCEC</strong></td>
          <td><input class="cell-input" ${dis} value="${escHtml(md.derattingCertNo)}" oninput="AsikeApp.updateMdh('derattingCertNo', this.value)" /></td>
          <td><strong>Masa Berlaku SSCEC</strong></td>
          <td><input class="cell-input" ${dis} value="${escHtml(md.derattingIssued)} s/d ${escHtml(md.derattingExpiry)}" disabled /></td>
        </tr>
        <tr><th colspan="3" style="text-align:left; background:#0f1a30; padding:6px;">PERTANYAAN KESEHATAN MARITIM (HEALTH QUESTIONS)</th><th style="text-align:center; background:#0f1a30; padding:6px;">JAWABAN</th></tr>
        ${qs.map(([k, qText]) => `
          <tr>
            <td colspan="3">${qText}</td>
            <td style="text-align:center;">
              ${isUnlocked
                ? `<select class="cell-input" style="text-align:center;" onchange="AsikeApp.updateMdh('${k}', this.value)">
                    <option value="NO" ${md[k] === 'NO' ? 'selected' : ''}>NO (TIDAK)</option>
                    <option value="YES" ${md[k] === 'YES' ? 'selected' : ''}>YES (YA)</option>
                  </select>`
                : `<strong>${escHtml(md[k])}</strong>`
              }
            </td>
          </tr>
        `).join('')}
      `;
    }

    // Vaccination List (Auto-synced from Crew List)
    const vacBody = document.getElementById('vaccineListBody');
    if (vacBody) {
      vacBody.innerHTML = state.crew.map((c, idx) => `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><strong>${escHtml(c.name)}</strong></td>
          <td>${escHtml(c.rank)}</td>
          <td style="text-align:center;">${escHtml(c.seamanBook)}</td>
          <td style="text-align:center;">${escHtml(c.nat)}</td>
          <td><input class="cell-input" ${dis} value="${escHtml(c.vaccineStatus || 'COMPLETE')}" oninput="AsikeApp.updateArr('crew', ${idx}, 'vaccineStatus', this.value)" /></td>
        </tr>
      `).join('');
    }
  }

  // ---------- RENDER MEDICINES & USAGE LOGS ----------
  function renderMedicines() {
    const dis = isUnlocked ? '' : 'disabled';
    const q = ((document.getElementById('medSearch') || {}).value || '').trim().toLowerCase();
    const tbody = document.getElementById('medicinesBody');
    if (tbody) {
      tbody.innerHTML = state.medicines.map((m, idx) => {
        if (q && !(m.name + ' ' + m.category + ' ' + m.notes).toLowerCase().includes(q)) return '';
        const low = Number(m.stock) <= Number(m.minStock);
        const expDays = daysUntil(m.exp);
        const statusBadge = expDays <= 0
          ? `<span class="pill pill-danger">EXPIRED</span>`
          : (low ? `<span class="pill pill-warn">STOK MENIPIS</span>` : `<span class="pill pill-ok">AMAN</span>`);
        return `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td><input class="cell-input" ${dis} style="font-weight:700;" value="${escHtml(m.name)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'name', this.value)" /></td>
            <td><input class="cell-input" ${dis} value="${escHtml(m.category)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'category', this.value)" /></td>
            <td><input class="cell-input" ${dis} value="${escHtml(m.form)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'form', this.value)" /></td>
            <td style="text-align:center;"><input type="number" class="cell-input" ${dis} style="text-align:center; font-weight:700;" value="${escHtml(m.stock)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'stock', Number(this.value))" /></td>
            <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(m.unit)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'unit', this.value)" /></td>
            <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(m.exp)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'exp', this.value)" /></td>
            <td>
              <input class="cell-input" ${dis} value="${escHtml(m.notes)}" oninput="AsikeApp.updateArr('medicines', ${idx}, 'notes', this.value)" />
              <div class="no-print" style="margin-top:2px;">${statusBadge}</div>
            </td>
            <td class="edit-only-cell" style="text-align:center;">
              <button class="btn btn-sm btn-danger" onclick="AsikeApp.deleteArr('medicines', ${idx})">✕</button>
            </td>
          </tr>
        `;
      }).join('');
    }

    // Dropdowns for Medicine Usage Log
    const cSel = document.getElementById('logCrewSelect');
    if (cSel) {
      cSel.innerHTML = state.crew.map((c) => `<option value="${escHtml(c.name)}">${escHtml(c.name)} (${escHtml(c.rank)})</option>`).join('');
    }
    const mSel = document.getElementById('logMedSelect');
    if (mSel) {
      mSel.innerHTML = state.medicines.map((m, i) => `<option value="${i}">${escHtml(m.name)} (Stok: ${m.stock} ${escHtml(m.unit)})</option>`).join('');
    }

    const logBody = document.getElementById('medLogsBody');
    if (logBody) {
      logBody.innerHTML = state.medicineLogs.map((l, idx) => `
        <tr>
          <td>${escHtml(l.date)}</td>
          <td><strong>${escHtml(l.crewName)}</strong></td>
          <td>${escHtml(l.medName)}</td>
          <td style="text-align:center;">${escHtml(l.qty)} ${escHtml(l.unit)}</td>
          <td>${escHtml(l.complaint)}</td>
          <td>${escHtml(l.officer)}</td>
          <td class="edit-only-cell" style="text-align:center;">
            <button class="btn btn-sm btn-danger" onclick="AsikeApp.deleteArr('medicineLogs', ${idx})">✕</button>
          </td>
        </tr>
      `).join('');
    }
  }

  function recordMedicineUsage() {
    if (!isUnlocked) return showToast('Buka Password 301298 terlebih dahulu!', true);
    const crewName = (document.getElementById('logCrewSelect') || {}).value;
    const medIdx = Number((document.getElementById('logMedSelect') || {}).value);
    const qty = Math.max(1, Number((document.getElementById('logMedQty') || {}).value) || 1);
    const complaint = ((document.getElementById('logMedComplaint') || {}).value || '').trim() || 'Pemakaian rutin';

    const med = state.medicines[medIdx];
    if (!med) return;
    med.stock = Math.max(0, Number(med.stock) - qty);
    state.medicineLogs.unshift({
      id: 'ml_' + Date.now(),
      date: formatTimestamp(new Date()).slice(0, 16),
      crewName,
      medName: med.name,
      qty,
      unit: med.unit,
      complaint,
      officer: state.meta.secondOfficerName
    });
    const compEl = document.getElementById('logMedComplaint');
    if (compEl) compEl.value = '';
    saveState();
    renderMedicines();
    showToast(`💊 Pemakaian ${med.name} (${qty} ${med.unit}) dicatat. Stok tersisa: ${med.stock}`);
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
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(c.dob)}" oninput="AsikeApp.updateCrewField(${idx}, 'dob', this.value)" /></td>
          <td><input class="cell-input" ${dis} value="${escHtml(c.pob)}" oninput="AsikeApp.updateCrewField(${idx}, 'pob', this.value)" /></td>
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center; font-weight:700;" value="${escHtml(c.seamanBook)}" oninput="AsikeApp.updateCrewField(${idx}, 'seamanBook', this.value)" /></td>
          <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(c.signOn)}" oninput="AsikeApp.updateCrewField(${idx}, 'signOn', this.value)" /></td>
          <td class="edit-only-cell" style="text-align:center;">
            <button class="btn btn-sm btn-danger" onclick="AsikeApp.deleteArr('crew', ${idx})">✕</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // ---------- RENDER DOKUMEN CREW ASIKE ----------
  function datePillClass(dateStr) {
    const d = daysUntil(dateStr);
    if (d === 9999) return '';
    if (d <= 0) return 'color:var(--crimson); font-weight:700;';
    if (d <= 90) return 'color:var(--amber); font-weight:700;';
    return 'color:var(--emerald);';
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
            <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(c.seamanBook)}" oninput="AsikeApp.updateCrewField(${idx}, 'seamanBook', this.value)" /></td>
            <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center; ${datePillClass(c.sbExp)}" value="${escHtml(c.sbExp)}" oninput="AsikeApp.updateCrewField(${idx}, 'sbExp', this.value)" /></td>
            <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center;" value="${escHtml(c.cocType)}" oninput="AsikeApp.updateCrewField(${idx}, 'cocType', this.value)" /></td>
            <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center; ${datePillClass(c.cocExp)}" value="${escHtml(c.cocExp)}" oninput="AsikeApp.updateCrewField(${idx}, 'cocExp', this.value)" /></td>
            <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center; ${datePillClass(c.coeExp)}" value="${escHtml(c.coeExp)}" oninput="AsikeApp.updateCrewField(${idx}, 'coeExp', this.value)" /></td>
            <td style="text-align:center;"><input class="cell-input" ${dis} style="text-align:center; ${datePillClass(c.bstExp)}" value="${escHtml(c.bstExp)}" oninput="AsikeApp.updateCrewField(${idx}, 'bstExp', this.value)" /></td>
            <td>
              <input class="cell-input" ${dis} value="${escHtml(c.ratingCert)}" oninput="AsikeApp.updateCrewField(${idx}, 'ratingCert', this.value)" />
              <div style="margin-top:2px;">${overallBadge}</div>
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
    const setPrev = (id, src, fallback) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = src ? `<img src="${src}" alt="Preview" />` : `<span style="color:#666; font-size:12px;">${fallback}</span>`;
    };
    setPrev('prevSigMaster', s.master, 'Belum ada TTD Master');
    setPrev('prevSigSecond', s.secondOfficer, 'Belum ada TTD Mualim II');
    setPrev('prevSigChief', s.chiefOfficer, 'Belum ada TTD Mualim I');
    setPrev('prevSigLogo', s.logo, 'Menggunakan Emblem Default MSAL');

    const sm = document.getElementById('scaleMaster'); if (sm) sm.value = s.masterScale || 100;
    const ss = document.getElementById('scaleSecond'); if (ss) ss.value = s.secondScale || 100;
    const sc = document.getElementById('scaleChief');  if (sc) sc.value = s.chiefScale || 100;

    const cd = document.getElementById('sysCustomDate');
    const pu = document.getElementById('sysPortalUrl');
    const nt = document.getElementById('sysNoticeText');
    if (cd) { cd.value = state.meta.customDateOverride || ''; cd.disabled = !isUnlocked; }
    if (pu) { pu.value = state.meta.portalUrl || ''; pu.disabled = !isUnlocked; }
    if (nt) { nt.value = state.meta.noticeText || ''; nt.disabled = !isUnlocked; }

    renderSecurityLogs();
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

  function updateMdh(key, val) {
    if (!isUnlocked) return;
    state.mdh[key] = val;
    saveState();
  }

  function updateArr(arrName, idx, key, val) {
    if (!isUnlocked) return;
    if (state[arrName] && state[arrName][idx]) {
      state[arrName][idx][key] = val;
      saveState();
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
    if (!confirm('Hapus baris ini?')) return;
    state[arrName].splice(idx, 1);
    saveState();
    renderAll();
    showToast('Baris berhasil dihapus & auto-saved.');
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
    if (!isUnlocked) return showToast('Buka PIN 301298 dulu!', true);
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        const maxW = 420;
        const scale = Math.min(1, maxW / img.width);
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.width * scale);
        cv.height = Math.round(img.height * scale);
        const ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        state.signatures[slot] = cv.toDataURL('image/png');
        saveState();
        renderSystemSettings();
        renderLetterheadsAndSignatures();
        showToast('🖋️ Gambar berhasil diupload & tersimpan otomatis!');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function updateSigScale(slot, val) {
    if (!isUnlocked) return;
    const map = { master: 'masterScale', secondOfficer: 'secondScale', chiefOfficer: 'chiefScale' };
    state.signatures[map[slot]] = Number(val) || 100;
    saveState(true);
    renderLetterheadsAndSignatures();
  }

  function clearSig(slot) {
    if (!isUnlocked) return;
    state.signatures[slot] = '';
    saveState();
    renderSystemSettings();
    renderLetterheadsAndSignatures();
    showToast('Tanda tangan / logo dihapus.');
  }

  function initDrawPad() {
    const canvas = document.getElementById('sigDrawCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = '#0b1d51';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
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
    showToast('✍️ Tanda tangan dari kanvas tersimpan otomatis!');
  }

  // ---------- PRINT CONTROLLER (ZERO-SPLIT A4) ----------
  function printCurrentDoc() {
    if (['dashboard', 'wabot', 'system'].includes(currentModule)) {
      switchModule('crewlist');
      showToast('Membuka Crew List untuk cetak dokumen resmi A4...');
    }
    renderLetterheadsAndSignatures();
    document.body.dataset.printMode = 'single';
    setTimeout(() => window.print(), 120);
  }

  function printAllBundle() {
    renderLetterheadsAndSignatures();
    document.body.dataset.printMode = 'all';
    setTimeout(() => window.print(), 150);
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
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        state = loadState();
        renderAll();
        showToast('⬆️ Backup data berhasil direstore & auto-saved!');
      } catch (e) {
        showToast('Gagal restore file JSON: ' + e.message, true);
      }
    };
    reader.readAsText(file);
  }

  function resetFactoryData() {
    if (!isUnlocked) return;
    if (!confirm('Reset seluruh data kapal ke pengaturan awal default (21 Crew, 24 Obat, Clearance Padang)?')) return;
    localStorage.removeItem(STORAGE_KEY);
    state = loadState();
    addSecurityLog('FACTORY_RESET', 'OK', 'Data direset ke default MV. ASIKE GLOBAL');
    saveState();
    renderAll();
    showToast('♻️ Data berhasil dikembalikan ke bawaan awal.');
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
    if (global.AsikeWABot) global.AsikeWABot.refresh();
  }

  // ---------- BOOTSTRAP ----------
  document.addEventListener('DOMContentLoaded', function () {
    state = loadState();
    startRealtimeClock();
    initDrawPad();
    renderAll();
  });

  // Expose Public API
  global.AsikeApp = {
    getState: () => state,
    isUnlocked: () => isUnlocked,
    saveState,
    showToast,
    daysUntil,
    computeAlerts,
    escHtml,
    toggleSidebar,
    switchModule,
    switchClearanceTab,
    handleAuthClick,
    closeAuthModal,
    verifyPin,
    updateMetaField,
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
    clearSig,
    clearCanvas,
    saveCanvasTo,
    printCurrentDoc,
    printAllBundle,
    exportBackupJSON,
    importBackupJSON,
    resetFactoryData
  };
})(window);
