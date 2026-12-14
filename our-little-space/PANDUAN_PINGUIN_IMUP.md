# Panduan kode Pinguin Imup

Semua kode web ada di `src/main.jsx` (satu file) dan `src/style.css`.
Bagian yang ngurus Pinguin Imup dan Galeri Kenangan ada di sini:

## Tampilan & logika (src/main.jsx)
| Bagian | Baris kira-kira | Isi |
|---|---|---|
| `PetPenguin` | 867 | Gambar pinguin (SVG), ekspresi, aksesori yang dipakai |
| `PetGame` | 915 | Mini game Tangkap ikan & Tangkap bintang |
| `WARD`, `WEAR_POS`, `WEAR_FIX` | 962 | Daftar 68 item lemari + posisi pas dipakai |
| `useStarAward` | 993 | Ngasih ⭐ dari mini game (batas harian) |
| `GuessPic`, `MemoryCards` | 1001 | Mini game Tebak gambar & Kartu memori |
| `Wardrobe` | 1030 | Jendela Lemari: kotak hadiah, pakai/lepas item |
| `petRpc` | 1104 | Kirim aksi rawat ke database |
| `PetHide` | 1129 | Petak umpet harian |
| `CasaPet` | 1137 | Kartu utama pinguin: rawat, main, lemari, diary, ngambek, level |
| `MuseumCss` | 558 | Galeri Kenangan versi lorong (cadangan) |
| `Gallery3D` | 639 | Galeri Kenangan versi ruangan 3D + analog |

File lain:
- `src/galeri3d.js` : mesin ruangan 3D (three.js), tabrakan furnitur, kamera
- `public/galeri/` : sprite pinguin jalan (16 frame) + model ruangan `room.json`
- `public/wardrobe/` : gambar item lemari (`w/` = versi dipakai), kotak hadiah, ikon game

## Database (supabase/)
- `add_pet3.sql` : tabel `casa_pet`, `pet_daily`, fungsi `pet_action`, level
- `add_wardrobe.sql` : bintang, katalog lemari, kotak hadiah, `pet_wear`
- `fix_pet_action.sql` : perbaikan kolom fish
- `update_semua.sql` : gabungan semua update di atas

## Angka penting
- Level XP: 0, 60, 180, 400, 750, 1200
- Ngambek kalau 12 jam nggak dirawat
- ⭐ per orang 25/hari, total 150/hari
- Harga kotak: 80 / 200 / 450 / 900 ⭐
- Galeri: 7 foto per ruangan

## Jalanin di komputer
```
npm install
VITE_DEMO=true npm run dev      # mode demo, tanpa database
```
Buat versi asli, isi `.env.local` dengan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
