<div align="center">

<img src="docs/logo.svg" width="96" alt="3d-animation logo">

# 3d-animation

**Claude skill untuk membuat video animasi cerita: boneka kertas ber-outline tinta yang hidup di dunia 3D**

Tulis idenya, panggil `/3d-animation`, lalu Claude menulis naskah, menyutradarai kamera, menggerakkan tokoh, dan mengisi suaranya sampai jadi MP4 vertikal siap upload. Ceritanya bebas, durasinya bebas.

![Skill](https://img.shields.io/badge/Claude-skill-d97757?style=for-the-badge&labelColor=0b0f14)
![Output](https://img.shields.io/badge/MP4-1080%C3%971920-67e8f9?style=for-the-badge&labelColor=0b0f14)
![Engine](https://img.shields.io/badge/three.js-ink%20renderer-c6ff4a?style=for-the-badge&labelColor=0b0f14)
![GPU](https://img.shields.io/badge/GPU-tidak%20perlu-a9b5c1?style=for-the-badge&labelColor=0b0f14)
![License](https://img.shields.io/badge/License-MIT-3ddc84?style=for-the-badge&labelColor=0b0f14)

[**Cara pasang**](#-install) · [Format story](references/STORY.md) · [Contoh](examples) · [Laporkan masalah](https://github.com/Ryhandd/3d-animation/issues)

<br>

<img src="docs/preview.gif" width="320" alt="Cuplikan Misteri Gorengan Bu Tini: warung, dialog, peta desa, malam hari, dan kucing pelakunya">

<sub>Cuplikan <b>Misteri Gorengan Bu Tini</b>, dibuat sepenuhnya oleh skill ini. Versi lengkap dengan suara: <a href="docs/preview.mp4">docs/preview.mp4</a></sub>

</div>

---

## ✨ Fitur

| | Fitur | Penjelasan |
|---|---|---|
| ✍️ | **Boneka 2D di dunia 3D** | Tokoh digambar sebagai boneka kertas ber-outline, tapi punya kerangka 3D, jadi bisa menoleh penuh, meraih, dan berjalan. Dunianya 3D sungguhan dengan garis tinta, cat kusam, retakan, bayangan, dan kabut. |
| 🎭 | **Akting otomatis** | Bernapas, berkedip, bergeser tumpuan, menatap lawan bicara, mengangguk, dan memakai gestur saat bicara. Kaki menapak sesuai jarak, tidak meluncur. |
| 🧍 | **Tokoh yang beragam** | Lebih dari 40 pose, 15 ekspresi, 10 jenis pakaian, 9 penutup kepala, 11 gaya rambut termasuk hijab, 17 benda yang bisa dipegang, dari anak kecil sampai kakek. |
| 🌿 | **Lingkungan yang hidup** | Awan, asap gunung, pohon dan bendera tertiup angin, burung, ayam mematuk, kucing mengibas ekor, kendaraan lewat, uap kopi, kunang-kunang, hujan, dan debu di cahaya. |
| 🎥 | **Kamera ala sutradara** | 8 ukuran shot termasuk over-the-shoulder dan POV, 12 gerakan termasuk *push*, *punch-in*, *orbit*, dan *handheld*, plus layar terbagi untuk telepon. Benda yang menghalangi tokoh disembunyikan otomatis. |
| 💬 | **Dialog diketik** | Balon bicara, batin, dan teriakan muncul huruf demi huruf, dengan tag nama, emosi komik, caption, dan kotak narator. |
| 🗺️ | **Peta 3D terbang** | Kamera mengikuti rute yang tergambar di atas gunung, pulau, desa, atau kota, dengan pin yang jatuh di tempatnya. |
| 📱 | **Close-up bercerita** | Chat, telepon, komentar, pencarian, kalender, buku catatan, surat, berita TV, foto, dan kartu judul, lengkap dengan tangan yang mengetik dan menulis. |
| 🔊 | **Suara lengkap** | 6 gaya musik, 13 lapisan ambience, dan lebih dari 30 efek yang dibuat prosedural dan jatuh tepat di aksinya: langkah kaki sesuai lantai, motor lewat, dering, pena, dan hentakan kamera. |
| ⏱️ | **Durasi bebas** | Adegan dirender paralel ke segmen sendiri. Yang tidak berubah dipakai ulang, jadi revisi cepat dan render bisa dilanjutkan. |

## 🖼️ Galeri

<div align="center">

| Dialog | Over-the-shoulder | Teriak | Batin |
|:---:|:---:|:---:|:---:|
| <img src="docs/screens/dialog.jpg" width="180" alt="Tiga tokoh berbicara di warung"> | <img src="docs/screens/ots.jpg" width="180" alt="Kamera dari balik bahu"> | <img src="docs/screens/shout.jpg" width="180" alt="Balon teriakan"> | <img src="docs/screens/thought.jpg" width="180" alt="Balon pikiran"> |

| Senja | Malam | Peta gunung | Pasar malam |
|:---:|:---:|:---:|:---:|
| <img src="docs/screens/dusk.jpg" width="180" alt="Naik motor di sawah saat senja"> | <img src="docs/screens/night.jpg" width="180" alt="Pengintaian dengan senter"> | <img src="docs/screens/map.jpg" width="180" alt="Peta gunung dengan rute"> | <img src="docs/screens/market.jpg" width="180" alt="Pasar malam"> |

| Layar terbagi | Hujan | Chat | Kalender |
|:---:|:---:|:---:|:---:|
| <img src="docs/screens/split.jpg" width="180" alt="Dua tokoh bertelepon"> | <img src="docs/screens/rain.jpg" width="180" alt="Tokoh berjas hujan"> | <img src="docs/screens/chat.jpg" width="180" alt="Chat grup di ponsel"> | <img src="docs/screens/calendar.jpg" width="180" alt="Tangan mencoret kalender"> |

</div>

## 📦 Install

### 1. Kebutuhan

| Program | Versi | Cara pasang |
|---|---|---|
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| Python | 3.9+ dengan `numpy` | `pip install numpy` |
| ffmpeg | terbaru | Windows: `winget install ffmpeg` · macOS: `brew install ffmpeg` · Linux: `apt install ffmpeg` |
| Chromium untuk Playwright | terbaru | `npx playwright install chromium` (sekali, setelah `npm install`) |
| edge-tts | opsional, untuk narasi suara | `pip install edge-tts` |

### 2. Pasang skill-nya

Clone repo ini ke folder skill Claude Code:

```bash
# macOS / Linux
git clone https://github.com/Ryhandd/3d-animation ~/.claude/skills/3d-animation
cd ~/.claude/skills/3d-animation && npm install && npx playwright install chromium
```

```powershell
# Windows (PowerShell)
git clone https://github.com/Ryhandd/3d-animation "$env:USERPROFILE\.claude\skills\3d-animation"
cd "$env:USERPROFILE\.claude\skills\3d-animation"; npm install; npx playwright install chromium
```

Sudah punya clone di folder lain? Buat *junction* supaya cukup `git pull` di satu tempat:

```powershell
New-Item -ItemType Junction -Path "$env:USERPROFILE\.claude\skills\3d-animation" -Target "D:\path\ke\3d-animation"
```

Untuk aplikasi Claude (claude.ai / desktop), zip folder ini lalu unggah di **Settings → Capabilities → Skills**.

### 3. Pakai

```text
/3d-animation bikin video 1 menit tentang anak yang takut naik sepeda, nadanya hangat dan lucu
```

Claude menulis `story.json`, memeriksa lembar adegan, memperbaiki yang kurang pas, lalu merender MP4-nya.

Mencoba tanpa Claude:

```bash
node engine/render.mjs examples/gorengan-hilang.json --preview
```

## 🎬 Contoh story

```json
{
  "brand": { "name": "Channel Kamu", "handle": "@channelkamu" },
  "sound": { "music": "lofi" },
  "cast": {
    "ibu":  { "label": "Ibu", "labelColor": "orange", "wear": "dress", "look": { "top": "#a8553a", "hairstyle": "hijab" } },
    "kiki": { "label": "Kiki", "labelColor": "teal", "scale": 0.7, "wear": "hoodie", "look": { "top": "#c9a13a", "legs": "shorts" } }
  },
  "locations": { "dapur": { "set": "room", "room": { "kind": "kitchen" } } },
  "scenes": [
    { "loc": "dapur",
      "characters": [{ "id": "ibu", "pos": [0.6, 0, -0.6], "rot": -50 }, { "id": "kiki", "pos": [-0.6, 0, -0.3], "rot": 60 }],
      "camera": { "shot": "full", "angle": 15 },
      "bubbles": [{ "who": "kiki", "text": "Bu, sepedanya jahat." }, { "who": "ibu", "text": "Sepedanya, atau remnya?" }] },
    { "loc": "dapur",
      "characters": [{ "id": "kiki", "pos": [-0.6, 0, -0.3], "face": "shock" }],
      "camera": { "shot": "close", "moves": [{ "type": "punch", "at": 0.4 }] }, "duration": 1.8 }
  ]
}
```

Durasi, giliran bicara, tatapan, dan gestur diisi engine. Semua kunci ada di [references/STORY.md](references/STORY.md).

| Contoh | Durasi | Nada |
|---|---|---|
| [`gorengan-hilang.json`](examples/gorengan-hilang.json) | 49 detik | Misteri lucu di warung, musik `eerie` |
| [`edukasi-kopi.json`](examples/edukasi-kopi.json) | 24 detik | Edukasi santai, musik `lofi` |

## ⚙️ Cara kerja

```mermaid
flowchart LR
    A[Ide] --> B[Claude menulis<br/>story.json]
    B --> C[normalize.mjs<br/>durasi, tokoh, lokasi]
    C --> D[Chromium headless<br/>dunia 3D + boneka 2D]
    D --> E[Garis tinta, kabut,<br/>warna, grain]
    E --> F[Segmen per adegan]
    C --> G[audio.py<br/>musik, ambience, efek]
    F --> H[MP4 1080x1920]
    G --> H
```

| File | Tugas |
|---|---|
| `engine/puppet.js` | Kerangka, pose, akting, dan gambar tokoh |
| `engine/world.js` | Bahan cat, langit, garis tinta, dan warna akhir |
| `engine/sets.js`, `engine/props.js` | Lokasi dan benda beserta gerakannya |
| `engine/scene.js` | Sutradara: kamera, tatapan, layar terbagi |
| `engine/overlay.js`, `engine/inserts.js`, `engine/map3d.js` | Balon dan caption, close-up, peta terbang |
| `engine/audio.py` | Semua suara, dibuat dari nol dengan numpy |
| `engine/render.mjs` | Render paralel, segmen, dan penggabungan |

## 🕹️ Perintah

| Perintah | Fungsi |
|---|---|
| `node engine/render.mjs story.json --check` | Periksa naskah dan lihat daftar adegan |
| `... --sheet --at 0.3,0.8` | Semua adegan dalam satu gambar, hanya beberapa detik |
| `... --preview` | Video cepat 432x768 lengkap dengan suara |
| `...` | Video final 1080x1920 |
| `... --only 3,7-9` | Adegan tertentu saja |
| `... --out dir` `--jobs n` `--force` `--no-audio` | Folder hasil, jumlah pekerja, render ulang, tanpa suara |

## ⚠️ Good to know

> [!IMPORTANT]
> Di CPU 4 core, render final butuh sekitar **4 sampai 5 kali durasi video**, sudah termasuk suara dan encoding (terukur: video 24 detik selesai dalam 1 menit 42 detik, video 49 detik dalam 3 menit 49 detik). Video 8 menit kira-kira butuh 35 sampai 40 menit. Pakai `--sheet` dulu supaya final cukup sekali.

> [!WARNING]
> Kalau memakai lagu sendiri lewat `"music"`, pastikan kamu punya hak memakainya. Musik bawaan dibuat prosedural, dan melodi *Daisy Bell* (Harry Dacre, 1892) sudah menjadi domain publik.

- Untuk cerita tentang orang atau peristiwa nyata, berikan sumbernya ke Claude. Skill ini diarahkan untuk tidak mengarang fakta.
- Font sudah dibundel lewat npm, jadi hasilnya sama di semua sistem operasi.
- Story dari versi 1 masih bisa dibaca, tapi tampilannya mengikuti gaya baru.

## 📄 Lisensi

[MIT](LICENSE) © Ryhandd
