/* =========================================================================
 * ASIKE-OS v4.7 — Verifikasi Keaslian Dokumen SHA-256 (Ultra-Scan QR + Sensor Kode)
 * - Payload QR Super Ringkas (~60 karakter) -> QR Versi 4 ECC-M (33x33 kotak besar & tajam)
 * - Kode Unik Disensor Sebagian (AG-26**-3B**-**QA-**76) demi Privasi & Keamanan
 * - Modal Perbesar QR (240px) agar Mudah Dipindai Langsung dari Layar HP
 * Developer: ESRON STEPANUS (Second Officer — MV. ASIKE GLOBAL)
 * ========================================================================= */
(function (global) {
  'use strict';

  const DOC_CATALOG = {
    CL_CHECKLIST: {
      id: '1',
      title: 'Berkas Clearance In / Out Pelabuhan Teluk Bayur — Padang',
      category: 'Clearance Pelabuhan',
      signerRole: 'Nakhoda (Master)',
      signerKey: 'masterName'
    },
    CL_VOYAGE: {
      id: '2',
      title: 'Voyage Memo — Riwayat Pelabuhan Terakhir',
      category: 'Clearance Pelabuhan',
      signerRole: 'Nakhoda (Master)',
      signerKey: 'masterName'
    },
    CL_NILLIST: {
      id: '3',
      title: 'General Nil List Declaration',
      category: 'Clearance Pelabuhan',
      signerRole: 'Nakhoda (Master)',
      signerKey: 'masterName'
    },
    CL_MDH: {
      id: '4',
      title: 'Maritime Declaration of Health (MDH)',
      category: 'Clearance Kesehatan Maritim',
      signerRole: 'Nakhoda (Master)',
      signerKey: 'masterName'
    },
    CL_VACCINE: {
      id: '5',
      title: 'Crew Vaccination List (21 Awak Kapal)',
      category: 'Clearance Kesehatan Maritim',
      signerRole: 'Nakhoda (Master)',
      signerKey: 'masterName'
    },
    MED_INVENTORY: {
      id: '6',
      title: 'Daftar Inventaris Obat-Obatan & P3K Kapal (Kamar Mualim 2)',
      category: 'Administrasi Medis Kapal',
      signerRole: 'Mualim II (Second Officer)',
      signerKey: 'secondOfficerName'
    },
    MED_USAGE: {
      id: '7',
      title: 'Log Pemakaian Obat Harian Awak Kapal',
      category: 'Administrasi Medis Kapal',
      signerRole: 'Mualim II (Second Officer)',
      signerKey: 'secondOfficerName'
    },
    CREW_LIST: {
      id: '8',
      title: 'Crew List — Daftar Awak Kapal MV. ASIKE GLOBAL (21 Orang)',
      category: 'Administrasi Awak Kapal',
      signerRole: 'Mualim II (Second Officer)',
      signerKey: 'secondOfficerName'
    },
    CREW_DOCS: {
      id: '9',
      title: 'Rekapitulasi Masa Berlaku Dokumen Awak Kapal',
      category: 'Sertifikasi & Dokumen Kru',
      signerRole: 'Mualim II (Second Officer)',
      signerKey: 'secondOfficerName'
    }
  };

  const DOC_ID_TO_KEY = {};
  Object.keys(DOC_CATALOG).forEach((k) => { DOC_ID_TO_KEY[DOC_CATALOG[k].id] = k; });

  // Compact 1-char Place Codes for ultra-short QR URLs (keeps QR at Version 4!)
  const PLACE_CODES = [
    'Di Kapal',
    'Teluk Bayur, Padang',
    'Krueng Geukueh, Lhokseumawe',
    'Belawan, Medan',
    'Dumai, Riau',
    'Sibolga',
    'Pulau Baai, Bengkulu',
    'Sabang, Aceh',
    'Boom Baru, Palembang',
    'Panjang, Bandar Lampung',
    'Tanjung Priok, Jakarta',
    'Batu Ampar, Batam',
    'Tanjung Perak, Surabaya',
    'Makassar'
  ];

  const CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  const activeCodes = {};
  let currentCertFullCode = '';
  let currentCertRevealed = false;

  // Sensor sebagian angka & huruf pada kode unik dokumen (contoh: AG-2612-3BXW-WZQA-0A76 -> AG-26**-3B**-**QA-**76)
  function maskCode(fullCode) {
    const clean = String(fullCode || '').trim().toUpperCase();
    const parts = clean.split('-');
    if (parts.length === 5 && parts[0] === 'AG') {
      const p1 = parts[1].length === 4 ? parts[1].slice(0, 2) + '**' : '**';
      const p2 = parts[2].length === 4 ? parts[2].slice(0, 2) + '**' : '****';
      const p3 = parts[3].length === 4 ? '**' + parts[3].slice(2) : '****';
      const p4 = parts[4].length === 4 ? '**' + parts[4].slice(2) : '****';
      return `AG-${p1}-${p2}-${p3}-${p4}`;
    }
    if (clean.length > 8) {
      return clean.slice(0, 4) + '••••' + clean.slice(-4);
    }
    return clean || 'TIDAK VALID';
  }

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

  // Encode YYYYMMDDHHMM into 5-char base36 (minutes since 2020-01-01 00:00) for compact QR!
  function encodeCompactTime(ts12) {
    if (!/^\d{12}$/.test(ts12)) return '00000';
    const y = parseInt(ts12.slice(0, 4), 10);
    const mo = parseInt(ts12.slice(4, 6), 10) - 1;
    const da = parseInt(ts12.slice(6, 8), 10);
    const hh = parseInt(ts12.slice(8, 10), 10);
    const mm = parseInt(ts12.slice(10, 12), 10);
    const utcMs = Date.UTC(y, mo, da, hh, mm);
    const baseMs = Date.UTC(2020, 0, 1, 0, 0);
    const mins = Math.max(0, Math.floor((utcMs - baseMs) / 60000));
    return mins.toString(36).toUpperCase().padStart(5, '0');
  }

  function decodeCompactTime(b36) {
    const mins = parseInt(String(b36 || ''), 36);
    if (isNaN(mins) || mins < 0) return '';
    const d = new Date(Date.UTC(2020, 0, 1, 0, 0) + mins * 60000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}`;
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

  function getShortOriginUpper() {
    if (global.location && /^https?:$/.test(global.location.protocol) && global.location.hostname && global.location.hostname !== 'localhost' && global.location.hostname !== '127.0.0.1') {
      return `HTTPS://${global.location.host.toUpperCase()}`;
    }
    return 'HTTPS://ASIKEGLOBAL.MY.ID';
  }

  function resolvePlaceIndex(placeStr) {
    const low = String(placeStr || '').trim().toLowerCase();
    if (!low || low === 'di kapal') return 0;
    for (let i = 1; i < PLACE_CODES.length; i++) {
      const target = PLACE_CODES[i].toLowerCase();
      const keywords = target.split(/[, ]+/).filter((w) => w.length >= 4);
      if (low === target || keywords.some((kw) => low.includes(kw))) {
        return i;
      }
    }
    return 0; // Fallback to 'Di Kapal' inside QR token so URL ALWAYS stays 59 chars (QR Version 3!)
  }

  function generateCode(docKey, recordHistory) {
    const key = DOC_CATALOG[docKey] ? docKey : 'CREW_LIST';
    const info = DOC_CATALOG[key];
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const r1 = randomChunk(4);
    const r2 = randomChunk(4);
    const codeBase = `AG-${yy}${mm}-${r1}-${r2}`;
    const chk = global.AsikeSecurity ? global.AsikeSecurity.computeCodeChecksum(codeBase, key) : '0000';
    const code = `${codeBase}-${chk}`;

    const tsCompact = formatCompactNow(now);
    const tsReadable = formatReadableFromCompact(tsCompact);
    const signerCode = info.signerKey === 'masterName' ? 'M' : '2O';
    const rawPlace = (global.AsikeGeo && global.AsikeGeo.getActiveDocPlace) ? global.AsikeGeo.getActiveDocPlace() : 'Di Kapal';
    const pIdx = resolvePlaceIndex(rawPlace);
    const place = PLACE_CODES[pIdx] || 'Di Kapal';
    const pChar = pIdx.toString(36).toUpperCase();

    const fullSig = global.AsikeSecurity
      ? global.AsikeSecurity.signDocumentPayload({ code, docKey: key, tsCompact, signerCode, place })
      : '00000000';
    const sig8 = fullSig.slice(0, 8);

    // ALWAYS 59-char PURE ALPHANUMERIC SHORT URL -> GUARANTEED QR VERSION 3 (29x29 LARGE BLOCKS, ECC-M 15%)!
    // Token: [YYMM(4)][R1(4)][R2(4)][CHK(4)][DOCID(1)][TIME_B36(5)][PLACE(1)][SIG8(8)] = 31 chars
    const t36 = encodeCompactTime(tsCompact);
    const token = `${yy}${mm}${r1}${r2}${chk}${info.id}${t36}${pChar}${sig8}`;
    const url = `${getShortOriginUpper()}/V/${token}`;

    const entry = {
      docKey: key,
      docTitle: info.title,
      code,
      maskedCode: maskCode(code),
      tsCompact,
      tsReadable,
      signerCode,
      place,
      sig: sig8,
      url
    };
    activeCodes[key] = entry;

    if (recordHistory && global.AsikeApp && global.AsikeApp.getState) {
      const st = global.AsikeApp.getState();
      if (!Array.isArray(st.verifyHistory)) st.verifyHistory = [];
      st.verifyHistory.unshift({
        code,
        maskedCode: entry.maskedCode,
        docKey: key,
        docTitle: info.title,
        tsCompact,
        tsReadable,
        signerCode,
        place,
        sig: sig8,
        url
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
    const qrSvg = global.AsikeQR ? global.AsikeQR.renderImageHTML(entry.url, 104, 'QR Verifikasi MV. ASIKE GLOBAL') : '';
    const esc = global.AsikeApp ? global.AsikeApp.escHtml : (x) => String(x || '');

    return `
      <div class="doc-verify-card" data-verify-doc="${esc(entry.docKey)}">
        <div class="verify-qr-frame" title="Ketuk untuk memperbesar QR Code" onclick="AsikeVerify.openQrZoom('${esc(entry.docKey)}')">${qrSvg}</div>
        <div class="verify-meta-col">
          <div class="verify-badge-mini">VERIFIKASI KEASLIAN DOKUMEN • SHA-256</div>
          <div class="verify-code-val">${esc(entry.maskedCode)}</div>
          <div class="verify-desc-text">
            Pindai kode QR untuk memastikan keaslian dokumen resmi milik <strong>MV. ASIKE GLOBAL</strong> (PT. Mandiri Sejahtera Abadi Line).
          </div>
          <div class="verify-stamp-line">STATUS: <strong>TERSEGEL DIGITAL</strong> • ${esc(entry.tsReadable)}</div>
        </div>
      </div>
    `;
  }

  function openQrZoom(docKey) {
    const entry = getOrCreateCode(docKey);
    const modal = document.getElementById('qrZoomModal');
    const box = document.getElementById('qrZoomSvgBox');
    const codeEl = document.getElementById('qrZoomCodeText');
    const titleEl = document.getElementById('qrZoomDocTitle');
    if (!modal || !box) return;
    box.innerHTML = global.AsikeQR ? global.AsikeQR.renderImageHTML(entry.url, 260, 'QR Verifikasi Besar') : '';
    if (codeEl) codeEl.textContent = entry.maskedCode;
    if (titleEl) titleEl.textContent = entry.docTitle;
    modal.classList.add('show');
  }

  function closeQrZoom() {
    const modal = document.getElementById('qrZoomModal');
    if (modal) modal.classList.remove('show');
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
      global.AsikeApp.showToast(`🔐 Kode terverifikasi acak baru: ${e.maskedCode}`);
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

    currentCertFullCode = code;
    currentCertRevealed = false;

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
    const revealBtn = document.getElementById('vrfRevealBtn');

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
        const maskedSig = check.signature ? (check.signature.slice(0, 2) + '••••' + check.signature.slice(-2)) : 'VALID';
        cryptoEl.textContent = check.level === 'CRYPTO_VERIFIED'
          ? `LULUS SHA-256 (Segel: ${maskedSig})`
          : `Checksum Kode Valid (${maskedSig})`;
      }
      if (sealEl) {
        sealEl.className = 'cert-seal-box is-valid';
        sealEl.innerHTML = `<div class="cert-seal-title">OFFICIAL VERIFIED</div><div class="cert-seal-sub">MV. ASIKE GLOBAL • IMO ${esc(m.imo || '9108582')}</div>`;
      }
      // Public ALWAYS sees censored code; Developer in Root Edit Mode can optionally reveal full code
      setTxt('vrfUniqueCode', maskCode(code));
      if (revealBtn) {
        const isDev = global.AsikeApp && global.AsikeApp.isUnlocked && global.AsikeApp.isUnlocked();
        revealBtn.style.display = isDev ? 'inline-block' : 'none';
        revealBtn.textContent = 'Lihat Penuh';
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
      setTxt('vrfUniqueCode', code ? maskCode(code) : 'TIDAK VALID');
      if (revealBtn) revealBtn.style.display = 'none';
    }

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

  function toggleRevealFullCode() {
    if (!global.AsikeApp || !global.AsikeApp.isUnlocked()) return;
    const el = document.getElementById('vrfUniqueCode');
    const btn = document.getElementById('vrfRevealBtn');
    if (!el || !currentCertFullCode) return;
    currentCertRevealed = !currentCertRevealed;
    el.textContent = currentCertRevealed ? currentCertFullCode : maskCode(currentCertFullCode);
    if (btn) btn.textContent = currentCertRevealed ? 'Sensor Kode' : 'Lihat Penuh';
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
        if (global.AsikeApp) global.AsikeApp.showToast(`📋 Kode ${val} berhasil disalin.`);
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
      body.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:12px; color:var(--text-muted);">Belum ada riwayat cetak. Setiap kali Anda mencetak dokumen, kode unik tersensor otomatis tercatat di sini.</td></tr>`;
      return;
    }
    body.innerHTML = hist.map((item, idx) => `
      <tr>
        <td style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:var(--cyan);">${esc(maskCode(item.code))}</td>
        <td style="font-size:11.5px;">${esc(item.docTitle)}</td>
        <td style="font-size:11px;">${esc(item.tsReadable)}</td>
        <td style="text-align:center;"><button type="button" class="btn btn-sm btn-emerald" onclick="AsikeVerify.openHistoryEntry(${idx})">Cek</button></td>
      </tr>
    `).join('');
  }

  function parseCompactToken(qToken, customPlace) {
    const q = String(qToken || '').trim().toUpperCase();
    // Format: [YYMM(4)][R1(4)][R2(4)][CHK(4)][DOCID(1)][TIME_B36(5)][PLACE_CHAR(1)][SIG8(8)] = 31 chars
    if (q.length !== 31) return null;
    const yymm = q.slice(0, 4);
    const r1 = q.slice(4, 8);
    const r2 = q.slice(8, 12);
    const chk = q.slice(12, 16);
    const docId = q.slice(16, 17);
    const t36 = q.slice(17, 22);
    const pChar = q.slice(22, 23);
    const sig8 = q.slice(23, 31);

    const docKey = DOC_ID_TO_KEY[docId] || 'CREW_LIST';
    const docInfo = DOC_CATALOG[docKey];
    const code = `AG-${yymm}-${r1}-${r2}-${chk}`;
    const tsCompact = decodeCompactTime(t36);
    const signerCode = docInfo.signerKey === 'masterName' ? 'M' : '2O';

    let place = 'Di Kapal';
    if (pChar === 'Z' && customPlace) {
      place = customPlace;
    } else {
      const pIdx = parseInt(pChar, 36);
      if (!isNaN(pIdx) && PLACE_CODES[pIdx]) place = PLACE_CODES[pIdx];
    }

    return { code, docKey, tsCompact, signerCode, place, sig: sig8 };
  }

  function verifyFromCompactToken(qToken, customPlace) {
    const parsed = parseCompactToken(qToken, customPlace || '');
    if (parsed) {
      openVerifyOverlay(parsed);
    } else {
      openVerifyOverlay({ code: qToken, docKey: 'CREW_LIST', tsCompact: '', signerCode: '2O', place: '', sig: 'INVALID' });
    }
  }

  function checkUrlForVerification() {
    if (!global.location || !global.location.search) return;
    try {
      const qs = new URLSearchParams(global.location.search);
      // Primary v4.8 ultra-compact QR token (?q=... or /V/TOKEN)
      const qToken = qs.get('q');
      if (qToken) {
        verifyFromCompactToken(qToken, qs.get('p') || '');
        return;
      }
      // Backward compatibility for v4.6 query params (?v=...)
      const code = qs.get('v');
      if (code) {
        openVerifyOverlay({
          code,
          docKey: qs.get('d') || 'CREW_LIST',
          tsCompact: qs.get('t') || '',
          signerCode: qs.get('s') || '2O',
          place: qs.get('p') || 'Di Kapal',
          sig: qs.get('k') || ''
        });
      }
    } catch (e) {}
  }

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(checkUrlForVerification, 90);
  });

  global.AsikeVerify = {
    DOC_CATALOG,
    maskCode,
    generateCode,
    getOrCreateCode,
    buildVerifyBoxHTML,
    openQrZoom,
    closeQrZoom,
    regenerateAllForPrint,
    regenerateSinglePreview,
    openVerifyOverlay,
    verifyFromCompactToken,
    toggleRevealFullCode,
    toggleManualChecker,
    runManualCodeCheck,
    previewCurrentVerify,
    openHistoryEntry,
    closeVerifyOverlay,
    copyVerifiedCode,
    renderHistoryTable
  };
})(window);
