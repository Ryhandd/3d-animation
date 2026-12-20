---
name: 3d-animation
description: Bikin video animasi cerita apa saja (edukasi, komedi, kisah sehari-hari, sejarah, misteri, promosi, dokumenter pendek) bergaya toon 3D yang terasa seperti ilustrasi 2D flat. Karakternya ber-outline tinta dengan kepala bulat pucat, ada tag nama/peran berwarna di atas kepala, balon dialog krem, kartu judul serif, sisipan chat HP / kalender / dokumen / peta, warna redup dan kabut lembut. Hasilnya MP4 vertikal 9:16 1080x1920 dengan musik (music-box, lofi, atau lagu sendiri), ambience, efek suara, dan narasi suara opsional. Durasi bebas, dari beberapa detik sampai puluhan menit, dan render per adegan bisa dilanjut kalau terhenti. Pakai setiap kali user minta "3d-animation", video animasi gaya toon atau gaya kartun ber-outline, animasi cerita untuk TikTok/Reels/Shorts, atau memanggil /3d-animation.
---

# 3d-animation

Kamu menulis **story JSON**, lalu engine di repo ini merender adegan 3D toon-shaded jadi MP4 vertikal.
Tidak ada intro atau outro bawaan: video langsung masuk ke cerita. Tambahkan kartu judul sendiri (`insert.type: "title"`) hanya kalau user memintanya.

Folder skill ini (yang berisi file ini) adalah root engine. Jalankan semua perintah dari sana.

## Langkah kerja

1. **Pahami permintaan.** Topik, naskah, atau ide bebas. Tentukan nada ceritanya: santai, lucu, informatif, tegang, haru, atau seram.
2. **Tanya sekali saja, hanya yang belum jelas:** nama channel + handle (untuk badge kiri atas dan watermark), musik (`musicbox` untuk tegang/misteri, `lofi` untuk santai/edukasi, `none`, atau file lagu sendiri), narasi suara atau tidak (default tidak: dialog lewat balon teks), dan durasi kalau user menyebutnya.
3. **Susun adegan.** Satu adegan 2 sampai 8 detik (rata-rata 4). 1 menit kira-kira 15 adegan. Untuk durasi panjang, bagi cerita ke beberapa bab dan pakai caption atau kartu judul sebagai penanda bab.
4. **Tulis story JSON** sesuai `references/STORY.md`. Mulai dari contoh yang paling mirip di `examples/`: `edukasi-kopi.json` (santai/edukasi), `misteri-pendakian.json` (tegang/misteri), `intro.json` (perkenalan singkat).
5. **Preview dulu:** `node engine/render.mjs story.json --preview` (360x640, 15 fps, cepat). Ambil beberapa frame dengan ffmpeg lalu lihat sendiri: balon tidak terpotong atau menimpa caption, tag terbaca, karakter utuh dari kepala sampai kaki, kamera tidak menembus dinding.
6. **Render final:** `node engine/render.mjs story.json`. Untuk video panjang, render bertahap dengan `--only 0,1,2,...`. Segmen yang sudah jadi otomatis dilewati, jadi aman kalau terhenti.
7. **Buktikan hasilnya** dengan `ffprobe` (durasi, 1080x1920, h264 + aac) sebelum bilang selesai, lalu kirim filenya ke user.

## Aturan gaya

