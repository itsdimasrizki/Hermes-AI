# Architecture — Hermes End-to-End

> Diturunkan dari `prd.md`. Menyatukan sisi frontend dan backend.
> Detail sisi agent → `backend.md` · detail web → `frontend.md` · kontrak API → `api-contract.md`.
> Status: draft · 2026-12-02

---

## 1. Gambaran Besar

```text
 [Telegram]                         [Browser: laptop / tablet / HP]
     │                                        │ HTTPS
     │                                        ▼
     │                          [Vercel: Next.js frontend]
     │                           ├─ UI (Office 2D, Chat, Memory, ...)
     │                           └─ BFF (route handlers): pegang
     │                              service token + bridge secret
     │                                        │ HTTPS (server → server)
     │                                        ▼
     │                          [Cloudflare Access + Tunnel]
     │                                        │
     ▼                                        ▼
┌──────────────────────────── vm-hermes (836 MiB RAM) ────────────────────────────┐
│                                                                                  │
│  [hermes-gateway]  ◄── (antarmuka: O-01) ──►  [hermes-bridge  127.0.0.1:8787]   │
│   Orchestrator Telegram                         FastAPI, MemoryMax=90M          │
│   Router (keyword) → Lead → sub-agent           REST + SSE, file-store aman      │
│   Confirmation gate · Redaction                                                   │
│        │                                                                          │
│        ├── MCP servers (lazy, idle 300s)                                          │
│        └── Tools (github, sanity, obsidian, control-plane, ...)                   │
│                                                                                  │
│  ~/.hermes/        config.yaml  .env  SOUL.md  MEMORY.md  ui-teams.json          │
│                    skills/  logs/  cache/  backups/                              │
│  ~/obsidian-vault/ 00-Inbox  01-Daily  02-Projects  03-Knowledge                 │
│                                                                                  │
│  [syncthing]  (hanya ~/obsidian-vault)    [moodle-bot]   [cloudflared]           │
│  [watchdog: systemd OnFailure → notif Telegram]                                  │
└──────────────────────────────────────────────────────────────────────────────────┘

[VS Code Desktop] ──Remote-SSH──► vm-hermes   (inspeksi direktori penuh, di luar web)
```

## 2. Kenapa Dipisah Begini

| Keputusan arsitektur | Alasan | Ref PRD |
| --- | --- | --- |
| Frontend di Vercel, bukan di VPS | RAM 836 MiB tidak cukup untuk rendering berat. Vercel gratis dan zero-RAM bagi VPS. | H1, G3 |
| Bridge FastAPI kecil di VPS | Satu-satunya jalur ke file dan service lokal. Ringan dan dibatasi `MemoryMax=90M`. | H1 |
| Cloudflare Tunnel + Access | Tidak ada port publik, autentikasi di depan bridge. | H3 |
| BFF di Next.js (route handlers) | Browser tidak boleh memegang secret bridge atau service token Cloudflare. Semua secret ada di env Vercel. | H3, G5 |
| State berbasis file | Tanpa DB, mudah di-backup/di-inspeksi lewat SSH. Konsekuensinya wajib ada aturan penulisan aman (§4). | H2 |
| Gateway dan Bridge dipisah proses | Bridge bisa restart/mati tanpa mematikan Telegram, dan sebaliknya. Mendukung fallback D-05. | G6 |
| Distiller malam terpisah dari alur per-prompt | Tidak menambah latensi atau token pada chat harian. | G1 |
| Inspeksi direktori penuh lewat Remote-SSH | Menjaga web tetap sederhana dan tidak butuh file browser VPS di web. | PRD non-goals |

## 3. Komponen dan Tanggung Jawab

| Komponen | Tanggung jawab | Tidak boleh |
| --- | --- | --- |
| **hermes-gateway** | Menerima pesan Telegram, routing, delegasi ke sub-agent, memanggil tool/MCP, menulis log/ledger, menjalankan confirmation gate dan redaction. | Dipanggil langsung dari internet. |
| **hermes-bridge** | API untuk web: CRUD agent, skill, memori, usage, MCP, system; file-store dengan ETag; relay chat ke gateway. | Menjadi orchestrator kedua atau memutuskan routing sendiri. |
| **Frontend (Vercel)** | UI, state tampilan, BFF. | Menyimpan state penting atau secret di browser. |
| **cloudflared** | Tunnel keluar ke Cloudflare. | — |
| **syncthing** | Sinkron `~/obsidian-vault/` ke device lokal. | Menyinkronkan `~/.hermes/`. |
| **moodle-bot** | Service yang sudah ada di daftar kontrol System. Integrasi dengan sistem baru belum didefinisikan (O-05). | — |
| **watchdog** | Mengirim notif Telegram saat service gagal (`OnFailure=`). Berdiri sendiri, tidak lewat bridge. | Bergantung pada bridge hidup. |

## 4. Kepemilikan Data (satu penulis per file)

Karena pemakai bisa membuka banyak tab sekaligus (D-01) dan web boleh mengubah file inti (D-02), penulisan file harus dikendalikan.

