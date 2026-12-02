# Frontend — Hermes Web Workspace

> Diturunkan dari `architecture.md` dan `prd.md`. Menggantikan `Blueprint_Akhir_Hermes_Web_Workspace.md` lama.
> Endpoint lengkap → `api-contract.md`. Aturan keamanan → `security-and-budget.md`.
> Tag **[U-xx]** = usulan belum dikonfirmasi. Tag **[O-xx]** = item terbuka.
> Status: draft · 2026-12-02

---

## 1. Ruang Lingkup dan Prinsip

- Next.js (App Router) + Tailwind, deploy ke Vercel (`hermes.mydimasrizki.web.id`). Tidak membebani RAM VPS.
- Dipakai satu orang dari banyak perangkat dan banyak tab sekaligus (D-01).
- Semua lima halaman ada di MVP (D-08).
- Browser **tidak pernah** memegang secret bridge atau service token Cloudflare. Semua panggilan ke bridge lewat BFF (§3). **[U-04]**
- Aksi tulis selalu sadar-konflik (ETag, §5) dan sadar-konfirmasi (§6).
- Mode **read-only** saat backend bermasalah (§7).

## 2. Navigasi Global

**Top Telemetry Bar (selalu tampil)**
- Kiri: tombol `☰` (Navigation Overlay) + judul halaman.
- Kanan: pill `Mode: Fast/Deep`, indikator `Token Sesi`, badge status VPS, tombol `Sesi ☰`.
- Di bawah bar: **Status Banner** (§7) bila ada service bermasalah.

**Overlay kiri (`☰`)**: menu 5 halaman. **Overlay kanan (`Sesi ☰`)**: `+ New Session` dan daftar chat session.

**Cross-link kontekstual**: contoh tombol `DM →` di kartu agent (Team) membuka DM agent itu di Workspace.

**Pill Mode Fast/Deep**: nilai default tiap agent berasal dari `thinking_mode` di `ui-teams.json`. Aturan prioritas pill vs setting agent **belum diputuskan [O-02]**. Sampai diputuskan, pill hanya ditampilkan sebagai preferensi sesi dan tidak mengubah file.

## 3. BFF (Backend-for-Frontend)

Route handler Next.js di `/api/*` bertindak sebagai proxy ke bridge:

- Menambahkan header Cloudflare Access service token dan `X-Bridge-Secret` dari env Vercel (server-side saja).
- Meneruskan SSE tanpa buffering.
- Meneruskan `If-Match`/`ETag` apa adanya.
- Pemakai sendiri diautentikasi oleh Cloudflare Access (OTP) di depan domain frontend dan API. Metode persisnya ditetapkan di T-031/T-050.
- Respons error dinormalisasi: `{ error: { code, message } }`.

## 4. Halaman

### 4.1 Workspace (Virtual Office 2D + Chat Hub)
**Panel kiri: Virtual Office 2D**
- Work Zone: meja dinamis sesuai jumlah agent. Status `Working` = agent punya panggilan LLM/tool yang sedang berjalan, dengan speech bubble singkat.
- Lounge: agent `Resting` (tidak ada aktivitas). Ini hanya tampilan. Tidak mengklaim "0 RAM". Sub-agent adalah panggilan, bukan proses. **[U-11]**
- Klik agent `Working` → Live Activity Log (SSE), sudah ter-redact dari backend.

**Panel kanan: Chat Hub**
- Rail kontak: Group (via Lead) di atas, lalu tiap agent dengan indikator status. Agent dengan `dm_allowed: false` tidak punya tombol DM.
- Grup: pesan masuk ke Lead, delegasi tampil dengan avatar, nama, badge agent pelaksana.
- DM: sesi langsung ke satu agent (melewati Lead, tetap melewati allowlist, redaction, dan confirmation gate).
- Pending action muncul sebagai kartu konfirmasi di thread chat (§6).

### 4.2 Team & Skills
**Employee Studio**
- Kartu semua agent + `+ New`.
- Form: nama, `@handle`, role, upload PP, model (alias), toggle Thinking, editor persona, centang tools dan MCP (beserta mode `ro`/`rw`), **`routing_keywords`** (D-09), `dm_allowed`, `invoked_by`.
- `Save & Sync` → bridge menulis `ui-teams.json` (atomik, ETag) dan menggenerate ulang **blok roster** di `SOUL.md`. Blok manual tidak disentuh.
- Lead tidak bisa dihapus.

**Skill Manager**
- Drag & drop `.zip` atau `SKILL.md` tunggal → `~/.hermes/skills/<slug>/`. Batas ukuran dan jumlah file diterapkan, ekstrak path-safe.
- Daftar skill dengan toggle ON/OFF, `Export .zip` dan `Export All .zip`.

### 4.3 Memory
- Tiga mode kiri: **Calendar**, **Folder Tree** (+ fuzzy search), **Visual Graph** (`[[wikilink]]` dan `#tag`).
- Graph dihitung di **client** dari daftar catatan + tautan yang dikirim bridge (bridge tidak membangun graph berat, karena `MemoryMax=90M`). **[U-08]**
- Editor kanan: `Edit`, `Preview`, `Save & Sync` (tulis dengan `If-Match`).
- File `.sync-conflict-*` dari Syncthing ditandai di tree, tidak dihapus otomatis.
- Edit/hapus catatan tidak memerlukan konfirmasi (D-04).

