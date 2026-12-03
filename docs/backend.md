# Backend — Orchestrator, Routing, Sub-Agent, Config

> Diturunkan dari `architecture.md` dan `prd.md`. Menggantikan `hermes-backend.md` lama.
> Tag **[U-xx]** = usulan desain yang belum dikonfirmasi (lihat `decisions.md`). Tag **[O-xx]** = item terbuka.
> Status: draft · 2026-12-02

---

## 1. Ruang Lingkup

Sisi "otak dan eksekusi" Hermes di `vm-hermes`: gateway Telegram, router, Lead dan sub-agent, tool/MCP, file konfigurasi, log/ledger, distiller malam, dan scheduler. Tampilan web ada di `frontend.md`. Endpoint ada di `api-contract.md`.

Hermes direset total dan dibangun dari nol (D-10). Dokumen ini adalah target, bukan deskripsi kondisi lama.

## 2. Proses dan Service

| Service (systemd) | Peran | Kebijakan |
| --- | --- | --- |
| `hermes-gateway.service` | Orchestrator, Telegram, router, sub-agent, confirmation gate | `Restart=on-failure`, `OnFailure=` notif Telegram, `MemoryMax` setelah baseline (T-001) |
| `hermes-bridge.service` | API untuk web (`127.0.0.1:8787`) | `MemoryMax=90M`, restart + notif sama |
| `syncthing.service` | Sinkron `~/obsidian-vault/` | Sama |
| `moodle-bot.service` | Service yang sudah ada, perannya belum didefinisikan [O-05] | Sama |
| `cloudflared.service` | Tunnel | Sama |

Antarmuka bridge ↔ gateway belum diketahui **[O-01]**. Spike T-003 menentukannya. Seluruh bagian di bawah ditulis supaya tidak bergantung pada pilihan itu, kecuali yang ditandai.

## 3. Struktur `~/.hermes/`

```text
~/.hermes/
├── config.yaml          # 5 file inti saja di root
├── .env                 # mode 600
├── SOUL.md
├── MEMORY.md
├── ui-teams.json
│
├── skills/
│   └── <slug-skill>/    # 1 skill = 1 folder
│       └── SKILL.md     # + aset pendukung
│
├── logs/
│   ├── sessions/        # log mentah ter-redact per hari, sumber distiller
│   │   └── 2026-12-02.log
│   ├── usage/           # ledger token per agent per hari
│   │   └── 2026-12-02.json
│   └── audit/           # catatan aksi sensitif (tanpa nilai secret)
│       └── 2026-12-02.log
│
├── cache/
│   └── session_state.json   # hash + timestamp pemuatan config
│
└── backups/             # mode 700, TIDAK disinkronkan Syncthing
    ├── pre-reset-2026-12-02/
    └── history/         # salinan otomatis sebelum setiap tulis via bridge
```

Aturan: root hanya 5 file inti. Semua lainnya wajib di dalam folder sesuai jenis. `~/.hermes/` tidak pernah disinkronkan Syncthing karena berisi `.env` dan backup berisi secret.

## 4. File Inti: Peran dan Penulis

| File | Isi | Dibaca | Ditulis |
| --- | --- | --- | --- |
| `config.yaml` | Provider dan alias model, server MCP (`lazy: true`, `idle_timeout_seconds: 300`), jadwal scheduler | Gateway saat start/reload | Bridge (aksi web, konfirmasi wajib) atau manual SSH |
| `.env` | API key dan secret | Proses yang butuh autentikasi | Bridge (aksi web, konfirmasi wajib) atau manual SSH |
| `SOUL.md` | Kepribadian, aturan dasar, daftar roster | Gateway tiap prompt | Pemakai (blok manual) dan Bridge (blok roster) |
| `MEMORY.md` | Ingatan inti jangka pendek | Gateway tiap prompt | Gateway (ringkas otomatis) dan pemakai, lewat redaction |
| `ui-teams.json` | Definisi agent (schema §6) | Gateway, Frontend | Hanya Bridge |

### 4.1 Struktur `SOUL.md` (dua blok)

```markdown
# SOUL

<!-- HERMES:MANUAL:BEGIN -->
(kepribadian, aturan dasar, aturan umum — ditulis pemakai)
<!-- HERMES:MANUAL:END -->

<!-- HERMES:ROSTER:BEGIN -->
(DIGENERATE oleh bridge dari ui-teams.json — jangan edit tangan)
<!-- HERMES:ROSTER:END -->
```

