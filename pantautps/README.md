# PantauTPS

Demo konsep pemantauan volume sampah TPS Kota Bandung berbasis IoT. Proyek akhir Smart City, Kelompok 17.

## Menjalankan

```
npm install
npm run dev
```

Buka alamat yang muncul di terminal. Untuk versi jadi: `npm run build`, lalu `npm run preview`. Isi folder `dist` bisa diunggah ke hosting statis mana pun.

Peta membutuhkan internet (OpenFreeMap). Halaman lain berjalan tanpa internet.

## Halaman

| Alamat | Isi |
|---|---|
| `#/` | Halaman depan |
| `#/dasbor` | Ringkasan DLH: neraca timbulan dan kuota, 30 TPS, peringatan |
| `#/dasbor/peta` | Peta 3D isi TPS, truk, dan laporan |
| `#/dasbor/tps` | Daftar dan rincian TPS |
| `#/dasbor/rute` | Jadwal tetap dibandingkan rute berbasis data |
| `#/dasbor/andai` | Uji skenario |
| `#/dasbor/laporan` | Antrean laporan warga |
| `#/dasbor/data` | Penyeragaman format data |
| `#/dasbor/uji` | Uji kinerja terhadap target proposal |
| `#/lapor` | Form laporan warga |
| `#/petugas` | Aplikasi petugas |

## Asal data

Dari proposal: timbulan 1.496 ton, kuota 981 ton, olah mandiri 300 ton, linimasa kejadian, dan tiga target pengujian.

Simulasi: lokasi dan isi TPS, truk, laporan, riwayat 30 hari, serta semua angka di halaman uji kinerja. Satu TPS contoh mewakili satu kecamatan, dan bobot timbulan per kecamatan adalah perkiraan.

Asumsi rute: jarak garis lurus dikali 1,35, kecepatan 22 km/jam, 21 menit per TPS, 2,8 km per liter. Kapasitas truk dan kemacetan belum dihitung.

Laporan warga hanya tersimpan di peramban (localStorage).

## Kredit

Foto dari Unsplash, daftar lengkap ada di kaki halaman depan. Peta oleh OpenFreeMap dan OpenStreetMap.
