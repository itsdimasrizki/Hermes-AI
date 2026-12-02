# Security and Budget

> Diturunkan dari `prd.md` (H3–H7, G4–G5) dan `architecture.md`. Dipakai oleh `backend.md`, `frontend.md`, `api-contract.md`.
> Tag **[U-xx]** = usulan belum dikonfirmasi. Tag **[O-xx]** = item terbuka. Lihat `decisions.md`.
> Status: draft · 2026-12-02

---

## 1. Model Ancaman Singkat

Sistem dipakai satu orang (D-01), tetapi:
- Web boleh mengubah `SOUL.md`, `config.yaml`, dan `.env` termasuk API key (D-02). Sesi web yang dibobol berarti akses ke key dan kendali service.
- Agen membaca konten tak tepercaya (isi repo, halaman Moodle, catatan vault, isi web) → risiko **prompt injection** yang mencoba memanggil tool di luar tugas.
- Log, `MEMORY.md`, dan vault tersinkron ke banyak device → kebocoran di sini menyebar.
- VPS 836 MiB: proses yang tidak dibatasi bisa memicu OOM dan mematikan service lain.

Risiko dari D-02 dan D-07 diterima sadar (lihat `prd.md` §8). Mitigasinya ada di bawah. Fitur tidak dihapus.

## 2. Rantai Autentikasi

| Lapis | Mekanisme |
| --- | --- |
| Pemakai → Frontend/API domain | Cloudflare Access (OTP), allowlist hanya email pemilik. |
| BFF (Vercel) → Bridge | Service token Cloudflare Access + `X-Bridge-Secret`. Keduanya hanya di env Vercel. **[U-04]** |
| Path publik | Hanya `GET /api/mcp/oauth/callback`, dilindungi `state` + TTL + sekali pakai + PKCE bila didukung provider. |
| Telegram | Hanya chat ID pemilik yang diproses. Pesan dari chat lain diabaikan dan dicatat. **[U-13]** |
| Bridge → sistem | Berjalan sebagai user non-root. Tidak ada `chattr`. Restart service lewat sudoers whitelist (§7). **[U-06]** |

Browser tidak pernah menerima secret bridge, service token, atau nilai API key penuh.

## 3. Penanganan Secret

- `.env`: mode 600, pemilik user layanan, tidak pernah disinkronkan Syncthing.
- Tulis `.env` dan `config.yaml`: atomik (file sementara + rename), backup ke `~/.hermes/backups/history/` (mode 700, tidak disinkronkan), dan konfirmasi wajib (D-03). **[U-05]**
- Web hanya menerima nilai **ter-mask**. Mengubah key = kirim nilai baru. Nilai lama tidak dikembalikan.
- Agen tidak pernah melihat nilai secret. Wrapper tool menyuntikkan kredensial saat memanggil API. **[U-03]**
- Kredensial dibatasi cakupannya: token GitHub fine-grained untuk repo yang dibutuhkan saja, token Sanity sesuai dataset dan hak yang dipakai. **[U-12]**
- Setelah reset total, **rotasi semua key**. Key lama pernah ada di backup dan mungkin terekspos.
- `backups/` berisi secret historis, jadi mode 700 dan dikecualikan dari Syncthing dan dari endpoint web apa pun.

## 4. Redaction (D-06)

Satu modul, diterapkan di **titik penulisan** untuk: `logs/*`, `MEMORY.md`, vault (termasuk output distiller dan agent Obsidian), stream SSE ke web, dan pesan error. **[U-09]**

| Yang disamarkan | Cara |
| --- | --- |
| Nilai literal dari `.env` | Cocokkan nilai persis → `[REDACTED:<NAMA_KEY>]` |
| Pola token umum (`sk-…`, `ghp_…`, `Bearer …`, JWT) | Regex → `[REDACTED:token]` |
| Parameter `code`/`state` OAuth di URL | `[REDACTED:oauth]` |
| Isi file dari repo private | Tidak ditulis sama sekali. Hanya path, ukuran, hash. |

