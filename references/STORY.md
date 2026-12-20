# Format story JSON

Satu file JSON = satu video. Semua satuan posisi dalam meter (karakter tingginya sekitar 1,85 m), sudut dalam derajat, waktu dalam detik relatif terhadap awal adegan.
Contoh lengkap: [`examples/intro.json`](../examples/intro.json), [`examples/edukasi-kopi.json`](../examples/edukasi-kopi.json), dan [`examples/misteri-pendakian.json`](../examples/misteri-pendakian.json).

## Level atas

| Kunci | Bawaan | Arti |
|---|---|---|
| `title` | | Judul internal |
| `width`, `height` | `720`, `1280` | Resolusi render 3D (lalu diskalakan ke `output`) |
| `fps` | `30` | Frame per detik |
| `output` | `{ "width": 1080, "height": 1920, "name": <nama file> }` | Ukuran dan nama MP4 akhir |
| `brand` | | `{ "name", "initials", "handle", "color", "color2", "show" }`. Badge kiri atas dan watermark kanan bawah. `"show": false` untuk menyembunyikan |
| `music` | | Path file musik sendiri (diulang sepanjang video). Kosong = music-box bawaan |
| `sound` | | `{ "music": "musicbox" \| "lofi" \| "none", "musicVolume": 0.8, "ambienceVolume": 1, "sfxVolume": 1, "beat": 0.5, "bpm": 78 }` |
| `voice` | `{ "enabled": false }` | `{ "enabled": true, "name": "id-ID-ArdiNeural", "rate": "-5%" }` untuk narasi edge-tts |
| `scenes` | | Daftar adegan, berurutan |

## Adegan

| Kunci | Arti |
|---|---|
| `duration` | Panjang adegan (detik). Diperpanjang otomatis kalau narasi lebih panjang |
| `set` | Dalam ruangan: `office`, `room` (kelas, kafe, kamar, toko: tinggal atur `room` dan props). Luar: `city`, `park`, `beach`, `village`, `road`, `forest`, `mountain`, `trail`, `savanna`, `summit`, `basecamp` |
| `time` | `day`, `fog`, `dusk`, `night` |
| `fog` | `0` sampai `1` (kepadatan kabut, luar ruangan) |
| `ground` | `grass`, `park`, `dry`, `sand`, `dirt`, `ash`, `night`, `road`, atau warna hex |
| `trees`, `deadTrees`, `treeColor`, `mountain`, `mountainColor`, `seed` | Atur kerapatan pohon, pohon mati, warna, gunung latar, dan acakan tata letak |
| `room` | Untuk `office`/`room`: `{ "w": 8, "d": 6, "h": 3.1, "wall": "#e4dcc4", "trim": "#2f5a3a", "floor": "tile" \| "wood", "window": true, "lamps": true }` |
| `signText`, `signSub` | Tulisan papan di `basecamp` |
| `characters` | Daftar karakter (lihat bawah) |
| `props` | Daftar properti (lihat bawah) |
| `camera` | `{ "pos": [x,y,z], "target": [x,y,z], "toPos": [...], "toTarget": [...], "push": 0.06, "fov": 60, "shake": 0 }` |
| `bubbles` | `[{ "who": "<id karakter>", "text": "...", "at": 0.5, "dur": 2.5, "side": "left" \| "right" }]` |
| `caption` | `{ "title": "Sabtu, 7 November 2026", "sub": "...", "at": 0, "dur": <sisa>, "pos": "bottom", "top": 22 }` |
| `insert` | Sisipan 2D yang menggantikan adegan 3D (lihat bawah) |
| `transition` | `cut` (bawaan) atau `fade` (fade-in dari hitam) |
| `fadeIn`, `fadeOut` | Detik fade dari/ke hitam |
| `ambience` | Paksa `wind`, `room`, atau `night` |
| `sfx` | `[{ "type": "pop" \| "step" \| "ping" \| "pen", "at": 1.2 }]` atau `[{ "file": "x.wav", "at": 1, "gain": 0.8 }]` |
| `narration` | Teks narasi (hanya dipakai kalau `voice.enabled`) |

Teks di balon, caption, dan sisipan mendukung `[[teks]]` untuk sensor balok hitam.

## Karakter

