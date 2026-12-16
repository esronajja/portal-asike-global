====================================================================
  MV. ASIKE GLOBAL — PORTAL OPERASIONAL KAPAL TERPADU (ASIKE-OS v4.7)
  PT. MANDIRI SEJAHTERA ABADI LINE (JAKARTA)
  Developer: ESRON STEPANUS (Second Officer)
====================================================================

PEMBARUAN UTAMA v4.7:
1. LOKASI ANTI-GAGAL (4-LAPIS) + LOKASI PEMBUATAN DOKUMEN (OTOMATIS / MANUAL):
   - Lapis 1: GPS Satelit akurasi tinggi (7 detik).
   - Lapis 2: Fallback otomatis ke GPS Seluler/Wi-Fi (stabil di dalam kapal/ruangan).
   - Lapis 3: Fallback otomatis via Jaringan IP (tetap dapat lokasi meski GPS/HTTPS terkendala).
   - Lapis 4: Pilihan Cepat Pelabuhan Indonesia & Input Manual Kota/Koordinat.
   - Lokasi pembuatan dokumen (di atas TTD) bisa dipilih OTOMATIS atau MANUAL.

2. KEAMANAN WEBSITE, LOGIN DEVELOPER & KODE UNIK DOKUMEN SHA-256:
   - Kode login Developer tidak lagi ditulis dalam teks biasa di source code, melainkan
     diverifikasi dengan Salted SHA-256 (1.000 putaran).
   - Proteksi Brute-Force (5x salah -> kunci otomatis 60 detik) + Auto-Lock 15 menit idle.
   - Header keamanan CSP, X-Frame-Options, dan Permissions-Policy: geolocation=(self).
   - Setiap dokumen cetak menghasilkan Kode Unik Acak + Checksum SHA-256 (AG-YYMM-XXXX-XXXX-CCCC)
     dan Tanda Tangan Digital SHA-256 (?k=...) yang langsung menolak segala pemalsuan URL.

3. SERTIFIKAT KEASLIAN PROFESIONAL MODERN (NON-LINUX):
   - Saat QR dipindai, tampil halaman Sertifikat Keaslian resmi berdesain eksekutif
     terang (Putih, Navy Maritim & Emas) lengkap dengan logo MSA, status validasi SHA-256,
     lokasi pembuatan dokumen, dan fitur cek kode manual.

CARA UPDATE KE GITHUB LEWAT TERMUX:
  cd ~/portal-asike
  unzip -o ~/storage/downloads/MV_ASIKE_GLOBAL_PORTAL_V47_QR_SCANFIX.zip
  rm -rf wa-bot
  git add -A
  git commit -m "Update v4.7: Perbaikan lokasi anti-gagal, keamanan SHA-256, sertifikat keaslian profesional"
  git push origin main
