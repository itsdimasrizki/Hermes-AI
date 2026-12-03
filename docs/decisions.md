# Decisions — Log Keputusan

> Hasil tanya-jawab Fase 1 (2026-12-02) dan turunannya. Semua dokumen lain mengacu ID di sini.
> Tiga jenis entri: **D** = keputusan terkonfirmasi, **U** = usulan desain (belum dikonfirmasi), **O** = item terbuka.
> Aturan: dokumen lain tidak boleh menambah asumsi baru kecuali tercatat sebagai **U** atau **O** di sini.
> Status: draft · 2026-12-02

---

## 1. Keputusan Terkonfirmasi (D)

| ID | Keputusan | Alasan singkat | Dokumen terdampak |
| --- | --- | --- | --- |
| D-01 | Pemakai hanya pemilik sistem, tapi akses **bersamaan** dari Telegram, web, dan beberapa tab/device. | Dipakai pribadi; tidak ada rencana multi-user. | architecture §4, frontend §5, api-contract §1 (ETag) |
| D-02 | Web boleh mengubah `SOUL.md`, `config.yaml`, dan `.env` termasuk API key. | Kenyamanan mengelola dari mana saja. Konsekuensi keamanan diterima dan dimitigasi. | backend §4, frontend §4.4–4.5, security §3, §11 |
| D-03 | Konfirmasi eksplisit **wajib** untuk: push/merge/hapus branch GitHub, serta ubah config/key atau restart service. Konfirmasi muncul di permukaan tempat perintah dikirim (Telegram atau web). | Mencegah aksi destruktif atau mengganggu tanpa persetujuan. | backend §9, api-contract §1, security §6 |
| D-04 | **Tanpa** konfirmasi untuk publish Sanity dan tulis/hapus catatan vault (disengaja). | Alur kerja lebih cepat; konfirmasi ulang dianggap mengganggu. Bertentangan dengan persona CMS di dokumen lama, dan dokumen lama dikalahkan. | backend §5, §9, security §6 |
| D-05 | Saat gateway/bridge/syncthing down: auto-restart via systemd, notif Telegram, dan banner status + mode read-only di web. | Pulih otomatis tapi pemakai tetap tahu dan tidak menulis ke sistem yang tidak sehat. | architecture §5.7, backend §15, frontend §7 |
| D-06 | Tidak boleh masuk log, `MEMORY.md`, atau vault: **isi file dari repo private**, serta **API key/token/secret dan kode/URL OAuth**. Redaction wajib. | Log dirangkum distiller dan disinkron ke banyak device. Awalnya hanya "isi repo private" dipilih, lalu diperluas setelah dikonfirmasi. | backend §10, security §4 |
| D-07 | **Tidak ada budgeting token harian.** Usage hanya dipantau (ledger, saldo, rate limit), tidak dibatasi. | Dipakai sendiri. Menggantikan keputusan awal "stop agen yang habis" dan token budget per-agent di dokumen backend lama. | prd §3, backend §12, frontend §4.4, security §10 |
| D-08 | MVP mencakup **kelima halaman**: Workspace, Team & Skills, Memory, API & Usage, System & MCP. Urutan build diatur di `tasks.md`. | Semua dianggap perlu di rilis pertama. | prd §6, tasks |
| D-09 | Sub-agent baru ditambahkan **lewat web**, dengan keyword routing diisi manual oleh pemilik. | Mudah menambah agent tanpa mengedit kode; routing tetap terkendali pemilik. | backend §6–7, frontend §4.2 |
| D-10 | Hermes direset **100% dan dibangun dari nol**. | Membersihkan sisa konfigurasi lama; dokumen lama menjadi referensi, bukan kondisi saat ini. | backend §16, tasks Fase 0 |
| D-11 | Fondasi dari dokumen lama dipertahankan: frontend Next.js di Vercel, bridge FastAPI di `127.0.0.1:8787` (`MemoryMax=90M`), Cloudflare Tunnel + Access (OTP), state berbasis file tanpa DB, Syncthing untuk vault, RAM 836 MiB + 4 GiB swap. | Dibawa dari dokumen blueprint dan backend yang diberikan. | prd §5, architecture |
| D-12 | *(dicadangkan)* Cara bridge ↔ gateway berkomunikasi. Diisi setelah spike T-003 menjawab O-01. | — | architecture, backend, api-contract |
| D-13 | Tunnel eksternal diganti dari Cloudflare Tunnel + Access menjadi **Tailscale Funnel** (`tailscaled.service`). | Lebih sederhana untuk expose endpoint lokal tanpa mengelola `cloudflared` + token terpisah; menggantikan bagian tunnel pada D-11. | architecture, backend §2 & §15, security |

## 2. Usulan Desain (U) — Menunggu Konfirmasi

Ini hasil evaluasi Fase 1 yang dipakai di dokumen sebagai desain, tetapi belum pernah dikonfirmasi eksplisit. Tolak atau ubah kapan saja, dan dokumen terkait di-update.