Bridge hanya mengganti isi di antara marker ROSTER. Kalau marker hilang atau rusak, bridge menolak menulis dan melaporkan error. Editor web menampilkan blok manual sebagai editable dan blok roster sebagai read-only. **[U-01]**

## 5. Roster Awal (8 Agent)

Seed roster, bisa ditambah dari web (D-09). Nama model adalah **alias** yang didefinisikan di `config.yaml`. Provider dan model sebenarnya ditentukan saat implementasi **[O-03]**.

| Agent | Peran / batas perilaku | allowed_tools | allowed_mcps | Model alias | thinking | invoked_by | dm |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Lead** | Baca intent, delegasikan ke 1 domain. Tidak mengeksekusi task domain. Nggak cocok atau butuh reasoning berat → Escalation. | `delegate_task`, `read_file` | — | `default` | true | user | ya |
| **Dev dan Project** | Kelola repo GitHub. Hanya perintah eksplisit. Push/merge/hapus branch wajib konfirmasi (D-03). | `github_read`, `github_write`, `read_file` | `github` (rw) | `default` | true | lead, user | ya |
| **Akademik dan Laporan** | Rangkum modul dan draft laporan dari `03-Knowledge`. Tidak mengarang isi modul tanpa sumber. | `obsidian_read`, `obsidian_write` | `obsidian` (rw) | `default` | true | lead, user | ya |
| **Aslab dan Grading** | Trigger dan monitor job grading di Control Plane (grading). Tidak pernah ubah skor manual. Hanya lapor status. | `run_job`, `read_status` | `control-plane` | `default` | false | lead, user | ya |
| **Job Search** | Tailoring CV (ID/EN) dan catat lamaran di `02-Projects`. Tidak submit lamaran sendiri. | `obsidian_read`, `obsidian_write`, `docx_write` | `obsidian` (rw) | `default` | true | lead, user | ya |
| **CMS dan Portofolio** | Update skema/konten Sanity sesuai instruksi eksplisit. Publish **tanpa konfirmasi** (D-04). | `sanity_read`, `sanity_write` | `sanity` (rw) | `default` | false | lead, user | ya |
| **Automasi Harian** | Cron rutin (reminder, rangkum jadwal, housekeeping log/file). Gagal → catat error, tidak retry berulang. | `cron_run`, `read_file`, `write_file` | — | `default` | false | **scheduler saja** | **tidak** |
| **Escalation dan Umum** | Kasus di luar 6 domain atau butuh reasoning lebih dalam. | `read_file`, `delegate_task` | semua MCP, **read-only** | `escalation` | true | **lead saja** | **tidak** |

Catatan konsistensi dengan dokumen lama: tidak ada lagi budget token per-agent (D-07). Kolom `invoked_by` dan `dm` menggantikan aturan yang dulu hanya tertulis di prosa persona ("nggak bisa di-DM", "cuma dari scheduler").

## 6. Schema `ui-teams.json` (v2)

Ekstensi dari schema blueprint lama. Field baru hanya untuk mengekspresikan aturan yang sudah ada di §5.

```json
{
  "schema_version": 2,
  "agents": [
    {
      "id": "agent-dev-01",
      "is_lead": false,
      "name": "Dev dan Project",
      "handle": "@Dev",
      "role": "Repo & GitHub",
      "avatar_url": "/uploads/avatars/dev.png",
      "badge_color": "#10B981",
      "desk_slot": { "x": 2, "y": 1 },
      "model": "default",
      "thinking_mode": true,
      "persona_prompt": "Kelola repo GitHub. Hanya eksekusi perintah eksplisit.",
      "allowed_tools": ["github_read", "github_write", "read_file"],
      "allowed_mcps": [{ "name": "github", "mode": "rw" }],
      "routing_keywords": ["repo", "github", "push"],
      "invoked_by": ["lead", "user"],
      "dm_allowed": true,
      "requires_confirmation": ["github_push", "github_merge", "github_delete_branch"]
    }
  ]
}
```

Aturan field:

- `routing_keywords`: diisi pemakai (D-09). Kosong untuk Lead, Automasi, Escalation.
- `invoked_by`: subset dari `user`, `lead`, `scheduler`. DM web/Telegram ke agent yang tidak memuat `user` ditolak.
- `dm_allowed`: kalau `false`, UI tidak menampilkan tombol DM dan endpoint DM menolak.
- `allowed_mcps[].mode`: `ro` atau `rw`. Escalation memakai wildcard `{ "name": "*", "mode": "ro" }`. Penegakan `ro` bergantung pada kemampuan tool-call layer **[O-01]**.
- `requires_confirmation`: kelas aksi yang melewati confirmation gate (§9).
- Lead tidak bisa dihapus. Hanya ada satu `is_lead: true`.

