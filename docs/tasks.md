# Tasks — Breakdown Pengerjaan (Vibe Coding + Review per Task)

> Diturunkan dari `prd.md`, `architecture.md`, `backend.md`, `frontend.md`, `api-contract.md`, `security-and-budget.md`.
> Status: draft · 2026-12-02

---

## Cara Pakai Saat Vibe Coding

1. Kerjakan **satu task per sesi AI**. Jangan gabung task.
2. Berikan ke AI: dokumen yang relevan (kolom "Dokumen") + definisi task ini. Jangan seluruh `/docs` sekaligus.
3. Task dianggap selesai hanya bila kolom **Selesai bila** terpenuhi. Review lo yang menentukan, bukan klaim AI.
4. Tiap fase diakhiri **Gate**: berhenti, review semua hasil fase, baru lanjut.
5. Kalau hasil task mengubah desain, update dokumen yang terkait dan catat di `decisions.md` sebelum lanjut.

Legenda: ⚠ = menyentuh keamanan, review ekstra teliti.

---

## Fase 0 — Persiapan dan Spike

| ID | Task | Depends | Dokumen | Selesai bila |
| --- | --- | --- | --- | --- |
| T-001 | Ukur baseline sumber daya `vm-hermes` (RAM per proses, swap, disk). Catat angka. | — | architecture §6 | Tabel RAM terisi angka nyata; batas `MemoryMax` tiap service dan batas MCP aktif bersamaan [O-04] diusulkan dari data. |
| T-002 | Backup dan reset total sesuai runbook. | T-001 | backend §16 | Backup ada di `pre-reset-2026-12-02/` (mode 700); folder vault kosong tapi tetap ada; semua API key lama dirotasi. |
| T-003 | **Spike O-01**: cari tahu cara bridge bicara ke gateway, hook sebelum LLM (untuk router), penegakan allowlist/`ro` di tool-call, sumber angka token, dan sinyal reload config. | T-002 | backend §2, §7, §12 | Keputusan tertulis di `decisions.md` (O-01 → D-12) beserta revisi dokumen yang terdampak. **Gate: lo review sebelum Fase 1 lanjut.** |
| T-004 | Buat repo `hermes-workspace` (`frontend/`, `bridge/`, `docs/`) dan salin dokumen ke `docs/`. | — | frontend §8 | Struktur repo sesuai; `docs/` berisi 9 dokumen. |

**Gate Fase 0:** O-01 terjawab, baseline terukur, sistem lama sudah di-backup.

---

## Fase 1 — Backend Core (gateway dan agent)

| ID | Task | Depends | Dokumen | Selesai bila |
| --- | --- | --- | --- | --- |
| T-010 ⚠ | Buat `config.yaml` dan `.env` dari nol: provider, alias model (`default`, `escalation`) [O-03], MCP `lazy: true` + `idle_timeout_seconds: 300`. `.env` mode 600. | T-003 | backend §4 | Gateway start dan membaca keduanya; `.env` tidak ada di folder yang disinkron. |
| T-011 | Buat `SOUL.md` dengan blok MANUAL dan blok ROSTER (marker). | T-010 | backend §4.1 | Marker valid; isi MANUAL terisi aturan dasar. |
| T-012 | Buat `ui-teams.json` v2 berisi 8 agent seed, termasuk `routing_keywords`, `invoked_by`, `dm_allowed`, `allowed_mcps[].mode`. | T-011 | backend §5–6 | JSON valid terhadap schema; Lead tunggal; Escalation/Automasi `dm_allowed: false`. |
| T-013 ⚠ | Telegram bot dengan whitelist chat ID pemilik. | T-010 | security §2 | Pesan dari chat lain diabaikan dan tercatat; pesan pemilik diproses. |
| T-014 | Router keyword (atau fallback via SOUL jika O-01 menentukan). | T-012, T-013 | backend §7 | Uji: satu kecocokan → agent benar; banyak kecocokan → Lead memilih dari kandidat; tidak cocok → Escalation via Lead. |
| T-015 ⚠ | Delegasi sub-agent + penegakan allowlist tool/MCP/path dan injeksi secret oleh wrapper. | T-014 | security §5 | Uji: agent tidak bisa memanggil tool di luar daftar; `read_file` ke `.env`/`backups/` ditolak; agen tidak pernah menerima nilai secret. |
| T-016 | Pengelolaan MCP lazy + batas MCP aktif bersamaan. | T-010, T-001 | architecture §6 | MCP mati saat idle; batas tegak saat banyak agent aktif; RAM tetap di bawah batas. |
| T-017 ⚠ | Modul redaction + uji otomatis. | T-010 | security §4 | Uji dengan secret/token/OAuth/isi repo palsu pada semua jalur tulis: tidak ada yang lolos ke disk. |
| T-018 | Penulisan `logs/sessions/` (ter-redact) dan ledger `logs/usage/`. | T-017 | backend §12 | Setiap prompt menghasilkan baris log dan entri ledger per agent. |
| T-019 ⚠ | Confirmation gate (pending action) + tombol inline Telegram + audit log. | T-015, T-018 | backend §9 | Kelas aksi D-03 selalu berhenti dulu; Sanity publish dan tulis vault tidak; kedaluwarsa membatalkan; konfirmasi dari permukaan lain ditolak. |
| T-020 | Pemuatan config sekali per sesi proses + `/reload-config` + `cache/session_state.json`. | T-010 | backend §11 | Edit config tidak berpengaruh sampai reload; reload berhasil tanpa restart. |
| T-021 | Distiller malam → `01-Daily`. | T-018, T-002 | backend §13 | Setelah satu malam terdapat catatan harian dengan wikilink; tidak ada secret/isi repo private di dalamnya. |
| T-022 | Scheduler dan agent Automasi Harian. | T-015 | backend §14 | Job cron jalan; gagal → satu laporan, tanpa retry berulang. |
| T-023 ⚠ | Unit systemd: `Restart=on-failure`, `OnFailure=` watchdog → notif Telegram, `MemoryMax` per unit. | T-001, T-013 | backend §2, §15 | Matikan paksa tiap service: pulih otomatis dan notif Telegram masuk. |

