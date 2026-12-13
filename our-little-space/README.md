# Our Little Space ♡

Website komunitas dengan tema dark dreamy navy-purple. Maskotnya ilustrasi pinguin orisinal (`public/casa-penguin.svg`). Ganti file itu kalau mau pakai gambar lain yang kamu punya haknya.

## Fitur yang sudah disiapkan
- Beranda dengan logo Casa, usia server dan countdown anniversary.
- Wish Wall anonim dengan reaction.
- Memory Lane dengan pencarian.
- Video Archive dengan pencarian dan pemutar video.
- Our Journey: sejarah server + agenda event mendatang + arsip event.
- Kotak Saran (anonim, hanya admin yang bisa membaca).
- Admin dashboard untuk upload foto/video, menambah timeline/event, dan menghapus konten.
- Realtime subscription Supabase untuk perubahan konten.
- Layout responsif untuk HP dan laptop.

Tanggal awal Our Little Space diatur ke **14 Februari 2026**.

## A. Jalankan website di komputer
1. Install Node.js versi LTS dari https://nodejs.org/
2. Ekstrak ZIP ini.
3. Buka folder `our-little-space` di VS Code.
4. Buka Terminal di VS Code.
5. Jalankan:
   ```bash
   npm install
   ```
6. Salin `.env.example` menjadi `.env.local`.
7. Untuk melihat desain, jalankan:
   ```bash
   npm run dev
   ```
8. Buka alamat lokal yang ditampilkan Vite (biasanya `http://localhost:5173`).

Website bisa dibuka untuk melihat tampilannya tanpa Supabase, tetapi penyimpanan online, login, upload, dan realtime baru aktif setelah konfigurasi Supabase.

### Mode demo (opsional)
Untuk mencoba semua fitur, termasuk dashboard admin, tanpa Supabase:
```bash
VITE_DEMO=true npm run dev
```
Di Windows (PowerShell): `$env:VITE_DEMO="true"; npm run dev`.
Mode demo otomatis mati jika Supabase sudah diisi, dan datanya hilang saat halaman dimuat ulang. Jangan isi `VITE_DEMO` di Cloudflare Pages.

## B. Hubungkan Supabase
1. Buat project di https://supabase.com/
2. Buka Project Settings > API.
3. Salin Project URL dan publishable/anon key ke `.env.local`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Buka SQL Editor di Supabase.
5. Buka file `supabase/schema.sql`, salin seluruh isinya, lalu jalankan di SQL Editor.
6. Di Authentication > Users, buat user admin menggunakan email dan password kamu.
7. Salin UID user admin tersebut.
8. Di SQL Editor jalankan perintah ini dengan UID milikmu:
   ```sql
   insert into public.admins(user_id) values ('UID-ADMIN-KAMU');
   ```
9. Restart Vite (`Ctrl+C`, lalu `npm run dev`).

**Penting:** jangan pernah memasukkan `service_role` key ke `.env.local` frontend atau membagikannya. Gunakan hanya publishable/anon key. Password admin jangan dibagikan.

### Memasukkan wish dari Google Form 1000 Jam
File `supabase/seed_wishes_1000jam.sql` berisi 30 pesan & kesan dari form, tanpa nama atau identitas pengirim (jawaban kategori "si paling …" tidak ikut dimasukkan). Jalankan **sekali** di SQL Editor setelah `schema.sql`. Kalau dijalankan dua kali, wish-nya akan dobel.

### Casa Awards & Future Letters
- **Casa Awards** memakai hasil resmi acara *Time To Casa · 1000 Hours* (sertifikat di slide acara), disimpan di `src/data/awards-1000jam.json`. Untuk mengganti nama pemenang, cukup ubah file itu. Jumlah suara tidak ditampilkan.
- **Future Letters** butuh tabel `capsules` yang sudah termasuk di `supabase/schema.sql`. Kalau database dibuat sebelum fitur ini ada, jalankan ulang `schema.sql` (aman dijalankan ulang). Isi kapsul dikunci oleh database sampai 14 Februari berikutnya (zona waktu WIB), jadi tidak bisa diintip lewat website sebelum waktunya.

## C. Upload video dan foto
- Login melalui tombol Admin di footer website.
- Hanya akun yang UID-nya sudah dimasukkan ke tabel `admins` yang bisa mengelola konten.
- Foto disimpan di Supabase Storage bucket `memories`.
- Video bisa ditambahkan dengan 2 cara (pilih di form Tambah Video):
  - **Upload file**: disimpan di bucket `videos` Supabase (maks. 50 MB per file di paket gratis).
  - **Link YouTube / X**: tempel link video YouTube (boleh Unlisted) atau link postingan X yang berisi video. Video diputar langsung di website dan tidak memakai kuota Supabase. Postingan X harus dari akun publik.
