---
name: HERMES WORKSPACE
description: Serene Bauhaus Atelier Modular command workspace pairing 80% calm neutral planes with 20% joyful, high-voltage functional pop accents.
colors:
  cobalt: "#0038ff"
  cobalt-hover: "#002ed6"
  cobalt-tint: "#eef3ff"
  cobalt-ink: "#0032e0"
  tangerine: "#ff5f04"
  tangerine-tint: "#fff3eb"
  tangerine-ink: "#c2410c"
  pink: "#ff77cd"
  pink-tint: "#fdf2fa"
  pink-ink: "#a21c72"
  butter: "#fee897"
  butter-tint: "#fefce8"
  butter-ink: "#854d0e"
  green: "#16a34a"
  green-tint: "#f0fdf4"
  green-ink: "#15803d"
  coral: "#f44a32"
  coral-tint: "#fef2f2"
  coral-ink: "#b91c1c"
  ground: "#f5f5f7"
  surface: "#ffffff"
  surface-subtle: "#f8f8fa"
  surface-hover: "#f0f1f4"
  surface-disabled: "#f2f2f4"
  console-bg: "#141418"
  console-surface: "#1e1e24"
  console-ink: "#f4f4f6"
  console-muted: "#9898a6"
  ink: "#111114"
  ink-secondary: "#4a4a55"
  ink-muted: "#6e6e7a"
  ink-disabled: "#9b9ba6"
  line: "rgba(17, 17, 20, 0.08)"
  line-strong: "rgba(17, 17, 20, 0.14)"
  line-console: "rgba(255, 255, 255, 0.09)"
typography:
  display:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "0.94rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0em"
  code:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0em"
    fontFeature: "tnum"
rounded:
  sm: "6px"
  md: "10px"
  lg: "12px"
  bubble: "14px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.cobalt-hover}"
    textColor: "{colors.surface}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-hover}"
    textColor: "{colors.ink}"
  button-console-primary:
    backgroundColor: "{colors.pink}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "30px"
  button-console-primary-hover:
    backgroundColor: "{colors.butter}"
    textColor: "{colors.ink}"
  button-danger:
    backgroundColor: "{colors.coral-tint}"
    textColor: "{colors.coral-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "30px"
  button-danger-hover:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.surface}"
  status-chip:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "34px"
  status-chip-session:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "34px"
  status-chip-session-active:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.surface}"
  surface-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px 18px"
  console-card:
    backgroundColor: "{colors.console-bg}"
    textColor: "{colors.console-ink}"
    rounded: "{rounded.lg}"
    padding: "12px 16px"
  input-default:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  pill-cobalt:
    backgroundColor: "{colors.cobalt-tint}"
    textColor: "{colors.cobalt-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "3px 9px"
  nav-item-active:
    backgroundColor: "{colors.cobalt-tint}"
    textColor: "{colors.cobalt-ink}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
  switch-off:
    backgroundColor: "#d4d4dc"
    rounded: "{rounded.pill}"
    width: "40px"
    height: "22px"
  switch-on:
    backgroundColor: "{colors.cobalt}"
    rounded: "{rounded.pill}"
    width: "40px"
    height: "22px"
---

# Design System: HERMES WORKSPACE

## Overview

**Creative North Star: "The Bauhaus Atelier Modular"**

Hermes Workspace is built as a calm, architectural studio bench for a solo builder operating multi-agent AI teams, an Obsidian knowledge vault, API budgets, and a Linux VPS every day. Inspired by the joyful color confidence of extrafazant.nl and translated into genuine daily software, the workspace dedicates 80% of every viewport to breathable cool-neutral planes so that the remaining 20% of saturated color works strictly as functional meaning—identifying agents, illuminating active states, encoding room zones, and anchoring primary actions.

