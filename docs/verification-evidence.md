# Bukti Verifikasi Sistem Hermes (Fase 0 – Fase 4)

Tanggal: 2026-12-03

## 1. Status Service & Anggaran Memori (T-001, T-023, T-064)
- `hermes-gateway.service`: `active`, `MemoryMax=250M` (`262144000`), terukur `144.4M` saat soak test.
- `hermes-bridge.service`: `active`, `MemoryMax=90M` (`94371840`), terukur `35.9M` saat soak test.
- `moodle-bot.service`: `active`, `MemoryMax=80M` (`83886080`), terukur `12.9M` saat soak test.
- `syncthing@wortellemez.service`: `active`, `MemoryMax=64M` (`67108864`), terukur `21.2M` saat soak test.
- `tailscaled.service`: `active`, `MemoryMax=80M` (`83886080`), terukur `21.7M` saat soak test.
- Soak test (T-064): `459Mi / 836Mi` RAM terpakai, `NO OOM EVENTS` di `journalctl -k`.

## 2. Keamanan, Redaction & Konfirmasi (T-013, T-017, T-019, T-035, T-060, T-062, T-063)
- **Bridge Auth & Tailscale Funnel (D-13)**: `https://vm-hermes.tail754ac4.ts.net/` -> `127.0.0.1:8787` (`401` tanpa `X-Bridge-Secret`, `200` dengan secret valid).
- **Telegram Whitelist**: `TELEGRAM_ALLOWED_USERS=6562744686`, bot tersambung (`Connected to Telegram (polling mode)`).
- **Redaction (D-06)**: `E2E REDACTION PASS` pada `logs`, `MEMORY.md`, `vault`, `config_api`, `chat_sse`, dan `office_sse`.
- **Confirmation Gate (D-03, D-04)**: 6 kelas aksi sensitif mengembalikan `202 pending_confirmation`, cross-surface ditolak (`403` / `PermissionError`), vault & Sanity bebas konfirmasi.
- **ETag / If-Match (D-01)**: Uji live multi-tab `/api/memory/file` mengembalikan `200` (tab A) dan `409 conflict` (tab B).
- **Bridge Unit Tests**: 22/22 test (`test_system_router`, `test_usage_mcp_routers`, `test_skills_router`, `test_memory_router`, `test_office_router`, `test_chat_router`, `test_files_router`, `test_agents_router`, `test_actions_router`, `test_file_store`, `test_bridge_health`) **PASS**.

## 3. Frontend Next.js + BFF (T-050 – T-058)
- `npm run build` (`Next.js 16.5.0` + `tsc`) lulus dengan 0 error untuk semua route (`/`, `/team`, `/memory`, `/usage`, `/system`, `/api/[...path]`).
- Audit client bundle `.next/static/`: 0 kemunculan `X-Bridge-Secret`, `HERMES_BRIDGE_SECRET`, atau `tail754ac4.ts.net`.
- Seluruh halaman sudah terhubung ke API real bridge via BFF `/api/*` (tanpa data dummy).

## 4. Checklist PRD §7 (Menunggu Review Pemilik)
- [ ] Keyword routing Telegram & eskalasi Lead (butuh pengisian `OPENAI_API_KEY`, `HERMES_MODEL_DEFAULT`, `API_SERVER_KEY` di `.env` untuk uji LLM live)
- [ ] Chat grup & DM streaming web + multi-session (butuh pengisian `API_SERVER_KEY` & LLM key untuk balasan LLM live)
- [ ] Edit roster web (`ui-teams.json` + `SOUL.md` ROSTER tanpa menimpa MANUAL)
- [ ] Import/export skill `.zip` aman zip-slip + toggle ON/OFF
- [ ] Edit vault web + Syncthing + distiller malam `01-Daily`
- [ ] Halaman Usage pemantauan tanpa budget/limit (D-07)
- [ ] Confirmation gate 6 kelas D-03 & bebas konfirmasi D-04
- [ ] Failover auto-restart + watchdog Telegram + banner read-only
- [ ] Redaction end-to-end di seluruh jalur
- [ ] Penanganan konflik ETag multi-tab (`409 Conflict`)
- [ ] Stabilitas memori di bawah `MemoryMax` tanpa OOM
