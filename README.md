# KasirKu Minimart

Aplikasi kasir POS (Point of Sale), manajemen stok, dan katalog belanja minimarket berbasis web & Android (Capacitor).

## Fitur Utama
- **Mode Kasir POS (`index.html`)**:
  - Pencarian barang cepat & dukungan input/scan **Barcode / SKU** (tekan Enter langsung masuk keranjang).
  - Filter kategori minimart (`Sembako`, `Minuman`, `Makanan Ringan`, `Kebutuhan Rumah`, `Lainnya`).
  - Perhitungan diskon, pilihan metode bayar (**Tunai**, **QRIS**, **Transfer**), tombol nominal cepat, dan hitung **kembalian otomatis**.
  - **Cetak Struk** thermal/browser dan kirim struk belanja langsung ke **WhatsApp** pelanggan.
  - Pengurangan stok otomatis setiap kali transaksi selesai.
- **Mode Admin & Gudang (PIN default `1234`)**:
  - Kelola master barang (barcode, kategori, satuan, harga modal, harga jual, stok, aktif/nonaktif).
  - Tombol `+Stok` cepat untuk restok barang masuk.
  - Laporan transaksi harian, **omzet**, **estimasi laba kotor**, dan peringatan **stok menipis**.
  - Backup & restore data ke file JSON.
- **Mode Dual-App (`www_owner/` & `www_customer/`)**:
  - Aplikasi terpisah untuk Pemilik dan Pelanggan dengan sinkronisasi kode katalog & pesanan WhatsApp.

## Cara Menjalankan
Buka file `index.html` langsung di browser HP/PC, atau unggah ke GitHub Pages / build menjadi APK Android melalui GitHub Actions.

## Update katalog manual Owner → Customer (versi 1.1)

Tidak memerlukan Firebase atau server.

1. Buka APK Owner dan ubah produk/harga/ketersediaan serta profil toko.
2. Tekan **Export Update Customer** pada bagian atas. Aplikasi mengunduh file `kasirku-update-YYYY-MM-DD.json`.
3. Kirim file tersebut ke perangkat pelanggan (WhatsApp, Bluetooth, kabel, atau berbagi file).
4. Di APK Customer, tekan **Update Katalog** → pilih file JSON dari Owner.
5. Customer memvalidasi format, menyimpan cadangan katalog lama, lalu menerapkan produk dan profil toko terbaru.

Catatan:
- Data pesanan/riwayat pelanggan tidak dihapus saat katalog diperbarui.
- APK Customer menyimpan satu cadangan katalog sebelumnya. Pulihkan melalui **Pengaturan → Pulihkan Katalog Sebelumnya**.
- File dengan versi lebih lama akan meminta konfirmasi sebelum diterapkan.
- Kode katalog `HDM1:` lama masih didukung. Alur pesanan Customer ke Owner melalui `HDO1:` tetap tersedia.
- Ini adalah transfer manual: Owner tidak dapat mengubah data di perangkat Customer sebelum file update dikirim dan diimpor.

## Build APK

Repository menyediakan GitHub Actions terpisah untuk APK Kasir, Owner, dan Customer. Unggah folder proyek ini ke repository GitHub, lalu jalankan workflow yang sesuai pada tab **Actions**. Pastikan konfigurasi Android/Capacitor mengikuti workflow masing-masing.