Every structural surface stays flat, quiet, and legible at a glance through a 4-step tonal hierarchy: cool studio ground, recessed neutral rails, crisp white working cards bounded by hairline borders, and deep obsidian console strips for live telemetry and maintenance actions. Interaction feedback favors snappy, restrained state shifts (140–200ms) with crisp ease-out physics rather than theatrical choreography, keeping daily multi-agent orchestration fast and fatigue-free.

This visual system explicitly rejects wireframe box clutter, ASCII bracket text controls, nested dark-bordered frames, monochrome SaaS blandness, and neon-outlined dark-mode slop.

**Key Characteristics:**
- Breathable 80/20 balance between cool studio neutrals and high-voltage functional pop accents.
- Strict 4-step tonal surface hierarchy punctuated by obsidian dark console strips for live logs and maintenance.
- Persistent color-coded agent identity flowing identically across Virtual Office rooms, circular avatars, pills, and token-burn meters.
- Clean geometric sans UI typography paired strictly with tabular monospace for logs, metrics, paths, and secrets.
- Native interactive studio controls—sliding pill switches, segmented switches, crisp 1.75–1.8px stroke vector icons, and tactile focus halos.

## Colors

A restrained architectural canvas of cool studio grays and crisp white planes gives four high-voltage Bauhaus pop accents—Cobalt, Tangerine, Pink, and Butter Yellow—unmistakable operational clarity.

### Primary
- **Electric Cobalt** (`#0038ff`): Primary brand and action signal—drives the top-bar brand mark, primary CTA buttons (`Kirim`, `Save & Sync`, `Add Employee`, `New Session`), active switches, user chat bubbles, focus rings, text selection, and `@Lead` / Command Room identity.
- **Cobalt Deep** (`#002ed6`): Hover darkening state for primary Cobalt actions.
- **Cobalt Mist** (`#eef3ff`): Soft tinted fill for active navigation rows, selected roster cards, skill upload dropzone, DeepSeek balance tile, and the Command Room floor zone.
- **Cobalt Ink** (`#0032e0`): High-contrast text pairing over Cobalt Mist backgrounds.

### Secondary
- **Vibrant Tangerine** (`#ff5f04`): Technical execution accent—identifies `@Dev`, Dev Workspace room pill, header token-count dot, API Key Vault lock icon, high-usage rate-limit bars, and RAM utilization meters.
- **Tangerine Whisper** (`#fff3eb`): Soft tinted surface for Tangerine semantic pills and Dev Workspace accents.
- **Tangerine Ink** (`#c2410c`): Accessible dark-orange text over Tangerine Whisper fills.
- **Bubblegum Pink** (`#ff77cd`): Operations and dark-console highlight—identifies `@Ops`, Ops & Server room pill, dark Session chip dot, Live Activity & Toast presence dots, Obsidian memory pill, Swap utilization meters, and dark console primary CTA buttons.
- **Pink Veil** (`#fdf2fa`): Soft tinted surface for OpenRouter balance tile, Pink semantic pills, and the Ops & Server floor zone.
- **Pink Ink** (`#a21c72`): Accessible magenta ink over Pink Veil fills.

### Tertiary
- **Butter Yellow** (`#fee897`): Warm highlight for Lounge / Rest Area room zone, populated calendar dates with Obsidian notes, dark console log timestamps, character asset pills, and console button hover fills.
- **Butter Cream** (`#fefce8`): Soft background wash for active session rows, extra credit balance strip, inline Markdown code spans, and Lounge floor zone.
- **Butter Ink** (`#854d0e`): High-contrast ochre ink over Butter Cream backgrounds.
- **Signal Green** (`#16a34a`) / **Green Mist** (`#f0fdf4`) / **Green Ink** (`#15803d`): Strictly reserved for live operational health (`VPS: OK`, `Connected`, `Active` systemd services, enabled skill dots).
- **Alert Coral** (`#f44a32`) / **Coral Mist** (`#fef2f2`) / **Coral Ink** (`#b91c1c`): Strictly reserved for destructive actions (`Delete`), `Token Expired` alerts, disabled skill dots, and critical RAM thresholds above 75%.

