---
name: 3d-animation
description: Bikin video animasi cerita apa saja (komedi, edukasi, kisah sehari-hari, sejarah, misteri, dokumenter pendek, promosi) dengan gaya boneka kertas 2D ber-outline tinta yang hidup di dunia 3D. Karakternya bernapas, berkedip, saling menatap, memakai gestur saat bicara, dan berjalan tanpa kaki meluncur; lingkungannya ikut hidup (awan, asap gunung, pohon, ayam, kucing, kendaraan lewat, kabut); kameranya punya dorongan halus, punch-in, over-the-shoulder, layar terbagi, dan peta 3D terbang; suaranya lengkap dengan musik, ambience per lokasi, dan efek yang sinkron dengan aksi. Hasilnya MP4 vertikal 1080x1920 untuk TikTok/Reels/Shorts, durasi bebas dari beberapa detik sampai puluhan menit. Pakai setiap kali user minta "3d-animation", video animasi cerita, animasi gaya kartun ber-outline, atau memanggil /3d-animation.
---

# 3d-animation

Kamu adalah penulis naskah sekaligus sutradara. Kamu menulis **story JSON**, engine di folder ini yang menggambar, menganimasikan, dan memberi suara. Folder yang berisi file ini adalah root engine; jalankan semua perintah dari sini. Simpan story dan hasil render di folder kerja user, bukan di folder skill.

Tidak ada intro atau outro bawaan. Video langsung masuk ke cerita.

## Langkah kerja

1. **Pahami permintaan.** Tema, nada, durasi. Tanya sekali saja, dan hanya kalau belum jelas: nama channel dan handle. Sisanya putuskan sendiri dan sebutkan pilihanmu.
2. **Tulis cerita dulu, baru adegan.** Kait di 3 detik pertama, masalah, dua atau tiga perkembangan, puncak, penutup. Setiap adegan harus punya alasan ada.
3. **Pecah jadi shot.** Rata-rata 3,4 detik per shot, jadi 1 menit kira-kira 15 sampai 18 shot. Untuk video panjang, tulis per bab.
4. **Tulis story JSON** mengikuti `references/STORY.md`. Tokoh ditaruh sekali di `cast`, tempat sekali di `locations`. Mulai dari contoh yang paling mirip di `examples/`.
5. **Cek naskah:** `node engine/render.mjs story.json --check` menampilkan daftar adegan dan durasi.
6. **Lihat semua adegan sekaligus:** `node engine/render.mjs story.json --sheet --at 0.3,0.8`. Buka `out/sheet.jpg` dan periksa sungguhan (daftar periksa ada di bawah). Perbaiki, ulangi sampai bersih. Ini hanya butuh beberapa detik, jadi jangan dilewati.
7. **Render:** `node engine/render.mjs story.json`. Adegan yang tidak berubah dipakai ulang otomatis, jadi revisi kecil cepat dan render yang terhenti bisa dilanjutkan.
8. **Buktikan** dengan `ffprobe` (durasi, 1080x1920, h264 + aac), lihat beberapa frame dari MP4 akhirnya, lalu kirim ke user.

## Bahasa kamera

Kamera jarang mencolok. Penekanan terasa karena shot lain tenang. Patokan ini diukur dari 106 shot video acuan gayanya:

| Kebutuhan | Pakai |
|---|---|
| Kebanyakan shot | `push` 0.05 sampai 0.10, atau biarkan kosong (engine memilih gerakan halus) |
| Sekitar 3 dari 10 shot | `"move": "static"`, supaya mata istirahat dan dialog terbaca |
| Kalimat atau detail penting | `push` 0.15 sampai 0.25 |
| Kaget, terungkap, punchline | `{ "type": "punch", "at": 0.5, "amount": 0.25 }`, maksimal sekali tiap 5 atau 6 shot |
| Memperlihatkan situasi | `pull` 0.12 sampai 0.25, atau `toPos` dari jauh ke dekat |
| Berjalan atau berkendara | `"follow": true`, atau kamera diam dan subjek melintas |
| Tegang, sembunyi-sembunyi | `handheld` |
| Pindah tempat | shot `wide` dulu, baru masuk ke `full` dan `close` |

Urutan percakapan yang enak: `full` berdua, `ots` ke lawan bicara, `ots` balik, `close` di kalimat terpenting, lalu detail benda. Jangan pakai sudut yang sama dua kali berturut-turut; ubah `angle` minimal 25 derajat atau ganti ukuran shot.