- **Rasio dan ritme:** 9:16. Ganti shot tiap 2 sampai 8 detik, kebanyakan *cut* langsung. Pakai `"transition": "fade"` hanya untuk pindah waktu atau bab. Kamera hampir diam: dorongan pelan (bawaan 6%) atau geser sedikit lewat `toPos`.
- **Komposisi:** karakter terlihat utuh, agak kecil di frame, dengan ruang di atas kepala untuk tag dan balon. Kamera sekitar 1,6 sampai 2 m tinggi dan 4,5 sampai 7 m dari karakter. Variasikan sudut di lokasi yang sama (depan, samping, dari belakang bahu).
- **Karakter:** semua karakter memakai model yang sama (kepala bulat pucat, rambut hitam, badan kurus, outline tinta). Bedakan lewat warna baju, ekspresi (`face`), topi, rompi, tas, dan pose. Tokoh yang muncul berulang diberi `label` (nama atau peran) dengan warna yang konsisten sepanjang video.
- **Dialog:** balon pendek, maksimal sekitar 8 kata, bahasa lisan sesuai penonton (boleh bahasa daerah). Satu balon tampil 1,4 sampai 3 detik. Maksimal 2 balon bersamaan.
- **Caption:** `caption.title` serif untuk waktu, tempat, judul bab, atau poin penting. `sub` satu kalimat. Di atas (`top`) untuk adegan terang, di bawah (`pos: "bottom"`) kalau bagian atas sudah ramai atau adegannya gelap.
- **Sisipan 2D** untuk detail yang lebih jelas digambar datar: `chat`, `calendar`, `document` (tabel, daftar, catatan), `map`, `title`. Sekitar 1 sisipan tiap 5 sampai 10 adegan.
- **Suasana:** pilih `set` dan `time` sesuai cerita (`day`, `fog`, `dusk`, `night`). Warna redup dan sedikit dingin adalah ciri khas gaya ini. Hindari warna jenuh selain tag, rompi, dan aksen penting. Malam pakai `headlamp`/`flashlight` atau `streetlamp`.
- **Sensor:** data pribadi atau nama yang perlu disamarkan ditulis `[[teks]]`, nanti tampil sebagai balok hitam.
- **Cerita nyata:** kalau ceritanya tentang orang atau peristiwa nyata, pakai fakta dari sumber yang diberikan user atau yang sudah kamu cek. Jangan mengarang tuduhan, penyebab kematian, atau kutipan.

## Suara

- `sound.music`: `"musicbox"` (bawaan: melodi *Daisy Bell* tahun 1892 yang sudah domain publik, dimainkan ulang secara prosedural sebagai music-box sumbang di atas drone rendah), `"lofi"` (petikan akor hangat + beat lembut), `"none"`, atau `"music": "path/lagu.mp3"` untuk lagu sendiri. Pastikan user punya hak pakai lagunya.
- Ambience otomatis per adegan: angin di luar, dengung ruangan di dalam, jangkrik di malam hari.
- SFX otomatis: pop saat balon muncul, langkah kaki saat karakter berjalan, ping di sisipan chat, coretan pena di kalender dan dokumen. Tambahan manual lewat `sfx`.
- Narasi opsional: `"voice": {"enabled": true, "name": "id-ID-ArdiNeural"}` (atau `id-ID-GadisNeural`) dan isi `narration` per adegan. Butuh `pip install edge-tts`. Durasi adegan otomatis diperpanjang mengikuti panjang narasi, dan musik diturunkan saat narator bicara.

## Perintah

```bash
npm install && npx playwright install chromium   # sekali: three.js, playwright, chromium
node engine/render.mjs story.json --preview    # cepat, untuk dicek
node engine/render.mjs story.json              # final 1080x1920 30 fps
node engine/render.mjs story.json --only 10,11 --force   # render ulang adegan tertentu
node engine/render.mjs story.json --out hasil/ # folder output lain
```

Hasilnya `out/<nama>.mp4`, dengan segmen per adegan di `out/segments/`.

## Kalau ada masalah

- `playwright not found` atau browser tidak ada: jalankan `npm install` lalu `npx playwright install chromium` di folder skill.
- `ffmpeg not found`: pasang ffmpeg (Windows: `winget install ffmpeg`, macOS: `brew install ffmpeg`).
- Balon terpotong atau menimpa caption: geser `at`/`dur`, set `side`, atau pindahkan caption ke `pos: "bottom"`.
- Karakter terpotong: mundurkan kamera (z pada `pos` diperbesar) atau naikkan `fov` (bawaan 60).
- Render lambat: susun dengan `--preview`, render final sekali saja. Engine memakai WebGL software, jadi tidak perlu GPU.
