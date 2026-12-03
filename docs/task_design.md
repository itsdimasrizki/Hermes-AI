# HERMES WORKSPACE — Task Checklist: Next.js Conversion & Bauhaus Atelier Modular Redesign

> **Acuan Desain:** [docs/design.md](./design.md) · Sidecar: `.impeccable/design.json`
> **Acuan Produk:** [PRODUCT.md](../PRODUCT.md)
> **Base Template Awal:** `index.html`, `css/`, `js/` (disimpan utuh tanpa dihapus)

---

## Phase 0 — Foundation & Bauhaus Atelier Modular Design System
- [x] Inisialisasi proyek **Next.js (App Router + TypeScript)** + `lucide-react` tanpa merusak `index.html`, `css/`, `js/`, `docs/`, dan `template/`.
- [x] Konfigurasi variable fonts (`Inter` + `JetBrains Mono`) di `src/app/layout.tsx`.
- [x] Implementasikan sistem desain **Bauhaus Atelier Modular** di `src/app/globals.css` (80% netral `#F5F5F7` / `#FFFFFF` + 20% warna fungsional `#0038FF`, `#FF5F04`, `#FF77CD`, `#FEE897`, `#16A34A`, `#F44A32`; zero kotak wireframe/nested cards; browser surfaces bertema).
- [x] Global state management (`src/context/WorkspaceContext.tsx`) dengan tanda eksplisit `IS_SYNTHETIC_DEMO_DATA = true`.
- [x] Komponen UI primitif modern (`src/components/ui/Primitives.tsx`): `Switch` asli (`role="switch"`), `AgentAvatar` dengan kontras WCAG AA, dan `Modal`.

---

## Phase 1 — App Shell, Persistent Command Bar & Overlay Drawers
- [x] Top Command Bar 60px (`src/components/AppShell.tsx`): brand Cobalt `H` + `HERMES WORKSPACE` + badge `Demo`, status chips (`Mode`, `tok`, `VPS: OK`) dengan presence dot berwarna, dan tombol gelap `Sesi` ber-dot Pink.
- [x] Left Overlay Navigation Menu dengan ikon `lucide-react` & indikator warna aktif.
- [x] Right Overlay Sessions & New Chat dengan tombol primary Cobalt `New Session` + daftar sesi aktif.
- [x] Dukungan backdrop klik & shortcut `Esc` untuk semua drawer & modal.

---

## Phase 2 — Page #1: Workspace (40:60)
- [x] Grid 40:60 penuh tinggi viewport (`src/components/pages/WorkspacePage.tsx`).
- [x] **Virtual Office 2D (`640×580` full-fit):** 4 zona pastel lembut + label ruangan kontras WCAG AA + label agen berlatar putih bersih bebas tabrakan meja + walking engine + **Bottom Agent Presence Dock** + floating Status Popover Card.
- [x] **Live Activity Log:** konsol obsidian gelap (`#141418`) compact dengan timestamp Butter Yellow (`#FEE897`) tanpa teks terpotong di desktop maupun mobile.
- [x] **Chat Hub:** sidebar kontak/grup collapsible (`PanelLeft`), lingkaran PP berwarna di samping setiap bubble chat, bubble user Cobalt dengan metadata kontras tinggi, dan input bar rata bawah.

---

## Phase 3 — Page #2: Team & Skills
- [x] **Employee Studio (`src/components/pages/TeamPage.tsx`):** Segmented toggle `Card | List`, tombol primary `Add Employee` (tanpa kotak `+New`), roster scrollable.
- [x] **Edit Profile:** selalu tampil (abu-abu/disabled saat belum ada agen dipilih; aktif saat agen diklik) dengan `Upload PP`, sliding `Switch` untuk Thinking Mode, **Character Asset Selector**, SOUL Prompt, tool checkboxes, dan tombol aksi modern.
- [x] **Skill Manager:** Drag & Drop zone berikon, daftar skills dengan presence dot, tombol `.zip`, dan sliding `Switch`.

---

## Phase 4 — Page #3: Memory Explorer (Obsidian)
- [x] **Memory Explorer (`src/components/pages/MemoryPage.tsx`):** Segmented control `Calendar | Tree | Graph`, search input berikon, Folder Tree modern, Visual Graph berwarna, dan widget kalender December 2026 dengan highlight Butter Yellow & Cobalt.
- [x] **Markdown Editor / Viewer:** Segmented `Edit | Preview`, tipografi reading measure `72ch`, dan tombol `Save & Sync`.

---

## Phase 5 — Page #4: API & Usage
- [x] **Credit & Rate Limits (`src/components/pages/ApiPage.tsx`):** Tinted metric tiles Cobalt & Pink (dengan teks sekunder bertinta hue yang kontras), meter bar halus `8px`, dan strip Butter Yellow `Kredit Tambahan` + modal Top Up.
- [x] **Token Analytics & Key Vault:** Token Burn per employee (`@Dev`, `@Lead`, `@Ops`) + `~/.env` Key Vault dengan `Eye`/`EyeOff` & `Save & Sync .env`.

---

## Phase 6 — Page #5: System & MCP
- [x] **MCP Integrations & OAuth Bridge (`src/components/pages/SystemPage.tsx`):** Daftar bersih berpemisah hairline dengan status dot/pill warna, tombol aksi berikon, sliding `Switch`, modal `Add MCP`, dan `OAuth Callback Bridge`.
- [x] **VPS Health, Services & Dark Maintenance Console:** Meter bar RAM/Swap/Disk, daftar `systemd` dengan tombol `Restart`, dan strip Maintenance gelap (`#141418`) dengan CTA Pink `#FF77CD`.

---

## Phase 7 — Verification, Documentation & Next Milestone
- [x] `npm run build` & `impeccable detect --json` lolos dengan **0 error & 0 temuan**.
- [x] Inspeksi visual desktop (`1440×900`) & mobile (`390×844`) + **Impeccable Finish Review Verdict Pass: `ship`** (6/6 temuan teratasi tanpa regresi).
- [x] Sinkronisasi dokumentasi sistem desain: [docs/design.md](./design.md) & `.impeccable/design.json`.
- [ ] *(Next Milestone)* Integrasi asset karakter final Virtual Office 2D (Pixel Art / Chibi SVG) menggantikan orang lidi + animasi 4-arah jalan sesuai pilihan `characterAsset`.
- [ ] *(Next Milestone)* Koneksi data real ke backend FastAPI + VPS `vm-hermes` (menggantikan flag `IS_SYNTHETIC_DEMO_DATA`).
