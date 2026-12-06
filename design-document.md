```markdown
# Software Design Document (SDD)
## Virtual AI Office — 3D Multi-Agent Workspace dengan Mastra & Three.js

**Versi Dokumen:** 1.0  
**Tanggal:** Desember 2026  
**Status:** Draft Arsitektur Sistem  

---

## 1. Ringkasan Eksekutif

**Virtual AI Office** adalah aplikasi web interaktif yang memvisualisasikan eksekusi tugas agen AI dalam ruang kerja kantor 3D (*real-time*). Sistem ini menggantikan antarmuka *chat* berbasis teks konvensional dengan metafora kantor fisik di mana **setiap sesi percakapan (`thread`) direpresentasikan oleh satu avatar karyawan virtual 3D**.

Pengguna dapat menugaskan berbagai pekerjaan operasional umum (riset pasar, penyusunan dokumen, analisis data, administrasi) kepada beberapa agen secara paralel, memilih mesin kecerdasan buatan yang berbeda untuk tiap karyawan (**Claude**, **Gemini**, atau **DeepSeek**), serta memantau status pengerjaan dan hasil akhir langsung melalui interaksi dengan karakter 3D di dalam ruangan.

---

## 2. Tujuan & Ruang Lingkup

### 2.1 Tujuan Utama
1. **Observabilitas Visual Real-Time:** Menampilkan status pemrosesan agen (*masuk kantor*, *berpikir*, *menggunakan tool*, *menunggu persetujuan*, dan *selesai*) secara intuitif dalam ruang 3D.
2. **Isolasi Konteks Berbasis Sesi (`1 Session = 1 Employee`):** Memisahkan memori dan riwayat kerja tiap tugas ke dalam entitas karakter mandiri di meja kerja masing-masing.
3. **Fleksibilitas Multi-Provider LLM:** Memungkinkan pemilihan model AI per karyawan sesuai kebutuhan tugas dan efisiensi biaya (**Anthropic Claude**, **Google Gemini**, **DeepSeek**).
4. **Ringan & Self-Hosted:** Dapat dijalankan di mesin lokal atau server pribadi dengan penyimpanan persisten lokal tanpa ketergantungan infrastruktur cloud yang kompleks.

### 2.2 Batasan Ruang Lingkup (v1.0)
* Mendukung visualisasi ruang kantor 3D berkapasitas standar (6–12 meja kerja yang dapat diperluas).
* Fokus pada alur kerja operasional umum dan pemanggilan *tools* (riset web, pengolahan dokumen, HTTP/MCP *tools*).
* Belum mencakup kolaborasi multi-pengguna dalam satu ruang 3D secara bersamaan (arsitektur *single-owner* dengan banyak agen).

---

## 3. Arsitektur Sistem

Sistem dibagi menjadi tiga lapisan utama: **Presentation Layer (Three.js 3D Frontend)**, **Real-Time Transport Layer (SSE)**, dan **Agent Orchestration Layer (Mastra)**.


```

+-------------------------------------------------------------------+
|                     FRONTEND (Next.js + React)                    |
|  +-----------------------------+  +----------------------------+  |
|  |   Three.js / R3F 3D Canvas  |  |  UI Overlay & Chat Drawer  |  |
|  |  - Office Room & Desks      |  |  - Hire Employee Form      |  |
|  |  - Employee 3D Avatars      |  |  - Thread History & Output |  |
|  |  - Floating Status Badges   |  |  - Approval Controls       |  |
|  +--------------+--------------+  +-------------+--------------+  |
|                 |                               |                 |
|                 +---------------+---------------+                 |
|                                 |                                 |
+---------------------------------|---------------------------------+
| SSE (/api/office/stream) & REST
+---------------------------------|---------------------------------+
|                     BACKEND (Next.js API + Mastra)                |
|  +------------------------------v------------------------------+  |
|  |                  OfficeStateManager (EventEmitter)          |  |
|  |         Sinkronisasi Posisi, Status, & Desk Allocation      |  |
|  +------------------------------^------------------------------+  |
|                                 | Lifecycle Hooks                 |
|  +------------------------------+------------------------------+  |
|  |                   Mastra Agent Runtime                      |  |
|  |  +-------------------+  +---------------+  +-------------+  |  |
|  |  | Dynamic Model     |  | Tool Registry |  | Memory      |  |  |
|  |  | Router            |  | (Web, MCP,    |  | (LibSQL /   |  |  |
|  |  | (Claude/Gemini/   |  |  Custom API)  |  |  SQLite)    |  |  |
|  |  |  DeepSeek)        |  |               |  |             |  |  |
|  |  +-------------------+  +---------------+  +-------------+  |  |
|  +-------------------------------------------------------------+  |
+-------------------------------------------------------------------+