**Gate Fase 1:** Telegram end-to-end berfungsi: routing, delegasi, konfirmasi, redaction, distiller, pemulihan service. Review ⚠ lo wajib sebelum lanjut.

---

## Fase 2 — Bridge (FastAPI)

| ID | Task | Depends | Dokumen | Selesai bila |
| --- | --- | --- | --- | --- |
| T-030 | Skeleton bridge: `main.py`, middleware `X-Bridge-Secret`, `GET /api/system/health`. | T-004 | api-contract §1, §3.7 | Health mengembalikan metrik nyata; request tanpa secret ditolak. |
| T-031 ⚠ | `cloudflared` + Cloudflare Access: service token untuk BFF, bypass **hanya** `GET /api/mcp/oauth/callback`. | T-030 | security §2 | Akses tanpa token ditolak; hanya callback yang publik; bridge tetap di `127.0.0.1`. |
| T-032 ⚠ | `core/file_store`: tulis atomik, ETag, backup ke `backups/history/`, `If-Match`. | T-030 | architecture §5.4 | Uji dua penulis: yang kedua dapat `409`; crash saat tulis tidak merusak file. |
| T-033 | `core/actions` (pending action) + `routers/actions.py`. | T-019, T-032 | api-contract §1 | Aksi ⚠ mengembalikan `202`; confirm/reject bekerja; hanya permukaan asal yang bisa confirm. |
| T-034 | `routers/agents.py`: CRUD + upload PP + generator blok roster `SOUL.md`. | T-032, T-012 | backend §4.1, §6 | Simpan agent → `ui-teams.json` dan blok ROSTER ter-update; blok MANUAL tak berubah; marker rusak → `409`. |
| T-035 ⚠ | `routers/system.py`: health, restart (sudoers whitelist), restart-all, clear-cache, reload-config. | T-033, T-023 | security §7 | Restart butuh konfirmasi; hanya 5 unit; `restart-all` me-restart bridge terakhir. |
| T-036 | `routers/files.py`: `soul` (blok manual) dan `config`. | T-032, T-033 | api-contract §2 | `PUT config` → konfirmasi; `PUT soul` hanya menyentuh blok MANUAL. |
| T-037 | `routers/chat.py` + `sessions`, SSE. | T-003, T-033 | api-contract §3.2 | Grup dan DM streaming; DM ke agent terlarang → `403`; `pending_action` muncul di stream. |
| T-038 | `routers/office.py` (SSE status + log). | T-037 | api-contract §3.1 | Event `status`/`log`/`service` mengalir; log ter-redact. |
| T-039 | `routers/memory.py`: tree, calendar, graph (metadata), file get/put/delete. | T-032 | api-contract §3.4 | Path-safe (tolak `..`/symlink); ETag bekerja; file `.sync-conflict-*` terlihat. |
| T-040 | `routers/skills.py`: import/toggle/export. | T-032 | security §8 | Zip-slip ditolak; batas ukuran tegak; skill baru tidak otomatis ON. |
| T-041 ⚠ | `routers/usage.py` (summary, env) dan `routers/mcp.py` (list, toggle, config, reauth, oauth callback). | T-033, T-018 | api-contract §3.5–3.6 | Env hanya ter-mask; `PUT env` → konfirmasi; OAuth `state` sekali pakai + TTL; URL tempel tidak di-log. |

