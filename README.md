<div align="center">

<img src="docs/logo.svg" width="96" alt="3d-animation logo">

# 3d-animation

**Claude skill untuk membuat video animasi toon 3D yang terasa seperti ilustrasi 2D, dari cerita apa pun**

Tulis idenya, panggil `/3d-animation`, lalu Claude menyusun adegan, karakter, dialog, kamera, musik, dan efek suara sampai jadi MP4 vertikal siap upload. Durasinya bebas, dari 5 detik sampai puluhan menit.

![Skill](https://img.shields.io/badge/Claude-skill-d97757?style=for-the-badge&labelColor=0b0f14)
![Output](https://img.shields.io/badge/MP4-1080%C3%971920%20%C2%B7%2030fps-67e8f9?style=for-the-badge&labelColor=0b0f14)
![Engine](https://img.shields.io/badge/three.js-toon%20shading-c6ff4a?style=for-the-badge&labelColor=0b0f14)
![GPU](https://img.shields.io/badge/GPU-tidak%20perlu-a9b5c1?style=for-the-badge&labelColor=0b0f14)
![Platform](https://img.shields.io/badge/Windows%20%C2%B7%20macOS%20%C2%B7%20Linux-supported-3ddc84?style=for-the-badge&labelColor=0b0f14)

[**Cara pasang**](#-install) · [Format story](references/STORY.md) · [Contoh](examples) · [Laporkan masalah](https://github.com/Ryhandd/3d-animation/issues)

<br>

<img src="docs/preview.gif" width="320" alt="Preview animasi 3d-animation: kantor, dokumen naskah, hutan berkabut, dan jalur malam">

<sub>Video perkenalan 10 detik yang dirender langsung oleh skill ini. Versi MP4 dengan suara: <a href="docs/preview.mp4">docs/preview.mp4</a></sub>

</div>

---

## ✨ Fitur

| | Fitur | Penjelasan |
|---|---|---|
| 🎨 | **Toon 3D, rasa 2D** | Ruangan dan lanskap dirender 3D dengan *cel shading* tiga tingkat dan outline tinta, jadi hasilnya terlihat seperti ilustrasi datar tapi kameranya bisa bergerak bebas dengan perspektif yang konsisten. |
| 🧍 | **Karakter siap pakai** | Kepala bulat pucat, badan kurus, ekspresi (`neutral`, `smile`, `sad`, `tired`, `angry`, `shock`), 13 pose, jalan otomatis, mulut bergerak saat bicara, topi, rompi, tas, dan senter. |
| 🏷️ | **Tag dan balon dialog** | Tag nama/peran berwarna menempel di atas kepala, balon krem ber-outline muncul dengan animasi pop, dan semuanya otomatis dijaga supaya tidak keluar layar. |
| 🗺️ | **Sisipan 2D** | Close-up chat HP, kalender yang dicoret, dokumen/tabel yang ditulis baris demi baris, peta jalur yang tergambar, dan kartu judul. |
| 🏙️ | **13 lokasi** | `office`, `room`, `city`, `park`, `beach`, `village`, `road`, `forest`, `mountain`, `trail`, `savanna`, `summit`, `basecamp`, dengan waktu `day`, `fog`, `dusk`, dan `night`. |
| 🪑 | **36 jenis props** | Meja, kursi, sofa, kasur, TV, papan tulis, lemari, motor, mobil, gedung, lampu jalan, tenda, pohon, batu, papan nama, dan lain-lain. |
| 🎵 | **Sound design otomatis** | Musik music-box (melodi domain publik) atau lofi yang dibuat prosedural, atau lagu milikmu sendiri. Ambience per lokasi, plus SFX pop, langkah kaki, notifikasi, dan coretan pena. |
| 🎙️ | **Narasi opsional** | Suara narator bahasa Indonesia lewat edge-tts. Durasi adegan menyesuaikan panjang narasi, dan musik otomatis turun saat narator bicara. |
| ⏱️ | **Durasi bebas, bisa dilanjut** | Tiap adegan dirender ke segmen sendiri. Kalau render berhenti di tengah, jalankan ulang dan segmen yang sudah jadi akan dilewati. |
| 🔒 | **Sensor bawaan** | Tulis `[[teks]]` dan teks itu tampil sebagai balok hitam. |

Tidak ada intro atau outro paksa. Video langsung masuk ke cerita, dan badge serta watermark memakai nama channel kamu sendiri.

## 🖼️ Galeri

<div align="center">

| Ngobrol santai | Edukasi | Kota | Senja |
|:---:|:---:|:---:|:---:|
| <img src="docs/screens/ngobrol.jpg" width="180" alt="Dua karakter ngobrol di kafe"> | <img src="docs/screens/edukasi.jpg" width="180" alt="Guru menjelaskan di papan tulis"> | <img src="docs/screens/kota.jpg" width="180" alt="Karakter berjalan di kota"> | <img src="docs/screens/senja.jpg" width="180" alt="Dua pendaki berjalan saat senja"> |

| Sisipan chat | Kantor | Sisipan kalender | Malam |
|:---:|:---:|:---:|:---:|
| <img src="docs/screens/chat.jpg" width="180" alt="Sisipan chat grup di HP"> | <img src="docs/screens/kantor.jpg" width="180" alt="Adegan kantor dengan tag peran"> | <img src="docs/screens/kalender.jpg" width="180" alt="Kalender dengan hari dicoret"> | <img src="docs/screens/malam.jpg" width="180" alt="Adegan malam dengan senter"> |

<sub>Diambil dari <a href="examples/edukasi-kopi.json">edukasi-kopi.json</a> dan <a href="examples/misteri-pendakian.json">misteri-pendakian.json</a>.</sub>

</div>

## 📦 Install

### 1. Kebutuhan

| Program | Versi | Cara pasang |
|---|---|---|
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| Python | 3.9+ dengan `numpy` | `pip install numpy` |
| ffmpeg | terbaru | Windows: `winget install ffmpeg` · macOS: `brew install ffmpeg` · Linux: `apt install ffmpeg` |
| Chromium untuk Playwright | terbaru | `npx playwright install chromium` (sekali, setelah `npm install`) |
| edge-tts | opsional, untuk narasi | `pip install edge-tts` |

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
/3d-animation bikin video 1 menit tentang kenapa langit berwarna biru, gaya santai, musik lofi
```

Claude akan menulis `story.json`, merender preview, mengecek frame-nya, lalu merender versi final dan memberikan file MP4-nya.

## ⚙️ Cara kerja

```mermaid
flowchart LR
    A[Ide / naskah] --> B[Claude menulis<br/>story.json]
    B --> C[render.mjs]
    C --> D[Chromium headless<br/>three.js toon renderer]
    D --> E[Frame JPEG<br/>per adegan]
    E --> F[ffmpeg<br/>segmen MP4]
    B --> G[audio.py<br/>musik + ambience + SFX + narasi]
    F --> H[Gabung + skala 1080x1920]
    G --> H
    H --> I[video.mp4]
```

| Bagian | File | Tugas |
|---|---|---|
| **Renderer** | `engine/scene.js` | Membangun lokasi, props, dan karakter dengan material toon + outline *inverted hull*, menganimasikan pose dan kamera, menggambar tag, balon, caption, dan sisipan 2D. |
| **Orkestrator** | `engine/render.mjs` | Menjalankan Chromium, merender frame demi frame, menyimpan segmen per adegan, menggabungkan video, dan mencampur audio. |
| **Audio** | `engine/audio.py` | Membuat musik prosedural, ambience, SFX yang disinkronkan ke timeline, dan *ducking* narasi. Hanya butuh numpy dan ffmpeg. |
| **Gaya** | `engine/overlay.css` | Tampilan badge, tag, balon, caption, chat, kalender, dokumen, dan peta. |

## 🕹️ Perintah

```bash
node engine/render.mjs story.json --preview      # 360x640, 15 fps, cepat untuk dicek
node engine/render.mjs story.json                # final 1080x1920, 30 fps
node engine/render.mjs story.json --only 4,5 --force   # render ulang adegan tertentu
node engine/render.mjs story.json --out hasil/   # folder output lain
node engine/render.mjs story.json --no-audio     # video tanpa suara
```

| Opsi | Fungsi |
|---|---|
| `--preview` | Resolusi dan fps rendah, encoder cepat. Segmen disimpan terpisah dari versi final. |
| `--only 1,2,3` | Render adegan tertentu saja (indeks mulai dari 0). |
| `--force` | Timpa segmen yang sudah ada. |
| `--out dir` | Folder output (bawaan: `out/` di samping story). |
| `--no-audio` | Lewati langkah audio. |

## 🔧 Contoh story

```json
{
  "brand": { "name": "Channel Kamu", "handle": "@channelkamu", "color": "#1f6b6b" },
  "sound": { "music": "lofi" },
  "scenes": [
    {
      "duration": 4,
      "set": "room",
      "characters": [
        { "id": "a", "pos": [-0.8, 0, 0.3], "rot": 30, "look": { "top": "#c4611f" }, "label": "Dimas", "labelColor": "orange" },
        { "id": "b", "pos": [0.9, 0, 0], "rot": -30, "label": "Sari", "labelColor": "blue", "face": "smile" }
      ],
      "props": [{ "type": "table", "pos": [0, 0, 0.9] }],
      "camera": { "pos": [0.2, 1.7, 5.2], "target": [0, 1, 0] },
      "bubbles": [{ "who": "a", "text": "Udah makan belum?", "at": 0.4, "dur": 1.8 }],
      "caption": { "title": "Senin pagi", "sub": "Sebelum kelas dimulai" }
    }
  ]
}
```

Semua kunci dijelaskan di [references/STORY.md](references/STORY.md).

| Contoh | Durasi | Nada |
|---|---|---|
| [`intro.json`](examples/intro.json) | 10 detik | Perkenalan skill (video preview di atas) |
| [`edukasi-kopi.json`](examples/edukasi-kopi.json) | 13 detik | Santai / edukasi, musik lofi |
| [`misteri-pendakian.json`](examples/misteri-pendakian.json) | 30 detik | Misteri fiktif, music-box, peta + chat + kalender |

## ⚠️ Good to know

> [!IMPORTANT]
> Waktu render final kira-kira **3 sampai 4 kali durasi video** (diukur di CPU 4 core; WebGL berjalan lewat software, jadi tidak perlu GPU). Video 8 menit kira-kira butuh 25 sampai 35 menit. Selalu cek dengan `--preview` dulu.

> [!WARNING]
> Kalau kamu memakai lagu sendiri lewat `"music"`, pastikan kamu punya hak memakainya. Musik bawaan dibuat secara prosedural, dan melodi *Daisy Bell* (1892) sudah menjadi domain publik.

- Untuk cerita tentang orang atau peristiwa nyata, berikan sumbernya ke Claude. Skill ini diarahkan untuk tidak mengarang fakta.
- Font bisa sedikit berbeda antar sistem operasi. Pasang **Inter** dan **Cormorant Garamond** untuk tampilan paling rapi.
- Folder `out/` berisi segmen per adegan. Hapus folder itu kalau ingin merender ulang semuanya dari awal.

## 📁 Struktur

```text
3d-animation/
├── SKILL.md              # instruksi skill untuk Claude
├── engine/
│   ├── render.mjs        # orkestrator render
│   ├── scene.js          # renderer three.js toon
│   ├── overlay.css       # gaya tag, balon, caption, sisipan
│   ├── index.html
│   └── audio.py          # musik, ambience, SFX, narasi
├── references/STORY.md   # dokumentasi format story
├── examples/             # contoh story siap render
└── docs/                 # logo, preview, galeri
```

## 📄 Lisensi

[MIT](LICENSE) © Ryhandd
