/* =========================================================================
 * ASIKE-OS v4.6 — Sistem Verifikasi Keaslian Dokumen Kriptografi SHA-256
 * - Kode Unik Acak + Checksum Internal (AG-YYMM-XXXX-XXXX-CCCC)
 * - Tanda Tangan Digital SHA-256 Anti-Manipulasi pada Tautan QR (?k=...)
 * - Sertifikat Keaslian Profesional Modern (Non-Linux)
 * Developer: ESRON STEPANUS (Second Officer — MV. ASIKE GLOBAL)
 * ========================================================================= */
(function (global) {
  'use strict';

  const DOC_CATALOG = {
    CL_CHECKLIST: {
      title: 'Berkas Clearance In / Out Pelabuhan Teluk Bayur — Padang',
      category: 'Clearance Pelabuhan',
      signerRole: 'Nakhoda (Master)',
      signerKey: 'masterName'
    },
    CL_VOYAGE: {
      title: 'Voyage Memo — Riwayat Pelabuhan Terakhir',
      category: 'Clearance Pelabuhan',
      signerRole: 'Nakhoda (Master)',
      signerKey: 'masterName'
    },
    CL_NILLIST: {
      title: 'General Nil List Declaration',
      category: 'Clearance Pelabuhan',
      signerRole: 'Nakhoda (Master)',
      signerKey: 'masterName'
    },
    CL_MDH: {
      title: 'Maritime Declaration of Health (MDH)',
      category: 'Clearance Kesehatan Maritim',
      signerRole: 'Nakhoda (Master)',
      signerKey: 'masterName'
    },
    CL_VACCINE: {
      title: 'Crew Vaccination List (21 Awak Kapal)',
      category: 'Clearance Kesehatan Maritim',
      signerRole: 'Nakhoda (Master)',
      signerKey: 'masterName'
    },
    MED_INVENTORY: {
      title: 'Daftar Inventaris Obat-Obatan & P3K Kapal (Kamar Mualim 2)',
      category: 'Administrasi Medis Kapal',
      signerRole: 'Mualim II (Second Officer)',
      signerKey: 'secondOfficerName'
    },
    MED_USAGE: {
      title: 'Log Pemakaian Obat Harian Awak Kapal',
      category: 'Administrasi Medis Kapal',
      signerRole: 'Mualim II (Second Officer)',
      signerKey: 'secondOfficerName'
    },
    CREW_LIST: {
      title: 'Crew List — Daftar Awak Kapal MV. ASIKE GLOBAL (21 Orang)',
      category: 'Administrasi Awak Kapal',
      signerRole: 'Mualim II (Second Officer)',
      signerKey: 'secondOfficerName'
    },
    CREW_DOCS: {
      title: 'Rekapitulasi Masa Berlaku Dokumen Awak Kapal',
      category: 'Sertifikasi & Dokumen Kru',
      signerRole: 'Mualim II (Second Officer)',
      signerKey: 'secondOfficerName'
    }
  };

  const CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  const activeCodes = {};

  function randomChunk(len) {
    let out = '';
    if (global.crypto && global.crypto.getRandomValues) {
      const buf = new Uint32Array(len);
      global.crypto.getRandomValues(buf);
      for (let i = 0; i < len; i++) out += CHARS[buf[i] % CHARS.length];
    } else {
      for (let i = 0; i < len; i++) out += CHARS[Math.floor(Math.random() * CHARS.length)];
    }
    return out;
  }

  function formatCompactNow(d) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}`;
  }

  function formatReadableFromCompact(ts) {
    if (!ts || !/^\d{12}$/.test(ts)) return 'Terverifikasi Sesuai Kode Unik';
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
      return `https://${global.location.host}${global.location.pathname}`;
    }
    return 'https://asikeglobal.my.id/';
  }

  function generateCode(docKey, recordHistory) {
    const key = DOC_CATALOG[docKey] ? docKey : 'CREW_LIST';
    const info = DOC_CATALOG[key];
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const codeBase = `AG-${yy}${mm}-${randomChunk(4)}-${randomChunk(4)}`;
    const chk = global.AsikeSecurity ? global.AsikeSecurity.computeCodeChecksum(codeBase, key) : '0000';
    const code = `${codeBase}-${chk}`;

    const tsCompact = formatCompactNow(now);
    const tsReadable = formatReadableFromCompact(tsCompact);
    const signerCode = info.signerKey === 'masterName' ? 'M' : '2O';
    const rawPlace = (global.AsikeGeo && global.AsikeGeo.getActiveDocPlace) ? global.AsikeGeo.getActiveDocPlace() : 'Di Kapal';
    const place = String(rawPlace || 'Di Kapal').trim().slice(0, 32);

    const sig = global.AsikeSecurity
      ? global.AsikeSecurity.signDocumentPayload({ code, docKey: key, tsCompact, signerCode, place })
      : '';

    const base = getBaseVerifyOrigin();
    const url = `${base}?v=${encodeURIComponent(code)}&d=${encodeURIComponent(key)}&t=${encodeURIComponent(tsCompact)}&s=${signerCode}&p=${encodeURIComponent(place)}&k=${encodeURIComponent(sig)}`;

    const entry = {
      docKey: key,
      docTitle: info.title,
      code,
      tsCompact,
      tsReadable,
      signerCode,
      place,
      sig,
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
        signerCode,
        place,
        sig
      });
      if (st.verifyHistory.length > 40) st.verifyHistory.length = 40;
      global.AsikeApp.saveState(true);
    }

    return entry;
  }

  function getOrCreateCode(docKey) {
    const key = DOC_CATALOG[docKey] ? docKey : 'CREW_LIST';
    if (!activeCodes[key]) return generateCode(key, false);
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
          <div class="verify-badge-mini">VERIFIKASI KEASLIAN DOKUMEN • SHA-256</div>
          <div class="verify-code-val">${esc(entry.code)}</div>
          <div class="verify-desc-text">
            Pindai kode QR untuk memastikan keaslian dokumen resmi milik <strong>MV. ASIKE GLOBAL</strong> (PT. Mandiri Sejahtera Abadi Line).
          </div>
          <div class="verify-stamp-line">STATUS: <strong>TERSEGEL DIGITAL</strong> • ${esc(entry.tsReadable)}</div>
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
    const e = generateCode(docKey, false);
    if (global.AsikeApp) {
      global.AsikeApp.renderLetterheadsAndSignatures();
      global.AsikeApp.showToast(`🔐 Kode unik kriptografi baru: ${e.code}`);
    }
  }

  function openVerifyOverlay(params) {
    const overlay = document.getElementById('verifyOverlay');
    if (!overlay) return;

    const st = global.AsikeApp && global.AsikeApp.getState ? global.AsikeApp.getState() : global.ASIKE_DEFAULT_DATA;
    const m = st.meta || {};
    const esc = global.AsikeApp ? global.AsikeApp.escHtml : (x) => String(x || '');

    const code = String(params.code || '').trim().toUpperCase();
    const docKey = DOC_CATALOG[params.docKey] ? params.docKey : 'CREW_LIST';
    const docInfo = DOC_CATALOG[docKey];
    const tsReadable = params.tsReadable || formatReadableFromCompact(params.tsCompact);
    const place = String(params.place || 'Di Kapal').trim();
    const isMaster = params.signerCode === 'M' || docInfo.signerKey === 'masterName';
    const signerName = isMaster ? (m.masterName || 'WENSESLAUS S. ONTHONI') : (m.secondOfficerName || 'ESRON STEPANUS');
    const signerTitle = isMaster ? 'Nakhoda (Master)' : 'Mualim II (Second Officer)';
    const logoSrc = (global.AsikeApp && global.AsikeApp.getAssetSrc) ? global.AsikeApp.getAssetSrc('logo') : 'assets/img/logo-msal.png';

    const check = global.AsikeSecurity
      ? global.AsikeSecurity.verifyDocumentPayload({
          code,
          docKey,
          tsCompact: params.tsCompact || '',
          signerCode: params.signerCode || '',
          place: params.place || '',
          sig: params.sig || ''
        })
      : { valid: false, level: 'INVALID_FORMAT', reason: 'Modul keamanan belum termuat.' };

    const setTxt = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    const logoEl = document.getElementById('vrfLogoImg');
    if (logoEl) logoEl.src = logoSrc;

    const bannerEl = document.getElementById('vrfStatusBanner');
    const badgeEl = document.getElementById('vrfStatusBadge');
    const titleEl = document.getElementById('vrfHeadline');
    const stmtEl = document.getElementById('vrfStatement');
    const cryptoEl = document.getElementById('vrfCryptoStatus');
    const sealEl = document.getElementById('vrfSealStatus');

    if (check.valid) {
      if (bannerEl) bannerEl.className = 'cert-status-banner is-valid';
      if (badgeEl) badgeEl.textContent = check.level === 'CRYPTO_VERIFIED'
        ? 'TERVERIFIKASI ASLI & SAH • SEGEL KRIPTOGRAFI SHA-256'
        : 'KODE DOKUMEN TERVERIFIKASI VALID';
      if (titleEl) titleEl.textContent = 'Sertifikat Keaslian Dokumen Resmi';
      if (stmtEl) {
        stmtEl.innerHTML =
          `Dokumen maritim yang memuat kode verifikasi di bawah ini dinyatakan <strong>ASLI, SAH, dan TERCATAT</strong> ` +
          `sebagai dokumen resmi milik <strong>${esc(m.vesselName || 'MV. ASIKE GLOBAL')}</strong> di bawah pengelolaan ` +
          `<strong>${esc(m.company || 'PT. MANDIRI SEJAHTERA ABADI LINE')}</strong>.`;
      }
      if (cryptoEl) {
        cryptoEl.textContent = check.level === 'CRYPTO_VERIFIED'
          ? `LULUS SHA-256 (Segel: ${check.signature})`
          : `Checksum Kode Valid (${check.signature})`;
      }
      if (sealEl) {
        sealEl.className = 'cert-seal-box is-valid';
        sealEl.innerHTML = `<div class="cert-seal-title">OFFICIAL VERIFIED</div><div class="cert-seal-sub">MV. ASIKE GLOBAL • IMO ${esc(m.imo || '9108582')}</div>`;
      }
    } else {
      if (bannerEl) bannerEl.className = 'cert-status-banner is-invalid';
      if (badgeEl) badgeEl.textContent = 'PERINGATAN: DOKUMEN TIDAK VALID / TERINDIKASI PALSU';
      if (titleEl) titleEl.textContent = 'Validasi Keaslian Dokumen Gagal';
      if (stmtEl) {
        stmtEl.innerHTML =
          `<strong>${esc(check.reason)}</strong> Apabila Anda menemukan dokumen ini pada pemeriksaan pelabuhan atau instansi terkait, ` +
          `harap segera melakukan konfirmasi langsung kepada Nakhoda atau Perwira Jaga <strong>MV. ASIKE GLOBAL</strong>.`;
      }
      if (cryptoEl) cryptoEl.textContent = 'GAGAL VALIDASI KRIPTOGRAFI (DITOLAK)';
      if (sealEl) {
        sealEl.className = 'cert-seal-box is-invalid';
        sealEl.innerHTML = `<div class="cert-seal-title">TIDAK TERVERIFIKASI</div><div class="cert-seal-sub">CEK ULANG KE ANJUNGAN KAPAL</div>`;
      }
    }

    setTxt('vrfUniqueCode', code || 'TIDAK VALID');
    setTxt('vrfVesselInfo', `${m.vesselName || 'MV. ASIKE GLOBAL'} • IMO ${m.imo || '9108582'} • Call Sign ${m.callSign || 'POOT'}`);
    setTxt('vrfCompanyInfo', `${m.company || 'PT. MANDIRI SEJAHTERA ABADI LINE'} (${m.companyAddress || 'JAKARTA'})`);
    setTxt('vrfDocTitle', check.valid ? docInfo.title : 'Dokumen Tidak Terverifikasi');
    setTxt('vrfDocPlace', check.valid ? place : '—');
    setTxt('vrfSigner', check.valid ? `${signerName} — ${signerTitle}` : '—');
    setTxt('vrfIssuedAt', check.valid ? tsReadable : '—');

    const manualBox = document.getElementById('vrfManualCheckWrap');
    if (manualBox) manualBox.style.display = 'none';

    overlay.classList.add('show');
    document.body.classList.add('sidebar-open');
  }

  function toggleManualChecker() {
    const box = document.getElementById('vrfManualCheckWrap');
    if (!box) return;
    const show = box.style.display !== 'block';
    box.style.display = show ? 'block' : 'none';
    if (show) {
      const inp = document.getElementById('vrfManualCodeInput');
      if (inp) { inp.value = ''; inp.focus(); }
    }
  }

  function runManualCodeCheck(inputId) {
    const inp = document.getElementById(inputId || 'vrfManualCodeInput');
    const raw = (inp ? inp.value : '').trim().toUpperCase();
    if (!raw) {
      if (global.AsikeApp) global.AsikeApp.showToast('Masukkan kode unik dokumen terlebih dahulu.', true);
      return;
    }
    const keys = Object.keys(DOC_CATALOG);
    const res = global.AsikeSecurity
      ? global.AsikeSecurity.verifyManualCodeAcrossCatalog(raw, keys)
      : { valid: false, matchedDocKey: null };

    if (res.valid) {
      // Check if we also have full history details locally
      const st = global.AsikeApp && global.AsikeApp.getState ? global.AsikeApp.getState() : null;
      const found = st && Array.isArray(st.verifyHistory)
        ? st.verifyHistory.find((x) => String(x.code || '').toUpperCase() === res.code)
        : null;
      if (found) {
        openVerifyOverlay(found);
      } else {
        openVerifyOverlay({
          code: res.code,
          docKey: res.matchedDocKey,
          tsCompact: '',
          signerCode: DOC_CATALOG[res.matchedDocKey].signerKey === 'masterName' ? 'M' : '2O',
          place: 'Sesuai Dokumen Fisik',
          sig: ''
        });
      }
    } else {
      openVerifyOverlay({
        code: raw,
        docKey: 'CREW_LIST',
        tsCompact: '',
        signerCode: '2O',
        place: '',
        sig: 'INVALID'
      });
    }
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
      body.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:12px; color:var(--text-muted);">Belum ada riwayat cetak. Setiap kali Anda mencetak dokumen, kode unik kriptografi baru otomatis tercatat di sini.</td></tr>`;
      return;
    }
    body.innerHTML = hist.map((item, idx) => `
      <tr>
        <td style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:var(--cyan);">${esc(item.code)}</td>
        <td style="font-size:11.5px;">${esc(item.docTitle)}</td>
        <td style="font-size:11px;">${esc(item.tsReadable)}</td>
        <td style="text-align:center;"><button type="button" class="btn btn-sm btn-emerald" onclick="AsikeVerify.openHistoryEntry(${idx})">Cek</button></td>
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
        signerCode: qs.get('s') || '2O',
        place: qs.get('p') || 'Di Kapal',
        sig: qs.get('k') || ''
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
    toggleManualChecker,
    runManualCodeCheck,
    previewCurrentVerify,
    openHistoryEntry,
    closeVerifyOverlay,
    copyVerifiedCode,
    renderHistoryTable
  };
})(window);