### 4.4 API & Usage (hanya pemantauan, D-07)
- Kartu saldo provider (mis. DeepSeek, OpenRouter) + `Refresh All`.
- Bar rate-limit RPM/TPM per model dari snapshot header provider.
- Token burn per agent hari ini dan estimasi biaya.
- **Tidak ada pengaturan budget atau batas harian.**
- **API Key Vault**: daftar key termasuk kunci yang di-mask. Mengubah key → menampilkan konfirmasi (D-03, kelas `key_change`) dan menulis `.env` (mode 600, atomik, backup). Tidak memakai `chattr` **[U-05]**. Nilai key tidak pernah dikirim ulang ke browser selain bentuk ter-mask.

### 4.5 System & MCP
- **MCP Cards**: ON/OFF, Config, Re-Auth. Lokal otomatis `lazy: true` + `idle_timeout_seconds: 300`. Ubah config → konfirmasi (`config_change`).
- **OAuth Callback Bridge**: kotak tempel URL `localhost`. URL tidak disimpan di log.
- **VPS Health**: RAM, swap, disk, status gateway.
- **Service Control**: `Restart` per service (`hermes-gateway`, `hermes-bridge`, `moodle-bot`, `syncthing`, `cloudflared`), `Restart All`, `Clear Temp Cache`, dan **`Reload Config`**. Semua restart → konfirmasi (`service_restart`).
- **Config Files** (konsekuensi D-02): editor untuk `SOUL.md` (blok manual) dan `config.yaml`. `config.yaml` → konfirmasi saat simpan. `.env` hanya lewat API Key Vault.

## 5. Penanganan Penulisan Paralel (multi-tab)

- Setiap `GET` file mengembalikan `ETag`. Frontend menyimpannya di state komponen editor.
- `PUT` mengirim `If-Match`. Balasan `409 Conflict` → UI menampilkan dialog: *Muat ulang versi terbaru* / *Lihat selisih* / *Timpa (dengan konfirmasi)*.
- SSE office dan sesi chat boleh dibuka di banyak tab. Tiap tab punya koneksi sendiri.

## 6. Konfirmasi di Web (D-03)

Saat bridge membalas `202 pending_confirmation`:
1. Tampilkan modal: ringkasan aksi (tanpa secret), tombol **Setujui** / **Tolak**, hitung mundur kedaluwarsa **[U-14]**.
2. Setujui → `POST /api/actions/{id}/confirm`; Tolak → `/reject`.
3. Konfirmasi hanya muncul di permukaan asal. Aksi yang dimulai dari Telegram dikonfirmasi di Telegram, dan web hanya menampilkan statusnya.

## 7. Status Banner dan Mode Read-Only (D-05)

| Kondisi | Tampilan |
| --- | --- |
| Bridge tidak terjangkau | Banner merah "Bridge tidak terjangkau", semua tombol tulis nonaktif. |
| Bridge OK, gateway down | Banner kuning "Gateway down", chat dan tombol tulis nonaktif; halaman baca tetap jalan. |
| Syncthing down | Banner kuning di halaman Memory; editor vault read-only. |
| Pulih | Banner hilang otomatis saat health kembali OK. |

Frontend melakukan polling health ringan dan memakai event SSE bila tersedia.

## 8. Struktur Repositori

```text
hermes-workspace/
├── docs/                          # dokumen ini
├── frontend/                      # Next.js (App Router) + Tailwind -> Vercel
│   └── src/
│       ├── app/
│       │   ├── page.tsx           # Workspace
│       │   ├── team/page.tsx
│       │   ├── memory/page.tsx
│       │   ├── usage/page.tsx
│       │   ├── system/page.tsx
│       │   └── api/[...path]/route.ts   # BFF proxy ke bridge
│       ├── components/
│       │   ├── layout/            # TopTelemetryBar, LeftNavOverlay, RightSessionOverlay, StatusBanner
│       │   ├── office/            # OfficeCanvas2D, LiveActivityDrawer
│       │   ├── chat/              # ContactAvatarRail, GroupThread, DirectBypassHeader, ConfirmCard
│       │   ├── memory/            # CalendarView, TreeView, GraphView, MarkdownEditor
│       │   └── common/            # ConfirmModal, ConflictDialog
│       └── lib/api.ts             # klien REST + SSE bertipe, ETag-aware
└── bridge/                        # FastAPI -> vm-hermes (127.0.0.1:8787)
    ├── main.py                    # entrypoint, middleware auth
    ├── core/                      # file_store (atomik+ETag+backup), actions (pending), redact
    └── routers/
        ├── office.py  chat.py  agents.py  skills.py
        ├── memory.py  usage.py  system.py  mcp.py  actions.py  files.py
```

## 9. Jejak Perubahan dari Blueprint Lama

| Blueprint lama | Sekarang | Alasan |
| --- | --- | --- |
| Frontend panggil bridge langsung | Lewat BFF | Secret tidak boleh di browser |
| API Key Vault + `chattr` | Mask + konfirmasi, tanpa `chattr` | `chattr` butuh hak tinggi, D-03 |
| Tidak ada UI konfirmasi | Modal/kartu konfirmasi | D-03 |
| Tidak ada penanganan konflik | ETag + dialog konflik | D-01 |
| "Resting = 0 RAM" | Status tampilan saja | Tidak akurat |
| Graph dihitung bridge | Dihitung client | `MemoryMax=90M` |
| Tidak ada banner kegagalan | Status banner + read-only | D-05 |
| Tidak ada tombol Reload Config | Ditambah | Backend §11 |
| Tidak ada editor `SOUL.md`/`config.yaml` | Panel Config Files | D-02 |
| Budget tidak dibahas di FE | Eksplisit tanpa budget | D-07 |