### Neutral
- **Studio Ground** (`#f5f5f7`): Global viewport canvas, inactive status chips, segmented tracks, meter tracks, agent chat bubbles, and key vault rows.
- **Pure Surface** (`#ffffff`): Elevated workspace cards, top command bar, floating drawers, modals, active segmented pills, and text inputs.
- **Recessed Surface** (`#f8f8fa`): Subtle secondary rails—collapsible Chat Hub channel sidebar, Virtual Office stage floor, roster tiles, Markdown editor textarea, and modal footers.
- **Hover Wash** (`#f0f1f4`): Neutral interactive hover fill for secondary buttons, status chips, icon buttons, and list rows.
- **Disabled Plane** (`#f2f2f4`): Unselected Edit Profile panel state signaling non-editable context without hiding form structure.
- **Obsidian Console** (`#141418`) & **Obsidian Slate** (`#1e1e24`): Dark contrast surface for compact Live Activity Log, System Maintenance strip, and floating toast notifications, paired with **Console Ink** (`#f4f4f6`) and **Console Muted** (`#9898a6`).
- **Carbon Ink** (`#111114`), **Slate Secondary** (`#4a4a55`), **Graphite Muted** (`#6e6e7a`), **Ash Disabled** (`#9b9ba6`): Four-step text legibility ladder.
- **Structural Hairline** (`rgba(17, 17, 20, 0.08)`), **Control Border** (`rgba(17, 17, 20, 0.14)`), **Console Hairline** (`rgba(255, 255, 255, 0.09)`): Whisper-quiet plane boundaries.

### Named Rules
**The 80/20 Signal Ratio Rule.** Keep at least 80% of every screen in neutral studio planes (`#f5f5f7`, `#ffffff`, `#f8f8fa`) and obsidian ink (`#111114`); saturated pop colors are earned exclusively by functional state, primary action, or agent identity.

**The Agent Identity Thread Rule.** Each core agent retains a single unbroken hue across the entire application—`@Lead` in Electric Cobalt (`#0038ff`), `@Dev` in Vibrant Tangerine (`#ff5f04`), and `@Ops` in Bubblegum Pink (`#ff77cd`)—connecting Virtual Office rooms, SVG agent rings, circular avatars, and token-burn bars.

**The Ink-Matched Tint Rule.** Never place white text on Bubblegum Pink (`#ff77cd`), Butter Yellow (`#fee897`), or Vibrant Tangerine (`#ff5f04`) badges and avatars; pair bright warm/pastel accents with Carbon Ink (`#111114`) and pair soft tinted washes with their dedicated dark-ink counterparts (`#0032e0`, `#c2410c`, `#a21c72`, `#854d0e`).

## Typography

**Display Font:** Inter (with `system-ui, -apple-system, sans-serif` fallback)
**Body Font:** Inter (with `system-ui, -apple-system, sans-serif` fallback)
**Label/Mono Font:** JetBrains Mono (with `ui-monospace, monospace` fallback)

**Character:** Geometric clarity meets studio precision—Inter handles every heading, navigation label, and conversational thread with tight negative display tracking, while JetBrains Mono isolates machine data, live logs, file paths, and numerical telemetry into clean tabular columns.

