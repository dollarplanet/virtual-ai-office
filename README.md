# Virtual AI Office

Ruang kerja 3D untuk mengelola karyawan AI dan task. Karyawan dipisahkan dari task: satu karyawan bisa menerima banyak task, sedangkan task bisa ditumpuk dan di-assign kapan saja.

## Model kerja

- **Karyawan** punya tepat **satu tipe skill** (`gambar`, `video`, `teks`, `koding`) dan satu model AI aktif.
- Tipe skill dan visual **terkunci setelah rekrut**. **Model AI bisa diganti kapan saja** lewat drawer karyawan; model baru dipakai untuk task berikutnya atau saat retry.
- Nama skill dan instruksi skill masih bisa diedit.
- **Task dibuat terpisah** dan masuk backlog.
- Task di-assign ke karyawan dengan tipe skill yang sama.
- Setiap karyawan punya **antrian task** (FIFO).
- **Karyawan unlimited**, tetapi hanya **9 yang bisa bekerja bersamaan** karena jumlah bangku tetap 9.
- Karyawan hanya masuk kantor dan duduk saat mendapat task. Jika tidak ada bangku, task menunggu bangku (tidak tampil di scene).
- Bangku kosong dipilih **secara acak** saat task mulai, bukan mengikuti urutan tetap. Setelah dipilih, posisi bangku disimpan dan dipakai lagi setelah reload.
- Karyawan yang sedang duduk bisa **dipindah ke bangku kosong lain** lewat drawer karyawan; pekerjaan tetap berjalan.
- Setelah generate selesai, task masuk **Menunggu ACC**. Karyawan tetap duduk di bangku sampai kamu menyetujui hasil atau meminta revisi.
- **Revisi** mengirim catatan ke karyawan yang sama; karyawan mengerjakan ulang di bangku yang sama, lalu kembali menunggu ACC.
- Setelah ACC, karyawan langsung mengambil task berikutnya tanpa meninggalkan bangku. Jika antrian habis, karyawan keluar dan bangku dibebaskan.
- Jika task gagal, karyawan **tetap duduk di bangku** menunggu keputusan: coba lagi dengan model saat ini, atau assign task ke karyawan lain.
- Visual dibuat random saat hiring, disimpan, dan tidak berubah. Bisa diacak sebelum konfirmasi hire.
- Visual karyawan berupa **karakter kartun natural**: kepala bulat besar, tubuh ramping membulat, tangan dan kaki halus.
- Saat rekrut bisa memilih **gender (visual saja)**: laki-laki berambut pendek dengan kulit lebih gelap, perempuan berambut panjang dengan kulit lebih cerah. Reroll tetap mengikuti gender yang dipilih.
- Karyawan bisa dipecat; task antriannya kembali ke backlog.

```text
Task dibuat → Backlog
      ↓ assign ke karyawan yang skill-nya cocok
Antrian karyawan
      ├─ ada bangku → masuk → kerja
      └─ tidak ada bangku → menunggu bangku
      ↓ hasil selesai
Menunggu ACC  ←──── minta revisi ────┐
      ├─ ACC ──────────────┐         │
      │                    │         │
      │        karyawan revisi ulang ┘
      ↓
Task berikutnya → tetap di bangku
Antrian kosong → keluar, bangku bebas
```

## Fitur

- 9 bangku: 2 meja, 2 bangku panjang, 2 sofa, dan 3 bean bag yang menyebar di tengah ruangan; ditata compact dalam ruangan isometric dua dinding tanpa pintu masuk.
- Bean bag: karyawan duduk di permukaan bean bag (tidak tenggelam) dan memangku laptop saat bekerja.
- Di sofa dan bean bag, kepala karyawan menunduk seperti sedang melihat layar laptop.
- Sofa tidak menampilkan laptop saat kosong; laptop muncul dan dipangku hanya ketika ada karyawan yang duduk.
- Kamera isometric: hanya zoom dan pan (tanpa rotasi), dengan tombol reset kamera.
- Pencahayaan luar kantor mengikuti jam lokal secara realtime: fajar, siang, senja, dan malam mengubah warna langit/kabut, arah dan warna cahaya matahari/bulan, serta intensitas ambient.
- Robot vacuum otomatis berkeliling ruangan, berbelok saat menabrak dinding atau furnitur.
- Jam dinding di atas bangku menampilkan waktu lokal secara realtime (jam, menit, detik).
- Layar “Task ongoing” menampilkan ringkasan task aktif dan berganti task otomatis setiap 5 detik.
- Task board: backlog, berjalan/perlu aksi, riwayat.
- Assign task ke karyawan dari task board atau drawer karyawan.
- Employee drawer: skill, model, task saat ini, antrian, riwayat, edit skill, ganti model, pindah bangku, pecati.
- Hire: pilih gender visual (laki-laki/perempuan), acak visual, lalu rekrut.
- Task drawer: instruksi, progress, output, ACC, revisi, assign, retry, cancel.
- Generate live:
  - Gambar/video: Gemini.
  - Teks: Gemini atau DeepSeek.
  - Koding: Gemini atau DeepSeek (output kode, tanpa eksekusi).
- Model Gemini diambil dinamis dari API key, termasuk model Flash.
- Pengaturan API key Gemini/DeepSeek dari UI, disimpan server-side di **MongoDB**.
- Tema warna dinding kantor bisa diganti dari menu Pengaturan dan disimpan di MongoDB.
- Karyawan, task, dan status workflow disimpan di **MongoDB**, sehingga persisten lintas browser/device.
- Appearance karyawan acak dan persisten.