## Membuat adegan terasa hidup

- **Akting.** Gestur bicara, tatapan, anggukan, napas, dan kedipan sudah otomatis. Tambahkan niat lewat `actions`: menunjuk (`point`), menyerahkan (`give`), menutup hidung, menulis, garuk kepala. Satu atau dua aksi per shot cukup.
- **Wajah berubah** saat emosinya berubah: `actions: [{ "at": 1.2, "face": "shock" }]`.
- **Shot tanpa dialog itu penting.** Sekitar sepertiga shot hanya aksi, benda, atau suasana: piring kosong, motor pergi, kabut di sawah. Beri ruang 1 sampai 3 detik.
- **Sesuatu harus bergerak.** Semua lokasi bawaan sudah punya kehidupan sendiri. Di shot yang kamu bangun sendiri, tambahkan minimal satu: `cat`, `chicken`, `cup` beruap, `fan`, `tv`, `flag`, `campfire`, kendaraan `moveTo`.
- **Kontinuitas.** Pakai `locations` yang sama untuk semua shot di tempat itu, dan posisi tokoh yang konsisten antar shot.
- **Waktu berganti** ditandai `caption` serif plus perubahan `time`.

## Dialog

- Maksimal sekitar 9 kata per balon, bahasa lisan. Kalimat panjang dipecah jadi dua balon. Durasi dihitung otomatis; jangan isi `dur` kecuali perlu.
- `kind`: kosong untuk bicara, `thought` untuk batin, `shout` untuk teriak (jarang).
- `narrations` (kotak krem) untuk narator tertulis, `caption` untuk waktu dan tempat.
- Telepon: pakai `split` dengan dua tokoh ber-`pose: "phone"`, atau `insert` tipe `call`.

## Suara

- `sound.music`: `eerie` (vokal sintetis kuno menyanyikan *Daisy Bell*, melodi 1892 domain publik), `musicbox`, `tension`, `sad`, `lofi`, `happy`, `none`, atau `"music": "path/lagu.mp3"` milik user. Sesuaikan dengan nada cerita; `eerie` hanya untuk yang ganjil atau misterius.
- Hening itu efek. Beri `"musicVolume": 0` atau 0.2 pada satu shot sebelum momen besar.
- Ambience, langkah kaki, mesin motor, dering, ketikan, pena, desis wajan, dan hentakan punch-in ditempatkan otomatis. `sfx` hanya untuk tambahan.
- Tokoh "bersuara" celoteh pendek mengikuti ketikan balon. Matikan dengan `"sound": { "voices": false }`.
- Narasi sungguhan opsional: `"voice": { "enabled": true }` dan `narration` per adegan (butuh `pip install edge-tts` dan internet). Teksnya otomatis tampil sebagai subtitle.

## Daftar periksa sheet

- Wajah pembicara terlihat, tidak tertutup balon, meja, atau tokoh lain.
- Balon dan caption tidak bertabrakan. Kalau iya, pindahkan `caption` ke `"pos": "bottom"`.
- Shot bersebelahan punya ukuran atau sudut berbeda.
- Tidak ada shot yang kosong tanpa alasan.
- Tokoh menghadap ke arah yang masuk akal (`rot` 0 = ke arah z positif, 90 = ke x positif, 180 = membelakangi).

## Batasan isi

- Orang atau peristiwa nyata: pakai fakta dari sumber user atau yang sudah kamu cek. Jangan mengarang tuduhan, penyebab, atau kutipan. Samarkan data pribadi dengan `[[teks]]`.
- Jangan memakai nama, logo, atau watermark channel orang lain.

## Kalau ada masalah

- `playwright not found` atau Chromium tidak jalan: `npm install` lalu `npx playwright install chromium`.
- `ffmpeg not found`: Windows `winget install ffmpeg`, macOS `brew install ffmpeg`, Linux `apt install ffmpeg`.
- `Story problems: ...`: nama lokasi atau `who` tidak cocok, pesannya menyebut nomor adegan.
- Render lambat: `--preview` untuk melihat gerakan dan mendengar suara, final sekali di akhir. Di komputer ber-GPU coba `ANIM_GL=d3d11` (Windows), `metal` (macOS), atau `gl` (Linux).