### Hierarchy
- **Display** (`800`, `1.75rem`, `1.15` line-height, `-0.03em` tracking, tabular numerals): Financial credit balances (`$4.21`, `$12.45`) inside API metric tiles.
- **Headline** (`800`, `1.5rem`, `1.25` line-height, `-0.025em` tracking): Top-level Markdown document `H1` headings in the Obsidian Memory preview pane.
- **Title** (`700–800`, `0.94rem`, `1.3` line-height, `-0.015em` to `-0.025em` tracking): Command bar brand mark (`HERMES WORKSPACE`), surface card titles, and modal headers.
- **Body** (`400–500`, `0.875rem` / `14px` base, `1.5` line-height): Chat messages, form inputs, prose paragraphs, and Markdown viewer body constrained to `72ch` max measure.
- **Label** (`600–700`, `0.72rem–0.82rem`, `1.3` line-height): Status chips, tinted semantic pills, button labels, form field labels, and drawer section headers.
- **Code / Telemetry** (`500–700`, `0.72rem–0.84rem`, `1.5–1.6` line-height, tabular numerals): Live Activity Log entries, token counts, RPM/TPM metrics, model identifiers, `systemd` service names, `.env` vault keys, and Markdown raw editor text.

### Named Rules
**The Tabular Telemetry Rule.** Every numeric counter, currency balance, percentage, calendar date, and live log timestamp must use tabular numerals so updating values never jitter horizontally.

**The Mono-For-Machines Rule.** Reserve JetBrains Mono strictly for machine artifacts—logs, file paths, environment variables, model slugs, token metrics, and raw Markdown editing—never for navigation labels or conversational prose.

## Layout

The application runs inside a full-height (`100vh`) locked app shell consisting of a persistent `60px` white top command bar (`0 20px` horizontal padding) above a scrollable main viewport (`16px 20px` padding). Navigation and chat session management live inside `280px`-wide floating overlay drawers inset `12px` from the left or right viewport edges, leaving 100% of the canvas unobstructed during daily work.

Every view preserves a disciplined 2-column CSS Grid with a `16px` column gap and `14px` vertical stack spacing between stacked cards:
- **Workspace:** Locked 40:60 desktop split (`minmax(300px, 2fr) minmax(0, 3fr)`, minimum height `540px`) pairing the full-height Virtual Office 2D + compact Obsidian Live Activity Log on the left with the Chat Hub (including a `224px` collapsible channel sidebar) on the right.
- **Team & Skills:** Weighted asymmetric split (`minmax(0, 1.55fr) minmax(300px, 1fr)`) giving Employee Studio room for its card/list roster and inline Edit Profile section alongside the Skill Manager.
- **Memory:** Explorer-to-document split (`minmax(280px, 0.9fr) minmax(0, 1.7fr)`) pairing the Obsidian Explorer and monthly 7-column calendar with the `72ch`-measured Markdown viewer/editor.
- **API & Usage / System & MCP:** Balanced equal 2-column grids (`repeat(2, minmax(0, 1fr))`) aligning paired operational modules.

Spacing follows a clean modular rhythm (`4px`, `8px`, `12px`, `16px`, `20px`, `24px`), with card headers padded at `14px 18px` and card bodies at `16px 18px`.

**Responsive Behavior:**
- **Tablet & Narrow Desktop (`<= 960px`):** All 2-column page grids collapse smoothly to a single `1fr` vertical flow with natural height, and secondary header status chips tighten to `0 9px` padding (`0.76rem`).
- **Mobile (`<= 640px`):** Top command bar compacts to `0 10px` padding, secondary header chips (`Demo` badge, token count, VPS status) hide cleanly to preserve brand + Mode + Sessions controls, page padding tightens to `12px`, collapsible chat rail narrows to `175px`, and nested editor/balance grids stack to `1fr`.

## Elevation & Depth

Hermes Workspace uses a quiet hybrid of **4-step tonal plane layering** and **whisper-subtle ambient shadows**. Depth is established primarily by placing Pure Surface (`#ffffff`) cards and Obsidian Console (`#141418`) strips onto Studio Ground (`#f5f5f7`), separated by translucent `1px` hairlines (`rgba(17, 17, 20, 0.08)`). Drop shadows never compete visually with content; they stay nearly imperceptible at rest and intensify only on genuine floating overlays.