Uji wajib (T-017): masukkan string secret/token/kode OAuth/isi repo palsu ke setiap jalur tulis, lalu pastikan tidak ada yang lolos ke disk.

Batas yang diakui: redaction pola tidak menjamin menangkap format secret yang tidak dikenal. Penjaga utamanya adalah prinsip bahwa agen tidak pernah menerima nilai secret (§3) dan kebijakan "isi repo private tidak ditulis".

## 5. Matriks Cakupan per Agent

Penegakan dilakukan di **layer tool-call** gateway, bukan hanya lewat instruksi prompt. **[U-03]** Detail kemampuan penegakan bergantung pada **O-01**.

| Agent | Tools | MCP (mode) | Path baca | Path tulis | Secret yang disuntik wrapper | Konfirmasi |
| --- | --- | --- | --- | --- | --- | --- |
| Lead | `delegate_task`, `read_file` | — | allowlist baca (di bawah) | — | — | — |
| Dev dan Project | `github_read`, `github_write`, `read_file` | github (rw) | allowlist baca | — | token GitHub | `github_push`, `github_merge`, `github_delete_branch` |
| Akademik dan Laporan | `obsidian_read`, `obsidian_write` | obsidian (rw) | vault | vault | — | — |
| Aslab dan Grading | `run_job`, `read_status` | control-plane | — | — | token Control Plane | — |
| Job Search | `obsidian_read`, `obsidian_write`, `docx_write` | obsidian (rw) | vault | vault + folder output docx | — | — |
| CMS dan Portofolio | `sanity_read`, `sanity_write` | sanity (rw) | — | — | token Sanity | — (D-04) |
| Automasi Harian | `cron_run`, `read_file`, `write_file` | — | allowlist baca | `~/.hermes/logs/`, `~/.hermes/cache/` | — | — |
| Escalation dan Umum | `read_file`, `delegate_task` | semua (ro) | allowlist baca | — | token read-only bila ada | — |

**Allowlist baca `read_file`** **[U-03]**: `~/obsidian-vault/`, `~/.hermes/skills/`, `~/.hermes/logs/sessions/`.
**Denylist mutlak**: `~/.hermes/.env`, `~/.hermes/backups/`, `~/.ssh/`, dan path di luar allowlist. Path dinormalisasi (hapus `..`, selesaikan symlink) sebelum dicek.

Aturan tambahan:
- Agent tidak bisa memanggil tool atau MCP di luar daftarnya, apa pun isi prompt atau konten yang dibaca.
- DM dan `delegate_task` tunduk pada `invoked_by`: Escalation hanya dari Lead, Automasi hanya dari scheduler.
- MCP mode `ro` harus ditegakkan di layer tool-call (blokir tool bersifat tulis). Kalau tidak bisa ditegakkan (O-01), Escalation tidak diberi MCP tulis-capable sama sekali.

## 6. Konfirmasi (D-03, D-04)

| Kelas aksi | Konfirmasi | Sumber |
| --- | --- | --- |
| `github_push`, `github_merge`, `github_delete_branch` | **Wajib** | D-03 |
| `config_change` (ubah `config.yaml`, config MCP, toggle MCP [O-09]) | **Wajib** | D-03 |
| `key_change` (ubah `.env`) | **Wajib** | D-03 |
| `service_restart` (satu atau semua service) | **Wajib** | D-03 |
| Publish Sanity | Tidak | D-04 |
| Tulis/hapus catatan vault | Tidak | D-04 |
| Edit blok manual `SOUL.md` | Tidak [O-07] | D-03 literal |
| `reload-config`, `clear-cache` | Tidak | Bukan ubah config/key/restart |

Aturan mekanisme:
1. Konfirmasi muncul di **permukaan asal** (modal web atau tombol Telegram). Permukaan lain tidak bisa menyetujui.
2. `summary` pada konfirmasi tidak memuat nilai secret.
3. Kedaluwarsa 10 menit **[U-14]**, lalu batal.
4. Semua aksi (disetujui, ditolak, kedaluwarsa) tercatat di audit log.

## 7. Hak Akses Bridge dan Kontrol Service