**Gate Fase 2:** semua endpoint `api-contract.md` tersedia dan diuji lewat klien HTTP. Uji ⚠ lolos sebelum frontend dibuat.

---

## Fase 3 — Frontend (urutan sengaja dari yang paling sederhana)

| ID | Task | Depends | Dokumen | Selesai bila |
| --- | --- | --- | --- | --- |
| T-050 ⚠ | Skeleton Next.js + BFF proxy + env Vercel (secret hanya server-side) + Cloudflare Access untuk domain. | T-031 | frontend §3 | Browser tidak pernah melihat secret (cek di Network tab); SSE lewat BFF tanpa buffering. |
| T-051 | Layout: Top Telemetry Bar, overlay kiri/kanan, StatusBanner + mode read-only. | T-050, T-035 | frontend §2, §7 | Matikan gateway/bridge → banner muncul dan semua tombol tulis nonaktif; pulih → hilang. |
| T-052 | Komponen umum: ConfirmModal, ConflictDialog, klien API sadar-ETag. | T-050, T-033 | frontend §5–6 | Aksi ⚠ memunculkan modal; dua tab → dialog konflik. |
| T-053 | Halaman **System & MCP** (MCP, OAuth bridge, health, service control, Config Files, Reload Config). | T-051, T-052, T-036, T-041 | frontend §4.5 | Semua kontrol bekerja dengan konfirmasi sesuai D-03. |
| T-054 ⚠ | Halaman **API & Usage** (saldo, rate limit, token burn, Key Vault). | T-052, T-041 | frontend §4.4 | Nilai key tidak pernah tampil penuh; ubah key → konfirmasi; tidak ada pengaturan budget. |
| T-055 | Halaman **Team & Skills**. | T-052, T-034, T-040 | frontend §4.2 | Tambah agent + keyword routing → roster ter-update; Lead tak bisa dihapus; import/export skill jalan. |
| T-056 | Halaman **Memory** (editor + calendar → tree → graph). | T-052, T-039 | frontend §4.3 | Edit/simpan dengan ETag; graph dihitung di client; conflict file ditandai. |
| T-057 | Halaman **Workspace** — chat hub (grup, DM, session, kartu konfirmasi). | T-052, T-037 | frontend §4.1 | Streaming grup/DM; sesi dibuat dan dilanjutkan; konfirmasi tampil di thread. |
| T-058 | **Virtual Office 2D** + Live Activity Drawer. | T-057, T-038 | frontend §4.1 | Status agent real-time; log live ter-redact. Dikerjakan terakhir karena paling dekoratif. |

**Gate Fase 3:** kelima halaman bekerja di laptop, tablet, dan HP.

---

## Fase 4 — Pengerasan dan Penerimaan

| ID | Uji | Depends | Mengacu ke PRD | Selesai bila |
| --- | --- | --- | --- | --- |
| T-060 ⚠ | Audit keamanan: jalankan checklist `security-and-budget.md` §2–9 satu per satu. | Fase 3 | H3–H7 | Semua item lolos atau tercatat sebagai risiko residual. |
| T-061 | Drill kegagalan: matikan gateway, bridge, syncthing, cloudflared satu per satu. | Fase 3 | G6 | Auto-restart, notif Telegram, banner read-only sesuai D-05. |
| T-062 | Uji multi-tab/multi-surface: dua tab edit file yang sama; aksi ⚠ dari Telegram dan web bersamaan. | Fase 3 | D-01 | Konflik tertangani, konfirmasi hanya di permukaan asal. |
| T-063 | Uji redaksi ujung-ke-ujung: secret/OAuth/isi repo private ke seluruh jalur. | Fase 3 | G5 | Tidak ada kebocoran ke `logs/`, `MEMORY.md`, vault, stream web. |
| T-064 | Soak test memori: beberapa agent aktif, banyak tab, graph besar, distiller berjalan. | Fase 3 | H1, G3 | Tidak ada OOM-kill; semua service dalam batas `MemoryMax`. |
| T-065 | Centang seluruh daftar "Kriteria Selesai" di `prd.md` §7. | T-060…T-064 | PRD §7 | Semua kotak tercentang. |

---

## Peta Ketergantungan Singkat

```text
T-001 → T-002 → T-003 (GATE O-01)
                  │
   ┌──────────────┴───────────────┐
   ▼                              ▼
Fase 1 (backend core)          T-004 (repo)
   │                              │
   └──────────────┬───────────────┘
                  ▼
        Fase 2 (bridge)  ── T-031 tunnel ──►  Fase 3 (frontend)
                                                   │
                                                   ▼
                                          Fase 4 (uji & penerimaan)
```
