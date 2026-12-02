# HERMES WORKSPACE — Task Checklist: Next.js Conversion & Design Implementation

> **Acuan Desain:** [docs/design.md](./design.md)
> **Acuan Struktur Base Template:** `index.html`, `css/`, `js/` (tetap disimpan utuh)
> **Tujuan:** Memindahkan base template ke **Next.js** sekaligus menerapkan sistem desain *Clean Swiss Editorial + Cheerful Pop* secara bertahap dan terukur.

---

## Phase 0 — Project Setup & Design Foundation
- [x] Inisialisasi proyek **Next.js (App Router + TypeScript)** tanpa merusak folder `docs/`, `template/`, dan `index.html`/`css/`/`js/`.
- [x] Konfigurasi `next/font` di `src/app/layout.tsx`:
  - [x] `Plus Jakarta Sans` (Primary Display & UI Sans)
  - [x] `Instrument Serif` (Editorial Accent / Markdown H1)
  - [x] `JetBrains Mono` (Logs, paths, tokens, `.env`, systemd)
- [x] Implementasikan seluruh CSS Custom Properties dari `docs/design.md` ke `src/app/globals.css` (`:root` Light Mode + `.theme-dark` Dark Mode).
- [x] Setup state management global (`src/context/WorkspaceContext.tsx`) yang membawa seluruh seed state dari `js/state.js` (sessions, messages, activityLog, employees, skills, vaultNotes, apiUsage, system).
- [x] Buat komponen primitif UI reusable (`src/components/ui/Primitives.tsx`):
  - [x] `SplitCtaButton` (**Split-Box Primary CTA** + springy hover easing `cubic-bezier(0.34, 2.27, 0.64, 1)`)
  - [x] `Panel` / `Subpanel` (sharp `0px` radius, flat editorial borders)
  - [x] `Badge` & `StatusDot` (bulat `50%`, dukungan animasi hover `#0038FF` ↔ `#FF77CD`)
  - [x] `ProgressBar` (solid & striped ceria)
  - [x] `Modal`, `Toast`, `AgentAvatar`, & `CobaltSquiggle`

---

## Phase 1 — App Shell, Header & Overlay Drawers
- [x] Implementasikan **Top Header Bar** persisten (`src/components/AppShell.tsx`):
  - [x] Kiri: tombol `☰` + brand `HERMES WORKSPACE` (aksen Cobalt `#0038FF`) + breadcrumb halaman aktif (`Instrument Serif`).
  - [x] Kanan: tombol `Mode: Fast/Deep`, `4.2k tok`, `VPS: OK` (dengan dot status hijau), dan `Sesi ☰` (dengan dot hover animasi).
- [x] Implementasikan **Left Overlay: Navigation Menu**:
  - [x] Daftar 5 halaman (`Workspace`, `Team & Skills`, `Memory`, `API & Usage`, `System & MCP`).
  - [x] Indikator aktif dengan aksen Cobalt `#0038FF` + *hand-drawn wavy squiggle SVG*.
- [x] Implementasikan **Right Overlay: Sessions & New Chat**:
  - [x] Tombol `+ New Session` (gaya Split-Box CTA) + daftar sesi aktif (highlight `#FEE897`).
- [x] Pastikan backdrop klik & tombol `Esc` menutup drawer dan modal dengan mulus.

---

## Phase 2 — Page #1: Workspace (40:60)
- [x] Terapkan grid responsif **40:60** (`2fr : 3fr`) yang mengisi penuh tinggi viewport (`src/components/pages/WorkspacePage.tsx`).
- [x] **Virtual Office 2.5D (Full Panel — layout tetap, hanya penerapan warna tema):**
  - [x] Porting denah 2.5D luas (`760×580`) dengan 4 ruangan + lorong tengah.
  - [x] Terapkan color-coding ruangan sesuai `docs/design.md`:
    - [x] Command Room (`#C0DEEE` / `#0038FF`)
    - [x] Dev Workspace (`#FF5F04`)
    - [x] Ops & Server Room (`#FF77CD`)
    - [x] Lounge / Rest Area (`#FEE897`)
  - [x] Porting engine **animasi jalan halus (`requestAnimationFrame` + waypoint lorong)**.
  - [x] Styling **Agent Status Popover Card** (muncul saat agen diklik, menampilkan aktivitas, tombol pindah ruangan, dan `Buka DM →`).
- [x] **Live Activity Log (Compact Dark Block):**
  - [x] Gunakan blok kontras `.theme-dark` (`#101010` bg, `#F4F4F4` text, timestamp `#FEE897`) dengan tinggi compact.
- [x] **Chat Hub:**
  - [x] Sidebar kontak/grup collapsible lewat tombol `☰` (default tertutup agar lega; melebar ke kanan saat dibuka agar nama panjang tidak terpotong).
  - [x] Lingkaran PP agen di samping setiap bubble chat dengan ring warna sesuai identitas agen.
  - [x] Kolom input `Type a message...` + tombol Split-Box `Send` rata di bagian paling bawah.

