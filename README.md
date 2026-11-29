# PantauTPS

**Sistem pemantauan volume sampah berbasis IoT untuk pengelolaan persampahan Kota Bandung.**

Final Project Praktikum Smart City, Kelompok 17.

![Halaman depan PantauTPS](docs/screenshots/depan.jpg)

> [!NOTE]
> Repositori ini berisi mockup interaktif. Isi TPS, truk, laporan, dan hasil uji adalah **data simulasi**. Aplikasi belum terhubung ke sensor atau ThingsBoard, dan bukan layanan resmi DLH Kota Bandung.

## Apa ini?

Kota Bandung menghasilkan sekitar 1.496 ton sampah per hari, sedangkan kuota ke TPA Sarimukti sekitar 981 ton. Setelah sekitar 300 ton diolah mandiri, masih ada kira-kira 200 ton per hari yang tidak punya tempat buang.

PantauTPS adalah rancangan sistem yang membaca isi TPS dengan sensor ultrasonik, membandingkannya dengan kuota TPA, lalu memberi tahu petugas sebelum sampah menumpuk. Sistem ini tidak menambah kapasitas TPA, tetapi memberi waktu lebih awal untuk bertindak.

## Fitur

| Fitur | Keterangan |
|---|---|
| Ringkasan DLH | Selisih timbulan terhadap kuota, proyeksi sampai pukul 24.00, dan peringatan |
| Peta 3D | Isi setiap TPS sebagai kolom, posisi truk, dan laporan warga |
| Detail TPS | Penampang bak, riwayat isi, kondisi sensor, dan perkiraan waktu penuh |
| Rute angkut | Jadwal tetap dibandingkan dengan rute berbasis data |
| Uji skenario | Libur panjang, kuota dipangkas, TPA tutup, dan olah 500 ton |
| Lapor warga | Pilih jenis, tandai lokasi, tambah foto, lalu lacak statusnya |
| Aplikasi petugas | Tugas terurut dari TPS paling penuh |
| Satu data | Penyeragaman data sensor, DLH, kecamatan, dan bank sampah |
| Uji kinerja | Rancangan tampilan untuk tiga target pengujian |

## Tampilan

| Ringkasan | Peta 3D |
|---|---|
| ![Ringkasan](docs/screenshots/ringkasan.jpg) | ![Peta 3D](docs/screenshots/peta.jpg) |

| Detail TPS | Rute angkut |
|---|---|
| ![Detail TPS](docs/screenshots/detail.jpg) | ![Rute angkut](docs/screenshots/rute.jpg) |

| Uji skenario | Aplikasi petugas |
|---|---|
| ![Uji skenario](docs/screenshots/skenario.jpg) | ![Aplikasi petugas](docs/screenshots/petugas.jpg) |

## Arsitektur yang diusulkan

```mermaid
flowchart LR
  A["Perangkat<br/>Sensor ultrasonik"] -->|NB-IoT| B["Jaringan operator"]
  B -->|"MQTT / CoAP"| C["Platform<br/>ThingsBoard"]
  D["DLH, kecamatan,<br/>bank sampah"] --> C
  C --> E["Dashboard DLH"]
  C --> F["Aplikasi petugas"]
  G["Laporan warga"] --> C
```

Target pengujian prototype: selisih pengukuran maksimal 10%, notifikasi maksimal 15 menit setelah data masuk platform, dan uptime minimal 99%.

## Menjalankan

Butuh [Node.js](https://nodejs.org) versi 22 atau lebih baru.

```bash
git clone https://github.com/zeinmhasan/FP-Praktikum-SmartCity-Kel-17.git
cd FP-Praktikum-SmartCity-Kel-17/pantautps
npm install
npm run dev
```

Buka alamat yang muncul di terminal. Peta membutuhkan internet, sedangkan halaman lain tidak.

## Teknologi

React, Vite, React Router, Zustand, MapLibre GL, dan Motion. Grafik dibuat sendiri dengan SVG.

## Struktur

```
pantautps/
  src/pages/        halaman
  src/components/   peta, grafik, dan komponen lain
  src/store/        mesin simulasi
  src/data/         data TPS contoh
docs/screenshots/   gambar README
```

## Sumber dan kredit

Angka kota berasal dari Tawakal (2025), Bagaskara (2026), dan Kompas TV (2026). Foto dari Unsplash, dengan kredit di kaki halaman depan. Peta oleh OpenFreeMap dan kontributor OpenStreetMap.

## Tim

Kelompok 17: Muhammad Farrel Rafli Al Fasya, Tasya Aulia Darmawan, dan Zein Muhammad Hasan.
