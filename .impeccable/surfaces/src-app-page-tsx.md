---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/globals.css","src/components/AppShell.tsx"]
---

# Surface Brief — Hermes Workspace (`src/app/page.tsx`)

- **Scope:** Full 5-view multi-agent operator workspace (`Workspace`, `Team & Skills`, `Memory`, `API & Usage`, `System & MCP`) plus Left Navigation Drawer and Right Sessions Drawer.
- **Visitor Mode:** Operate (solo builder / developer operating personal AI agents, Obsidian vault, API keys, and `vm-hermes` VPS daily; desktop-first, responsive on tablet/mobile).
- **Constraints:** Preserve existing 2-column layout structure and 40:60 Workspace split; keep `index.html`, `css/`, and `js/` untouched; keep Virtual Office 2.5D floorplan and walking engine intact (character sprite assets deferred to Phase 7).

## Direction contract

- **THESIS:** Replace wireframe boxes and ASCII bracket labels with a serene Bauhaus Atelier studio workspace where 80% breathable neutral planes (`#F5F5F7` ground, elevated `#FFFFFF` cards with hairline `1px` borders) make `extrafazant.nl`'s high-voltage pop accents (`#0038FF`, `#FF5F04`, `#FF77CD`, `#FEE897`) act purely as functional status, identity, and action signals—refusing both monochrome SaaS blandness and neon-outlined wireframe slop.
- **OWN-WORLD:** Cool studio ground `#F5F5F7`, crisp white `12px`-radius workspaces with subtle ambient depth (`0 1px 3px rgba(17,17,20,0.04)`), dark obsidian (`#141418`) compact Live Activity & Maintenance strips, `Inter` UI typography + `JetBrains Mono` strictly for metrics/logs/paths, `lucide-react` 1.75px vector icons, real sliding pill switches, and per-agent functional color identity flowing consistently across rooms, avatars, badges, and token-burn bars.
- **STORY:** A solo developer opens the workspace and immediately reads active agents across rooms, live VPS health, token burn, and team chat without decoding wireframe clutter; clicking any agent reveals live status and room-walk controls, toggling the Chat Hub sidebar switches DMs cleanly, and every control across Team, Memory, API, and System behaves like native studio software.
- **FIRST VIEWPORT:** Persistent 60px white command bar (left: menu trigger + Cobalt `H` badge + `HERMES WORKSPACE` + active breadcrumb; right: tinted status chips for Mode, Tokens, VPS OK, and dark `Sesi` button with Pink status dot) above a full-height 40:60 Workspace split—left column housing the full-height Virtual Office 2D with pastel room zones (`#EEF4FF`, `#FFF4ED`, `#FDF2FA`, `#FEFCE8`) and dark compact Live Activity console; right column housing the spacious Chat Hub with collapsible contact rail, circular colored agent avatars beside every bubble, Cobalt primary Send action pinned at the bottom.
- **FORM:** Bauhaus Atelier Modular (candidate #7 of 7 grounded directions, raised with module color-coding, flat joyful status capsules, per-agent ribbon identity, and strict 4-step tonal hierarchy), code-led with chosen sketch `.impeccable/mocks/decision/assigned.html`, `seed:934fe8a14cfbe8ff`.
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
