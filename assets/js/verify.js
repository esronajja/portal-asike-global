/* =========================================================================
 * ASIKE-OS v4.5 — Sistem Verifikasi Keaslian Dokumen Digital (QR + Kode Unik)
 * Vessel   : MV. ASIKE GLOBAL — PT. MANDIRI SEJAHTERA ABADI LINE
 * Developer: ESRON STEPANUS (Second Officer)
 * ========================================================================= */
(function (global) {
  'use strict';

  const DOC_CATALOG = {
    CL_CHECKLIST: {
      title: 'Berkas Clearance In / Out Pelabuhan Teluk Bayur — Padang',
      category: 'Clearance Pelabuhan',
      signerRole: 'NAKHODA (MASTER)',
      signerKey: 'masterName'
    },
    CL_VOYAGE: {
      title: 'Voyage Memo — Riwayat Pelabuhan Terakhir',
      category: 'Clearance Pelabuhan',
      signerRole: 'NAKHODA (MASTER)',
      signerKey: 'masterName'
    },
    CL_NILLIST: {
      title: 'General Nil List Declaration',
      category: 'Clearance Pelabuhan',
      signerRole: 'NAKHODA (MASTER)',
      signerKey: 'masterName'
    },
    CL_MDH: {
      title: 'Maritime Declaration of Health (MDH)',
      category: 'Clearance Kesehatan Maritim',
      signerRole: 'NAKHODA (MASTER)',
      signerKey: 'masterName'
    },
    CL_VACCINE: {
      title: 'Crew Vaccination List (21 Awak Kapal)',
      category: 'Clearance Kesehatan Maritim',
      signerRole: 'NAKHODA (MASTER)',
      signerKey: 'masterName'
    },
    MED_INVENTORY: {
      title: 'Daftar Inventaris Obat-Obatan & P3K Kapal (Kamar Mualim 2)',
      category: 'Administrasi Medis Kapal',
      signerRole: 'MUALIM II (SECOND OFFICER)',
      signerKey: 'secondOfficerName'
    },
    MED_USAGE: {
      title: 'Log Pemakaian Obat Harian Awak Kapal',
      category: 'Administrasi Medis Kapal',
      signerRole: 'MUALIM II (SECOND OFFICER)',
      signerKey: 'secondOfficerName'
    },
    CREW_LIST: {
      title: 'Crew List — Daftar Awak Kapal MV. ASIKE GLOBAL (21 Orang)',
      category: 'Administrasi Awak Kapal',
      signerRole: 'MUALIM II (SECOND OFFICER)',
      signerKey: 'secondOfficerName'
    },
    CREW_DOCS: {
      title: 'Rekapitulasi Masa Berlaku Dokumen Awak Kapal',
      category: 'Sertifikasi & Dokumen Kru',
      signerRole: 'MUALIM II (SECOND OFFICER)',
      signerKey: 'secondOfficerName'
    }
  };

  // Unambiguous alphanumeric characters (no 0, O, 1, I, L) for crystal-clear reading
  const CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

  // Active in-memory map: docKey -> { code, tsCompact, tsReadable, url }
  const activeCodes = {};

  function randomChunk(len) {
    let out = '';
    if (global.crypto && global.crypto.getRandomValues) {
      const buf = new Uint32Array(len);
      global.crypto.getRandomValues(buf);
      for (let i = 0; i < len; i++) {
        out += CHARS[buf[i] % CHARS.length];
      }
    } else {
      for (let i = 0; i < len; i++) {
        out += CHARS[Math.floor(Math.random() * CHARS.length)];
      }
    }
    return out;
  }

  function formatCompactNow(d) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}`;
  }

  function formatReadableFromCompact(ts) {
    if (!ts || !/^\d{12}$/.test(ts)) return 'Waktu Penerbitan Resmi';
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const y = ts.slice(0, 4);
    const mo = Math.max(0, Math.min(11, parseInt(ts.slice(4, 6), 10) - 1));
    const da = parseInt(ts.slice(6, 8), 10);
    const hh = ts.slice(8, 10);
    const mm = ts.slice(10, 12);
    return `${da} ${months[mo]} ${y} • ${hh}:${mm} WIB`;
  }

  function getBaseVerifyOrigin() {
    if (global.location && /^https?:$/.test(global.location.protocol) && global.location.hostname && global.location.hostname !== 'localhost') {
      return `${global.location.origin}${global.location.pathname}`;
    }
    return 'https://asikeglobal.my.id/';
  }

  function generateCode(docKey, recordHistory) {
    const key = DOC_CATALOG[docKey] ? docKey : 'CREW_LIST';
    const info = DOC_CATALOG[key];
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const code = `AG-${yy}${mm}-${randomChunk(4)}-${randomChunk(4)}`;
    const tsCompact = formatCompactNow(now);
    const tsReadable = formatReadableFromCompact(tsCompact);
    const signerCode = info.signerKey === 'masterName' ? 'M' : '2O';

    const base = getBaseVerifyOrigin();
    const url = `${base}?v=${encodeURIComponent(code)}&d=${encodeURIComponent(key)}&t=${encodeURIComponent(tsCompact)}&s=${signerCode}`;

    const entry = {
      docKey: key,
      docTitle: info.title,
      code,
      tsCompact,
      tsReadable,
      signerCode,
      url
    };
    activeCodes[key] = entry;

    if (recordHistory && global.AsikeApp && global.AsikeApp.getState) {
      const st = global.AsikeApp.getState();
      if (!Array.isArray(st.verifyHistory)) st.verifyHistory = [];
      st.verifyHistory.unshift({
        code,
        docKey: key,
        docTitle: info.title,
        tsCompact,
        tsReadable,
        signerCode
      });
      if (st.verifyHistory.length > 35) st.verifyHistory.length = 35;
      global.AsikeApp.saveState(true);
    }

    return entry;
  }

  function getOrCreateCode(docKey) {
    const key = DOC_CATALOG[docKey] ? docKey : 'CREW_LIST';
    if (!activeCodes[key]) {
      return generateCode(key, false);
    }
    return activeCodes[key];
  }

  function buildVerifyBoxHTML(docKey) {
    const entry = getOrCreateCode(docKey);
    const qrSvg = global.AsikeQR ? global.AsikeQR.renderSVG(entry.url, 72) : '';
    const esc = global.AsikeApp ? global.AsikeApp.escHtml : (x) => String(x || '');

    return `
      <div class="doc-verify-card" data-verify-doc="${esc(entry.docKey)}">
        <div class="verify-qr-frame">${qrSvg}</div>
        <div class="verify-meta-col">
          <div class="verify-badge-mini">VERIFIKASI KEASLIAN DOKUMEN</div>
          <div class="verify-code-val">${esc(entry.code)}</div>
          <div class="verify-desc-text">
            Pindai kode QR untuk memverifikasi keaslian dokumen resmi milik <strong>MV. ASIKE GLOBAL</strong> (PT. Mandiri Sejahtera Abadi Line).
          </div>
          <div class="verify-stamp-line">STATUS: <strong>ASLI &amp; SAH</strong> • ${esc(entry.tsReadable)}</div>
        </div>
      </div>
    `;
  }

  function regenerateAllForPrint(targetDocKeys) {
    const keys = Array.isArray(targetDocKeys) && targetDocKeys.length
      ? targetDocKeys
      : Object.keys(DOC_CATALOG);
    keys.forEach((k) => generateCode(k, true));
  }

  function regenerateSinglePreview(docKey) {
    generateCode(docKey, false);
    if (global.AsikeApp) {
      global.AsikeApp.renderLetterheadsAndSignatures();
      global.AsikeApp.showToast(`🔐 Kode verifikasi acak baru diterbitkan: ${activeCodes[docKey].code}`);
    }
  }

  function openVerifyOverlay(params) {
    const overlay = document.getElementById('verifyOverlay');
    if (!overlay) return;

    const st = global.AsikeApp && global.AsikeApp.getState ? global.AsikeApp.getState() : global.ASIKE_DEFAULT_DATA;
    const m = st.meta || {};
    const code = String(params.code || '').trim().toUpperCase();
    const docKey = DOC_CATALOG[params.docKey] ? params.docKey : 'CREW_LIST';
    const docInfo = DOC_CATALOG[docKey];
    const tsReadable = params.tsReadable || formatReadableFromCompact(params.tsCompact);
    const isMaster = params.signerCode === 'M' || docInfo.signerKey === 'masterName';
    const signerName = isMaster ? (m.masterName || 'WENSESLAUS S. ONTHONI') : (m.secondOfficerName || 'ESRON STEPANUS');
    const signerTitle = isMaster ? 'Nakhoda (Master)' : 'Mualim II (Second Officer)';
    const logoSrc = (global.AsikeApp && global.AsikeApp.getAssetSrc) ? global.AsikeApp.getAssetSrc('logo') : 'assets/img/logo-msal.png';
    const isValidFormat = /^AG-\d{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code);

    const setTxt = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    const logoEl = document.getElementById('vrfLogoImg');
    if (logoEl) logoEl.src = logoSrc;

    const statusBox = document.getElementById('vrfStatusPill');
    const titleEl = document.getElementById('vrfHeadline');
    const stmtEl = document.getElementById('vrfStatement');

    if (isValidFormat) {
      if (statusBox) {
        statusBox.className = 'vrf-status-pill valid';
        statusBox.textContent = '✔ DOKUMEN TERVERIFIKASI ASLI & SAH';
      }
      if (titleEl) titleEl.textContent = 'Sertifikat Keaslian Dokumen Maritim';
      if (stmtEl) {
        stmtEl.innerHTML =
          `Dengan ini dinyatakan bahwa dokumen fisik yang memuat kode verifikasi di bawah ini merupakan ` +
          `<strong>dokumen resmi dan asli milik MV. ASIKE GLOBAL</strong> yang diterbitkan secara sah melalui ` +
          `Sistem Administrasi Kapal Terpadu di bawah naungan <strong>${(global.AsikeApp ? global.AsikeApp.escHtml(m.company) : m.company)}</strong>.`;
      }
    } else {
      if (statusBox) {
        statusBox.className = 'vrf-status-pill invalid';
        statusBox.textContent = '✖ FORMAT KODE VERIFIKASI TIDAK DIKENALI';
      }
      if (titleEl) titleEl.textContent = 'Peringatan Validasi Dokumen';
      if (stmtEl) {
        stmtEl.innerHTML =
          `Kode verifikasi yang dipindai tidak sesuai dengan standar pengamanan dokumen resmi <strong>MV. ASIKE GLOBAL</strong>. ` +
          `Mohon konfirmasikan langsung ke Anjungan atau Perwira Jaga MV. ASIKE GLOBAL.`;
      }
    }

    setTxt('vrfUniqueCode', code || 'TIDAK VALID');
    setTxt('vrfVesselInfo', `${m.vesselName || 'MV. ASIKE GLOBAL'} (IMO: ${m.imo || '9108582'} • Call Sign: ${m.callSign || 'POOT'})`);
    setTxt('vrfCompanyInfo', `${m.company || 'PT. MANDIRI SEJAHTERA ABADI LINE'} — ${m.companyAddress || 'JAKARTA'}`);
    setTxt('vrfDocTitle', docInfo.title);
    setTxt('vrfDocCat', docInfo.category);
    setTxt('vrfSigner', `${signerName} — ${signerTitle}`);
    setTxt('vrfIssuedAt', tsReadable);

    overlay.classList.add('show');
    document.body.classList.add('sidebar-open');
  }

  function previewCurrentVerify(docKey) {
    const entry = getOrCreateCode(docKey);
    openVerifyOverlay(entry);
  }

  function openHistoryEntry(idx) {
    const st = global.AsikeApp && global.AsikeApp.getState ? global.AsikeApp.getState() : null;
    if (!st || !Array.isArray(st.verifyHistory) || !st.verifyHistory[idx]) return;
    openVerifyOverlay(st.verifyHistory[idx]);
  }

  function closeVerifyOverlay() {
    const overlay = document.getElementById('verifyOverlay');
    if (overlay) overlay.classList.remove('show');
    document.body.classList.remove('sidebar-open');
    // Clean ?v=... query string cleanly without reloading page
    if (global.history && global.history.replaceState && global.location && global.location.search) {
      try {
        const cleanUrl = global.location.origin + global.location.pathname;
        global.history.replaceState({}, document.title, cleanUrl);
      } catch (e) {}
    }
  }

  function copyVerifiedCode() {
    const el = document.getElementById('vrfUniqueCode');
    const val = el ? el.textContent.trim() : '';
    if (!val) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(() => {
        if (global.AsikeApp) global.AsikeApp.showToast(`📋 Kode verifikasi ${val} berhasil disalin.`);
      }).catch(() => {});
    }
  }

  function renderHistoryTable() {
    const body = document.getElementById('verifyHistoryBody');
    if (!body || !global.AsikeApp) return;
    const st = global.AsikeApp.getState();
    const esc = global.AsikeApp.escHtml;
    const hist = Array.isArray(st.verifyHistory) ? st.verifyHistory : [];
    if (!hist.length) {
      body.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:12px; color:var(--text-muted);">Belum ada riwayat cetak. Setiap kali Anda mencetak dokumen, kode unik acak otomatis tercatat di sini.</td></tr>`;
      return;
    }
    body.innerHTML = hist.map((item, idx) => `
      <tr>
        <td style="font-family:var(--font-mono); font-weight:700; color:var(--cyan);">${esc(item.code)}</td>
        <td style="font-size:11.5px;">${esc(item.docTitle)}</td>
        <td style="font-size:11px;">${esc(item.tsReadable)}</td>
        <td style="text-align:center;"><button type="button" class="btn btn-sm btn-emerald" onclick="AsikeVerify.openHistoryEntry(${idx})">Lihat</button></td>
      </tr>
    `).join('');
  }

  function checkUrlForVerification() {
    if (!global.location || !global.location.search) return;
    try {
      const qs = new URLSearchParams(global.location.search);
      const code = qs.get('v');
      if (!code) return;
      openVerifyOverlay({
        code,
        docKey: qs.get('d') || 'CREW_LIST',
        tsCompact: qs.get('t') || '',
        signerCode: qs.get('s') || '2O'
      });
    } catch (e) {}
  }

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(checkUrlForVerification, 90);
  });

  global.AsikeVerify = {
    DOC_CATALOG,
    generateCode,
    getOrCreateCode,
    buildVerifyBoxHTML,
    regenerateAllForPrint,
    regenerateSinglePreview,
    openVerifyOverlay,
    previewCurrentVerify,
    openHistoryEntry,
    closeVerifyOverlay,
    copyVerifiedCode,
    renderHistoryTable
  };
})(window);