### Shadow Vocabulary
- **Resting Card (`card`)** (`box-shadow: 0 1px 2px rgba(17, 17, 20, 0.04), 0 1px 3px rgba(17, 17, 20, 0.03)`): Applied to primary workspace cards, dark console cards, the Virtual Office dock, and hovered roster tiles.
- **Floating Overlay (`float`)** (`box-shadow: 0 10px 30px rgba(17, 17, 20, 0.12), 0 2px 8px rgba(17, 17, 20, 0.06)`): Reserved strictly for elements above the page plane—overlay drawers, modal dialogs, the Virtual Office agent status popover, and toast notifications (paired with a `rgba(17, 17, 20, 0.22–0.38)` blurred `2px` backdrop for drawers/modals).
- **Active Segment Lift (`segmented-active`)** (`box-shadow: 0 1px 2px rgba(17, 17, 20, 0.08)`): Micro-elevation distinguishing the selected white tab inside recessed segmented tracks and active chat channel buttons.
- **Cobalt Focus Halo (`focus-ring`)** (`box-shadow: 0 0 0 3px rgba(0, 56, 255, 0.12)`): Applied alongside a `#0038ff` border on focused inputs, textareas, and selects; keyboard focus on buttons uses `outline: 2px solid #0038ff; outline-offset: 2px`.

### Named Rules
**The Single-Plane Card Rule.** Never nest bordered cards inside cards; separate sub-regions inside a single workspace card with clean `1px` hairline top dividers (`rgba(17, 17, 20, 0.08)`) or soft tinted planes.

**The Obsidian Anchor Rule.** Use the dark Obsidian Console surface (`#141418`) sparingly—strictly for live streaming telemetry, system maintenance strips, and ephemeral toasts—so its high contrast anchors the viewport without turning the studio into a dark theme.

## Shapes

The form language balances soft architectural geometry with crisp circular identity cues, abandoning both brutalist `0px` wireframes and overly squishy consumer bubbles.

- **Corner Radius Scale:** Tight small corners (`6px`) for calendar day tiles, inline activity blocks, and brand button hit areas; medium studio corners (`10px`) for buttons, inputs, status chips, segmented tracks, navigation items, metric tiles, and toasts; generous container corners (`12px`) for workspace cards, console strips, floating drawers, modals, and agent popovers; directional chat bubbles (`14px` with a `4px` pinched bottom corner toward the speaker); and full-round circles/pills (`9999px`) for avatars, sliding toggle switches, status pills, meter bars, and `8px` presence dots.
- **Stroke & Border Language:** Structural boundaries use `1px solid rgba(17, 17, 20, 0.08)`, interactive controls step up to `1px solid rgba(17, 17, 20, 0.14)` (`rgba(17, 17, 20, 0.26)` on hover), and the drag-and-drop skill zone uses a `1.5px dashed rgba(0, 56, 255, 0.35)` Cobalt outline that shifts to Tangerine on drag-over.
- **Iconography:** Crisp vector line icons sized `12px–17px` (`22px` in dropzones) with consistent `1.75–2px` stroke weight; no emoji chrome or ASCII text symbols.

## Components

Every component is designed to feel like calm, tactile native studio software—quiet at rest, immediately legible in state, and crisp on interaction.

### Buttons
Tactile, compact action triggers with subtle press compression (`scale(0.985)` on `:active`).
- **Shape:** Medium studio corners (`10px` radius default, `8px` for compact `30px`-tall small variant).
- **Primary:** Electric Cobalt (`#0038ff`) background with crisp white ink (`#ffffff`), `36px` height, `0 14px` padding (`40px` height and `0 18px` padding in the chat composer).
- **Hover / Focus:** Primary deepens to Cobalt Deep (`#002ed6`) over `140ms`; keyboard focus shows a `2px` Cobalt outline offset `2px`. Disabled state drops to `48%` opacity.
- **Secondary / Ghost / Danger / Console:** Secondary uses Pure Surface (`#ffffff`) with Control Border (`rgba(17, 17, 20, 0.14)`) hovering to Hover Wash (`#f0f1f4`); Ghost is transparent hovering to Studio Ground (`#f5f5f7`); Danger pairs Coral Mist (`#fef2f2`) and Coral Ink (`#b91c1c`), inverting to solid Alert Coral (`#f44a32`) with white ink on hover; Console Primary uses Bubblegum Pink (`#ff77cd`) with Carbon Ink (`#111114`), shifting to Butter Yellow (`#fee897`) on hover; Console Ghost uses Obsidian Slate (`#1e1e24`) with Console Hairline. Icon buttons are `34px × 34px` (`30px` small) Studio Ground squares (`10px` radius).

