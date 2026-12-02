# PRD — Hermes (Agent System + Web Workspace)

> Dokumen fondasi. Semua dokumen lain di `/docs` harus konsisten dengan ini.
> ID keputusan (`D-xx`) dan item terbuka (`O-xx`) didefinisikan di `decisions.md`.
> Status: draft untuk direview · Tanggal: 2026-12-02

---

## 1. Masalah yang Diselesaikan

1. **Dashboard bawaan Hermes Agent terlalu teknis.** Ekspos YAML mentah dan log terminal, kurang nyaman buat pemakaian harian lintas laptop, tablet, dan HP.
2. **VPS sangat kecil.** `vm-hermes` hanya punya RAM fisik 836 MiB (+ 4 GiB swap). Tidak boleh ada frontend berat, database eksternal, atau code-server permanen di sana.
3. **Tidak ada visibilitas.** Susah tahu agen mana yang aktif, berapa token terpakai, berapa sisa saldo dan rate limit provider.
4. **Alur kerja AI belum rapi.** Routing ke sub-agent, aturan keamanan per agent, dan memori jangka panjang (vault Obsidian) belum terdefinisi jelas, sehingga perilaku agen tidak konsisten.
5. **OAuth MCP gagal di VPS headless** karena redirect mengarah ke `localhost` di browser klien.

## 2. Goals

| ID | Goal |
| --- | --- |
| G1 | Satu sistem multi-agent self-hosted yang bisa dipakai lewat **Telegram** dan **Web Workspace**, dengan perilaku routing yang dapat diprediksi. |
| G2 | Web Workspace bisa mengelola: chat (grup + DM), roster agent, skill, memori vault, usage, MCP, kesehatan VPS, dan file konfigurasi inti. |
| G3 | Berjalan stabil di RAM 836 MiB tanpa database, dengan state berbasis file. |
| G4 | Aksi berisiko memerlukan konfirmasi eksplisit di tempat perintah dikirim. |
| G5 | Secret dan isi repo private tidak pernah bocor ke log, `MEMORY.md`, atau vault. |
| G6 | Kegagalan service terdeteksi dan dipulihkan otomatis, dan tampil jelas ke pemakai. |
| G7 | Menambah sub-agent baru cukup lewat web (plus mengisi keyword routing). |

## 3. Non-Goals

- Multi-user atau akses orang lain (D-01).
- **Budgeting token harian** atau pemblokiran berbasis kuota. Usage hanya **dipantau**, tidak dibatasi (D-07).
- Database eksternal atau server DB di VPS.
- Inspeksi direktori penuh lewat web. Itu tetap lewat VS Code Remote-SSH.
- Code-server atau frontend yang dirender di VPS.
- Aplikasi mobile native.

## 4. Pemakai dan Konteks Akses

- **Satu pemakai** (pemilik sistem).
- **Beberapa permukaan bersamaan**: Telegram, web, dan beberapa tab/device sekaligus (D-01). Sistem harus aman terhadap penulisan paralel.

## 5. Batasan Keras (tidak boleh dilanggar)

| # | Batasan | Ref |
| --- | --- | --- |
| H1 | RAM fisik 836 MiB. Tidak ada komponen yang melanggar batas memori per service. Bridge dibatasi `MemoryMax=90M`. | D-11 |
| H2 | State berbasis file di `~/.hermes/` dan `~/obsidian-vault/`. Tidak ada database. | D-11 |
| H3 | Tidak ada port publik di VPS. Akses hanya lewat Cloudflare Tunnel + Cloudflare Access. | D-11 |
| H4 | Konfirmasi eksplisit **wajib** untuk: push/merge/hapus branch GitHub, serta ubah config/key atau restart service. Konfirmasi muncul di permukaan tempat perintah dikirim. | D-03 |
| H5 | Secret, token, kode OAuth, dan isi file repo private **tidak boleh** masuk log, `MEMORY.md`, atau vault. Redaction wajib. | D-06 |
| H6 | Kalau service down: auto-restart (systemd), notif Telegram, dan web tampil banner + mode read-only. | D-05 |
| H7 | Setiap sub-agent hanya boleh memakai tool dan MCP yang tercantum pada konfigurasinya. | `security-and-budget.md` |

## 6. Cakupan MVP

Kelima halaman web ada di rilis pertama (D-08). Urutan pengerjaan diatur di `tasks.md`.

1. **Workspace** — Virtual Office 2D + chat hub (grup lewat Lead, DM bypass Lead, multi-session).
2. **Team & Skills** — roster dinamis, editor persona, keyword routing, skill manager (import/export zip).
3. **Memory** — explorer vault Obsidian (calendar, folder tree, graph) + editor Markdown.
4. **API & Usage** — saldo, rate limit, token burn per agent, API key vault.
5. **System & MCP** — toggle/config/re-auth MCP, OAuth callback bridge, kesehatan VPS, kontrol service, editor file konfigurasi.

Sisi agent (Telegram bot, orchestrator, routing, sub-agent, distiller malam) dibangun dari nol karena Hermes direset total (D-10).

## 7. Kriteria "Selesai"

Sistem dianggap selesai bila semua ini terpenuhi dan terverifikasi (rincian uji ada di `tasks.md`, Fase 4):

- [ ] Prompt via Telegram diarahkan ke agent yang benar lewat keyword routing; di luar itu jatuh ke Escalation lewat Lead.
- [ ] Chat grup dan DM di web berfungsi dengan streaming, dan sesi bisa dibuat/dilanjutkan.
- [ ] Roster bisa ditambah/diubah dari web; `ui-teams.json` dan blok roster di `SOUL.md` ter-update tanpa menimpa isi manual.
- [ ] Skill bisa diimpor/diekspor (zip aman dari zip-slip) dan di-ON/OFF.
- [ ] Vault bisa dibaca/diedit dari web tanpa merusak sinkronisasi Syncthing; distiller malam menulis ringkasan ke `01-Daily`.
- [ ] Halaman Usage menampilkan saldo, rate limit, dan token burn per agent (hanya pemantauan).
- [ ] Aksi di daftar H4 selalu meminta konfirmasi; aksi lain (publish Sanity, tulis vault) jalan tanpa konfirmasi (D-04).
- [ ] Uji kegagalan: mematikan gateway/bridge/syncthing memicu auto-restart, notif Telegram, dan banner read-only di web.
- [ ] Uji redaksi: string secret/token/kode OAuth dan isi repo private tidak pernah muncul di `logs/`, `MEMORY.md`, atau vault.
- [ ] Dua tab menulis file yang sama → tab kedua mendapat konflik yang jelas, bukan menimpa diam-diam.
- [ ] Seluruh service berjalan stabil dalam batas memori VPS selama uji beban wajar.

## 8. Risiko yang Diterima Sadar

- Web boleh mengubah `.env` termasuk API key (D-02). Artinya sesi web yang berhasil dibobol = akses ke key. Mitigasi di `security-and-budget.md`, bukan penghapusan fitur.
- Tidak ada budget harian (D-07). Loop agen atau prompt boros bisa menghabiskan saldo provider. Mitigasi hanya berupa visibilitas (Usage), bukan pemblokiran.

## 9. Item Terbuka

Lihat bagian "Item Terbuka" di `decisions.md` (O-01 dst.). Yang paling menentukan: **O-01**, cara bridge berkomunikasi dengan Hermes gateway, dikerjakan sebagai spike paling awal di `tasks.md`.
