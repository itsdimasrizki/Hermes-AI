# API Contract — Hermes Bridge

> Ditarik dari `frontend.md`, konsisten dengan `backend.md` dan `security-and-budget.md`.
> Bridge: FastAPI di `127.0.0.1:8787`, diekspos lewat Cloudflare Tunnel (`https://api-hermes.mydimasrizki.web.id`).
> Frontend tidak memanggil bridge langsung. Browser memanggil `/api/*` di domain Next.js, lalu BFF meneruskannya.
> Status: draft · 2026-12-02 · Label **(BARU)** = tidak ada di blueprint lama.

---

## 1. Konvensi Umum

**Autentikasi (diterapkan BFF, bukan browser)**
- Header Cloudflare Access service token + `X-Bridge-Secret` pada setiap request ke bridge.
- Satu-satunya path publik (bypass Access): `GET /api/mcp/oauth/callback`. Dilindungi `state` + TTL + sekali pakai.

**Format error**
```json
{ "error": { "code": "conflict", "message": "ETag tidak cocok" } }
```
Kode umum: `bad_request` 400 · `unauthorized` 401 · `forbidden` 403 · `not_found` 404 · `conflict` 409 · `read_only` 503 · `gateway_down` 503 · `internal` 500.

**ETag / If-Match (D-01)**
- Resource file (`agents`, `files/*`, `memory/file`) mengembalikan header `ETag` (hash konten).
- `PUT`/`DELETE` wajib mengirim `If-Match`. Tidak cocok → `409 conflict`. Tanpa header → `400`.

**Konfirmasi (D-03)**
Endpoint bertanda ⚠ tidak langsung mengeksekusi. Balasan:
```json
HTTP 202
{ "status": "pending_confirmation",
  "action_id": "act_01H...",
  "kind": "key_change",
  "summary": "Ubah OPENROUTER_API_KEY",
  "surface": "web",
  "expires_at": "2026-12-02T10:20:00Z" }
```
`summary` tidak pernah memuat nilai secret. Eksekusi baru terjadi setelah `POST /api/actions/{id}/confirm`.

Kelas aksi ⚠: `github_push`, `github_merge`, `github_delete_branch`, `config_change`, `key_change`, `service_restart`.

**Mode read-only (D-05)**
Saat gateway down, endpoint tulis membalas `503 read_only`. Endpoint baca tetap melayani.

**Redaction (D-06)**
Semua teks log/stream yang dikembalikan sudah melewati modul redaction di backend.

**SSE**
`Content-Type: text/event-stream`. Tiap event: `event: <nama>` + `data: <json>`. BFF tidak mem-buffer.

## 2. Ringkasan Endpoint

| Method | Path | Fungsi | Catatan |
| --- | --- | --- | --- |
| GET | `/api/office/stream` | SSE status kantor 2D | §3.1 |
| GET | `/api/sessions` | Daftar chat session | |
| POST | `/api/sessions` | Buat session baru | |
| GET | `/api/sessions/{id}` **(BARU)** | Riwayat pesan satu session | |
| POST | `/api/chat/group` | Kirim ke grup (via Lead), SSE | §3.2 |
| POST | `/api/chat/dm/{agent_id}` | Kirim DM ke satu agent, SSE | Ditolak jika agent tidak boleh di-DM |
| GET | `/api/actions/pending` **(BARU)** | Daftar aksi menunggu konfirmasi | |
| POST | `/api/actions/{action_id}/confirm` **(BARU)** | Setujui aksi | Hanya dari permukaan asal |
| POST | `/api/actions/{action_id}/reject` **(BARU)** | Tolak aksi | |
| GET | `/api/agents` | Daftar agent + `ETag` | |
| POST | `/api/agents` | Tambah agent | Regenerasi blok roster `SOUL.md` |
| PUT | `/api/agents/{id}` | Ubah agent | `If-Match`; regenerasi blok roster |
| DELETE | `/api/agents/{id}` | Hapus agent | Lead tidak bisa dihapus |
| POST | `/api/agents/{id}/avatar` **(BARU)** | Upload PP (multipart) | Batas ukuran/tipe |
| GET | `/api/skills` | Daftar skill | |
| POST | `/api/skills/import` **(BARU)** | Import `.zip` / `SKILL.md` (multipart) | Anti zip-slip, batas ukuran |
| POST | `/api/skills/{slug}/toggle` **(BARU)** | ON/OFF skill | |
| GET | `/api/skills/{slug}/export` **(BARU)** | Export satu skill `.zip` | |
| GET | `/api/skills/export-all` **(BARU)** | Export semua skill `.zip` | |
| GET | `/api/memory?mode=calendar\|tree\|graph` | Struktur vault (tanpa isi) | Graph: simpul + tautan saja |
| GET | `/api/memory/file?path=` **(BARU)** | Baca satu catatan + `ETag` | |
| PUT | `/api/memory/file?path=` **(BARU)** | Tulis catatan | `If-Match`; tanpa konfirmasi (D-04) |
| DELETE | `/api/memory/file?path=` **(BARU)** | Hapus catatan | `If-Match`; tanpa konfirmasi (D-04) |
| GET | `/api/usage/summary?refresh=0\|1` | Saldo, rate limit, token burn | Hanya pemantauan (D-07) |
| GET | `/api/usage/env` | Daftar key ter-mask | Tidak pernah mengembalikan nilai penuh |
| PUT | `/api/usage/env` | Ubah key ⚠ | `key_change`; `If-Match` |
| GET | `/api/mcp` **(BARU)** | Daftar MCP + status | |
| POST | `/api/mcp/toggle` | ON/OFF MCP ⚠ | `config_change` (lihat O-09) |
| GET | `/api/mcp/{name}/config` **(BARU)** | Baca config satu MCP | |
| PUT | `/api/mcp/{name}/config` **(BARU)** | Ubah config MCP ⚠ | `config_change`; `If-Match` |
| POST | `/api/mcp/{name}/reauth` **(BARU)** | Mulai re-auth | |
| GET | `/api/mcp/oauth/callback` | Callback OAuth publik | **Path publik**; validasi `state` |
| POST | `/api/mcp/oauth/callback` | Tempel URL `localhost` | URL tidak di-log |
| GET | `/api/system/health` | RAM, swap, disk, status service | |
| POST | `/api/system/restart/{service}` **(BARU)** | Restart satu service ⚠ | `service_restart`; whitelist service |
| POST | `/api/system/restart-all` **(BARU)** | Restart semua ⚠ | `service_restart` |
| POST | `/api/system/clear-cache` **(BARU)** | Bersihkan temp cache | |
| POST | `/api/system/reload-config` **(BARU)** | Muat ulang `config.yaml`/`.env` di gateway | Tanpa konfirmasi |
| GET | `/api/files/soul` **(BARU)** | Baca `SOUL.md`: blok manual + roster (read-only) + `ETag` | D-02 |
| PUT | `/api/files/soul` **(BARU)** | Tulis blok manual | `If-Match`; hanya isi blok MANUAL |
| GET | `/api/files/config` **(BARU)** | Baca `config.yaml` + `ETag` | Pola secret di-mask |
| PUT | `/api/files/config` **(BARU)** | Tulis `config.yaml` ⚠ | `config_change`; `If-Match` |