```

---

## 4. Tumpukan Teknologi (*Tech Stack*)

| Komponen | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Fullstack Framework** | Next.js (App Router) + TypeScript | Menyatukan frontend 3D dan API backend agen dalam satu repositori *type-safe*. |
| **Agent Framework** | Mastra (`@mastra/core`, `@mastra/memory`) | Mendukung multi-session (`resource`/`thread`), *dynamic model resolution*, dan siklus *tool calling*. |
| **LLM Providers** | Vercel AI SDK (`@ai-sdk/anthropic`, `@ai-sdk/google`, `@ai-sdk/deepseek`) | Antarmuka seragam untuk Claude, Gemini, dan DeepSeek. |
| **Penyimpanan Memori** | LibSQL / SQLite (`@mastra/libsql`) | Penyimpanan lokal berbasis file (`office-memory.db`) tanpa server database terpisah. |
| **3D Rendering Engine** | Three.js + `@react-three/fiber` + `@react-three/drei` | Deklaratif di React, mendukung proyeksi HTML *overlay* (`<Html>`) untuk label status tajam. |
| **Styling UI** | Tailwind CSS v4 | Styling cepat untuk panel kontrol *overlay* dan laci percakapan. |
| **Real-Time Sync** | Server-Sent Events (SSE) | Komunikasi satu arah *server-to-client* yang ringan untuk *update* status agen tanpa *overhead* WebSocket penuh. |

---

## 5. Desain Model Data

### 5.1 Entitas Karyawan Virtual (`VirtualEmployee`)
Merepresentasikan state visual karakter 3D yang tersinkronisasi antara memori runtime server dan klien Three.js.

```typescript
export type ModelProvider = "claude" | "gemini" | "deepseek";

export type EmployeeStatus =
  | "entering"          // Baru direkrut, berjalan dari pintu ke meja
  | "thinking"          // Memproses konteks / menyusun jawaban LLM
  | "using_tool"        // Mengeksekusi tool eksternal (riset/API/dokumen)
  | "waiting_approval"  // Menunggu konfirmasi user (Human-in-the-Loop)
  | "done"              // Tugas selesai, hasil siap dibaca
  | "left";             // Sesi ditutup, karakter keluar kantor

export interface VirtualEmployee {
  sessionId: string;       // Identik dengan Mastra threadId
  resourceId: string;      // ID pemilik workspace (mis. "owner-1")
  name: string;            // Nama tampilan karakter (mis. "Rina")
  role: string;            // Jabatan/peran (mis. "Analis Riset")
  modelProvider: ModelProvider;
  deskId: string;          // Koordinat meja kerja (mis. "desk-1")
  status: EmployeeStatus;
  currentTask: string;     // Deskripsi singkat aktivitas saat ini
  createdAt: number;
  updatedAt: number;
}

```

### 5.2 Pemetaan Memori Mastra

* **`resource`:** Mengidentifikasi pemilik kantor (`userId`). Menyimpan preferensi global (*Working Memory*) yang berlaku lintas karyawan.
* **`thread`:** Mengidentifikasi satu sesi karyawan (`sessionId`). Menyimpan seluruh riwayat pesan, pemanggilan *tool*, dan hasil kerja spesifik karyawan tersebut secara terisolasi.

---

## 6. Desain Modul Backend (Mastra)

### 6.1 Dynamic Model Router

Setiap pemanggilan agen menggunakan `RuntimeContext` untuk menentukan model yang dipakai sesi tersebut:

| Nilai `provider` | SDK Adapter | Model Default | Warna Identitas 3D |
| --- | --- | --- | --- |
| `claude` | `@ai-sdk/anthropic` | `claude-sonnet-4-20250514` | `#d97757` (Terakota) |
| `gemini` | `@ai-sdk/google` | `gemini-2.5-flash` | `#3b82f6` (Biru) |
| `deepseek` | `@ai-sdk/deepseek` | `deepseek-chat` | `#10b981` (Zamrud) |

