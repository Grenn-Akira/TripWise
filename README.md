# TripWise

Aplikasi web perencanaan perjalanan berbasis **Next.js (App Router)**, **TypeScript**, dan **Tailwind CSS v4** dengan desain semi-glassmorphism palet 4-Blue (`#0D47A1`, `#2196F3`, `#90CAF9`, `#E3F2FD`).

## Alur Utama Aplikasi

1. **Halaman Awal Pre-Login (`/`)**: Form rencana awal (Kota Tujuan, Tanggal Berangkat, Total Hari, Jumlah Anggota, Estimasi Batas Budget). Tidak ada pilihan Plan A/B di awal karena sistem yang menghitung dan menghasilkan opsinya.
2. **Login & Buat Profil (`/login`)**: Mendukung masuk dan pembuatan profil (username, password, nama panggilan).
   - Jika berasal dari form awal (`/`), setelah masuk otomatis diarahkan ke **Your Trips** (`/trips`).
   - Jika langsung masuk dari awal, otomatis diarahkan ke **Dashboard** (`/dashboard`) dengan **Empty State** apabila belum ada trip aktif.
3. **Dashboard (`/dashboard`)**:
   - **Empty State**: Ajakan memulai perjalanan baru di `/trips` (+ tombol *Muat Demo Trip Yogyakarta* untuk pratinjau cepat).
   - **Active Bento**: Tampilan bento 3 kolom di desktop dan versi mobile-native di layar kecil (Hero kota, cuaca frosted orb, porsi pengeluaran, split bill, kurva pengeluaran harian, peta rute, hotel terpilih beserta fasilitas, tiket transport `TUGU ⇄ HOTEL`, timeline harian interaktif, dan kartu gelap `Trip Selesai`).
4. **Discover (`/discover`)**: Peta destinasi interaktif berbasis **Leaflet + OpenStreetMap** (dengan switcher gaya peta `OSM` / `Bersih` / `Satelit`), pencarian lokasi bebas via OpenStreetMap Nominatim (`/api/geocode`), klik langsung di peta untuk menambah titik kustom, filter kategori, harga tiket, durasi, opsi sewa kendaraan, dan tombol *Jadikan Tujuan Trip*.
7. **Profile (`/profile`)**: Halaman khusus profil, warna avatar, bio singkat, ringkasan statistik riil lokal (`Aktif`, `Draft`, `Arsip`), preferensi awal perjalanan (default jumlah anggota, budget, fasilitas favorit), reset data lokal, dan tombol **Keluar dari Akun**.
5. **Your Trips (`/trips`)**:
   - **Search & Kebutuhan**: Pilih destinasi, preferensi opsional transport/hotel, dan fasilitas (`WiFi`, `Kulkas`, `Lemari`, `AC`, `Sarapan`, `Kolam Renang`, `Parkir`). Mendukung **Simpan sebagai Draft** dan **Hapus Draft**.
   - **Compare 3 Plan (`Plan A`, `B`, `C`)**: Perbandingan otomatis prioritas penginapan, hemat, dan eksplorasi lengkap dengan toggle **sewa kendaraan wisata opsional**.
   - **Rincian Akhir & Split Bill**: Pembagian biaya rata atau nominal kustom per anggota, status lunas, dan salin ringkasan.
   - **Trip Terpilih & Opsi Tersisa**: Saat kembali ke `/trips` dengan trip aktif, 2 opsi plan lain tetap tersimpan dan bisa diaktifkan kapan saja.
6. **Archive (`/archive`)**: Riwayat trip yang sudah diarsipkan dari Dashboard lengkap dengan detail biaya, duplikasi rencana baru, dan hapus arsip.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Untuk pengecekan kualitas kode:

```bash
npm run typecheck
npm run lint
npm run build
```

## Cara Mengganti Data Dummy dengan Dataset Tim

Semua data sementara terpusat di **`src/data/mock-dataset.ts`** mengikuti kontrak tipe di **`src/types/trip.ts`**:

- `CITIES` (`CityItem[]`)
- `DESTINATIONS` (`DestinationItem[]`, termasuk `optionalRental` jika ada sewa kendaraan di lokasi wisata)
- `HOTELS` (`HotelItem[]`, termasuk array `facilities`)
- `TRANSPORTS` (`TransportItem[]`)

Setelah dataset CSV/JSON tim di-push, cukup petakan ke tipe tersebut di `src/data/mock-dataset.ts` (atau sediakan API route di `src/app/api/`). Seluruh generator 3 plan di `src/lib/trip-generator.ts` dan seluruh halaman UI akan langsung mengikuti data baru.

## Keterangan Aset Foto

Foto destinasi dan hotel lokal berada di `public/images/` (bersumber dari Wikimedia Commons):
- `jogja-hero.jpg`: Prambanan & Gunung Merapi
- `hotel-pool.jpg`: Kolam resort tropis
- `jogja-coast.jpg`: Pantai Indrayanti, Gunungkidul
- `bali-coast.jpg`: Pantai Kelingking, Nusa Penida
- `bandung.jpg`: Gedung Sate, Bandung
- `bromo.jpg`: Sunrise Kaldera Bromo
- `surabaya.jpg`: Jembatan Suramadu, Surabaya