## Menjalankan

Prasyarat: **MongoDB berjalan** dan `MONGODB_URI` diset lewat environment (misalnya `.env.local`).

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Konfigurasi MongoDB **wajib lewat environment**:

```bash
MONGODB_URI="mongodb://127.0.0.1:27017"
MONGODB_DB="virtual_ai_office"
```

`MONGODB_URI` wajib diisi. `MONGODB_DB` opsional dengan default `virtual_ai_office`.

```bash
npm run typecheck
npm run build
npm run start
```

## Penyimpanan MongoDB

Database default: `virtual_ai_office`.

| Collection | Document | Isi |
| --- | --- | --- |
| `employees` | 1 dokumen per karyawan | Data karyawan, skill, model, appearance |
| `tasks` | 1 dokumen per task | Status, antrian, output, pesan, `seatId`, revisi |
| `office_meta` | `workflow` | Penanda inisialisasi, API key Gemini & DeepSeek, `wallTheme`, `updatedAt` |

- Posisi bangku karyawan aktif tersimpan di `tasks[].seatId` dan dipakai kembali di semua sesi browser.
- Collection `office_state` lama dimigrasikan otomatis ke `employees` + `tasks`, lalu dihapus.
- Collection `settings` lama (dokumen `api-keys`) dimigrasikan otomatis ke `office_meta.workflow`, lalu dihapus.
- Data localStorage lama (`virtual-ai-office:workflow:v1`) dan `data/settings.json` dimigrasikan otomatis saat pertama kali dibaca jika MongoDB belum punya data.
- Setelah migrasi, file `data/settings.json` lama dihapus agar API key tidak tersimpan ganda.
- `localStorage` hanya dipakai sebagai cache fallback jika API MongoDB sementara tidak tersedia.

## Mengatur API key

1. Klik ikon **Pengaturan** di kanan atas.
2. Pilih tab **Gemini** atau **DeepSeek**.
3. Tempel key dan simpan.
4. Model yang sesuai langsung muncul saat hiring.

- Gemini: [Google AI Studio](https://aistudio.google.com/apikey)
- DeepSeek: [DeepSeek Platform](https://platform.deepseek.com/api_keys)

Key disimpan di MongoDB (`virtual_ai_office.office_meta`, dokumen `workflow`). Browser hanya menerima versi masked. Key lama di `data/settings.json` maupun collection `settings` dimigrasikan otomatis.

## Status task

| Status | Arti |
| --- | --- |
| `backlog` | Belum di-assign |
| `assigned` | Sudah di-assign, menunggu giliran |
| `waiting_seat` | Menunggu bangku kosong |
| `entering` | Karyawan berjalan ke bangku |
| `running` | Sedang dikerjakan |
| `review` | Menunggu ACC atau revisi dari pengguna |
| `done` | Selesai setelah ACC |
| `error` | Gagal (data lama/terminal) |
| `needs_action` | Gagal; karyawan menunggu retry atau assign ulang |
| `cancelled` | Dibatalkan |

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/office/providers` | Status key Gemini & DeepSeek |
| GET | `/api/office/models` | Daftar model Gemini yang didukung key |
| GET/POST/DELETE | `/api/office/settings` | Simpan/hapus API key dan tema dinding (`?provider=gemini\|deepseek`) |
| GET | `/api/office/state` | Baca state karyawan & task dari MongoDB |
| POST/PUT | `/api/office/state` | Simpan state karyawan & task ke MongoDB |
| DELETE | `/api/office/state` | Hapus dokumen state workflow |
| POST | `/api/office/generate` | Gambar/video Gemini |
| POST | `/api/office/generate-text` | Teks/koding Gemini atau DeepSeek |
| GET | `/api/office/assets/[file]` | Serve media + Range |

## Arsitektur

```text
src/
├── app/api/office/          # Providers, models, settings, state, generate, assets
├── components/
│   ├── office/              # Scene 3D, furnitur, avatar, status card, SprintBoard
│   └── hud/                 # Top bar, StaffPanel, TaskBoard, drawers, settings
├── lib/                     # Gemini, DeepSeek, MongoDB, settings store, textures
└── office/
    ├── types.ts             # Employee, Task, status, appearance
    ├── appearance.ts        # Random appearance permanent
    ├── models.ts            # Katalog + model dinamis
    ├── selectors.ts         # Runtime employee, queue, scene views
    ├── seat-layout.ts       # 9 bangku
    ├── client-source.ts     # State machine: queue, seat, generate, persistence
    └── use-office-store.ts
```

## Batasan saat ini

- State karyawan/task disimpan di MongoDB (`employees` + `tasks`); localStorage hanya cache fallback.
- API key disimpan di MongoDB (`office_meta.workflow`) dalam bentuk plaintext pada MongoDB lokal; amankan akses MongoDB dan aplikasi.
- Task yang sedang berjalan akan menjadi `needs_action` jika halaman di-reload; karyawan menunggu keputusan retry atau assign ulang.
- Task yang sedang menunggu ACC tetap tersimpan setelah reload; karyawan dikembalikan ke bangku saat tersedia.
- Koding menghasilkan kode, belum menjalankan kode di sandbox.
- Tidak ada memori antar-task; setiap task memakai instruksi task + skill karyawan.
- Menu Pengaturan belum punya autentikasi; jangan ekspos publik tanpa auth.
- Model Gemini mengikuti kuota dan kredit project API key. Free tier tertentu bisa membatasi model gambar/video, dan kredit yang habis akan tampil sebagai pesan billing.