Pemetaan dari blueprint lama: baris `GET/POST /api/skills` dipecah menjadi list/import/toggle/export. Baris `GET/POST /api/system/health` dipecah menjadi `health` (GET) dan aksi `restart*`, `clear-cache`, `reload-config` (POST).

## 3. Detail Penting

### 3.1 `GET /api/office/stream` (SSE)
| Event | Data |
| --- | --- |
| `status` | `{ agent_id, state: "working"\|"resting", bubble_text? }` |
| `log` | `{ agent_id, line }` (sudah ter-redact) |
| `service` | `{ name, state: "ok"\|"down" }` |

`working` = ada panggilan LLM atau tool yang sedang berjalan untuk agent itu **[U-11]**.

### 3.2 `POST /api/chat/group` dan `/api/chat/dm/{agent_id}`
Request:
```json
{ "session_id": "ses_...", "message": "…", "mode": "fast|deep" }
```
`mode` bersifat opsional. Perilakunya mengikuti keputusan **O-02**.

Event SSE:
| Event | Data |
| --- | --- |
| `delegation` | `{ from_agent_id, to_agent_id }` |
| `message` | `{ agent_id, avatar_url, text_delta }` |
| `pending_action` | `{ action_id, kind, summary, expires_at }` |
| `error` | `{ code, message }` |
| `done` | `{ usage: { input_tokens, output_tokens } }` |

DM ke agent dengan `dm_allowed: false` atau `invoked_by` tanpa `user` → `403 forbidden`.

### 3.3 `PUT /api/agents/{id}`
Respons sukses menyertakan `{ agent, soul_roster_updated: true|false }`. Kalau marker blok roster di `SOUL.md` rusak → `409 conflict` dengan kode `soul_markers_missing`, dan `ui-teams.json` tidak diubah.

### 3.4 `GET /api/memory?mode=graph`
```json
{ "nodes": [{ "id": "02-Projects/hermes.md", "title": "hermes", "tags": ["proyek"] }],
  "links": [{ "source": "…", "target": "…" }] }
```
Tidak mengembalikan isi catatan. Path selalu relatif terhadap root vault. Path berisi `..`, path absolut, atau symlink keluar vault ditolak (`400`).

### 3.5 `GET/POST /api/mcp/oauth/callback`
- **GET** (redirect provider): validasi `state` (sekali pakai + TTL), tukar `code` jadi token, simpan ke `.env`, tampilkan halaman sukses. Gagal → halaman error tanpa membocorkan parameter.
- **POST** `{ "url": "http://localhost:…/callback?code=…&state=…" }`: ekstrak `code` dan `state`, validasi, tukar token. URL tidak ditulis ke log (D-06).

### 3.6 `PUT /api/usage/env`
```json
{ "OPENROUTER_API_KEY": "<nilai baru>" }
```
Selalu `202 pending_confirmation`. Setelah dikonfirmasi: tulis `.env` atomik (mode 600) + backup di `backups/history/` + audit log tanpa nilai. Perubahan efektif setelah `reload-config` atau restart gateway.

### 3.7 `GET /api/system/health`
```json
{ "ram": { "used_mb": 0, "total_mb": 836 },
  "swap": { "used_mb": 0, "total_mb": 4096 },
  "disk": { "used_gb": 0, "total_gb": 0 },
  "services": { "hermes-gateway": "ok", "hermes-bridge": "ok", "moodle-bot": "ok",
                "syncthing": "ok", "cloudflared": "ok" },
  "gateway_link": "ok|down",
  "read_only": false }
```
`read_only: true` bila gateway down. Frontend memakainya untuk banner (D-05).

## 4. Hal yang Bergantung pada Item Terbuka

| Endpoint | Bergantung pada |
| --- | --- |
| `chat/*`, `office/stream`, `usage/summary` | **O-01** (cara bridge bicara ke gateway dan sumber data status/token) |
| `chat/*` field `mode` | **O-02** |
| `mcp/toggle` apakah ⚠ | **O-09** |