| File / folder | Penulis yang sah | Pembaca | Aturan tulis |
| --- | --- | --- | --- |
| `config.yaml` | Bridge (atas aksi pemakai di web) atau edit manual SSH | Gateway saat start/reload | Atomik + backup + ETag. **Konfirmasi wajib** (D-03). |
| `.env` | Bridge (atas aksi pemakai di web) atau edit manual SSH | Proses yang butuh autentikasi | Atomik + backup + ETag + mode 600. **Konfirmasi wajib** (D-03). |
| `SOUL.md` | Bridge (blok roster hasil generate) dan pemakai (blok manual) | Gateway tiap prompt | Dua blok terpisah, lihat `backend.md` §4. Atomik + backup + ETag. |
| `MEMORY.md` | Gateway (ringkas otomatis) dan pemakai | Gateway tiap prompt | Lewat redaction. |
| `ui-teams.json` | Hanya Bridge (dari form Team di web) | Gateway (routing), Frontend | Atomik + ETag. Tidak diedit tangan saat bridge hidup. |
| `skills/<slug>/` | Bridge (import zip) | Gateway | Path-safe extract. |
| `logs/sessions/`, `logs/usage/`, `logs/audit/` | Gateway | Distiller, Bridge (baca) | Append-only, lewat redaction. |
| `~/obsidian-vault/` | Distiller, agent Obsidian, editor web | Semua, plus Syncthing | ETag di web. Conflict file Syncthing ditampilkan, tidak dihapus otomatis. |
| `cache/session_state.json` | Gateway | Gateway, Bridge (baca) | Hash + timestamp pemuatan config. |

## 5. Alur Utama

### 5.1 Prompt dari Telegram
1. Pesan masuk, hanya dari chat ID pemilik yang diterima.
2. Gateway memuat `SOUL.md` dan `MEMORY.md`.
3. **Router keyword** (dari `ui-teams.json`) memilih agent. Tidak cocok → Lead → Escalation.
4. Agent tujuan menjalankan tool/MCP sesuai allowlist-nya.
5. Aksi di daftar konfirmasi berhenti di **confirmation gate** dulu (§5.3).
6. Jawaban dikirim balik. Log (sudah di-redact) dan ledger usage ditulis.

### 5.2 Chat dari web
Browser → BFF (Vercel) → Cloudflare → Bridge → gateway (antarmuka O-01). Respons di-stream balik via SSE. DM ke agent melewati Lead, tapi **tidak** melewati allowlist, redaction, atau confirmation gate.

### 5.3 Konfirmasi aksi berbahaya
1. Aksi berisiko (push/merge/hapus branch, ubah config/key, restart service) dicegat gateway/bridge.
2. Dibuat **pending action** `{action_id, ringkasan, permukaan_asal}`.
3. Konfirmasi ditampilkan di **permukaan asal**: modal di web, atau tombol inline di Telegram.
4. Disetujui → dieksekusi dan masuk audit log. Ditolak atau kedaluwarsa → dibatalkan.

### 5.4 Edit file dari web (multi-tab aman)
`GET` mengembalikan konten + ETag (hash). `PUT` wajib membawa `If-Match`. ETag tidak cocok → `409`, UI menampilkan konflik dan menawarkan muat ulang/gabung. Setiap tulis membuat backup di `backups/`.

### 5.5 OAuth MCP
- **Jalur publik:** provider redirect ke `https://api-hermes.mydimasrizki.web.id/api/mcp/oauth/callback`. Hanya path ini yang dikecualikan dari Cloudflare Access. Wajib validasi `state`, sekali pakai, dan ber-TTL.
- **Jalur tempel URL:** untuk MCP yang memaksa `localhost`. Pemakai menempel URL gagal-muat ke kotak OAuth Callback Bridge. Backend mengekstrak `code`, menukar token, dan **tidak** menyimpan URL itu di log.

### 5.6 Distiller malam
Terjadwal (bukan per prompt): baca `logs/sessions/<tanggal>.log` yang sudah ter-redact → tulis ringkasan ke `~/obsidian-vault/01-Daily/<tanggal>.md` → Syncthing menyebarkan ke device.

### 5.7 Service down (D-05)
1. systemd `Restart=on-failure` mencoba memulihkan.
2. `OnFailure=` memicu watchdog → notif Telegram.
3. Frontend mendeteksi health gagal/tidak terjangkau → banner status + **mode read-only** (semua tombol tulis dinonaktifkan).
4. Batasan: kalau seluruh VM mati, notif dari VM mustahil. Lihat O-08.

## 6. Anggaran Memori (VPS 836 MiB)

| Proses | Batas / perkiraan | Catatan |
| --- | --- | --- |
| hermes-bridge | `MemoryMax=90M` (diketahui) | Graph vault dihitung di client atau di-cache. |
| hermes-gateway | **Ukur dulu** (T-001) | |
| cloudflared | **Ukur dulu** | |
| syncthing | **Ukur dulu** | |
| moodle-bot | **Ukur dulu** | |
| MCP stdio (per server) | **Ukur dulu**, ber-`lazy` + idle 300s | Jumlah MCP aktif bersamaan dibatasi (usulan U-07). |

Aturan: setiap service diberi `MemoryMax` di unit systemd setelah baseline terukur. Swap 4 GiB adalah jaring pengaman, bukan kapasitas kerja.

## 7. Hal yang Belum Pasti

- **O-01** — antarmuka bridge ↔ gateway. Tidak diasumsikan di dokumen ini. Digambar sebagai garis "antarmuka: O-01" sampai spike selesai.
- **O-05** — peran `moodle-bot`.
- **O-08** — notifikasi kalau seluruh VM mati.
