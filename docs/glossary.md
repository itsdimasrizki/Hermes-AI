# Glossary

> Istilah yang dipakai di seluruh dokumen `/docs`. Urut abjad dalam tiap kelompok.
> Status: draft · 2026-12-02

---

## Sistem dan Komponen

| Istilah | Arti |
| --- | --- |
| **Hermes** | Nama keseluruhan sistem: sisi agent (di `vm-hermes`) + Web Workspace. |
| **Hermes Agent** | Perangkat lunak agent yang dipakai sebagai dasar orchestrator. Dashboard bawaannya (`:9119`) terlalu teknis dan tidak dipakai sehari-hari. |
| **Web Workspace** | Aplikasi web (Next.js di Vercel) untuk mengelola dan memakai Hermes. Lima halaman. |
| **vm-hermes** | VPS tempat gateway, bridge, syncthing, dan lainnya berjalan. RAM 836 MiB + 4 GiB swap. |
| **Orchestrator / Gateway** | Proses `hermes-gateway.service`: menerima pesan Telegram, routing, delegasi ke sub-agent, memanggil tool, confirmation gate, redaction. Dalam dokumen, "gateway" = proses, "orchestrator" = perannya. |
| **Bridge** | `hermes-bridge.service`: API FastAPI di `127.0.0.1:8787` untuk web. Bukan orchestrator kedua. |
| **BFF** | Backend-for-Frontend: route handler Next.js yang menjadi perantara browser ke bridge dan memegang secret. |
| **Watchdog** | Mekanisme `OnFailure=` systemd yang mengirim notif Telegram saat service gagal, tanpa bergantung pada bridge. |
| **Cloudflare Tunnel / Access** | Jalur keluar dari VPS ke Cloudflare (tanpa port publik) dan lapisan autentikasi OTP di depannya. |
| **Syncthing** | Sinkronisasi `~/obsidian-vault/` ke device lokal. Tidak menyinkronkan `~/.hermes/`. |
| **moodle-bot** | Service yang sudah ada. Perannya di sistem baru belum didefinisikan (O-05). |

> **Hati-hati dengan dua pemakaian "Control Plane".** Di blueprint lama, subjudul web ("Control Plane, Virtual Office…") berarti **tampilan kontrol Web Workspace**. Di dokumen backend lama, "Control Plane" berarti **sistem job grading** (autograder) yang dipanggil agent Aslab. Di dokumen baru: web disebut **Web Workspace**, dan sistem grading disebut **Control Plane (grading)**.

## Agent

| Istilah | Arti |
| --- | --- |
| **Agent / karyawan / employee** | Satu entri di `ui-teams.json` yang punya persona, model, tools, MCP. Di UI disebut "karyawan". Secara teknis bukan proses terpisah, melainkan konfigurasi untuk panggilan LLM. |
| **Lead** | Agent koordinator (`is_lead: true`). Hanya `delegate_task` dan `read_file`. Tidak mengeksekusi task domain. Tidak bisa dihapus. |
| **Sub-agent** | Agent selain Lead. Menangani satu domain. |
| **Escalation dan Umum** | Sub-agent untuk kasus di luar domain lain atau yang butuh reasoning lebih dalam. Hanya dipanggil Lead, tidak bisa di-DM, MCP read-only. |
| **Automasi Harian** | Sub-agent untuk cron/housekeeping. Hanya dipanggil scheduler, tidak bisa di-DM. |
| **Roster** | Daftar seluruh agent. Juga nama blok yang digenerate di `SOUL.md`. |
| **DM (Direct Message) / bypass Lead** | Chat langsung ke satu agent tanpa lewat Lead. Tetap tunduk pada allowlist, redaction, dan confirmation gate. |
| **Delegasi (`delegate_task`)** | Lead meneruskan prompt ke sub-agent yang dipilih. |
| **Routing / router keyword** | Pemilihan agent tujuan berdasarkan `routing_keywords`. Tidak ada kecocokan → Lead → Escalation. |
| **`invoked_by`** | Daftar siapa yang boleh memanggil agent: `user`, `lead`, `scheduler`. |
| **Thinking mode (Fast/Deep)** | Pengaturan penalaran per agent (`thinking_mode`) dan pill di UI. Prioritas keduanya: O-02. |
| **Model alias** | Nama (`default`, `escalation`) di `config.yaml` yang menunjuk provider+model nyata. |

## File dan Data