### Chips & Semantic Pills
Compact, color-coded status capsules that communicate live telemetry in a single glance.
- **Header Status Chips:** `34px` height, `0 12px` padding, `10px` radius on Studio Ground (`#f5f5f7`), each pairing an `8px` circular presence dot (which scales to `1.22` on chip hover) with crisp `600`-weight status text. The Sessions trigger inverts to Carbon Ink (`#111114`) with a Pink dot and turns Electric Cobalt (`#0038ff`) when the drawer is open.
- **Semantic Pills:** Full-round (`9999px`) `3px 9px` badges at `0.72rem` bold (`700`) using matched tint-and-ink pairs (`Cobalt`, `Tangerine`, `Pink`, `Butter`, `Green`, `Coral`, `Neutral`) to display mode, health, asset IDs, and counts.

### Cards / Containers
Clean, un-nested rectangular workspaces framed by whisper-quiet hairlines.
- **Corner Style:** Generous container corners (`12px` radius).
- **Background:** Pure Surface (`#ffffff`) for primary cards and modals; Obsidian Console (`#141418`) for Live Activity Log and Maintenance strips; Cobalt Mist (`#eef3ff`) and Pink Veil (`#fdf2fa`) for `10px`-radius API balance metric tiles.
- **Shadow Strategy:** Resting card shadow on workspace and console cards; Floating overlay shadow on modals (`440px` max width) and floating drawers.
- **Border:** `1px solid rgba(17, 17, 20, 0.08)` with matching internal `1px` header/section dividers.
- **Internal Padding:** `14px 18px` headers, `16px 18px` bodies and sections, `12px 16px` dark console strips.

### Inputs / Fields
Crisp, distraction-free form controls with unmistakable Cobalt focus feedback.
- **Style:** Pure Surface (`#ffffff`) fill, `1px solid rgba(17, 17, 20, 0.14)` border, `10px` radius, `8px 12px` padding, `0.86rem` text, Cobalt text caret. Search inputs embed a `15px` muted leading icon with `34px` left text inset.
- **Focus:** Border shifts to Electric Cobalt (`#0038ff`) with a `3px` soft Cobalt halo (`rgba(0, 56, 255, 0.12)`).
- **Disabled:** Inside the unselected Edit Profile section, container shifts to Disabled Plane (`#f2f2f4`) and inputs soften to `#ececef` with Ash Disabled ink (`#9b9ba6`).
- **Sliding Toggle Switch:** `40px × 22px` full-round pill track (`#d4d4dc` off, `#0038ff` on) housing an `18px` white circular thumb gliding `18px` with `180ms` ease-out motion.
- **Segmented Control:** Studio Ground (`#f5f5f7`) `10px`-radius tray with `3px` padding and `30px`-tall `7px`-radius tabs; active tab lifts onto Pure Surface (`#ffffff`) with micro-shadow and `700`-weight Carbon Ink.