| ID | Usulan | Alasan | Bergantung pada |
| --- | --- | --- | --- |
| U-01 | Satu penulis per file; `SOUL.md` dibagi blok MANUAL dan blok ROSTER (marker); penulisan file pakai ETag + backup. | Web dan manual sama-sama menulis; tab ganda (D-01, D-02) butuh pengaman. | — |
| U-02 | Router keyword di kode gateway sebelum LLM; LLM hanya fallback. | `SOUL.md` pernah tidak diikuti agen; routing tidak boleh hanya di prompt. | O-01 (hook pra-LLM) |
| U-03 | Penegakan allowlist tool/MCP/path di layer tool-call; wrapper menyuntikkan secret (agen tidak melihat nilainya); allowlist baca `read_file`. | Penegakan lewat prompt rentan prompt injection. | O-01 |
| U-04 | BFF di Next.js memegang secret bridge dan service token Cloudflare. | Browser tidak boleh memegang secret. | — |
| U-05 | Key Vault: nilai ter-mask, `.env` mode 600, tulis atomik + backup, tanpa `chattr`. | `chattr` butuh hak tinggi; mengurangi risiko dari D-02. | — |
| U-06 | Bridge sebagai user non-root; restart service lewat sudoers whitelist 5 unit. | Membatasi dampak bila bridge dibobol. | — |
| U-07 | Batasi jumlah proses MCP stdio aktif bersamaan. | `lazy` + idle tidak cukup bila beberapa agent aktif bergantian. | T-001, O-04 |
| U-08 | Graph vault dihitung di client; bridge hanya mengirim simpul dan tautan. | `MemoryMax=90M` pada bridge. | — |
| U-09 | Modul redaction di titik penulisan untuk semua jalur tulis. | Implementasi D-06. | — |
| U-10 | Audit log aksi sensitif tanpa nilai secret. | Jejak untuk konfirmasi D-03 dan insiden. | — |
| U-11 | Status "Working/Resting" di office = ada/tidaknya panggilan LLM/tool aktif; hanya tampilan. | Klaim "0 RAM saat resting" di blueprint lama tidak akurat. | O-01 (sumber status) |
| U-12 | Kredensial GitHub dan Sanity dibatasi hak/cakupannya (fine-grained). | Membatasi dampak kebocoran token. | — |
| U-13 | Telegram hanya memproses chat ID pemilik. | Mencegah orang lain memerintah agen. | — |
| U-14 | Pending action kedaluwarsa 10 menit. | Konfirmasi tidak boleh menggantung. Angka 10 menit belum dikonfirmasi. | O-04 |
| U-15 | Import skill: anti zip-slip, batas ukuran/jumlah file, skill baru tidak otomatis ON. | Pencegahan penyalahgunaan unggahan. | O-04 |

## 3. Item Terbuka (O)

| ID | Pertanyaan | Default sementara | Diselesaikan oleh |
| --- | --- | --- | --- |
| O-01 | Bagaimana bridge berkomunikasi dengan Hermes gateway (kirim prompt, stream balasan, sumber status/token, reload config)? Apakah ada hook pra-LLM dan penegakan tool-call/`ro`? | Tidak ada asumsi. Dokumen menulis dua jalur (kode vs via SOUL). | Spike **T-003** → D-12 |
| O-02 | Prioritas pill Mode Fast/Deep vs `thinking_mode` per agent. | Pill hanya preferensi sesi; tidak mengubah file. | Setelah T-003 |
| O-03 | Provider dan model sebenarnya di balik alias `default` dan `escalation`. | Ditentukan saat T-010. | T-010 |
| O-04 | Angka operasional: `MemoryMax` per service, batas MCP aktif, batas ukuran upload (zip, PP), TTL konfirmasi. | Diusulkan dari data T-001. | T-001 |
| O-05 | Peran `moodle-bot` di sistem baru. | Hanya dikelola (restart/health) di halaman System; integrasi lain belum ada. | Keputusan pemilik |
| O-06 | Jam eksekusi distiller malam. | Setup lama memakai 23:00 WIB. | T-021 |
| O-07 | Apakah edit blok manual `SOUL.md` dari web perlu konfirmasi? | Tidak (D-03 dibaca literal), backup otomatis tiap tulis. | Keputusan pemilik |
| O-08 | Notif bila **seluruh VM** mati (notif dari dalam VM mustahil). | Tidak ada. Opsi: monitor uptime eksternal. | Keputusan pemilik |
| O-09 | Apakah toggle ON/OFF MCP termasuk "ubah config" (butuh konfirmasi)? | Ya (D-03 dibaca literal). | Keputusan pemilik |

## 4. Catatan Perubahan Keputusan

| Tanggal | Perubahan |
| --- | --- |
| 2026-12-02 | Fase 1 selesai. D-01 s/d D-11 dicatat. |
| 2026-12-02 | Budget harian: awalnya dipilih "stop agen yang habis", lalu dibatalkan menjadi **tanpa budgeting** (D-07). |
| 2026-12-02 | D-06 diperluas dari "isi repo private" menjadi termasuk secret/token/OAuth. |
| 2026-12-02 | Pemilik meminta seluruh dokumen dibuat sekaligus, bukan satu per satu per checkpoint. |