### 6.2 Siklus Hidup Sesi & Event State

1. **Inisiasi (`POST /api/office/session`):**
* Sistem mencari `deskId` kosong pertama.
* Membuat `sessionId` unik (`session-<uuid>`).
* Memanggil `officeManager.spawnEmployee()` $\rightarrow$ memancarkan *event* `SPAWN` ke SSE.


2. **Eksekusi (`officeWorkerAgent.generate` / `stream`):**
* Status berubah menjadi `thinking` (*event* `UPDATE`).
* Saat agen memanggil *tool* (misalnya `webResearchTool`), hook di dalam `execute()` mengubah status menjadi `using_tool` beserta rincian parameter tugas.
* Jika *tool* membutuhkan izin pengguna, status berubah menjadi `waiting_approval` dan eksekusi ditahan sementara.


3. **Penyelesaian:**
* Setelah langkah LLM selesai, status berubah menjadi `done`.
* Hasil tersimpan otomatis di `LibSQLStore` pada `thread` terkait.


4. **Interaksi Lanjutan (`POST /api/office/session/[sessionId]/message`):**
* Pengguna dapat mengklik avatar yang sudah berstatus `done` untuk memberikan instruksi revisi atau tugas lanjutan pada sesi dan meja yang sama.


5. **Penutupan Sesi (`DELETE /api/office/session/[sessionId]`):**
* Memanggil `officeManager.removeEmployee()` $\rightarrow$ memancarkan *event* `DESPAWN`, membebaskan `deskId` untuk karyawan baru berikutnya.



---

## 7. Desain Antarmuka & Visualisasi 3D (Three.js)

### 7.1 Tata Letak Spasial Kantor (*Coordinate System*)

Menggunakan sistem koordinat Kartesius 3D (`[X, Y, Z]` dalam satuan meter virtual):

* **Lantai Kantor:** Bidang `18 x 18` unit pada `Y = 0` dengan *grid helper*.
* **Pintu Masuk (`DOOR_POSITION`):** `[0, 0, 8]` — titik kemunculan (*spawn point*) awal setiap avatar baru.
* **Grid Meja Kerja (`DESK_COORDINATES`):**
* Baris Depan (`Z = -2`): `desk-1` (`X = -4`), `desk-2` (`X = 0`), `desk-3` (`X = 4`).
* Baris Belakang (`Z = 3`): `desk-4` (`X = -4`), `desk-5` (`X = 0`), `desk-6` (`X = 4`).


* **Posisi Kursi Karyawan:** Offset `+0.75` pada sumbu `Z` relatif terhadap titik pusat mejanya.

### 7.2 Animasi & Perilaku Avatar

* **Interpolasi Gerak (*Path Lerping*):** Pada setiap frame (`useFrame`), posisi grup karakter diinterpolasi secara halus (`Vector3.lerp`) dari koordinat pintu menuju koordinat kursi tujuan.
* **Indikator Aktivitas Fisik:**
* Saat status `thinking` atau `using_tool`, avatar melakukan gerakan osilasi vertikal ringan (`Math.sin`) untuk menandakan proses aktif.
* Saat status `done` atau `waiting_approval`, avatar kembali ke posisi diam (*idle*).


* **Floating Status Card (`<Html>`):** Kartu UI beresolusi tajam yang mengikuti kepala avatar (`Y = 1.95`), menampilkan Nama, *Badge* Provider (`CLAUDE` / `GEMINI` / `DEEPSEEK`), Peran, *Badge* Status berwarna, dan cuplikan tugas terkini.

### 7.3 Panel Kontrol Overlay (2D HUD)

1. **Panel Rekrut Karyawan (Kiri Atas):** Form ringkas untuk menentukan Nama, Peran, Provider LLM, dan Instruksi Awal.
2. **Laci Detail & Percakapan Karyawan (Kanan):** Muncul ketika pengguna mengklik avatar 3D di kanvas. Menampilkan hasil output lengkap dari Mastra `thread`, log aktivitas *tool*, input *chat* lanjutan, tombol *Approve/Reject* (jika berstatus `waiting_approval`), dan tombol **Akhiri Sesi** (mengeluarkan karyawan dari kantor).

---

## 8. Spesifikasi API Endpoints

| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/api/office/stream` | Membuka koneksi SSE (`text/event-stream`) untuk menerima event `INIT`, `SPAWN`, `UPDATE`, dan `DESPAWN`. |
| `POST` | `/api/office/session` | Membuat sesi/karyawan baru, mengalokasikan meja, dan menjalankan tugas awal di Mastra. |
| `GET` | `/api/office/session/[id]` | Mengambil riwayat percakapan lengkap (`thread` messages) dan hasil kerja dari `LibSQLStore`. |
| `POST` | `/api/office/session/[id]` | Mengirim pesan lanjutan atau instruksi revisi ke karyawan yang sedang duduk di mejanya. |
| `DELETE` | `/api/office/session/[id]` | Menutup sesi aktif dan menghapus avatar karyawan dari ruang kantor 3D. |

---

## 9. Struktur Direktori Proyek

```text
virtual-ai-office/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── office/
│   │   │       ├── stream/
│   │   │       │   └── route.ts          # SSE real-time broadcaster
│   │   │       └── session/
│   │   │           ├── route.ts          # POST: Spawn karyawan & mulai sesi
│   │   │           └── [sessionId]/
│   │   │               └── route.ts      # GET/POST/DELETE manajemen thread
│   │   ├── globals.css                   # Konfigurasi Tailwind CSS v4
│   │   └── page.tsx                      # Halaman utama (3D Canvas + HUD)
│   ├── components/
│   │   ├── OfficeScene.tsx               # Scene Three.js, Meja, & Avatar 3D
│   │   └── EmployeeDrawer.tsx            # Panel detail hasil kerja & chat lanjutan
│   ├── mastra/
│   │   ├── index.ts                      # Inisialisasi instance Mastra
│   │   ├── agents/
│   │   │   └── office-worker.ts          # Definisi agen & dynamic model router
│   │   └── tools/
│   │       └── office-tools.ts           # Tools (web-research, dll.) dengan hook status
│   └── office/
│       ├── office-state.ts               # EventEmitter state manager karyawan
│       ├── desk-layout.ts                # Koordinat 3D meja & skema warna
│       └── session-runner.ts             # Orkestrator siklus hidup sesi Mastra
├── .env                                  # API Keys (Anthropic, Google, DeepSeek)
├── office-memory.db                      # Database SQLite lokal otomatis (LibSQL)
└── package.json

```

---

## 10. Keamanan & Penanganan Error

1. **Isolasi API Key:** Seluruh kunci API (`ANTHROPIC_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `DEEPSEEK_API_KEY`) hanya dibaca di sisi server (Next.js API Routes) dan tidak pernah diekspos ke klien Three.js.
2. **Penanganan Kegagalan Model/Tool:** Jika panggilan ke salah satu provider gagal (misalnya *rate limit* atau *timeout*), blok `try/catch` pada `session-runner.ts` menangkap error dan memperbarui status avatar menjadi indikator error dengan pesan diagnostik agar sesi tidak menggantung selamanya.
3. **Kapasitas Meja Penuh:** Jika seluruh meja standar (`desk-1` s.d. `desk-6`) sedang terisi, sistem dapat secara otomatis menghasilkan koordinat meja tambahan secara prosedural pada baris berikutnya (`Z + 5`) atau memberi peringatan kepada pengguna.

---

## 11. Peta Jalan Pengembangan (*Roadmap*)

* **Fase 1 (MVP — Selesai Dirancang):** Kantor 3D primitif dengan Three.js, integrasi Mastra (Claude, Gemini, DeepSeek), sinkronisasi status SSE, dan *1 session = 1 employee*.
* **Fase 2 (Peningkatan Aset 3D & Pathfinding):** Mengganti geometri dasar dengan model karakter `.glb` beranimasi (`Walk`, `Sit`, `Typing`), menambahkan dinding ruangan, tanaman, serta *NavMesh* agar karakter berjalan menghindari meja.
* **Fase 3 (Kolaborasi Antar-Karyawan):** Menambahkan fitur delegasi tugas antar-meja (misalnya karyawan *Riset [Gemini]* berjalan menuju meja karyawan *Penulis [Claude]* untuk menyerahkan draf data).
* **Fase 4 (Integrasi MCP):** Menghubungkan *Model Context Protocol (MCP)* agar karyawan virtual dapat mengakses sistem file lokal, Google Workspace, atau database internal.

```

```