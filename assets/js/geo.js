/* =========================================================================
 * ASIKE-OS v4.6 — Resilient 4-Tier Maritime Location & Auto/Manual Doc Place
 * Tier 1: High-Accuracy Satellite GPS
 * Tier 2: Auto-Fallback Cell/Wi-Fi Network Geolocation (works indoors/in-hull!)
 * Tier 3: Auto-Fallback GeoIP Lookup (works even when GPS/HTTPS unavailable)
 * Tier 4: 1-Click Port Presets & Manual Location/Coordinates
 * Developer: ESRON STEPANUS (Second Officer — MV. ASIKE GLOBAL)
 * ========================================================================= */
(function (global) {
  'use strict';

  let watchId = null;
  let isFetching = false;

  const PORTS = [
    { id: 'padang',      name: 'Teluk Bayur, Padang',          lat: -1.0005, lon: 100.3705 },
    { id: 'lhokseumawe', name: 'Krueng Geukueh, Lhokseumawe',  lat: 5.2428,  lon: 97.0439 },
    { id: 'belawan',     name: 'Belawan, Medan',               lat: 3.7885,  lon: 98.6852 },
    { id: 'dumai',       name: 'Dumai, Riau',                  lat: 1.6860,  lon: 101.4510 },
    { id: 'sibolga',     name: 'Sibolga',                      lat: 1.7375,  lon: 98.7795 },
    { id: 'bengkulu',    name: 'Pulau Baai, Bengkulu',         lat: -3.9030, lon: 102.3015 },
    { id: 'sabang',      name: 'Sabang, Aceh',                 lat: 5.8890,  lon: 95.3180 },
    { id: 'palembang',   name: 'Boom Baru, Palembang',         lat: -2.9788, lon: 104.7777 },
    { id: 'lampung',     name: 'Panjang, Bandar Lampung',      lat: -5.4712, lon: 105.3195 },
    { id: 'jakarta',     name: 'Tanjung Priok, Jakarta',       lat: -6.1030, lon: 106.8850 },
    { id: 'batam',       name: 'Batu Ampar, Batam',            lat: 1.1630,  lon: 104.0020 },
    { id: 'surabaya',    name: 'Tanjung Perak, Surabaya',      lat: -7.2020, lon: 112.7330 },
    { id: 'makassar',    name: 'Makassar',                     lat: -5.1260, lon: 119.4060 }
  ];

  function toRad(deg) {
    return (deg * Math.PI) / 180;
  }

  function haversineNM(lat1, lon1, lat2, lon2) {
    const R = 3440.065;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  function toMaritimeDMS(val, isLat) {
    const abs = Math.abs(val);
    const deg = Math.floor(abs);
    const min = ((abs - deg) * 60).toFixed(2);
    const dir = isLat ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'W');
    const padDeg = String(deg).padStart(isLat ? 2 : 3, '0');
    const padMin = String(min).padStart(5, '0');
    return `${padDeg}° ${padMin}' ${dir}`;
  }

  function findNearestPort(lat, lon) {
    let best = PORTS[0];
    let bestDist = Infinity;
    for (let i = 0; i < PORTS.length; i++) {
      const d = haversineNM(lat, lon, PORTS[i].lat, PORTS[i].lon);
      if (d < bestDist) {
        bestDist = d;
        best = PORTS[i];
      }
    }
    const padangDist = haversineNM(lat, lon, PORTS[0].lat, PORTS[0].lon);
    return {
      nearestName: best.name,
      nearestDistNm: Number(bestDist.toFixed(1)),
      distToPadangNm: Number(padangDist.toFixed(1))
    };
  }

  function getGeoState() {
    const s = global.AsikeApp && global.AsikeApp.getState ? global.AsikeApp.getState() : null;
    if (!s) return null;
    if (!s.location) {
      s.location = {
        status: 'IDLE',
        lat: null,
        lon: null,
        accuracy: null,
        speedKnots: null,
        heading: null,
        dmsLat: '',
        dmsLon: '',
        cityLabel: '',
        nearestPort: '',
        nearestDistNm: null,
        distToPadangNm: null,
        updatedAt: '',
        includeOnPrint: true,
        source: 'GPS',
        lastError: ''
      };
    }
    return s.location;
  }

  function getActiveDocPlace() {
    const s = global.AsikeApp && global.AsikeApp.getState ? global.AsikeApp.getState() : null;
    const m = s ? s.meta : {};
    const loc = getGeoState() || {};
    const mode = m.docPlaceMode || 'auto';

    if (mode === 'manual') {
      const custom = String(m.docPlaceManual || '').trim();
      return custom || 'Di Kapal';
    }

    // Automatic mode based on live GPS / IP / Port detection
    if (loc.lat != null && loc.lon != null) {
      if (loc.nearestDistNm != null && loc.nearestDistNm <= 20 && loc.nearestPort) {
        return loc.nearestPort;
      }
      if (loc.cityLabel) {
        return loc.cityLabel;
      }
      if (loc.nearestPort) {
        return `Di Kapal (Perairan ${loc.nearestPort})`;
      }
    }
    return 'Di Kapal';
  }

  function applyCoordinates(lat, lon, accuracy, speedMs, heading, source, cityLabel) {
    const loc = getGeoState();
    if (!loc) return;
    const info = findNearestPort(lat, lon);
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} WIB`;

    loc.status = 'GRANTED';
    loc.lat = Number(lat.toFixed(6));
    loc.lon = Number(lon.toFixed(6));
    loc.accuracy = accuracy != null && !isNaN(accuracy) ? Math.round(accuracy) : null;
    loc.speedKnots = (speedMs != null && !isNaN(speedMs) && speedMs >= 0) ? Number((speedMs * 1.94384).toFixed(1)) : null;
    loc.heading = (heading != null && !isNaN(heading)) ? Math.round(heading) : null;
    loc.dmsLat = toMaritimeDMS(lat, true);
    loc.dmsLon = toMaritimeDMS(lon, false);
    loc.cityLabel = cityLabel || (info.nearestDistNm <= 20 ? info.nearestName : '');
    loc.nearestPort = info.nearestName;
    loc.nearestDistNm = info.nearestDistNm;
    loc.distToPadangNm = info.distToPadangNm;
    loc.updatedAt = stamp;
    loc.source = source || 'GPS';
    loc.lastError = '';

    isFetching = false;
    global.AsikeApp.saveState();
    global.AsikeApp.renderLetterheadsAndSignatures();
    renderUI();
    if (global.AsikeWABot) global.AsikeWABot.refresh();
  }

  function fetchWithTimeout(url, ms) {
    return new Promise(function (resolve, reject) {
      let done = false;
      const timer = setTimeout(function () {
        if (!done) {
          done = true;
          reject(new Error('Timeout'));
        }
      }, ms);
      fetch(url, { mode: 'cors', cache: 'no-store' })
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function (data) {
          if (!done) {
            done = true;
            clearTimeout(timer);
            resolve(data);
          }
        })
        .catch(function (err) {
          if (!done) {
            done = true;
            clearTimeout(timer);
            reject(err);
          }
        });
    });
  }

  function tryNetworkIpFallback(silent, reasonNote) {
    const loc = getGeoState();
    // Tier 3A: GeoJS (fast, free, CORS-friendly, no API key)
    fetchWithTimeout('https://get.geojs.io/v1/ip/geo.json', 5500)
      .then(function (d) {
        const lat = parseFloat(d.latitude);
        const lon = parseFloat(d.longitude);
        if (isNaN(lat) || isNaN(lon)) throw new Error('Data IP kosong');
        const city = [d.city, d.region].filter(Boolean).join(', ');
        applyCoordinates(lat, lon, 5000, null, null, 'JARINGAN IP', city);
        if (!silent && global.AsikeApp) {
          global.AsikeApp.showToast(`📍 Lokasi terdeteksi via Jaringan (${city || loc.nearestPort}).`);
        }
      })
      .catch(function () {
        // Tier 3B: ipwho.is backup
        fetchWithTimeout('https://ipwho.is/', 5500)
          .then(function (d) {
            const lat = parseFloat(d.latitude);
            const lon = parseFloat(d.longitude);
            if (!d.success || isNaN(lat) || isNaN(lon)) throw new Error('Backup IP gagal');
            const city = [d.city, d.region].filter(Boolean).join(', ');
            applyCoordinates(lat, lon, 5000, null, null, 'JARINGAN IP', city);
            if (!silent && global.AsikeApp) {
              global.AsikeApp.showToast(`📍 Lokasi terdeteksi via Jaringan (${city || loc.nearestPort}).`);
            }
          })
          .catch(function () {
            isFetching = false;
            if (loc) {
              loc.status = reasonNote === 'HTTPS' ? 'HTTPS_REQUIRED' : 'FAILED';
              loc.lastError = reasonNote || 'GPS & jaringan sedang offline';
            }
            if (!silent && global.AsikeApp) {
              global.AsikeApp.showToast('📍 Sinyal GPS & jaringan sedang tidak tersedia. Silakan pilih Pelabuhan Preset atau ketik lokasi secara Manual.', true);
            }
            renderUI();
          });
      });
  }

  function requestLocation(silent) {
    if (isFetching) return;
    isFetching = true;
    const loc = getGeoState();
    if (loc) {
      loc.status = 'REQUESTING';
      loc.lastError = '';
    }
    renderUI();

    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    const secureOk = window.isSecureContext || isLocal;

    // If opened on non-HTTPS domain or browser has no Geolocation API -> directly use Network IP Fallback (never hard-fail!)
    if (!navigator.geolocation || !secureOk) {
      if (!silent && !secureOk && global.AsikeApp) {
        global.AsikeApp.showToast('ℹ️ Koneksi masih HTTP — mengambil lokasi otomatis via jaringan & siapkan tombol HTTPS.');
      }
      tryNetworkIpFallback(silent, !secureOk ? 'HTTPS' : 'NO_API');
      return;
    }

    // Tier 1: High Accuracy GPS (7s timeout so it doesn't hang forever indoors/inside steel ship)
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        const c = pos.coords;
        applyCoordinates(c.latitude, c.longitude, c.accuracy, c.speed, c.heading, 'GPS SATELIT', '');
        if (!silent && global.AsikeApp) {
          global.AsikeApp.showToast(`📍 GPS Terkunci: ${toMaritimeDMS(c.latitude, true)} / ${toMaritimeDMS(c.longitude, false)}`);
        }
      },
      function (err1) {
        // If user explicitly denied browser permission (code 1), seamlessly try IP fallback & advise permission
        if (err1 && err1.code === 1) {
          if (!silent && global.AsikeApp) {
            global.AsikeApp.showToast('⚠️ Izin GPS browser ditolak — beralih otomatis ke deteksi jaringan...', true);
          }
          tryNetworkIpFallback(silent, 'DENIED');
          return;
        }
        // Tier 2: Auto-Fallback Network/Cell-Tower Geolocation (enableHighAccuracy: false)
        navigator.geolocation.getCurrentPosition(
          function (pos2) {
            const c = pos2.coords;
            applyCoordinates(c.latitude, c.longitude, c.accuracy, c.speed, c.heading, 'GPS SELULER', '');
            if (!silent && global.AsikeApp) {
              global.AsikeApp.showToast(`📍 Lokasi Terkunci (Mode Seluler): ${toMaritimeDMS(c.latitude, true)} / ${toMaritimeDMS(c.longitude, false)}`);
            }
          },
          function () {
            // Tier 3: Auto-Fallback GeoIP
            tryNetworkIpFallback(silent, 'TIMEOUT');
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
        );
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 }
    );
  }

  function toggleLiveWatch() {
    if (!navigator.geolocation || (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1')) {
      if (global.AsikeApp) global.AsikeApp.showToast('Pantau Live GPS membutuhkan akses HTTPS. Mengambil posisi otomatis sekarang...', true);
      requestLocation(false);
      return;
    }
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
      if (global.AsikeApp) global.AsikeApp.showToast('📍 Pemantauan GPS Live dihentikan.');
      renderUI();
      return;
    }
    const loc = getGeoState();
    if (loc) loc.status = 'REQUESTING';
    renderUI();
    watchId = navigator.geolocation.watchPosition(
      function (pos) {
        const c = pos.coords;
        applyCoordinates(c.latitude, c.longitude, c.accuracy, c.speed, c.heading, 'GPS LIVE', '');
      },
      function () {
        if (watchId !== null) {
          navigator.geolocation.clearWatch(watchId);
          watchId = null;
        }
        tryNetworkIpFallback(false, 'WATCH_FALLBACK');
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10000 }
    );
    if (global.AsikeApp) global.AsikeApp.showToast('📡 Pemantauan GPS Live diaktifkan...');
    renderUI();
  }

  function applyPortPreset(portId) {
    if (!portId) return;
    const p = PORTS.find((x) => x.id === portId);
    if (!p) return;
    applyCoordinates(p.lat, p.lon, 50, null, null, 'PRESET PELABUHAN', p.name);
    const s = global.AsikeApp.getState();
    if (s && s.meta && s.meta.docPlaceMode === 'manual' && global.AsikeApp.isUnlocked()) {
      s.meta.docPlaceManual = p.name;
      global.AsikeApp.saveState();
      global.AsikeApp.renderLetterheadsAndSignatures();
      renderUI();
    }
    global.AsikeApp.showToast(`⚓ Posisi ditetapkan ke ${p.name}`);
  }

  function setDocPlaceMode(mode) {
    const s = global.AsikeApp.getState();
    if (!s || !s.meta) return;
    s.meta.docPlaceMode = mode === 'manual' ? 'manual' : 'auto';
    global.AsikeApp.saveState();
    global.AsikeApp.renderLetterheadsAndSignatures();
    renderUI();
    global.AsikeApp.showToast(
      s.meta.docPlaceMode === 'manual'
        ? '✍️ Lokasi pembuatan dokumen diubah ke Mode MANUAL.'
        : '📍 Lokasi pembuatan dokumen diubah ke Mode OTOMATIS.'
    );
  }

  function setDocPlaceManual(val) {
    const s = global.AsikeApp.getState();
    if (!s || !s.meta) return;
    s.meta.docPlaceManual = val;
    s.meta.docPlaceMode = 'manual';
    global.AsikeApp.saveState();
    global.AsikeApp.renderLetterheadsAndSignatures();
    renderUI();
  }

  function saveManualLocation() {
    const latEl = document.getElementById('manualLatInput');
    const lonEl = document.getElementById('manualLonInput');
    const lat = parseFloat(latEl ? latEl.value : '');
    const lon = parseFloat(lonEl ? lonEl.value : '');
    if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      global.AsikeApp.showToast('Koordinat tidak valid. Contoh Padang: -1.0005 dan 100.3705', true);
      return;
    }
    applyCoordinates(lat, lon, null, null, null, 'MANUAL', '');
    global.AsikeApp.showToast('📍 Koordinat manual berhasil disimpan & tersinkronisasi!');
  }

  function toggleIncludeOnPrint(checked) {
    const loc = getGeoState();
    if (!loc) return;
    loc.includeOnPrint = !!checked;
    global.AsikeApp.saveState();
    global.AsikeApp.renderLetterheadsAndSignatures();
  }

  function redirectToHttps() {
    if (location.protocol === 'http:') {
      location.href = 'https://' + location.host + location.pathname + location.search;
    }
  }

  function openGoogleMaps() {
    const loc = getGeoState();
    if (!loc || loc.lat == null || loc.lon == null) {
      global.AsikeApp.showToast('Ambil lokasi atau pilih pelabuhan preset terlebih dahulu.', true);
      return;
    }
    window.open(`https://www.google.com/maps?q=${loc.lat},${loc.lon}`, '_blank');
  }

  function renderUI() {
    const loc = getGeoState();
    const s = global.AsikeApp && global.AsikeApp.getState ? global.AsikeApp.getState() : null;
    if (!loc || !s) return;

    const placeMode = (s.meta && s.meta.docPlaceMode) || 'auto';
    const activePlace = getActiveDocPlace();
    const isHttpWarn = !window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1';

    // Show HTTPS switch banner if user opened via HTTP
    const httpsBtn = document.getElementById('gpsHttpsBtn');
    if (httpsBtn) httpsBtn.style.display = isHttpWarn ? 'inline-flex' : 'none';

    // Topbar GPS button
    const topBtn = document.getElementById('gpsTopBtn');
    if (topBtn) {
      if (loc.status === 'REQUESTING') {
        topBtn.className = 'btn btn-amber';
        topBtn.textContent = '📡 Mendeteksi...';
      } else if (loc.lat != null && loc.lon != null) {
        topBtn.className = 'btn btn-emerald';
        topBtn.textContent = watchId !== null ? '📡 GPS LIVE AKTIF' : '📍 LOKASI AKTIF';
      } else {
        topBtn.className = 'btn btn-cyan';
        topBtn.textContent = '📍 Izinkan Lokasi';
      }
    }

    const statusBadge = document.getElementById('gpsStatusBadge');
    if (statusBadge) {
      if (loc.lat != null && loc.lon != null) {
        statusBadge.className = 'pill pill-ok';
        statusBadge.textContent = watchId !== null ? 'LIVE TRACKING' : `${loc.source} AKTIF`;
      } else if (loc.status === 'REQUESTING') {
        statusBadge.className = 'pill pill-info';
        statusBadge.textContent = 'MENDETEKSI LOKASI...';
      } else {
        statusBadge.className = 'pill pill-warn';
        statusBadge.textContent = 'SIAP DIAKTIFKAN';
      }
    }

    const liveBtn = document.getElementById('gpsLiveToggleBtn');
    if (liveBtn) {
      liveBtn.textContent = watchId !== null ? '⏹ Hentikan Live GPS' : '📡 Pantau Live GPS';
      liveBtn.className = watchId !== null ? 'btn btn-sm btn-danger' : 'btn btn-sm btn-violet';
    }

    const dmsEl = document.getElementById('gpsDmsDisplay');
    const decEl = document.getElementById('gpsDecDisplay');
    const portEl = document.getElementById('gpsPortDisplay');
    const metaEl = document.getElementById('gpsMetaDisplay');

    if (loc.lat != null && loc.lon != null) {
      if (dmsEl) dmsEl.textContent = `${loc.dmsLat}  /  ${loc.dmsLon}`;
      if (decEl) decEl.textContent = `Sumber: ${loc.source} | Lat: ${loc.lat}, Lon: ${loc.lon}` + (loc.accuracy != null ? ` (±${loc.accuracy} m)` : '');
      if (portEl) portEl.textContent = `Dekat: ${loc.nearestPort} (${loc.nearestDistNm} NM) | Sisa ke Teluk Bayur: ${loc.distToPadangNm} NM`;
      if (metaEl) metaEl.textContent = `Lokasi Pembuatan Dokumen Aktif: "${activePlace}" (${placeMode === 'manual' ? 'MANUAL' : 'OTOMATIS'}) | Update: ${loc.updatedAt}`;
    } else {
      if (dmsEl) dmsEl.textContent = `Lokasi Dokumen Aktif: ${activePlace}`;
      if (decEl) decEl.textContent = 'Tekan "📍 Deteksi Lokasi Otomatis" (GPS Satelit + Fallback Seluler & Jaringan) atau pilih Pelabuhan di bawah.';
      if (portEl) portEl.textContent = 'Deteksi pelabuhan terdekat & jarak ke Teluk Bayur (NM) berjalan otomatis.';
      if (metaEl) metaEl.textContent = isHttpWarn
        ? 'Catatan: Anda membuka via HTTP. Gunakan tombol "🔒 Buka via HTTPS" untuk GPS satelit presisi, atau klik Deteksi Lokasi untuk mode jaringan.'
        : 'Koneksi Aman (HTTPS) — GPS Satelit, Seluler & Jaringan siap digunakan.';
    }

    // Sync Document Place Mode controls (Dashboard & System Tab)
    ['dashPlaceMode', 'sysPlaceMode'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = placeMode;
    });
    ['dashPlaceManual', 'sysPlaceManual'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        if (document.activeElement !== el) el.value = s.meta.docPlaceManual || '';
        el.style.display = placeMode === 'manual' ? 'block' : 'none';
      }
    });
    const activePreviewEl = document.getElementById('docPlaceActiveBadge');
    if (activePreviewEl) {
      activePreviewEl.textContent = `Lokasi TTD Dokumen: ${activePlace}`;
    }

    // Populate Port Preset Dropdowns once
    ['dashPortPreset', 'sysPortPreset'].forEach((id) => {
      const sel = document.getElementById(id);
      if (sel && sel.options.length <= 1) {
        sel.innerHTML = `<option value="">-- Pilih Cepat Pelabuhan Indonesia --</option>` +
          PORTS.map((p) => `<option value="${p.id}">⚓ ${p.name}</option>`).join('');
      }
    });

    const chk = document.getElementById('sysIncludeGpsPrint');
    if (chk) chk.checked = loc.includeOnPrint !== false;

    const latIn = document.getElementById('manualLatInput');
    const lonIn = document.getElementById('manualLonInput');
    if (latIn && document.activeElement !== latIn && loc.lat != null) latIn.value = loc.lat;
    if (lonIn && document.activeElement !== lonIn && loc.lon != null) lonIn.value = loc.lon;
  }

  function init() {
    renderUI();
    if (navigator.permissions && navigator.permissions.query) {
      try {
        navigator.permissions.query({ name: 'geolocation' }).then(function (res) {
          if (res.state === 'granted') requestLocation(true);
        }).catch(function () {});
      } catch (e) {}
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(init, 120);
  });

  global.AsikeGeo = {
    PORTS,
    requestLocation,
    toggleLiveWatch,
    applyPortPreset,
    setDocPlaceMode,
    setDocPlaceManual,
    getActiveDocPlace,
    saveManualLocation,
    toggleIncludeOnPrint,
    redirectToHttps,
    openGoogleMaps,
    getGeoState,
    renderUI
  };
})(window);