### Navigation
Minimal chrome keeping the full canvas focused on daily operations.
- **Persistent Command Bar:** `60px` white top bar with hairline bottom border; left side houses the menu trigger, `24px × 24px` Cobalt rounded-square (`7px`) `H` brand mark, `HERMES WORKSPACE` wordmark, slash breadcrumb for sub-views, and `Demo` pill; right side houses interactive status chips.
- **Overlay Drawers:** Floating `280px` left Navigation drawer and right Sessions drawer (`12px` inset, `12px` radius, floating shadow, `Escape` and backdrop dismiss). Active navigation items highlight in Cobalt Mist (`#eef3ff`) with Cobalt Ink (`#0032e0`) and a `7px` page-accent dot; active sessions highlight in Butter Cream (`#fefce8`) with a checkmark.
- **Collapsible Chat Channel Rail:** Slides cleanly between `0px` and `224px` (`200ms` ease-out) inside the Chat Hub on Recessed Surface (`#f8f8fa`).

### Virtual Office 2D & Chat Hub
The signature spatial-plus-conversational command surface on the primary Workspace view.
- **Virtual Office 2D:** Scaled `640 × 580` 2.5D architectural floorplan over a subtle `24px` floor grid, dividing four pastel room zones—Command Room (`#eef3ff`), Dev Workspace (`#fff4ed`), Ops & Server (`#fdf2fa`), and Lounge (`#fefce8`)—by extruded neutral walls and high-contrast room label pills. Agents appear with color-ringed SVG heads, readable `92%`-white label pills, an interactive bottom Agent Presence Dock, and a floating Agent Status Popover with direct room-walk and DM actions.
- **Chat Hub:** Directional bubbles (`14px` radius, `4px` pinched corner) pairing Studio Ground (`#f5f5f7`) agent messages and Electric Cobalt (`#0038ff`) user messages alongside `28px` circular agent avatars color-matched to each agent's identity.

## Do's and Don'ts

### Do:
- **Do** preserve the 80/20 Signal Ratio by keeping workspace backgrounds in `#f5f5f7` and `#ffffff` and reserving saturated accents strictly for actions, agent identity, and status.
- **Do** maintain each agent's exact color thread (`#0038ff` for `@Lead`, `#ff5f04` for `@Dev`, `#ff77cd` for `@Ops`) across avatars, Virtual Office markers, and token-burn bars.
- **Do** use clean `1px` hairline dividers (`rgba(17, 17, 20, 0.08)`) to separate sections inside a card rather than nesting boxed cards inside cards.
- **Do** apply tabular numerals (`tabular-nums`) and JetBrains Mono to every log line, metric bar readout, file path, `.env` key, and token counter.
- **Do** pair bright warm/pastel fills (`#ff77cd`, `#fee897`, `#ff5f04`) with dark Carbon Ink (`#111114`), and pair tinted pill backgrounds with their darker semantic ink tokens for WCAG AA legibility.
- **Do** keep motion crisp and functional (`140–200ms` with `cubic-bezier(0.22, 1, 0.36, 1)` ease-out) across drawers, switches, meters, and hover shifts.

### Don't:
- **Don't** reintroduce wireframe aesthetics—no thick black borders around standard panels, no ASCII bracket labels (`[ON]`, `[Send]`), and no nested double-framed boxes.
- **Don't** apply heavy diffuse drop shadows to resting cards; keep shadows whisper-quiet at rest and reserve floating depth strictly for drawers, modals, popovers, and toasts.
- **Don't** use JetBrains Mono for body prose, navigation items, or chat messages, and don't introduce serif display fonts that break the clean Bauhaus geometric voice.
- **Don't** flood large card backgrounds with saturated Cobalt, Tangerine, or Pink—use their soft tint counterparts (`#eef3ff`, `#fff3eb`, `#fdf2fa`, `#fefce8`) whenever coloring a larger surface area.
- **Don't** render white text directly on Bubblegum Pink (`#ff77cd`), Butter Yellow (`#fee897`), or Vibrant Tangerine (`#ff5f04`) labels or avatars.
- **Don't** hide the Edit Profile panel when no employee is selected; keep its structure visible in the `#f2f2f4` disabled plane so layout geometry never jumps.