## 7. Routing

1. **Router keyword** **[U-02]**: cocokkan prompt dengan `routing_keywords` seluruh agent (case-insensitive).
   - Tepat satu agent cocok → langsung ke agent itu.
   - Beberapa agent cocok → Lead memilih di antara kandidat itu saja.
   - Tidak ada yang cocok → Lead → Escalation.
2. Satu prompt = satu domain = satu agent, kecuali pemakai eksplisit meminta beberapa sekaligus.
3. Lead tidak mengeksekusi task domain. Hanya `delegate_task` dan `read_file` secukupnya.
4. Automasi Harian tidak pernah dipanggil dari chat. Hanya scheduler.
5. Escalation hanya bisa dipanggil Lead.

Catatan implementasi **[O-01]**: router ditaruh di kode gateway kalau Hermes mengizinkan hook sebelum LLM. Kalau tidak, tabel keyword disuntikkan ke blok roster `SOUL.md` dan Lead diinstruksikan mengikutinya. Perilaku untuk pemakai sama, tetapi keandalannya lebih rendah.

## 8. Alur Eksekusi per Prompt

1. Prompt masuk (Telegram atau bridge). Telegram hanya menerima chat ID pemilik **[U-13]**.
2. Pastikan `config.yaml`/`.env` sudah dimuat untuk sesi proses ini (§11). Baca `SOUL.md` dan `MEMORY.md`.
3. Routing (§7) menentukan agent.
4. Agent butuh tool eksternal?
   - **Ya** → cek allowlist tool/MCP/path (`security-and-budget.md`) → kalau aksi masuk daftar konfirmasi, berhenti di confirmation gate (§9) → jalankan → tulis log dan ledger.
   - **Tidak** → jawab dari context.
5. Balas ke permukaan asal. Distiller berjalan terpisah (§13).

## 9. Confirmation Gate

Kelas aksi yang **wajib** konfirmasi (D-03): `github_push`, `github_merge`, `github_delete_branch`, `config_change`, `key_change`, `service_restart`.

Kelas aksi yang **tidak** memerlukan konfirmasi (D-04): publish Sanity, tulis/hapus catatan vault. Ini disengaja walau bertentangan dengan persona CMS di dokumen lama.

Mekanisme:

1. Gate membuat pending action `{action_id, kelas, ringkasan_tanpa_secret, permukaan_asal, dibuat_pada}`.
2. Permukaan asal menampilkan konfirmasi: modal di web, tombol inline di Telegram.
3. Setuju → eksekusi dan audit log. Tolak atau kedaluwarsa → batal dan dicatat.
4. Pending action kedaluwarsa setelah **[U-14]** 10 menit (usulan, nilai belum dikonfirmasi).
5. Konfirmasi dari permukaan lain tidak diterima untuk action yang asalnya berbeda.

## 10. Redaction (D-06)

Semua penulisan ke `logs/`, `MEMORY.md`, dan vault melewati satu modul redaction **[U-09]**:

- Nilai yang ada di `.env` (dicocokkan sebagai nilai literal) → diganti `[REDACTED:<NAMA_KEY>]`.
- Pola umum token/key (`sk-…`, `ghp_…`, bearer token, JWT) → `[REDACTED:token]`.
- Parameter `code` dan `state` pada URL OAuth → `[REDACTED:oauth]`.
- Isi file dari repo private: tool GitHub **tidak** menulis konten file ke log. Yang dicatat hanya path, ukuran, dan hash. `MEMORY.md` dan distiller tidak diperbolehkan menyalin isi file repo.

Redaction diterapkan di titik penulisan, bukan di titik pembacaan. Ada uji otomatis (T-017).

## 11. Pemuatan Config ("sesi proses")

"Sesi proses" = selama `hermes-gateway.service` hidup (bukan per obrolan).

- Saat start: baca `config.yaml` + `.env` **sekali**, simpan di memori proses, catat hash + timestamp di `cache/session_state.json`.
- Tiap prompt: hanya baca `SOUL.md` + `MEMORY.md`.
- Reload: perintah Telegram `/reload-config`, tombol "Reload Config" di web (`POST /api/system/reload-config`), atau restart service (otomatis memulai sesi proses baru).
- Karena web boleh mengubah config (D-02): setelah tulis sukses, UI menawarkan reload. Perubahan baru berlaku setelah reload atau restart.