- Kalau database sudah dibuat sebelum fitur link ada, jalankan ulang seluruh `supabase/schema.sql` di SQL Editor (aman dijalankan ulang) agar kolom `source` ditambahkan.
- Batas ukuran yang diatur pada SQL awal: foto 10 MB, video 50 MB per file. Kuota total mengikuti paket Supabase yang kamu pakai. Untuk banyak video, siapkan layanan video khusus atau tautan embed agar kuota tidak cepat habis.

## D. Hosting gratis dengan Cloudflare Pages
1. Buat akun GitHub dan repository baru.
2. Upload seluruh isi folder project ini ke repository.
3. Di Cloudflare Dashboard pilih Workers & Pages > Create > Pages > Connect to Git.
4. Pilih repository.
5. Build command: `npm run build`
6. Build output directory: `dist`
7. Tambahkan environment variables dari `.env.local` ke pengaturan Pages:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_SERVER_START` = `2026-02-14`
   - `VITE_MUSIC_URL` (opsional)
8. Deploy. Cloudflare akan memberikan URL website.

## E. Mengganti musik
Isi `VITE_MUSIC_URL` dengan URL langsung ke file audio yang kamu punya hak untuk gunakan (misalnya MP3 yang di-host di layanan yang mendukung direct file URL). Browser tidak selalu mengizinkan autoplay; pengunjung perlu menekan tombol Music.

## Catatan privasi dan keamanan
- Wish tidak memiliki kolom nama, email, atau Discord ID pengirim. Namun penyedia hosting/database dapat memiliki log teknis. Karena itu jangan menjanjikan anonimitas absolut.
- Kotak Saran hanya bisa dibaca admin (di Dashboard Admin → Saran masuk).
- Wish saat ini langsung tampil setelah dikirim. Untuk moderasi wish, ubah default `approved` menjadi `false` di SQL, lalu admin menyetujui dari dashboard (fitur moderasi lanjutan belum dibuat di UI).
- Proteksi spam/CAPTCHA dan rate limiting belum disiapkan. Tambahkan sebelum website dibagikan luas.
- Reaksi memakai pembatasan sederhana di browser (localStorage), bukan sistem anti-spam yang kuat.
- Upload video besar akan cepat menghabiskan kuota paket gratis.
- Tabel `admins` harus diisi hanya dengan UID akun admin yang kamu percaya.

## Keterbatasan versi awal
Ini adalah starter website yang bisa dikembangkan. Belum ada integrasi Discord Bot, notifikasi Discord, moderasi wish dari dashboard, kalender bulanan interaktif, atau pengeditan konten yang sudah terbit. Data contoh di galeri hanya placeholder visual; ganti dengan foto komunitas milikmu.


## Supaya Supabase tidak di-pause
Project Supabase gratis di-pause kalau tidak ada aktivitas selama seminggu. File `api/keep-alive.js` dan `vercel.json` membuat Vercel Cron memanggil database sekali sehari (sekitar jam 10–11 pagi WIB), jadi project tetap aktif walaupun website sedang sepi.
- Cek manual: buka `https://<domain-kamu>/api/keep-alive`. Kalau muncul `"ok":true`, berarti tersambung.
- Riwayat jalannya bisa dilihat di Vercel → project → Settings → Cron Jobs.


## Musik dari Spotify
1. Jalankan `supabase/add_spotify.sql` di SQL Editor (sekali saja; sudah termasuk di `schema.sql` versi terbaru).
2. Login admin → panel **Musik (Spotify)** → tempel link playlist/album/lagu dari Spotify (Bagikan → Salin link) → Simpan.
3. Pengunjung menekan tombol musik di kanan atas untuk membuka pemutar. Musik tetap jalan saat pindah halaman; pemutar bisa dikecilkan.
Catatan: lagu terputar penuh hanya untuk pengunjung yang sedang masuk ke akun Spotify di browser yang sama; selain itu Spotify hanya memutar cuplikan ±30 detik.


## Hangout (game, topik, event)
- **Game Night Spinner**: daftar game bisa diubah di Dashboard Admin → Daftar game spinner (satu per baris).
- **Topic of the Night** dan **Next Event** jalan otomatis (event diambil dari jadwal yang ditambahkan admin).
Pengaturan ini memakai tabel `site_settings` (lihat `supabase/add_spotify.sql`).
