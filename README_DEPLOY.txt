====================================================================
  MV. ASIKE GLOBAL — PORTAL OPERASIONAL KAPAL TERPADU (ASIKE-OS v5.4)
  PT. MANDIRI SEJAHTERA ABADI LINE (JAKARTA)
  Developer: ESRON STEPANUS (Second Officer)
====================================================================

PEMBARUAN UTAMA v5.4 (REAL-TIME FIREBASE SYNC + FIX STOK & LOG OBAT):
1. REAL-TIME MULTI-PERANGKAT VIA FIREBASE REALTIME DATABASE:
   - Terhubung langsung ke: https://esron-c68d6-default-rtdb.firebaseio.com
   - Semua orang yang membuka https://asikeglobal.my.id/ otomatis
     melihat perubahan data secara REAL-TIME (< 1 detik tanpa refresh)
     melalui koneksi EventSource (SSE) + polling otomatis.
   - Hanya Developer (login PIN SHA-256) yang dapat mengubah & mengirim
     data ke Firebase; pengunjung mode baca tidak bisa menimpa database.
   - Dilengkapi cadangan lokal IndexedDB + BroadcastChannel agar data
     tidak pernah hilang saat muat ulang meski localStorage penuh/offline.

2. PERBAIKAN PENUH STOK & LOG PEMAKAIAN OBAT:
   - Validasi ketat: menolak pemakaian jika stok 0 atau jumlah > sisa stok.
   - Stok di Daftar Inventaris Obat otomatis berkurang, badge status
     (AMAN / STOK MENIPIS / STOK HABIS) & dropdown langsung terupdate.
   - Menghapus catatan di Log Pemakaian Obat otomatis mengembalikan
     jumlah stok obat (+qty) ke Daftar Inventaris Obat.
   - Perubahan langsung dikirim ke Firebase & tersimpan permanen.

3. SELURUH PERBAIKAN v5.2 & v5.3 TETAP UTUH:
   - Paraf resmi Anda di kolom PETUGAS Log Pemakaian Obat.
   - Fix cetak PDF saat Mode Edit aktif (form hitam & kolom AKSI hilang).
   - Paket SEO Google (robots.txt, sitemap.xml, verifikasi GSC) &
     patch anti-mode gelap PDF tetap utuh.

CATATAN PENTING RULES FIREBASE:
Pastikan di Firebase Console -> Realtime Database -> Rules sudah
mengizinkan akses baca/tulis pada path asike_global_live:
{
  "rules": {
    "asike_global_live": {
      ".read": true,
      ".write": true
    }
  }
}

CARA UPDATE KE GITHUB LEWAT TERMUX:
  cd ~/portal-asike
  unzip -o ~/storage/downloads/MV_ASIKE_GLOBAL_PORTAL_V54_REALTIME.zip
  rm -rf wa-bot
  git add -A
  git commit -m "Update v5.4: Real-Time Firebase Sync, Fix Stok & Log Obat, IndexedDB Backup"
  git push origin main
