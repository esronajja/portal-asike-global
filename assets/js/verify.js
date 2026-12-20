/* =========================================================================
 * ASIKE-OS v5.5 — Verifikasi Keaslian Dokumen SHA-256 (Ultra-Short 12-Karakter)
 * - Short URL Minimal (38 karakter): HTTPS://ASIKEGLOBAL.MY.ID/<12CHAR>
 * - QR Code Versi 2 ECC-M (25x25 kotak super besar & tajam — terkecil mungkin untuk domain)
 * - Kode Tampil Disensor Sebagian (AG-26**-8K**-**7F) demi Keamanan
 * - Sertifikat Keaslian Berblangko Resmi + Tanda Tangan & Stempel Esron Stepanus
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
    CL_SHIPPART: {
      id: 'A',
      title: 'Ship Particulars — Data Teknis Kapal MV. ASIKE GLOBAL',
      category: 'Clearance Pelabuhan',
      signerRole: 'Nakhoda (Master)',
      signerKey: 'masterName'
    },
    CL_MSD: {
      id: 'B',
      title: 'Master Sailing Declaration — Pernyataan Kelaiklautan Nakhoda',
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

  const DOC_KEYS_ORDER = [
    'CL_CHECKLIST', 'CL_SHIPPART', 'CL_MSD', 'CL_VOYAGE', 'CL_NILLIST',
    'CL_MDH', 'CL_VACCINE', 'MED_INVENTORY', 'MED_USAGE', 'CREW_LIST', 'CREW_DOCS'
  ];
  const DOC_KEY_TO_IDX = {};
  const DOC_ID_TO_KEY = {};
  DOC_KEYS_ORDER.forEach((k, idx) => { DOC_KEY_TO_IDX[k] = idx; });
  Object.keys(DOC_CATALOG).forEach((k) => { DOC_ID_TO_KEY[DOC_CATALOG[k].id] = k; });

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

  const activeCodes = {};
  let currentCertFullCode = '';
  let currentCertRevealed = false;

  // Sensor sebagian angka & huruf pada kode unik dokumen (contoh: AG-2612-8K4M-C2F7 -> AG-26**-8K**-**F7)
  function maskCode(fullCode) {
    const clean = String(fullCode || '').trim().toUpperCase();
    const parts = clean.split('-');
    if (parts.length === 4 && parts[0] === 'AG') {
      const p1 = parts[1].length === 4 ? parts[1].slice(0, 2) + '**' : '**';
      const p2 = parts[2].length === 4 ? parts[2].slice(0, 2) + '**' : '****';
      const p3 = parts[3].length === 4 ? '**' + parts[3].slice(2) : '****';
      return `AG-${p1}-${p2}-${p3}`;
    }
    if (parts.length === 5 && parts[0] === 'AG') {
      const p1 = parts[1].length === 4 ? parts[1].slice(0, 2) + '**' : '**';
      const p2 = parts[2].length === 4 ? parts[2].slice(0, 2) + '**' : '****';
      const p3 = parts[3].length === 4 ? '**' + parts[3].slice(2) : '****';
      const p4 = parts[4].length === 4 ? '**' + parts[4].slice(2) : '****';
      return `AG-${p1}-${p2}-${p3}-${p4}`;
    }
    if (clean.length === 12) {
      return clean.slice(0, 3) + '••••••' + clean.slice(-3);
    }
    if (clean.length === 16) {
      return clean.slice(0, 4) + '••••' + clean.slice(-4);
    }
    if (clean.length > 8) {
      return clean.slice(0, 4) + '••••' + clean.slice(-4);
    }
    return clean || 'TIDAK VALID';
  }

  function formatCompactNow(d) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}`;
  }

  function randomInt(maxExclusive) {
    if (global.crypto && global.crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      global.crypto.getRandomValues(buf);
      return buf[0] % maxExclusive;
    }
    return Math.floor(Math.random() * maxExclusive);
  }

  // 2-minute slots since 2026-01-01 00:00 (covers 2026..2033 = 8 full years!)
  function encodeTimeSlot(ts12) {
    if (!/^\d{12}$/.test(ts12)) return 0;
    const y = parseInt(ts12.slice(0, 4), 10);
    const mo = parseInt(ts12.slice(4, 6), 10) - 1;
    const da = parseInt(ts12.slice(6, 8), 10);
    const hh = parseInt(ts12.slice(8, 10), 10);
    const mm = parseInt(ts12.slice(10, 12), 10);
    const utcMs = Date.UTC(y, mo, da, hh, mm);
    const baseMs = Date.UTC(2026, 0, 1, 0, 0);
    return Math.max(0, Math.min(2103839, Math.floor((utcMs - baseMs) / 120000)));
  }

  function decodeTimeSlot(slots) {
    const n = Number(slots);
    if (isNaN(n) || n < 0) return '';
    const d = new Date(Date.UTC(2026, 0, 1, 0, 0) + Math.floor(n) * 120000);
    const pad = (x) => String(x).padStart(2, '0');
    return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}`;
  }

  // Backward compatibility decoder for v4.9-v5.4 4-char Base36 time
  function decodeTime4(b36) {
    const slots = parseInt(String(b36 || ''), 36);
    if (isNaN(slots) || slots < 0) return '';
    return decodeTimeSlot(slots);
  }

  // Backward compatibility decoder for v4.7/v4.8 5-char time
  function decodeCompactTime5(b36) {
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
      const host = global.location.host.toUpperCase();
      if (host.endsWith('GITHUB.IO') && /^\/portal-asike-global/i.test(global.location.pathname || '')) {
        return `HTTPS://${host}/PORTAL-ASIKE-GLOBAL`;
      }
      return `HTTPS://${host}`;
    }
    return 'HTTPS://ASIKEGLOBAL.MY.ID';
  }

  function resolvePlaceIndex(placeStr) {
    const low = String(placeStr || '').trim().toLowerCase();
    if (!low || low === 'di kapal') return 0;
    for (let i = 1; i < PLACE_CODES.length; i++) {
      const target = PLACE_CODES[i].toLowerCase();
      const keywords = target.split(/[, ]+/).filter((w) => w.length >= 4);
      if (low === target || keywords.some((kw) => low.includes(kw))) return i;
    }
    return 0;
  }

  function generateCode(docKey, recordHistory) {
    const key = DOC_CATALOG[docKey] ? docKey : 'CREW_LIST';
    const info = DOC_CATALOG[key];
    const docIdx = DOC_KEY_TO_IDX[key] !== undefined ? DOC_KEY_TO_IDX[key] : 9;
    const now = new Date();
    const rawTs = formatCompactNow(now);
    const timeSlot = encodeTimeSlot(rawTs);
    const tsCompact = decodeTimeSlot(timeSlot) || rawTs; // Aligned to 2-min slot so SHA-256 always matches!
    const tsReadable = formatReadableFromCompact(tsCompact);
    const yy = tsCompact.slice(2, 4);
    const mm = tsCompact.slice(4, 6);

    const rawPlace = (global.AsikeGeo && global.AsikeGeo.getActiveDocPlace) ? global.AsikeGeo.getActiveDocPlace() : 'Di Kapal';
    const pIdx = resolvePlaceIndex(rawPlace);
    const place = PLACE_CODES[pIdx] || 'Di Kapal';
    const nonce = randomInt(128);

    const packed = (global.AsikeSecurity && global.AsikeSecurity.encodeShort12)
      ? global.AsikeSecurity.encodeShort12(docIdx, pIdx, timeSlot, nonce)
      : { token12: '000000000000', payload7: '0000000', sig5: '00000' };

    // ULTRA-SHORT 12-CHAR TOKEN (v5.5)!
    // [PAYLOAD7(7)][SIG5(5)] = 12 Base36 chars
    // Total URL: HTTPS://ASIKEGLOBAL.MY.ID/<12CHAR> = 38 chars -> QR Version 2 (25x25)!
    const token12 = packed.token12;
    const url = `${getShortOriginUpper()}/${token12}`;
    const code = `AG-${yy}${mm}-${packed.payload7.slice(0, 4)}-${packed.sig5.slice(1, 5)}`;
    const signerCode = info.signerKey === 'masterName' ? 'M' : '2O';

    const entry = {
      docKey: key,
      docTitle: info.title,
      token12,
      code,
      maskedCode: maskCode(code),
      tsCompact,
      tsReadable,
      signerCode,
      place,
      sig: packed.sig5,
      url
    };
    activeCodes[key] = entry;

    if (recordHistory && global.AsikeApp && global.AsikeApp.getState) {
      const st = global.AsikeApp.getState();
      if (!Array.isArray(st.verifyHistory)) st.verifyHistory = [];
      st.verifyHistory.unshift({
        token12,
        code,
        maskedCode: entry.maskedCode,
        docKey: key,
        docTitle: info.title,
        tsCompact,
        tsReadable,
        signerCode,
        place,
        sig: packed.sig5,
        url
      });
      if (st.verifyHistory.length > 60) st.verifyHistory.length = 60;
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
    const qrHtml = global.AsikeQR ? global.AsikeQR.renderImageHTML(entry.url, 104, 'QR Verifikasi MV. ASIKE GLOBAL') : '';
    const esc = global.AsikeApp ? global.AsikeApp.escHtml : (x) => String(x || '');

    return `
      <div class="doc-verify-card" data-verify-doc="${esc(entry.docKey)}">
        <div class="verify-qr-frame" title="Ketuk untuk memperbesar QR Code" onclick="AsikeVerify.openQrZoom('${esc(entry.docKey)}')">${qrHtml}</div>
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
      global.AsikeApp.showToast(`🔐 Kode unik pendek baru diterbitkan: ${e.maskedCode}`);
    }
  }

  function openVerifyOverlay(params) {
    const overlay = document.getElementById('verifyOverlay');
    if (!overlay) return;

    const st = global.AsikeApp && global.AsikeApp.getState ? global.AsikeApp.getState() : global.ASIKE_DEFAULT_DATA;
    const m = st.meta || {};
    const esc = global.AsikeApp ? global.AsikeApp.escHtml : (x) => String(x || '');

    let check;
    let code = String(params.code || '').trim().toUpperCase();
    let docKey = DOC_CATALOG[params.docKey] ? params.docKey : 'CREW_LIST';
    let tsCompact = params.tsCompact || '';
    let place = String(params.place || 'Di Kapal').trim();
    let signerCode = params.signerCode || '2O';

    // Support v5.5 12-char ultra-short cryptographic token (QR Version 2, 25x25)
    if (params.token12 && global.AsikeSecurity && global.AsikeSecurity.verifyShort12) {
      check = global.AsikeSecurity.verifyShort12(params.token12);
      if (check.valid) {
        const mappedKey = DOC_KEYS_ORDER[check.docIdx];
        if (!mappedKey || !DOC_CATALOG[mappedKey]) {
          check = { valid: false, level: 'INVALID_FORMAT', reason: 'Kode jenis dokumen pada token tidak dikenali.' };
          code = params.token12;
        } else {
          docKey = mappedKey;
          tsCompact = decodeTimeSlot(check.timeSlot);
          place = PLACE_CODES[check.placeIdx] || 'Di Kapal';
          signerCode = DOC_CATALOG[docKey].signerKey === 'masterName' ? 'M' : '2O';
          const yy = tsCompact.slice(2, 4) || '26';
          const mm = tsCompact.slice(4, 6) || '12';
          code = `AG-${yy}${mm}-${check.payload7.slice(0, 4)}-${check.signature.slice(1, 5)}`;
        }
      } else {
        code = params.token12;
      }
    } else if (params.token16 && global.AsikeSecurity) {
      // Backward compatibility: v4.9-v5.4 16-char token
      check = global.AsikeSecurity.verifyShort16(params.token16);
      if (check.valid) {
        docKey = DOC_ID_TO_KEY[check.docId] || 'CREW_LIST';
        tsCompact = decodeTime4(check.time4);
        const pIdx = parseInt(check.placeChar, 36);
        place = (!isNaN(pIdx) && PLACE_CODES[pIdx]) ? PLACE_CODES[pIdx] : 'Di Kapal';
        signerCode = DOC_CATALOG[docKey].signerKey === 'masterName' ? 'M' : '2O';
        const yy = tsCompact.slice(2, 4) || '26';
        const mm = tsCompact.slice(4, 6) || '12';
        code = `AG-${yy}${mm}-${check.r4}-${check.signature.slice(0, 4)}`;
      } else {
        code = params.token16;
      }
    } else if (global.AsikeSecurity) {
      // Legacy v4.6 / v4.7 / v4.8 compatibility
      check = global.AsikeSecurity.verifyDocumentPayload({
        code,
        docKey,
        tsCompact,
        signerCode,
        place,
        sig: params.sig || ''
      });
    } else {
      check = { valid: false, level: 'INVALID_FORMAT', reason: 'Modul keamanan belum termuat.' };
    }

    const docInfo = DOC_CATALOG[docKey];
    const tsReadable = params.tsReadable || formatReadableFromCompact(tsCompact);
    const isMaster = signerCode === 'M' || docInfo.signerKey === 'masterName';
    const signerName = isMaster ? (m.masterName || 'WENSESLAUS S. ONTHONI') : (m.secondOfficerName || 'ESRON STEPANUS');
    const signerTitle = isMaster ? 'Nakhoda (Master)' : 'Mualim II (Second Officer)';
    const logoSrc = (global.AsikeApp && global.AsikeApp.getAssetSrc) ? global.AsikeApp.getAssetSrc('logo') : 'assets/img/logo-msal.png';
    const esronSigSrc = (global.AsikeApp && global.AsikeApp.getAssetSrc) ? global.AsikeApp.getAssetSrc('secondOfficer') : 'assets/img/ttd-second-officer.png';

    currentCertFullCode = params.token12 ? `${code} (${params.token12})` : (params.token16 ? `${code} (${params.token16})` : code);
    currentCertRevealed = false;

    const setTxt = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    const logoEl = document.getElementById('vrfLogoImg');
    if (logoEl) logoEl.src = logoSrc;
    const sigEl = document.getElementById('vrfEsronSigImg');
    if (sigEl) sigEl.src = esronSigSrc;

    const bannerEl = document.getElementById('vrfStatusBanner');
    const badgeEl = document.getElementById('vrfStatusBadge');
    const titleEl = document.getElementById('vrfHeadline');
    const stmtEl = document.getElementById('vrfStatement');
    const cryptoEl = document.getElementById('vrfCryptoStatus');
    const sealEl = document.getElementById('vrfSealStatus');
    const revealBtn = document.getElementById('vrfRevealBtn');
    const esronNameEl = document.getElementById('vrfEsronName');
    const certNoEl = document.getElementById('vrfCertSerial');

    if (esronNameEl) esronNameEl.textContent = m.secondOfficerName || 'ESRON STEPANUS';
    if (certNoEl) certNoEl.textContent = check.valid ? `NO. REG: MSAL/${m.imo || '9108582'}/${maskCode(code)}` : 'NO. REG: TIDAK TERDAFTAR';

    if (check.valid) {
      if (bannerEl) bannerEl.className = 'cert-status-banner is-valid';
      if (badgeEl) badgeEl.textContent = check.level === 'CRYPTO_VERIFIED'
        ? 'TERVERIFIKASI ASLI & SAH • SEGEL KRIPTOGRAFI SHA-256'
        : 'KODE DOKUMEN TERVERIFIKASI VALID';
      if (titleEl) titleEl.textContent = 'Sertifikat Keaslian Dokumen';
      if (stmtEl) {
        stmtEl.innerHTML =
          `Dengan ini menerangkan bahwa dokumen fisik yang memuat kode verifikasi terlampir merupakan ` +
          `<strong>dokumen resmi dan asli milik ${esc(m.vesselName || 'MV. ASIKE GLOBAL')}</strong> yang diterbitkan secara sah di bawah pengelolaan ` +
          `<strong>${esc(m.company || 'PT. MANDIRI SEJAHTERA ABADI LINE')}</strong>.`;
      }
      if (cryptoEl) {
        const maskedSig = check.signature ? (check.signature.slice(0, 2) + '••' + check.signature.slice(-2)) : 'VALID';
        cryptoEl.textContent = `LULUS SHA-256 (Segel: ${maskedSig})`;
      }
      if (sealEl) {
        sealEl.className = 'cert-rosette is-valid';
        sealEl.innerHTML = `<div class="rosette-ring"><div class="rosette-top">VERIFIED</div><div class="rosette-mid">ASLI &amp; SAH</div><div class="rosette-bot">IMO ${esc(m.imo || '9108582')}</div></div>`;
      }
      setTxt('vrfUniqueCode', maskCode(code));
      if (revealBtn) {
        const isDev = global.AsikeApp && global.AsikeApp.isUnlocked && global.AsikeApp.isUnlocked();
        revealBtn.style.display = isDev ? 'inline-block' : 'none';
        revealBtn.textContent = 'Lihat Penuh';
      }
    } else {
      if (bannerEl) bannerEl.className = 'cert-status-banner is-invalid';
      if (badgeEl) badgeEl.textContent = 'PERINGATAN: DOKUMEN TIDAK VALID / TERINDIKASI PALSU';
      if (titleEl) titleEl.textContent = 'Validasi Keaslian Gagal';
      if (stmtEl) {
        stmtEl.innerHTML =
          `<strong>${esc(check.reason)}</strong> Apabila Anda menemukan dokumen ini pada pemeriksaan pelabuhan atau instansi terkait, ` +
          `harap segera melakukan konfirmasi langsung kepada Nakhoda atau Perwira Jaga <strong>MV. ASIKE GLOBAL</strong>.`;
      }
      if (cryptoEl) cryptoEl.textContent = 'GAGAL VALIDASI KRIPTOGRAFI (DITOLAK)';
      if (sealEl) {
        sealEl.className = 'cert-rosette is-invalid';
        sealEl.innerHTML = `<div class="rosette-ring"><div class="rosette-top">DITOLAK</div><div class="rosette-mid">TIDAK SAH</div><div class="rosette-bot">CEK ULANG</div></div>`;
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

  function printCertificate() {
    document.body.dataset.printMode = 'certificate';
    setTimeout(() => window.print(), 120);
  }

  function toggleRevealFullCode() {
    if (!global.AsikeApp || !global.AsikeApp.isUnlocked()) return;
    const el = document.getElementById('vrfUniqueCode');
    const btn = document.getElementById('vrfRevealBtn');
    if (!el || !currentCertFullCode) return;
    currentCertRevealed = !currentCertRevealed;
    el.textContent = currentCertRevealed ? currentCertFullCode : maskCode(currentCertFullCode.split(' ')[0]);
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
      if (global.AsikeApp) global.AsikeApp.showToast('Masukkan token 12-karakter, tautan QR, atau kode dokumen terlebih dahulu.', true);
      return;
    }

    // 1. Check if user pasted full legacy /V/TOKEN URL
    const mUrlLegacy = raw.match(/\/V\/([A-Z0-9]{10,35})\/?$/);
    if (mUrlLegacy && mUrlLegacy[1]) {
      verifyFromCompactToken(mUrlLegacy[1]);
      return;
    }

    // 2. Check if user pasted full v5.5 ultra-short URL (https://asikeglobal.my.id/<12CHAR>)
    const mUrlRoot12 = raw.match(/https?:\/\/[^\s\/]+(?:\/PORTAL-ASIKE-GLOBAL)?\/([A-Z0-9]{12})\/?$/i);
    if (mUrlRoot12 && mUrlRoot12[1]) {
      verifyFromCompactToken(mUrlRoot12[1]);
      return;
    }

    // 3. Check ?q=TOKEN query URL
    const mQueryQ = raw.match(/[?&]Q=([A-Z0-9]{12,35})/);
    if (mQueryQ && mQueryQ[1]) {
      verifyFromCompactToken(mQueryQ[1]);
      return;
    }

    // 4. Direct 12-char (v5.5), 16-char (v4.9-v5.4), or 31-char (v4.8) token
    if (/^[A-Z0-9]{12}$/.test(raw) || /^[A-Z0-9]{16}$/.test(raw) || /^[A-Z0-9]{31}$/.test(raw)) {
      verifyFromCompactToken(raw);
      return;
    }

    const keys = Object.keys(DOC_CATALOG);
    const res = global.AsikeSecurity
      ? global.AsikeSecurity.verifyManualCodeAcrossCatalog(raw, keys)
      : { valid: false };

    if (res.valid && res.isShort12) {
      openVerifyOverlay({ token12: res.token12 });
      return;
    }
    if (res.valid && res.isShort16) {
      openVerifyOverlay({ token16: res.token16 });
      return;
    }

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
      openVerifyOverlay({ code: raw, docKey: 'CREW_LIST', tsCompact: '', signerCode: '2O', place: '', sig: 'INVALID' });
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
      body.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:12px; color:var(--text-muted);">Belum ada riwayat cetak. Setiap cetakan otomatis membuat kode ultra-pendek 12-karakter tersensor (QR v2).</td></tr>`;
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

  function parseLegacyToken31(qToken, customPlace) {
    const q = String(qToken || '').trim().toUpperCase();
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
    const tsCompact = decodeCompactTime5(t36);
    const signerCode = docInfo.signerKey === 'masterName' ? 'M' : '2O';
    let place = 'Di Kapal';
    if (pChar === 'Z' && customPlace) place = customPlace;
    else {
      const pIdx = parseInt(pChar, 36);
      if (!isNaN(pIdx) && PLACE_CODES[pIdx]) place = PLACE_CODES[pIdx];
    }
    return { code, docKey, tsCompact, signerCode, place, sig: sig8 };
  }

  function verifyFromCompactToken(qToken, customPlace) {
    const q = String(qToken || '').trim().toUpperCase();
    // v5.5 Ultra-Short 12-char token (QR Version 2, 38-char URL)
    if (q.length === 12) {
      openVerifyOverlay({ token12: q });
      return;
    }
    // v4.9-v5.4 16-char token backward compatibility
    if (q.length === 16) {
      openVerifyOverlay({ token16: q });
      return;
    }
    // v4.7/v4.8 31-char token backward compatibility
    const parsed31 = parseLegacyToken31(q, customPlace || '');
    if (parsed31) {
      openVerifyOverlay(parsed31);
      return;
    }
    openVerifyOverlay({ code: q, docKey: 'CREW_LIST', tsCompact: '', signerCode: '2O', place: '', sig: 'INVALID' });
  }

  function checkUrlForVerification() {
    if (!global.location || !global.location.search) return;
    try {
      const qs = new URLSearchParams(global.location.search);
      const qToken = qs.get('q');
      if (qToken) {
        verifyFromCompactToken(qToken, qs.get('p') || '');
        return;
      }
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
    printCertificate,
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
