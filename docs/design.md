# HERMES WORKSPACE — Design System Specification

> **Design Reference:** [extrafazant.nl](https://www.extrafazant.nl/)
> **Aesthetic Direction:** *Clean Swiss Editorial + Cheerful High-Voltage Pop*
> **Core Principle:** **80% Neutral Restraint, 20% Cheerful Pop Color** — ruang kerja yang bersih, lapang, dan tajam secara arsitektural, tetapi tetap terasa hidup, ceria, dan penuh karakter melalui aksen warna saturasi tinggi dan sentuhan mikro yang playful.

---

## 1. Filosofi Desain

1. **Bersih & Lapang (80% Netral):**
   Canvas utama menggunakan off-white lembut (`#F4F4F4`) dengan permukaan panel putih bersih (`#FFFFFF`) dan tinta hitam pekat (`#101010`). Tidak ada gradien berlapis atau bayangan gelap yang membuat UI terasa berat.
2. **Ceria & Berwarna (20% Pop Accents):**
   Warna aksen jenuh — **Electric Cobalt (`#0038FF`)**, **Bubblegum Pink (`#FF77CD`)**, **Vibrant Tangerine (`#FF5F04`)**, **Butter Yellow (`#FEE897`)**, **Coral Red (`#F44A32`)**, dan **Sky Pastel (`#C0DEEE`)** — dipakai secara terarah untuk CTA utama, identitas tiap agen AI, status aktif, progress bar, dan aksen ruangan di Virtual Office 2.5D.
3. **Ketajaman Arsitektural + Sentuhan Humanis:**
   - Elemen struktural (panel, tombol, input, kartu, drawer) menggunakan sudut **tajam (`0px`)** atau **micro-sharp (`2px`)** dengan garis tepi tegas.
   - Elemen organik/status (avatar PP agen, titik indikator status online, badge notifikasi) menggunakan bentuk **lingkaran penuh (`50%`)**.
   - Interaksi tombol & transisi memakai kurva pegas (*springy overshoot*) agar terasa lincah dan menyenangkan.

---

## 2. Color Palette & Design Tokens

### 2.1 Core Neutral Swatches
| Token | Hex | Fungsi |
| :--- | :--- | :--- |
| `--swatch-off-white` | `#F4F4F4` | Canvas latar utama (Light Mode), teks utama di Dark Section |
| `--swatch-white` | `#FFFFFF` | Permukaan panel, header, kartu, input, teks di atas tombol biru |
| `--swatch-black` | `#101010` | Tinta utama (heading, body), border tegas, latar Dark Mode / blok aksen gelap |
| `--swatch-ink-muted` | `#606268` | Teks sekunder, metadata, timestamp, placeholder |
| `--swatch-border-subtle` | `#E2E2E2` | Divider halus, grid lantai Virtual Office, border nonaktif |
| `--swatch-surface-disabled` | `#EAE9E6` | State nonaktif (misal: Edit Profile saat belum ada agen dipilih) |

### 2.2 Cheerful Pop Accents
| Token | Hex | Nama | Fungsi di Hermes Workspace |
| :--- | :--- | :--- | :--- |
| `--swatch-blue` | `#0038FF` | **Electric Cobalt** | Aksen utama Light Mode: CTA utama, nav aktif, brand mark, agen `@Lead` |
| `--swatch-pink` | `#FF77CD` | **Bubblegum Pink** | Aksen utama Dark Mode / secondary pop: agen `@Ops`, highlight kreatif, hover dot |
| `--swatch-orange` | `#FF5F04` | **Vibrant Tangerine** | Aksen energi & teknis: agen `@Dev`, tombol aksi penting, progress highlight |
| `--swatch-yellow` | `#FEE897` | **Butter Yellow** | Aksen hangat/pastel: zona Lounge Virtual Office, highlight catatan, badge info |
| `--swatch-coral` | `#F44A32` | **Coral Red** | Peringatan kritis, tombol `[Delete]`, status `Token Expired` / error |
| `--swatch-sky` | `#C0DEEE` | **Sky Pastel** | Aksen lembut: zona Command/Info, badge non-kritis, hover lembut |
| `--swatch-mint` | `#16A34A` | **Fresh Green** *(utility)* | Status kesehatan sistem (`VPS: OK`, `[Active]`, `Connected`) |

### 2.3 Semantic Dual-Theme Mapping
| Semantic Token | Light Mode (Default) | Dark Mode (`.theme-dark`) |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F4F4F4` | `#101010` |
| `--bg-surface` | `#FFFFFF` | `#181818` |
| `--text-primary` | `#101010` | `#F4F4F4` |
| `--text-muted` | `#606268` | `#A1A1AA` |
| `--border-strong` | `#101010` | `#F4F4F4` |
| `--border-hairline` | `#E2E2E2` | `rgba(244, 244, 244, 0.2)` |
| `--accent-primary` | `#0038FF` (Cobalt) | `#FF77CD` (Pink) |
| `--accent-primary-ink` | `#FFFFFF` | `#101010` |
| `--selection-bg` | `#0038FF` | `#FF77CD` |

### 2.4 Color-Coding Agen & Ruangan (Virtual Office + Chat Hub)
- **`@Lead` (Coordinator)** → `#0038FF` (Cobalt) · Ruangan: *Command Room* (aksen `#C0DEEE` / `#0038FF`)
- **`@Dev` (Code & Git)** → `#FF5F04` (Tangerine) · Ruangan: *Dev Workspace* (aksen `#FF5F04`)
- **`@Ops` (Obsidian & Server)** → `#FF77CD` (Pink) · Ruangan: *Ops & Server Room* (aksen `#FF77CD`)
- **Agen Tambahan / Idle** → `#FEE897` (Butter Yellow) · Ruangan: *Lounge / Rest Area* (aksen `#FEE897`)

---

## 3. Typography System

Mengadaptasi kontras editorial khas Extrafazant (**Grotesque Sans ketat + Editorial Serif tinggi**) agar cocok untuk aplikasi dashboard modern (menggunakan Google Fonts / `next/font` yang bebas lisensi):

| Peran | Font Stack (Next.js / `next/font`) | Karakteristik |
| :--- | :--- | :--- |
| **Display & UI Sans** | `Plus Jakarta Sans` atau `Inter` *(pengganti Helvetica Now)* | Tegas, bersih, geometris. Heading uppercase dengan tracking ketat (`-0.02em` s.d. `-0.03em`). |
| **Editorial Serif Accent** | `Instrument Serif` atau `Newsreader` *(pengganti Serrif Subset)* | Dipakai hemat sebagai pemanis: sub-label halaman, judul catatan Markdown (`H1`), atau kata aksen pada empty state. |
| **Technical Monospace** | `JetBrains Mono` | Live Activity Log, jumlah token, nama service `systemd`, file path Obsidian, dan `.env` API Key Vault. |

### Skala Tipografi Aplikasi
| Level | Ukuran | Weight | Line Height | Letter Spacing | Transform |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Brand Title** | `16px` (`1rem`) | `800` | `1.1` | `-0.02em` | `UPPERCASE` |
| **Page / Panel Title** | `18px–20px` | `700` | `1.15` | `-0.02em` | `UPPERCASE` / Title |
| **Editorial Accent (`H1` Note)** | `28px–32px` | `400–500` | `1.1` | `-0.01em` | Sentence case (`Serif`) |
| **KPI / Balance Figure** | `28px–32px` | `800` | `1.0` | `-0.03em` | Tabular nums |
| **Body / Chat Text** | `14px–15px` | `500` | `1.45` | `-0.015em` | Sentence case |
| **Label / Metadata / Badge** | `11px–12px` | `600–700` | `1.25` | `0.02em` | `UPPERCASE` untuk eyebrow |

---

## 4. Layout, Spacing, Borders & Elevation

- **Spacing Scale (Modular 8px):** `4px`, `8px`, `12px`, `16px`, `24px`, `32px`.
- **Border Radius:**
  - **Panels, Cards, Inputs, Buttons, Drawers:** `0px` (sharp architectural) — memberi kesan editorial modern dan sangat bersih.
  - **Avatars (PP Agen), Status Dots, Indicator Badges:** `9999px` / `50%` (kontras geometris yang playful).
- **Elevation (Flat Editorial):**
  - Tidak memakai *heavy drop shadows* pada panel standar.
  - Hierarki kedalaman dibentuk lewat kontras permukaan (`#FFFFFF` di atas `#F4F4F4`) + garis tepi tegas (`1.5px solid #101010` untuk elemen utama/interaktif, `1px solid #E2E2E2` untuk pemisah internal).
  - Overlay Drawer & Popover Card agen boleh memakai offset border tegas atau shadow mikro (`0 4px 16px rgba(16, 16, 16, 0.12)`).

---

## 5. Signature Components & Micro-Interactions

### 5.1 Header Bar & Animated Status Dots
- Latar `#FFFFFF` dengan garis bawah `1.5px solid #101010`.
- Brand `HERMES WORKSPACE` memakai aksen Cobalt `#0038FF` (atau garis bawah bergelombang *hand-drawn squiggle* di menu aktif pada Left Navigation Drawer).
- Pill/tombol kanan (`Mode: Fast/Deep`, `4.2k tok`, `VPS: OK`, `Sesi ☰`) berbentuk kotak tajam (`0px`) dengan **dot indikator `8px` bulat** yang berubah warna saat hover (`#0038FF` ↔ `#FF77CD`).

### 5.2 Split-Box Primary CTA Button *(Signature Extrafazant)*
- Tombol aksi utama (`Send`, `Save & Sync SOUL.md`, `+ Add Employee`, `Save & Sync .env`) memakai gaya kotak tajam `#0038FF` dengan teks `#FFFFFF` (di dark mode: `#FF77CD` dengan teks `#101010`).
- Untuk aksi penting, gunakan **split-box** (ikon panah `→` / `+` di kotak kiri + label uppercase di kotak kanan dipisahkan celah `2px`).
- **Motion:** transisi hover springy `transition: transform 0.22s cubic-bezier(0.34, 2.27, 0.64, 1), background-color 0.15s ease`.

### 5.3 Penerapan per Halaman
1. **#1 Workspace (40:60):**
   - **Virtual Office 2.5D:** Lantai off-white `#F4F4F4` dengan grid tipis `#E2E2E2`, dinding 2.5D netral `#FFFFFF`/`#E2E2E2`, aksen karpet/furnitur berwarna ceria per ruangan (`#C0DEEE`, `#FF5F04`, `#FF77CD`, `#FEE897`). Popover card agen berbingkai tebal `2px solid #101010` dengan strip warna sesuai agen.
   - **Live Activity Log:** Panel compact latar `#101010` dengan teks `#F4F4F4` dan timestamp `#FF77CD` / `#FEE897` (menciptakan ritme kontras light/dark khas Extrafazant!).
   - **Chat Hub:** Sidebar kontak collapsible `☰`, lingkaran PP agen ber-ring warna sesuai identitas agen, bubble user beraksen `#0038FF` atau `#F4F4F4` + border tegas, input bar rata bawah.
2. **#2 Team & Skills:**
   - Toggle `Card | List` tajam (`0px`) dengan state aktif `#101010` / `#0038FF`.
   - Kartu agen memiliki *top color bar* `4px` sesuai warna agennya.
   - Panel **Edit Profile** selalu tampil: abu-abu redup (`#EAE9E6`, border `#D4D4D8`) saat belum ada agen dipilih, dan langsung menyala putih bersih `#FFFFFF` + border `#101010` saat agen diklik.
3. **#3 Memory Explorer:**
   - File aktif pada Folder Tree ditandai blok `#0038FF` teks `#FFFFFF`.
   - Markdown Preview memakai **Editorial Serif** untuk `H1` dan garis aksen tipis agar terasa seperti majalah/jurnal digital yang bersih.
4. **#4 API & Usage:**
   - Kartu saldo DeepSeek & OpenRouter menggunakan aksen *color-frame* (strip kiri/atas `#0038FF` & `#FF77CD`).
   - Progress bar Rate-Limits & Token Burn memakai warna solid/striped ceria (`#0038FF`, `#FF5F04`, `#FF77CD`) di dalam track tajam `0px`.
5. **#5 System & MCP:**
   - Status MCP memakai dot indikator warna (`#16A34A` Connected, `#FEE897` Idle, `#F44A32` Expired).
   - Panel **Maintenance** bisa memakai blok gelap `.theme-dark` (`#101010` bg + `#FF77CD` accent CTA) sebagai penyeimbang visual di bagian bawah kanan.

---

## 6. CSS Custom Properties (Siap Pakai untuk Next.js `globals.css`)

```css
:root {
  /* Core Neutrals */
  --swatch-off-white: #f4f4f4;
  --swatch-white: #ffffff;
  --swatch-black: #101010;
  --swatch-ink-muted: #606268;
  --swatch-border-subtle: #e2e2e2;
  --swatch-surface-disabled: #eae9e6;

  /* Cheerful Pop Accents */
  --swatch-blue: #0038ff;
  --swatch-pink: #ff77cd;
  --swatch-orange: #ff5f04;
  --swatch-yellow: #fee897;
  --swatch-coral: #f44a32;
  --swatch-sky: #c0deee;
  --swatch-green: #16a34a;

  /* Semantic Light Theme */
  --bg-canvas: var(--swatch-off-white);
  --bg-surface: var(--swatch-white);
  --text-primary: var(--swatch-black);
  --text-muted: var(--swatch-ink-muted);
  --border-strong: var(--swatch-black);
  --border-subtle: var(--swatch-border-subtle);
  --accent-primary: var(--swatch-blue);
  --accent-primary-ink: var(--swatch-white);

  /* Geometry & Motion */
  --radius-sharp: 0px;
  --radius-round: 9999px;
  --ease-spring: cubic-bezier(0.34, 2.27, 0.64, 1);
  --ease-smooth: cubic-bezier(0.32, 0.72, 0, 1);
}

.theme-dark {
  --bg-canvas: var(--swatch-black);
  --bg-surface: #181818;
  --text-primary: var(--swatch-off-white);
  --text-muted: #a1a1aa;
  --border-strong: var(--swatch-off-white);
  --border-subtle: rgba(244, 244, 244, 0.2);
  --accent-primary: var(--swatch-pink);
  --accent-primary-ink: var(--swatch-black);
}
```
