====================================================================
  MV. ASIKE GLOBAL — PORTAL OPERASIONAL KAPAL TERPADU (ASIKE-OS v4.2)
  PT. MANDIRI SEJAHTERA ABADI LINE (JAKARTA)
  Developer: ESRON STEPANUS (Second Officer)
====================================================================

ISI PAKET WEBSITE:
1. index.html              -> Halaman utama Portal Terpadu
2. assets/css/style.css    -> Desain Linux Modern + Engine Print A4 Anti-Terpotong
3. assets/js/data.js       -> Data Lengkap 21 Crew, 24 Obat, Clearance Padang, Voyage Memo, Nil List, MDH
4. assets/js/qrcode.js     -> Generator QR Code Digital Offline (Tanpa Internet/CDN)
5. assets/js/app.js        -> Engine Edit PIN (301298), Auto-Save, Upload/Gambar TTD, Realtime Clock, Print
6. assets/js/wa-bot-ui.js  -> ASIKE-BOT WA Command Center + Live Linux Bot Terminal + Radar Expired
7. wa-bot/                 -> Bonus Bot WhatsApp 24/7 untuk Termux Android (Node.js Baileys)
8. .htaccess               -> Konfigurasi otomatis untuk InfinityFree
9. CNAME.example           -> Template custom domain untuk GitHub Pages

PASSWORD EDIT MODE: 301298
- Mode default adalah READ-ONLY (Aman dilihat Nakhoda/Agen/Syahbandar).
- Klik tombol [LOCKED / UNLOCK EDIT] di pojok kanan atas, masukkan PIN: 301298.
- Semua perubahan otomatis tersimpan (AUTO SAVE) di browser perangkat Anda.
- Gunakan tombol [EXPORT BACKUP JSON] untuk menyalin data ke HP/Laptop lain atau ke Bot Termux.

====================================================================
CARA DEPLOY KE GITHUB PAGES + CUSTOM DOMAIN:
====================================================================
1. Buat repository baru di GitHub (contoh: portal-asike-global).
2. Ekstrak file ZIP ini, upload semua isi folder (index.html, assets/, dll) ke repository.
3. Masuk ke Settings -> Pages -> Branch: main -> Save.
4. Untuk Custom Domain:
   - Ubah nama file CNAME.example menjadi CNAME, lalu isi dengan domain Anda.
   - Di penyedia domain (DNS), arahkan A Record ke:
     185.199.108.153
     185.199.109.153
     185.199.110.153
     185.199.111.153
   - Centang "Enforce HTTPS" di GitHub Pages.

====================================================================
CARA DEPLOY KE INFINITYFREE + CUSTOM DOMAIN:
====================================================================
1. Login ke Control Panel InfinityFree -> tambahkan domain Anda di "Addon Domains".
2. Buka Online File Manager (atau via Termux lftp) -> masuk ke folder `htdocs/`.
3. Upload seluruh isi ZIP ini (index.html, .htaccess, folder assets/) ke dalam `htdocs/`.
4. Website langsung aktif 100% tanpa perlu database MySQL!

====================================================================
CARA JALANKAN BOT WHATSAPP OTOMATIS DI TERMUX (OPSIONAL):
====================================================================
1. Buka Website -> Menu [07 // TANDA TANGAN & SISTEM] -> Klik [Export Backup JSON].
2. Pindahkan file `asike-data.json` ke folder `wa-bot/`.
3. Di Termux ketik:
   cd wa-bot
   bash start-termux.sh
4. Scan QR WhatsApp -> Bot langsung aktif merespon !menu, !crew, !expired, !obat, !clearance, !eta 8!