## 12. Usage Ledger (tanpa budget)

Keputusan D-07: **tidak ada budget harian** dan tidak ada pemblokiran berbasis kuota.

- Gateway menulis `logs/usage/<tanggal>.json`: per agent, per model, jumlah token masuk/keluar, dan estimasi biaya. Sumber angka bergantung pada kemampuan Hermes **[O-01]**.
- Header rate-limit provider dibaca pasif dan disimpan sebagai snapshot terakhir.
- Kalau provider menolak (rate limit atau saldo habis), error ditampilkan ke permukaan asal apa adanya. Tidak ada retry beruntun.
- Halaman Usage hanya membaca ledger dan snapshot. Tidak ada logika "stop agen".

## 13. Distiller Malam

- Dijalankan scheduler, bukan per prompt.
- Input: `logs/sessions/<tanggal>.log` (sudah ter-redact).
- Output: ringkasan ke `~/obsidian-vault/01-Daily/<tanggal>.md`, dengan wikilink ke catatan terkait bila ada.
- Jam eksekusi ditentukan saat implementasi (setup lama memakai 23:00 WIB). **[O-06]**
- Distiller tidak menyalin isi repo private atau secret (D-06). Output juga lewat redaction.
- Kalau `logs/sessions/` kosong, distiller mencatat "tidak ada aktivitas", bukan gagal diam-diam.

## 14. Scheduler / Automasi Harian

Job cron didefinisikan di `config.yaml`. Dipicu scheduler, dijalankan sebagai agent Automasi Harian. Gagal → catat error ke log dan lapor sekali ke Telegram, tanpa retry berulang.

## 15. Kegagalan dan Pemulihan (D-05)

| Kejadian | Respons |
| --- | --- |
| Gateway/bridge/syncthing/moodle-bot/cloudflared crash | `Restart=on-failure`, lalu `OnFailure=` kirim notif Telegram lewat watchdog. |
| Bridge tidak terjangkau dari web | Frontend: banner + read-only. |
| Gateway mati tapi bridge hidup | Bridge melaporkan gateway down di health. Endpoint tulis dinonaktifkan. Endpoint baca tetap jalan. |
| Penulisan file gagal di tengah | Tulis atomik (temp + rename). File lama tidak rusak. |
| Seluruh VM mati | Tidak ada notif dari VM. Lihat O-08. |

## 16. Runbook Reset Total

1. Backup `~/.hermes/` dan `~/obsidian-vault/` lama ke `~/.hermes/backups/pre-reset-2026-12-02/` (opsional tapi disarankan). Folder backup mode 700.
2. Kosongkan isi `00-Inbox/`, `01-Daily/`, `02-Projects/`, `03-Knowledge/`. Foldernya tetap ada supaya distiller dan halaman Memory tidak error mencari path.
3. Buat ulang `config.yaml`, `.env`, `SOUL.md`, `MEMORY.md`, `ui-teams.json` dari seed (T-010 sampai T-012). **Rotasi semua API key**, karena key lama pernah tersimpan di backup dan mungkin pernah terekspos.
4. Reset `~/.hermes/` dan vault dilakukan bersamaan supaya tidak ada referensi yang mengarah ke catatan lama.
5. Jangan buat index/README di vault. Biarkan distiller mengisi mulai malam pertama.

## 17. Jejak Perubahan dari `hermes-backend.md` Lama

| Dokumen lama | Sekarang | Alasan |
| --- | --- | --- |
| `config.yaml`/`.env`/`SOUL.md`/`ui-teams.json` ditulis manual | Boleh dari web via bridge, dengan ETag + backup | D-02, D-01 |
| Token budget per-agent, Lead stop delegasi | Dihapus, hanya ledger | D-07 |
| Aturan khusus agent hanya di prosa persona | Dijadikan field (`invoked_by`, `dm_allowed`, `mode`) | Konsistensi FE ↔ BE |
| Konfirmasi hanya di persona Dev dan CMS | Confirmation gate umum; Sanity publish tanpa konfirmasi | D-03, D-04 |
| Routing hanya di `SOUL.md` | Router keyword (kode) lebih dulu [U-02] | `SOUL.md` pernah tidak diikuti |
| Tidak ada aturan redaction | Modul redaction wajib | D-06 |
