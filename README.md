# Virtual AI Office

Ruang kerja 3D interaktif untuk memantau karyawan AI di satu kantor bersama. Gambar dan video digenerate dengan **Google Gemini**, sedangkan naskah/cerita bisa memakai **Gemini atau DeepSeek**. API key diatur dari dalam aplikasi, bukan environment variable.

## Fitur saat ini

- **9 slot duduk**: 5 meja kerja, 2 bangku panjang, 2 sofa. Alokasi otomatis ke slot kosong.
- **Empat jenis tugas**: Gambar, Video, Teks, Koding.
  - **Gambar/Video**: Gemini.
  - **Teks**: Gemini atau DeepSeek.
  - **Koding**: DeepSeek, integrasi menyusul.
- **Pengaturan API key dari UI**:
  - Tab **Gemini** dan **DeepSeek**.
  - Key disimpan server-side di `data/settings.json` (mode 0600, di-ignore git).
  - Browser hanya menerima versi masked (`••••••••7890`).
  - Bisa diganti atau dihapus tanpa restart.
- **Model selector hanya muncul jika provider-nya aktif**:
  - Tanpa key: model disembunyikan, tombol rekrut untuk tugas terkait dinonaktifkan.
  - Dengan key: model yang tersedia langsung muncul.
- **Generate live**:
  - Gambar/video lewat Gemini.
  - Teks lewat Gemini atau DeepSeek.
- **Tanpa mode demo**: tidak ada output placeholder atau data contoh otomatis.
- Avatar berjalan dari pintu ke slot kosong, duduk sesuai furnitur, dan menampilkan status real-time.
- Drawer karyawan: transcript, aktivitas tool, preview gambar/video, blok teks dengan tombol **Salin**, persetujuan, dan akhiri sesi.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Perintah lain:

```bash
npm run typecheck
npm run build
npm run start
```

## Mengatur API key

1. Klik ikon **Pengaturan** (gear) di kanan atas, atau **Atur API Key** pada empty state.
2. Pilih tab **Gemini** atau **DeepSeek**.
3. Tempel API key, lalu klik **Simpan API key**.
4. Model yang sesuai langsung muncul di panel rekrut.
5. Untuk mengganti atau menghapus key, buka Pengaturan lagi.

Link pembuatan key:

- Gemini: [Google AI Studio](https://aistudio.google.com/apikey)
- DeepSeek: [DeepSeek Platform](https://platform.deepseek.com/api_keys)

Key disimpan di:

```text
data/settings.json
```

File tersebut di-ignore git dan hanya bisa dibaca server. Jangan commit isinya.

## Tugas Teks

Teks mendukung:

- naskah, cerita pendek, artikel, dokumen, dan copywriting;
- instruksi lanjutan untuk merevisi atau melanjutkan naskah;
- pemilihan model Gemini atau DeepSeek saat rekrut;
- hasil ditampilkan sebagai blok dokumen di drawer dengan tombol **Salin**.

Model teks:

| Provider | Model | Catatan |
| --- | --- | --- |
| Gemini | `gemini-4-hydrogen` | Cepat & seimbang (default) |
| Gemini | `gemini-4-carbon` | Reasoning untuk naskah panjang |
| Gemini | `gemini-3.8-flash` | Model stabil generasi sebelumnya |
| DeepSeek | `deepseek-v4-pro` | Kualitas lebih tinggi |
| DeepSeek | `deepseek-flash` | Cepat & hemat |

## Alur generate

1. Rekrut karyawan, pilih jenis tugas dan model.
2. Karyawan berjalan ke slot kosong dan mulai bekerja.
3. Server memanggil provider:
   - Gambar/video: `POST /api/office/generate` → Gemini → file di `data/generated/`.
   - Teks: `POST /api/office/generate-text` → Gemini/DeepSeek → teks.
   - Media disajikan lewat `GET /api/office/assets/[file]` dengan dukungan HTTP Range.
4. Hasil muncul di drawer.
5. Jika tugas meminta pengiriman, muncul kartu **Setujui/Tolak**.

## Endpoint

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/office/providers` | Status key Gemini & DeepSeek |
| GET/POST/DELETE | `/api/office/settings` | Baca status, simpan, hapus API key (`?provider=gemini\|deepseek`) |
| POST | `/api/office/generate` | Generate gambar/video Gemini |
| POST | `/api/office/generate-text` | Generate teks Gemini/DeepSeek |
| GET | `/api/office/assets/[file]` | Serve media + Range |

## Arsitektur

```text
src/
├── app/
│   ├── api/office/
│   │   ├── generate/route.ts        # Gambar/video Gemini
│   │   ├── generate-text/route.ts   # Teks Gemini/DeepSeek
│   │   ├── providers/route.ts       # Status key
│   │   ├── settings/route.ts        # Simpan/hapus API key
│   │   └── assets/[file]/route.ts   # Media + Range
│   └── ...
├── components/
│   ├── office/                      # Scene 3D, furnitur, avatar, status
│   └── hud/                         # Top bar, rekrut, drawer, Pengaturan
├── lib/
│   ├── gemini.ts                    # Gemini media + teks
│   ├── deepseek.ts                  # DeepSeek teks
│   ├── settings-store.ts            # File settings server-side
│   ├── textures.ts
│   └── cn.ts
└── office/
    ├── types.ts
    ├── models.ts                    # Katalog model
    ├── seat-layout.ts               # 9 slot + alokasi
    ├── task-meta.ts
    ├── defaults.ts                  # Nama/role fallback
    ├── office-source.ts
    ├── client-source.ts             # Lifecycle live
    └── use-office-store.ts
```

## Roadmap

1. **Selesai** — UI 3D, 9 slot, alokasi otomatis, pengaturan API key dinamis Gemini/DeepSeek, generate gambar/video, generate teks, approval, persistence.
2. **Berikutnya** — SSE + state API, Mastra + LibSQL, transcript asli.
3. **Koding** — aktifkan DeepSeek untuk sektor Koding.
4. **Media lanjutan** — edit gambar multi-turn, referensi gambar, opsi durasi/resolusi video.

## Catatan teknis

- Three.js dirender client-side lewat `next/dynamic` (`ssr: false`).
- Tekstur layar, lantai, jendela, dan papan tulis dibuat prosedural.
- Status card memakai `<Html>` dari drei dan baru dipasang setelah mount.
- Settings dan hasil media berada di `data/` (di-ignore git).
- Aplikasi ini single-owner/local. Menu Pengaturan tidak memiliki autentikasi; jangan ekspos ke publik tanpa menambahkan auth.
