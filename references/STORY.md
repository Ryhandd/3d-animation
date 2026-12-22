# Format story JSON

Satu file JSON = satu video. Posisi `[x, y, z]` dalam meter (tokoh tinggi sekitar 1,75 m), sudut dalam derajat, waktu dalam detik sejak awal adegan. Kamera bawaan berada di sisi z positif dan melihat ke arah z negatif.

## Level atas

| Kunci | Bawaan | Arti |
|---|---|---|
| `title`, `output.name` | nama file | Judul dan nama MP4 |
| `width`, `height`, `fps` | `720`, `1280`, `24` | Resolusi render. Hasil akhir selalu diskalakan ke `output.width` x `output.height` (1080 x 1920) |
| `brand` | | `{ "name", "initials", "handle", "color", "color2", "logo": "logo.png", "show" }` |
| `sound` | | `{ "music", "musicVolume": 0.7, "ambienceVolume": 1, "sfxVolume": 1, "voices": true, "voiceVolume": 1, "bpm" }` |
| `music` | | Path lagu sendiri, menggantikan `sound.music` |
| `voice` | mati | `{ "enabled": true, "name": "id-ID-ArdiNeural", "rate": "-4%", "subtitles": true }` |
| `cast` | | Tokoh berulang: `{ "budi": { ...kunci tokoh } }`. Di adegan cukup `{ "id": "budi", "pos": [...] }` |
| `locations` | | Tempat berulang: `{ "rumah": { "set": "room", ... } }`. Di adegan cukup `"loc": "rumah"` |
| `scenes` | | Daftar adegan berurutan |

## Adegan

| Kunci | Arti |
|---|---|
| `duration` | Kosongkan untuk dihitung dari dialog. Isi untuk shot tanpa dialog |
| `loc` atau `set` | `office`, `room`, `warung`, `village`, `ricefield`, `city`, `market`, `road`, `park`, `beach`, `forest`, `trail`, `mountain`, `summit`, `savanna`, `farm`, `basecamp` |
| `time` | `morning`, `day`, `overcast`, `fog`, `dusk`, `night`, `rain` |
| `fog` | 0 sampai 1 |
| `wind` | 1 = normal, 2 = kencang |
| `weather` | `rain`, `snow`. `thunder: true` untuk petir |
| `lightsOff` | `warung` malam tanpa lampu |
| `traffic`, `camp`, `mountain` | `false` untuk mematikan kendaraan lewat, tenda savana, atau gunung latar |
| `room` | Untuk `office`/`room`: `{ "kind": "room" \| "kitchen" \| "classroom" \| "cafe" \| "bedroom", "w", "d", "h", "wall", "trim", "floor": "tile" \| "wood" \| "concrete", "style": "plaster" \| "boards", "fan", "beams", "flicker", "window", "furnish" }` |
| `characters`, `props`, `camera`, `bubbles` | Lihat di bawah |
| `narrations` | `[{ "text", "at", "dur", "pos": "bottom" }]` kotak narator tertulis |
| `caption` | `{ "title", "sub", "at", "dur", "pos": "bottom" \| "middle" }` |
| `clock` | `"09.26"` atau `{ "text", "at", "dur" }` jam di pojok kanan atas |
| `emotes` | `[{ "who", "type", "at", "dur" }]`: `!` `!!` `?` `?!` `...` `sweat` `anger` `heart` `note` `star` `zzz` `idea` `smell` `steam` |
| `highlights` | `[{ "type": "circle" \| "arrow", "on": "<id tokoh/prop>" atau "world": [x,y,z] atau "x","y" 0..1, "r", "angle", "at", "dur" }]` |
| `stamp` | `{ "text": "DITUTUP", "x", "y", "angle", "size", "at" }` |
| `insert` | Close-up layar penuh, menggantikan dunia 3D |
| `split` | `[adeganA, adeganB]` layar terbagi kiri-kanan. `stack: true` untuk atas-bawah |
| `transition`, `fadeIn`, `fadeOut` | `"fade"` atau durasi. Bawaannya cut |
| `musicVolume`, `music: "none"` | Kecilkan atau matikan musik di adegan ini |
| `ambience` | Ganti ambience: `wind` `breeze` `room` `rain` `sea` `city` `crowd` `fire` `sizzle` `birds` `crickets` `farm` `tv` `none`. Boleh daftar dan bobot: `["wind", "birds*.4"]` |
| `sfx` | `[{ "type", "at", "gain", "repeat", "every" }]` atau `{ "file": "x.wav", "at" }`. Tipe: `pop` `step` `whoosh` `hit` `sting` `riser` `ding` `send` `key` `ring` `ringback` `buzz` `pen` `paper` `stamp` `door` `cup` `meow` `cluck` `bark` `heart` `thunder` `shutter` `clap` `laugh` `gasp` `tick` `zip` |
| `narration`, `voice_file` | Teks untuk suara narator, atau file rekaman sendiri. Aktif kalau `voice.enabled` |

Kalau adegan berisi `props`, perabot bawaan `office`, `room`, dan `warung` tidak dipasang, supaya kamu bebas menata. Pakai `[[teks]]` untuk sensor balok hitam.