| Istilah | Arti |
| --- | --- |
| **`config.yaml`** | Koneksi model, server MCP, jadwal scheduler. |
| **`.env`** | API key dan secret. Mode 600. |
| **`SOUL.md`** | Kepribadian, aturan dasar, dan roster. Terdiri atas blok MANUAL dan blok ROSTER. |
| **Blok MANUAL / blok ROSTER** | Dua bagian `SOUL.md` yang dipisah marker. MANUAL ditulis pemilik. ROSTER digenerate bridge dari `ui-teams.json`. |
| **`MEMORY.md`** | Ingatan inti jangka pendek. Dibaca tiap prompt. Lewat redaction. |
| **`ui-teams.json`** | Definisi agent (schema v2). Hanya bridge yang menulis. |
| **Skill** | Folder `~/.hermes/skills/<slug>/` berisi `SKILL.md` + aset. Bisa ON/OFF, di-import/export `.zip`. |
| **Vault** | `~/obsidian-vault/`: `00-Inbox`, `01-Daily`, `02-Projects`, `03-Knowledge`. Memori jangka panjang. |
| **Distiller** | Job malam yang merangkum `logs/sessions/<tanggal>.log` menjadi `01-Daily/<tanggal>.md`. Bukan agent. |
| **Ledger (usage)** | `logs/usage/<tanggal>.json`: catatan token per agent. Hanya untuk pemantauan. |
| **Audit log** | `logs/audit/<tanggal>.log`: catatan aksi sensitif tanpa nilai secret. |
| **Backup history** | Salinan otomatis sebelum setiap tulis via bridge, di `backups/history/`. |

## Sesi dan Eksekusi

| Istilah | Arti |
| --- | --- |
| **Sesi proses** | Selama `hermes-gateway.service` hidup. `config.yaml` dan `.env` dibaca sekali per sesi proses. |
| **Chat session** | Percakapan di web (dibuat lewat `+ New Session`). **Bukan** sama dengan sesi proses. |
| **Reload config** | Membaca ulang `config.yaml`/`.env` tanpa restart: `/reload-config` di Telegram atau tombol di web. |
| **MCP (Model Context Protocol)** | Server tool eksternal (github, obsidian, sanity, control-plane, …). |
| **Lazy MCP** | MCP dijalankan saat dipakai dan dimatikan setelah idle (`idle_timeout_seconds: 300`). |
| **Tool-call layer** | Lapisan di gateway tempat setiap panggilan tool dicek terhadap allowlist, konfirmasi, dan redaction. |
| **Allowlist / denylist** | Daftar tool, MCP, dan path yang diizinkan/dilarang per agent. |
| **Scheduler** | Pemicu job terjadwal (cron) di gateway. Memanggil Automasi Harian dan distiller. |

## Keamanan dan Konsistensi

| Istilah | Arti |
| --- | --- |
| **Confirmation gate** | Titik pencegat aksi berisiko. Menghasilkan pending action. |
| **Pending action** | Aksi yang menunggu konfirmasi: `{action_id, kind, summary, surface, expires_at}`. |
| **Permukaan (surface)** | Tempat perintah berasal: Telegram atau web. Konfirmasi hanya diterima di permukaan asal. |
| **Kelas aksi** | `github_push`, `github_merge`, `github_delete_branch`, `config_change`, `key_change`, `service_restart`. |
| **Redaction** | Penyamaran secret, token, kode OAuth, dan penghapusan isi repo private saat menulis ke log/MEMORY/vault/stream. |
| **ETag / `If-Match`** | Mekanisme deteksi konflik tulis. Tidak cocok → `409`. |
| **Mode read-only** | Kondisi UI saat backend bermasalah; semua tombol tulis nonaktif. |
| **OAuth Callback Bridge** | Mekanisme menyelesaikan OAuth MCP di VPS headless: callback publik + jalur tempel URL `localhost`. |
| **Zip-slip** | Serangan lewat path berbahaya di dalam arsip zip. Dicegah saat import skill. |
| **Prompt injection** | Konten tak tepercaya yang mencoba menyuruh agen melakukan hal di luar tugas. |

## Dokumen dan Proses

| Istilah | Arti |
| --- | --- |
| **D-xx / U-xx / O-xx** | Keputusan terkonfirmasi / usulan desain / item terbuka di `decisions.md`. |
| **T-xxx** | ID task di `tasks.md`. |
| **Spike** | Task investigasi singkat untuk menjawab pertanyaan terbuka (mis. T-003 untuk O-01). |
| **Gate** | Titik berhenti di akhir fase `tasks.md` untuk review sebelum lanjut. |
| **⚠** | Penanda task atau endpoint yang menyentuh keamanan. |
| **Vibe coding** | Menulis kode dengan AI dan memeriksa hasilnya per task kecil. |
