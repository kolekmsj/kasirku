# KasirKu Minimart 2.0

Aplikasi POS minimarket berbasis web dan Android (Capacitor), dengan tiga aplikasi terpisah: Kasir, Owner, dan Customer.

## Pembaruan versi 2.0
- Tampilan Kasir dirapikan menjadi workspace POS tiga kolom yang terinspirasi dari `pos_minimarket_mini`: katalog dan kategori, keypad/aksi transaksi, serta keranjang dan ringkasan pembayaran.
- Tema Owner dan Customer diselaraskan dengan identitas POS Minimart (header gelap, aksen merah/amber, kartu dan tombol konsisten).
- Owner dapat membuat file update katalog `.json` berisi versi, waktu export, profil toko, dan daftar produk.
- Customer dapat mengimpor file update dari Owner tanpa instal ulang APK.
- Customer menyimpan backup katalog sebelum impor dan dapat memulihkan katalog sebelumnya.
- Riwayat pesanan dan isi keranjang Customer tidak ikut diganti oleh update katalog.
- Transfer kode HDM1/HDO1 yang sudah ada tetap dipertahankan untuk kompatibilitas.

## Alur update manual Owner → Customer
1. Owner mengubah produk/profil toko lalu menyimpan perubahan.
2. Buka menu Pengaturan Toko & WA, lalu tekan **Export Update (.json)** (atau gunakan **Salin Kode Menu** untuk metode lama).
3. Kirim file JSON ke perangkat Customer melalui WhatsApp, Bluetooth, kabel, atau media berbagi file.
4. Customer buka Pengaturan Toko, tekan **Import File Update**, lalu pilih file JSON dari Owner.
5. Aplikasi memvalidasi file, menyimpan backup katalog lama, lalu memperbarui katalog dan profil toko.

## Aplikasi
- `index.html`: APK Kasir (POS dan inventori lokal).
- `www_owner/`: APK Owner (produk, pesanan, profil toko, export update).
- `www_customer/`: APK Customer (katalog, keranjang, pesanan, import update).

## Build APK
Gunakan workflow GitHub Actions yang tersedia:
- `build-apk.yml`: Kasir.
- `build-owner-apk.yml`: Owner.
- `build-customer-apk.yml`: Customer.

Buka file HTML masing-masing untuk pengujian awal di browser, atau jalankan workflow terkait untuk membangun APK Android.

## Catatan
- Sistem update versi 2.0 bekerja secara manual melalui file JSON atau kode transfer. Tidak memerlukan Firebase/server.
- Data setiap APK tersimpan lokal di perangkat masing-masing. File update katalog tidak memindahkan transaksi kasir atau riwayat pesanan.
- Build Android perlu dijalankan melalui GitHub Actions atau lingkungan Android/Gradle; ZIP sumber ini bukan APK hasil build.
