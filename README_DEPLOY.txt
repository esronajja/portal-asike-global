====================================================================
  MV. ASIKE GLOBAL — PORTAL OPERASIONAL KAPAL TERPADU (ASIKE-OS v4.5)
  PT. MANDIRI SEJAHTERA ABADI LINE (JAKARTA)
  Developer: ESRON STEPANUS (Second Officer)
====================================================================

FITUR VERIFIKASI QR KEASLIAN DOKUMEN (BARU DI v4.5):
- Setiap dokumen yang dicetak menampilkan Kartu Verifikasi Keaslian Digital
  di pojok kiri bawah (sejajar dengan Tanda Tangan di kanan bawah) agar
  tetap rapi tepat 1 LEMBAR HVS/A4 PENUH.
- Setiap kali Anda menekan Print, sistem otomatis menerbitkan KODE UNIK ACAK
  baru (contoh: AG-2612-8K4M-9X2P) dan mencatatnya di Riwayat Verifikasi.
- Saat QR dipindai pakai kamera HP siapa pun (Syahbandar/Agen/KKP/Kantor),
  otomatis terbuka halaman Sertifikat Verifikasi Keaslian modern yang
  menyatakan bahwa dokumen tersebut ASLI & SAH milik MV. ASIKE GLOBAL.

ATURAN TANDA TANGAN OTOMATIS:
- Berkas ke Padang (Checklist, Voyage Memo, Nil List, MDH, Vaccination List)
  -> Tanda Tangan & Stempel KAPTEN saja.
- Inventaris Obat, Log Pemakaian Obat, Crew List & Dokumen Crew Asike
  -> Tanda Tangan & Stempel MUALIM II (ESRON STEPANUS) saja.

PASSWORD EDIT MODE: 301298

CARA UPDATE KE GITHUB LEWAT TERMUX:
  cd ~/portal-asike
  unzip -o ~/storage/downloads/MV_ASIKE_GLOBAL_PORTAL_V45_VERIFIED_QR.zip
  rm -rf wa-bot
  git add -A
  git commit -m "Update v4.5: QR verifikasi keaslian dokumen kode unik acak tiap cetak"
  git push origin main