## Tokoh

| Kunci | Arti |
|---|---|
| `id`, `pos`, `rot` | `rot` 0 menghadap kamera bawaan, 90 ke kanan layar, 180 membelakangi, -90 ke kiri |
| `label`, `labelColor`, `labelAt` | Tag di atas kepala. `blue` `green` `red` `orange` `gray` `purple` `brown` `teal` `black` `pink` `yellow` |
| `look` | `{ "skin": "paper" \| "light" \| "tan" \| "brown" \| "dark" \| hex, "hair", "hairstyle", "top", "bottom", "shoes", "sleeves", "gloves", "stripes", "badge", "glasses", "stubble", "beard", "mustache", "old", "gray", "lips", "legs": "shorts" \| "skirt" \| "sarong" }` |
| `look.hairstyle` | `short` `side` `fringe` `curly` `messy` `long` `bob` `ponytail` `bun` `bald` `hijab` (warna lewat `look.hijab`) |
| `wear` | `jacket` `shirt` `uniform` `tshirt` `hoodie` `suit` `vest` `raincoat` `dress` `apron` |
| `hat`, `hatColor` | `cap` `beanie` `bucket` `straw` `caping` `peci` `helmet` `hardhat` `hood` |
| `bag`, `sling`, `scarf`, `vest` | `bag`: `daypack` atau `carrier`. `vest: true` memberi garis reflektif |
| `headlamp`, `flashlight` | Senter kepala atau tangan. Malam hari benar-benar menerangi |
| `scale`, `width`, `belly` | Anak kecil sekitar 0.7. `belly: true` perut buncit |
| `face` | `neutral` `smile` `happy` `laugh` `sad` `cry` `angry` `shock` `scared` `tired` `suspicious` `smug` `confused` `sleep` `blank` |
| `pose` | Diam: `stand` `relaxed` `hips` `crossed` `think` `phone` `lookphone` `hold` `carry` `write` `type` `sit` `sitfloor` `crouch` `kneel` `bend` `sad` `bow` `pray` `scared` `headhold` `facepalm` `nose` `sleep`. Gestur: `talk` `explain` `offer` `finger` `chest` `shrug` `point` `pointup` `wave` `give` `reach` `handshake` `cheer` `drink` `eat` `lookup` `lookdown` `climb` `flashlight` |
| `hold` | `phone` `pen` `cup` `glass` `book` `paper` `bag` `bucket` `plate` `box` `stick` `broom` `umbrella` `mic` `camera` `magnifier` `flashlight` |
| `moves` | `[{ "to": [x,0,z], "at": 0, "end": 2, "rot": 90 }]`. Kecepatan di atas 2,2 m/detik otomatis berlari. Singkatan: `walkTo` |
| `actions` | `[{ "at": 1, "pose", "face", "hold", "rot", "lookAt", "point": "<id>" atau [x,y,z] }]` |
| `lookAt` | `"<id>"`, `"camera"`, `[x,y,z]`, atau `false`. Kosong = otomatis menatap pembicara |
| `on`, `seat` | Naik kendaraan ber-`id`: `"on": "motor1"`, `"seat": "driver" \| "pillion"` |
| `voicePitch` | Nada celoteh dalam Hz (pria sekitar 120, wanita 230, anak 320) |

## Balon

`{ "who", "text", "kind": "thought" | "shout", "to": "<id>", "at", "dur", "side": "left" | "right", "tone": "green" }`

`at` kosong berarti berurutan setelah balon sebelumnya. Untuk suara dari luar layar, kosongkan `who` lalu isi `x` dan `y` (0 sampai 1).

## Kamera

Cara mudah: `{ "shot", "on", "angle", "move" }`. Cara manual: `{ "pos", "target", "toPos", "toTarget", "fov" }`.

| Kunci | Arti |
|---|---|
| `shot` | `extreme` `close` `medium` `full` `wide` `far` `ots` (dengan `over` dan `on`) `pov` |
| `on` | Id tokoh atau daftar id. Kosong = semua tokoh |
| `angle` | Putaran mengelilingi subjek: 0 depan, 90 dari kanan, 180 belakang |
| `level` | `low` `high` `top`, atau `height` dalam meter |
| `dist`, `zoom`, `lift`, `offset`, `side`, `fov` | Penyesuaian halus |
| `follow` | Ikuti subjek yang bergerak |
| `move` atau `moves` | `static` `push` `pull` `drift` `truck` `pan` `tilt` `crane` `orbit` `handheld` `punch` `whip` `shake`. Bentuk lengkap: `{ "type", "amount", "at", "dur", "dir": "left" \| "right" \| "up" \| "down" }` |

## Props

`{ "type", "pos", "rot", "id", "scale", ... }`. Benda bergerak: `"moveTo": [x,0,z], "start", "end", "ease": "in" | "out" | "inout"`.