- Bridge berjalan sebagai user biasa, bukan root. Tidak memakai `chattr`. **[U-06]**
- Restart service lewat `sudoers` yang membatasi hanya perintah `systemctl restart <unit>` untuk daftar unit tetap: `hermes-gateway`, `hermes-bridge`, `moodle-bot`, `syncthing`, `cloudflared`. Tidak ada perintah arbitrer.
- `restart-all` tidak boleh me-restart bridge sebelum respons terkirim. Urutan: service lain dulu, bridge terakhir.
- Setiap unit systemd diberi `MemoryMax` setelah baseline terukur (T-001). Bridge tetap `90M`.
- Jumlah proses MCP stdio aktif bersamaan dibatasi. Nilai ditentukan dari baseline **[U-07, O-04]**.

## 8. Hardening Titik Masuk

**OAuth callback publik**
- Validasi `state` yang dibuat server, sekali pakai, ber-TTL pendek.
- Gunakan PKCE bila provider mendukung.
- Jalur tempel URL: parse lokal, tukar token, buang URL, tidak masuk log.

**Import skill (zip)**
- Tolak path absolut, `..`, dan symlink saat ekstrak (zip-slip).
- Batasi ukuran total, ukuran per file, dan jumlah file. Angka ditentukan saat implementasi [O-04]. **[U-15]**
- Wajib ada `SKILL.md`. Satu skill = satu folder bernama slug.
- Skill yang diimpor tidak otomatis ON. Pemakai mengaktifkan.

**Upload PP**
- Tipe gambar saja, batas ukuran, nama file dibuat ulang server-side.

**Akses vault dari web**
- Path relatif terhadap root vault. Tolak `..`, path absolut, dan symlink keluar vault.

**Prompt injection**
- Konten dari repo, Moodle, vault, dan web diperlakukan sebagai **data**, bukan instruksi.
- Dasar pertahanannya adalah penegakan allowlist di layer tool-call (§5), bukan keyakinan bahwa model akan menolak.

## 9. Audit Log

`~/.hermes/logs/audit/<tanggal>.log` **[U-10]**. Mencatat: waktu, permukaan asal, aksi, kelas, hasil (disetujui/ditolak/kedaluwarsa/gagal), agent pelaksana. **Tanpa nilai secret.** Dibaca bridge untuk ditampilkan nanti bila diperlukan. Tidak ada UI wajib di MVP.

## 10. Usage dan "Budget" (D-07)

**Tidak ada budgeting harian.** Tidak ada batas token per agent maupun total, dan tidak ada logika yang menghentikan agen karena kuota.

Yang tetap ada, murni pemantauan:
- Ledger `logs/usage/<tanggal>.json` (per agent, per model, token masuk/keluar, estimasi biaya).
- Snapshot saldo provider dan header rate-limit untuk halaman Usage.
- Kalau provider menolak (rate limit atau saldo habis), pesan error ditampilkan ke permukaan asal. Tidak ada retry beruntun, dan Automasi Harian tidak me-retry berulang.

Risiko yang diterima: loop agen atau prompt boros bisa menguras saldo tanpa rem otomatis. Pengurangnya hanya visibilitas dan kebiasaan memeriksa halaman Usage. Kalau suatu saat dibutuhkan, rem sederhana (mis. batas panggilan per menit) bisa ditambah sebagai keputusan baru di `decisions.md`.

## 11. Risiko Residual yang Diterima

| Risiko | Alasan diterima | Pengurang |
| --- | --- | --- |
| Sesi web dibobol → key bisa diganti | D-02 | Cloudflare Access OTP, konfirmasi `key_change`, audit log, nilai tidak pernah dikirim ulang |
| Redaction pola tidak sempurna | Format secret tak terbatas | Agen tidak menerima secret, isi repo private tidak ditulis |
| Tidak ada rem budget | D-07 | Pemantauan Usage |
| Notif tidak terkirim bila seluruh VM mati | Keterbatasan notif dari dalam VM | O-08 (monitor eksternal opsional) |
| Publish Sanity dan tulis vault tanpa konfirmasi | D-04 | Backup/ETag untuk vault; audit log |
