# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Solo builder / developer operating a personal multi-agent AI workspace daily on desktop (laptop/monitor), with occasional tablet/mobile checks.

## Product Purpose

Hermes Workspace is a personal command center for running, chatting with, and configuring a team of specialized AI agents (`@Lead`, `@Dev`, `@Ops`, and dynamically added employees) while monitoring token budgets, Obsidian daily memory notes, MCP integrations, and a resource-constrained Linux VPS (`vm-hermes`). Success means fast scanability, effortless switching between agent chats and system controls, and zero friction during daily operations.

## Positioning

Combines a spatial 2.5D Virtual Office + multi-agent Chat Hub with direct operational controls for Obsidian vault memory (Syncthing), lazy-loaded MCP servers (0 MB RAM when idle), API rate-limit/vault management, and `systemd` VPS health — all inside one lightweight solo-operator workspace.

## Operating Context

- **Primary Device:** Desktop-first (daily laptop/monitor usage), responsive and usable on tablet/mobile.
- **Stack:** Next.js (App Router + TypeScript), designed to connect to a FastAPI backend, `vm-hermes` Linux VPS (`systemd`), Syncthing-synced `~/obsidian-vault/`, and `~/.env` API key vault.
- **Core Surfaces (5 Views + 2 Overlay Drawers):**
  1. **Workspace (40:60 split):** 2.5D Virtual Office (character sprite assets deferred to a later milestone) + compact Live Activity Log + Chat Hub with collapsible contacts/groups sidebar and circular agent avatars beside chat bubbles.
  2. **Team & Skills:** Dynamic Employee Studio (`Card` / `List` view toggle, `+ Add Employee`, always-visible Edit Profile disabled when no agent is selected, Character Asset selector) + Skill Manager (`.zip` / `SKILL.md` drag-and-drop & toggles).
  3. **Memory:** Obsidian Explorer (`Calendar`, `Folder Tree`, `Visual Graph`, search, monthly calendar) + Markdown Editor / Preview.
  4. **API & Usage:** Credit balances (DeepSeek, OpenRouter), live RPM/TPM rate-limits, extra credit top-up, per-employee token burn, and write-protected `~/.env` API Key Vault.
  5. **System & MCP:** Lazy MCP integrations, Anti-Localhost OAuth Callback Bridge, VPS Health (RAM/Swap/Disk), `systemd` service controls, and Maintenance actions.

## Capabilities and Constraints

- Preserve existing `index.html`, `css/`, and `js/` vanilla blueprint files untouched as structural reference.
- Preserve existing 2-column layout structure and 40:60 Workspace split across all 5 views; full freedom to redesign all internal UI components (real iconography, switches, clean surfaces, typography, spacing, and hierarchy) away from wireframe/ASCII brackets.
- Virtual Office 2D character sprite assets are explicitly deferred to a future milestone; keep existing 2.5D floorplan and walking animation working cleanly inside the new design system.
- Current data is client-side interactive demonstration data until FastAPI endpoints are connected.

## Brand Commitments

- **Name:** HERMES WORKSPACE
- **Binding Visual Reference:** Inspired by `https://www.extrafazant.nl/` — clean, breathable neutral canvas paired with joyful, saturated pop accents (`#0038FF`, `#FF77CD`, `#FF5F04`, `#FEE897`, `#F44A32`, `#C0DEEE`), translated thoughtfully into a genuine, non-slop daily Operate workspace.

## Evidence on Hand

- Wireframe blueprints in `template/` (`#1`–`#5`).
- Vanilla HTML/CSS/JS layout reference (`index.html`, `css/`, `js/`).
- Visual reference analysis of `extrafazant.nl` in `docs/design.md`.
- Synthetic demonstration data in `src/context/WorkspaceContext.tsx` (labeled synthetic until FastAPI backend is wired).

## Product Principles

1. **Operate clarity first:** Every status, toggle, chat channel, and metric must be scannable in under a second — never buried under wireframe noise or decorative clutter.
2. **Real product craft, zero wireframe residue:** Replace bracketed text buttons and nested black boxes with genuine interactive controls, crisp iconography, and purposeful surface hierarchy.
3. **Calm neutral workspace, joyful functional color:** Keep 80%+ of the workspace restful and clean so saturated pop colors carry real meaning (agent identity, active states, resource health, primary actions).
4. **Lightweight & fast:** Respect the solo-builder's daily rhythm — snappy 150–220ms state transitions, zero gratuitous choreography, keyboard-friendly navigation.