- **Perabot:** `desk` `office` `table` (`round`, `w`, `d`) `tableset` `chair` `officechair` `stool` `bench` (`back`) `sofa` `bed` `cabinet` `shelf` (`goods: "books"`) `computer` `laptop` `deskphone`
- **Di dinding:** `tv` (`text`, `ticker`) `clock` (`time`) `board` (`kind: "map"`) `whiteboard` (`text`, `sub`) `poster` `picture` `window` `door` (`open`, `opens: [[detik, 1]]`)
- **Di langit-langit:** `lamp` (`flicker`) `bulb` `fan`
- **Di atas meja** (sudah setinggi meja, ubah dengan `y`): `cup` `jar` `plate` (`n`, `steam`) `stove`
- **Barang:** `box` `crate` `jerrycan` `bucket` `barrel` `tires` `gas` `bag` `carrier` `plant`
- **Kendaraan:** `motor` (`accent`, `lights`, `engine`) `bicycle` `car` `truck` `cart` (`text`)
- **Luar ruangan:** `tree` `pine` `palm` `banana` `deadtree` `bush` `tuft` `rock` `tent` (`lit`) `campfire` `flag` (`colors`) `sign` `banner` `gate` `barrier` `fence` `streetlamp` `pole` `shelter` `house` (`lit`) `building` `smoke` `drone`
- **Hewan:** `cat` (`pose: "sleep"`) `chicken` `birds`

Dinding belakang ruangan bawaan ada di z = -3, warung di z = -3. Taruh benda dinding di z sekitar -2.95. Meja warung bawaan ada di `[0.4, 0.03, -0.7]`, penjual berdiri di z = -1.4, pembeli di z = 1.

## Close-up (`insert`)

Semua mendukung `push` (zoom pelan), `focus: { "at", "x", "y", "zoom" }` untuk menyorot bagian tertentu, dan `skin` / `sleeve` untuk tangan yang masuk frame.

```jsonc
{ "type": "chat", "title": "Warga RT 05", "subtitle": "42 anggota", "clock": "06.21",
  "messages": [ { "day": "Hari ini", "at": 0 }, { "from": "Bu Tini", "text": "Siapa yang makan?", "photo": "empty", "time": "06.20", "at": 0.3 },
                { "me": true, "text": "Saya cek!", "at": 3 } ] }                     // "me" diketik dulu di kolom pesan
{ "type": "call", "title": "Ibu", "incoming": true, "answered": 2.2, "tap": 2.1 }     // tanpa incoming = menelepon keluar
{ "type": "comments", "title": "...", "photo": "mountain", "comments": [ { "name": "rara", "text": "...", "mark": 2, "strike": 3 } ] }
{ "type": "search", "query": "cara merawat kucing", "results": [ { "title": "...", "sub": "..." } ] }
{ "type": "calendar", "title": "NOVEMBER 2026", "startWeekday": 6, "days": 30,
  "marks": [ { "day": 2, "note": "hilang" }, { "day": 9, "mark": "x", "at": 0.6 }, { "day": 12, "mark": "circle", "at": 1.6 } ] }
{ "type": "document", "title": "BUKU SEWA", "columns": ["Tgl", "Nama", "Barang"], "widths": [1, 2, 2],
  "rows": [["31-10", "[[Rizal]]", "Motor"]], "rowTimes": [0.4], "highlight": 0 }
{ "type": "note", "text": "Jangan lupa\nbeli beras" }
{ "type": "news", "title": "BERITA PAGI", "subtitle": "...", "ticker": "...", "photo": "city" }
{ "type": "photo", "photo": "cat", "caption": "Oyen, 2024" }                           // atau "src": "foto.jpg"
{ "type": "title", "title": "Bagian 2", "subtitle": "Malam itu" }
{ "type": "map", "terrain": "mountain", "mode": "day", "zoom": 1,
  "places": [ { "id": "a", "name": "Desa", "sub": "2.100 mdpl", "x": 0.45, "y": 0.8 }, { "id": "b", "name": "Puncak", "x": 0.5, "y": 0.16 } ],
  "route": ["a", "b"], "lakes": [ { "x": 0.63, "y": 0.52, "r": 0.035 } ] }
```

`startWeekday`: 0 = Senin sampai 6 = Minggu. Gambar bawaan untuk `photo`: `mountain` `motor` `food` `empty` `house` `city` `cat` `paw`, atau path file gambar. Medan peta: `mountain` `hills` `island` `village` `city`; koordinat 0 sampai 1, y kecil berarti jauh (utara). Beberapa rute: `routes: [{ "via": [...], "color", "at", "dur" }]`. `fly: false` untuk kamera peta yang diam.

## Perintah

| Opsi | Fungsi |
|---|---|
| `--check` | Periksa naskah dan tampilkan daftar adegan tanpa merender |
| `--sheet` (`--at 0.3,0.8`) | Satu gambar berisi semua adegan |
| `--preview` | 432 x 768, 12 fps, lengkap dengan suara |
| `--only 3,7-9` | Adegan tertentu saja (mulai dari 0) |
| `--jobs n` | Jumlah adegan yang dirender bersamaan |
| `--force` | Render ulang walau tidak berubah |
| `--out dir`, `--no-audio` | Folder hasil, tanpa suara |
