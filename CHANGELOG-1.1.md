# KasirKu Minimart — Perubahan 1.1

- Menambahkan export katalog Owner menjadi file JSON bertanggal dengan metadata versi, waktu export, kode toko, profil, dan daftar produk.
- Menambahkan import file JSON pada APK Customer.
- Validasi tipe dan versi skema sebelum mengganti katalog.
- Menyimpan cadangan katalog/profil sebelumnya dan menyediakan pemulihan dari Pengaturan.
- Mempertahankan riwayat pesanan Customer saat katalog diperbarui.
- Menerapkan profil nama toko, alamat, dan WhatsApp dari file update.
- Mempertahankan kompatibilitas kode katalog HDM1 dan laporan pesanan HDO1.
- Memperbaiki literal string multi-baris yang menyebabkan pemeriksaan sintaks JavaScript gagal pada sumber awal.