| Kunci | Arti |
|---|---|
| `id` | Wajib, dipakai oleh `bubbles.who` |
| `pos`, `rot` | Posisi `[x, 0, z]` dan arah hadap (0 = menghadap kamera bawaan, 180 = membelakangi) |
| `look` | `{ "skin", "hair", "top", "bottom", "shoes" }` warna hex |
| `sleeves` | Warna lengan kalau beda dari baju |
| `vest` | `true` (oranye) atau warna hex: rompi dengan garis reflektif |
| `hat` | `beanie`, `bucket`, `cap`, `helmet` + `hatColor` |
| `bag` | `daypack` atau `carrier` (carrier besar pendaki) + `bagColor` |
| `scarf` | Warna syal |
| `headlamp`, `flashlight` | Senter kepala; di malam hari memancarkan sorot cahaya |
| `face` | `neutral`, `smile`, `sad`, `tired`, `angry`, `shock` |
| `pose` | `stand`, `walk`, `phone`, `point`, `wave`, `handshake`, `write`, `sit`, `crouch`, `lookdown`, `think`, `carry`, `lie` |
| `walkTo`, `walkStart`, `walkEnd`, `speed` | Berjalan dari `pos` ke `walkTo` dalam rentang waktu itu (langkah kaki otomatis bersuara) |
| `lookAt` | Kepala menoleh ke titik `[x,y,z]` |
| `label`, `labelColor`, `labelAt` | Tag peran di atas kepala. Warna: `blue`, `green`, `red`, `orange`, `gray`, `purple`, `brown`, `teal`, `black` atau hex |
| `phase` | Geser fase animasi supaya dua karakter tidak bergerak kembar |

Mulut otomatis bergerak saat karakter punya balon yang sedang tampil.

## Props

`{ "type": "...", "pos": [x, 0, z], "rot": 90, ...opsi }`

`desk`, `table`, `chair`, `sofa`, `bed`, `tv` (`screen`), `cup`, `plant`, `whiteboard` (`text`, `sub`), `cabinet`, `shelf`, `board` (`kind: "map"`), `clock`, `lamp`, `window`, `door`, `poster`, `motor` (`color`, `accent`), `tent`, `tree`, `deadtree`, `rock`, `bench`, `flag`, `sign` (`text`, `sub`, `color`), `shelter`, `house` (`color`, `roof`), `fence` (`n`), `bag`, `bodybag`, `stick`, `laptop`, `car` (`color`), `streetlamp`, `building` (`h`, `w`, `color`), `box` (`w`, `h`, `d`, `color`).

Benda di dinding (`board`, `clock`, `poster`, `window`) diletakkan dengan z sedikit di depan dinding belakang. Untuk ruangan bawaan 8 x 6 m, dinding belakang ada di z = -3, jadi pakai z = -2.93.

## Sisipan (`insert`)

```jsonc
{ "type": "chat", "title": "Warga Ranupani", "subtitle": "186 anggota",
  "messages": [ { "day": "Selasa, 3 Nov", "at": 0 },
                { "from": "Pak Darto", "text": "Kabut tebal, ati-ati.", "time": "15.40", "at": 0.3 },
                { "from": "Bu Sri", "photo": true, "text": "Ada motor ditinggal di pondok", "time": "07.12", "at": 1.2 } ] }

{ "type": "calendar", "title": "NOVEMBER 2026", "startWeekday": 6, "days": 30,
  "marks": [ { "day": 2, "note": "hilang kontak" }, { "day": 9, "mark": "x", "at": 0.4 }, { "day": 6, "mark": "circle", "at": 1.0 } ] }

{ "type": "document", "title": "BUKU SEWA MOTOR", "subtitle": "Okt-Nov 2026",
  "columns": ["Tgl", "Nama", "Tujuan", "Motor"], "rows": [["31-10", "[[Rizal]]", "Ranu Regulo", "N 3826 TJ"]],
  "rowTimes": [0], "highlight": 0 }

{ "type": "map", "drawTime": 2.5, "path": "M360 1180 C 330 1000, 420 900, 380 760 S 300 560, 370 420",
  "pins": [ { "x": 380, "y": 760, "label": "Kalimati" }, { "x": 370, "y": 420, "label": "Puncak" } ] }

{ "type": "title", "title": "BAGIAN 2", "subtitle": "Pencarian", "bg": "#101418" }
```

`startWeekday` kalender: 0 = Senin sampai 6 = Minggu (hari pertama bulan jatuh di kolom itu). Koordinat peta dalam kanvas 720 x 1280.
