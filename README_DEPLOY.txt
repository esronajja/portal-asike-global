====================================================================
  MV. ASIKE GLOBAL — PORTAL OPERASIONAL KAPAL TERPADU (ASIKE-OS v4.4)
  PT. MANDIRI SEJAHTERA ABADI LINE (JAKARTA)
  Developer: ESRON STEPANUS (Second Officer)
====================================================================

ISI PAKET WEBSITE:
1. index.html                      -> Halaman utama Portal Terpadu
2. assets/css/style.css            -> Desain Linux Modern + Engine Print 1 Halaman HVS/A4 Penuh
3. assets/img/logo-msal.png        -> Logo Kop Surat Resmi Bendera MSA
4. assets/img/ttd-master.png       -> TTD & Stempel Resmi Kapten (Berkas Clearance Padang)
5. assets/img/ttd-second-officer.png -> TTD & Stempel Resmi Mualim II (Obat, Pemakaian, Crew List, Dokumen Crew)
6. assets/js/data.js               -> Data Lengkap 21 Crew, 24 Obat, Clearance Padang, Voyage Memo, Nil List, MDH
7. assets/js/app.js                -> Engine Edit PIN (301298), Auto-Save, Print HVS 1 Lembar, TTD & Backup
8. assets/js/geo.js                -> Engine Izin Akses Lokasi GPS Realtime & Jarak ke Teluk Bayur (NM)
9. assets/js/wa-bot-ui.js          -> ASIKE-BOT WA Command Center + Live Linux Bot Terminal
10. wa-bot/                        -> Bonus Bot WhatsApp 24/7 untuk Termux Android (Node.js Baileys)
11. CNAME & .htaccess              -> Siap pakai untuk GitHub Pages (asikeglobal.my.id) & InfinityFree

ATURAN TANDA TANGAN OTOMATIS:
- Berkas ke Padang (Checklist, Voyage Memo, Nil List, MDH, Vaccination List) -> TTD & Stempel KAPTEN saja.
- Inventaris Obat, Pemakaian Obat, Crew List & Dokumen Crew Asike -> TTD & Stempel MUALIM II (ESRON STEPANUS) saja.
- QR Code telah dihapus sepenuhnya sesuai permintaan.

PASSWORD EDIT MODE: 301298

CARA UPDATE KE GITHUB LEWAT TERMUX:
  cd ~/portal-asike
  unzip -o ~/storage/downloads/MV_ASIKE_GLOBAL_PORTAL_V44_FINAL.zip
  rm -rf wa-bot
  git add .
  git commit -m "Update v4.4: Logo MSA, TTD resmi per dokumen, GPS, tanpa QR, print 1 HVS full"
  git push origin main