---

## Phase 3 — Page #2: Team & Skills
- [x] **Employee Studio (Dynamic Roster)** (`src/components/pages/TeamPage.tsx`):
  - [x] Header dengan toggle **`Card | List`** + tombol Split-Box `+ Add Employee` (tanpa kotak kosong `+New`).
  - [x] Kartu/baris agen dengan strip aksen warna sesuai agen + tombol `[DM →]`.
  - [x] Area daftar scrollable agar tetap rapi meski agen >7.
- [x] **Edit Profile Panel:**
  - [x] Selalu tampil: abu-abu/disabled (`#EAE9E6`) ketika belum ada agen dipilih, aktif penuh (`#FFFFFF` + border `#101010` + strip warna agen) ketika agen diklik.
  - [x] Sertakan Upload PP, Name, Handle, Model, Thinking `[ON/OFF]`, **Character Asset Selector**, SOUL Prompt, Tool checkboxes, `[Delete]`, dan Split-Box `Save & Sync SOUL.md`.
- [x] **Skill Manager:**
  - [x] Area Drag & Drop `.zip` / `SKILL.md` + `Export All .zip`.
  - [x] Daftar Installed Skills dengan dot status + toggle `[ON/OFF]` beraksen Cobalt.

---

## Phase 4 — Page #3: Memory Explorer (Obsidian)
- [x] **Memory Explorer (Kiri)** (`src/components/pages/MemoryPage.tsx`):
  - [x] Tab switcher `[ Calendar ]`, `[ Folder Tree ]`, `[ Visual Graph ]` dengan state aktif Cobalt `#0038FF`.
  - [x] Search bar + Folder Tree interaktif + Visual Graph SVG dengan node berwarna ceria.
  - [x] Widget **Calendar (Dec 2026)** di bagian bawah dengan highlight kuning `#FEE897` untuk tanggal bernote & Cobalt untuk tanggal aktif.
- [x] **Markdown Editor / Viewer (Kanan):**
  - [x] Mode `Preview` menggunakan **Editorial Serif (`Instrument Serif`)** untuk `H1` dan garis aksen kuning pada `H2`.
  - [x] Mode `Edit` menggunakan monospace editor + footer jumlah karakter & status sync.

---

## Phase 5 — Page #4: API & Usage
- [x] **Credit & Rate Limits (Kiri)** (`src/components/pages/ApiPage.tsx`):
  - [x] Kartu saldo DeepSeek API & OpenRouter API dengan *color-frame* (`#0038FF` & `#FF77CD`) dan angka tabular bold.
  - [x] Progress bar **Live Rate-Limits** dengan warna pop ceria.
  - [x] Panel **Kredit Tambahan / Token** + modal `+ Top Up Now`.
- [x] **Token Analytics & Key Vault (Kanan):**
  - [x] **Token Burn by Employee** menggunakan warna masing-masing agen (`@Dev` Orange, `@Lead` Cobalt, `@Ops` Pink).
  - [x] **API Key Vault (`~/.env`)** dengan peringatan lock, toggle `Show/Hide`, `Cancel`, dan Split-Box `Save & Sync .env`.

---

## Phase 6 — Page #5: System & MCP
- [x] **MCP Integrations & OAuth Bridge (Kiri)** (`src/components/pages/SystemPage.tsx`):
  - [x] Kartu MCP dengan strip & dot status warna (`Connected`, `Idle`, `Token Expired`), toggle `[ON/OFF]`, tombol aksi, dan modal `+ Add MCP`.
  - [x] Panel **OAuth Callback Bridge (Anti-Localhost)** dengan submit interaktif.
- [x] **VPS Health, Services & Maintenance (Kanan):**
  - [x] Bar RAM / Swap / Disk beraksen warna ceria.
  - [x] Daftar **Active Services (`systemd`)** dengan badge `[Active]` & tombol `[Restart]`.
  - [x] Panel **Maintenance** menggunakan aksen `.theme-dark` (`#101010` bg + `#FF77CD` Split-Box CTA).

---

## Phase 7 — Character Assets, Polish & Verification *(Next Milestone)*
- [ ] Integrasi asset karakter final Virtual Office 2D (Pixel Art / Chibi SVG) menggantikan placeholder orang lidi sesuai pilihan `characterAsset` di Edit Profile.
- [ ] Tambahkan animasi arah jalan (kiri/kanan/atas/bawah) sesuai vektor gerak `dx, dy` pada walking engine.
- [ ] Audit visual responsif langsung di browser (Desktop 1440px, Laptop 1280px, Tablet 960px, Mobile 390px).
- [ ] Audit kontras warna (WCAG AA) dan navigasi keyboard (`Tab`, `Enter`, `Esc`).
- [x] Verifikasi build Next.js awal: `npm run build` lolos TypeScript & static prerender tanpa error.
