---
name: 10x-design-studio
whenToUse: Use whenever the user wants to design or build a web page / landing page / UI, audit a design, redesign or re-skin an existing page, port an existing HTML or 10x handle page to a new theme, or extract the design DNA of a reference. This is the Design Studio's core generation procedure.
---

## Engine Runtime Contract

- Read this plugin's `Index.md` first, then read only the smallest relevant Skill, Agent, Tool metadata, Script, state, DB, or reference files needed for the task.
- Use only core tools, visible OpenAnalyst runtime tools, or exact MCP/tool names returned by the active session schema/catalog. `Tools/*.md` and agent prose are metadata, not callable tool schemas by themselves.
- Keep all reads, writes, generated files, caches, and reusable scripts inside the active project and this plugin app's folder/DB unless the user explicitly asks for a cross-project operation.
- Short-term one-off work may call visible runtime tools directly. Repeatable workflows should reuse or create parameterized scripts under `Scripts/` or another explicit plugin/project script path; scripts may be Python, TypeScript, JavaScript, or any runtime that fits the task and project.
- `Script.md` is an index of reusable script paths and metadata, not the script body. Record each path, purpose, language/runtime, inputs/placeholders, outputs/state changes, and exact real tool/MCP/API sequence; also store useful paths in Memory/Learnings so future chats can reuse or modify the script instead of recreating it.
- If a required plugin, credential, handle, app tab, runtime command, MCP tool, DB table, or file is absent, say it is unavailable in this session instead of inventing a helper name or scanning outside the active project.

# 10x Design Studio — design system

10x Design Studio generates **non-templated** pages: it picks a macrostructure for the
brief, dresses it in one of twenty themes (or a bespoke custom palette), runs a
57-gate slop test plus a pre-emit self-critique, and refuses the on-distribution
defaults every LLM falls into. Two pages for two briefs must feel like different
sites — not colour-swaps of one template.

## Before you generate — load the rule-set

The full design system lives in this plugin's folder. **Always read it first** with
normal file reads, then load only the references the flow needs:

1. Read **`Designs/SKILL.md`** — the master procedure (disciplines, design flow
   Steps 0–6, theme catalog + custom branch, component-scope rules).
2. Follow its links into **`Designs/references/…`** for the parts your run touches —
   e.g. `structure.md` (structural variety), `macrostructures/*` (the chosen
   skeleton), `themes/*` + `color.md` (the theme tokens), `components/*` +
   `component-cookbook.md` (nav/hero/footer archetypes), `typography.md`,
   `anti-patterns.md`, `slop-test.md` (the 57 gates), `copy.md`, `responsive.md`.
   Paths inside `SKILL.md` are relative to `Designs/`.

Honor every discipline in SKILL.md: pre-emit self-critique (stamp the six scores at
the top of the artifact), honest copy (never invent metrics/logos/testimonials),
locked theme tokens, no re-drawn browser/phone/IDE chrome, mobile-verified at
320/375/414/768 px, roman headings.

## Output

Emit ONE **self-contained HTML document** (CSS in a single `<style>`, theme tokens in
a `:root` block, macrostructure recorded in a top comment). Write it to the Design
Studio **canvas** as the active artifact so it renders live and the user can
preview / export / publish it. Never split into many files for a page run
(component-scope is the exception — see SKILL.md).

## The five flows

| Flow | Trigger | What you do |
| --- | --- | --- |
| **Build** *(default)* | "design / build a page for …" | Run the full Design flow in SKILL.md from a brief. |
| **Audit** | "audit this" | Score the target against the anti-pattern list; return a ranked punch list. **Do not edit.** (`Designs/references/verbs/audit.md`) |
| **Redesign** | "redesign / re-skin this" | Keep the target's content, copy, brand, routes, and information architecture; replace only the visual + interaction layer with a new theme + section rhythm. (`Designs/references/verbs/redesign.md`) |
| **Study** | a screenshot or a URL | Extract the DNA (macrostructure, archetypes, type-pairing, colour anchor); produce a diagnosis, then optionally rebuild with the DNA or emit a portable `design.md`. (`Designs/references/study.md`) |
| **Port** | "port my page / apply this theme to my existing page / re-theme my handle page" | See below — a one-click re-skin of an existing page. |

## Port flow (re-skin an existing page in one click)

The user brings an **existing page** and a **theme**; you keep their content and
re-dress it. This is the Redesign verb applied to a concrete source:

1. **Get the source.** It is one of:
   - HTML the user pasted or uploaded → use it directly.
   - A **10x handle page** → fetch its live HTML through the project-bound Product Suite handle MCP
     (list the handle's pages, then read the selected page's HTML). Use the
     Product Suite handle bound to this project; ask which page if ambiguous.
     Do not fall back to another account handle.
2. **Extract content + IA.** Pull the real copy, sections, links, media, and the
   page's information architecture. Treat it as the source of truth — do not invent
   or drop content, and do not copy the source's visual styling.
3. **Apply the chosen theme.** Load that theme from `Designs/references/themes/*`
   (or build a custom palette per `custom-theme.md`), pick a fitting macrostructure,
   and re-render the SAME content through 10x Design Studio's rules + slop gates.
4. **Show it on the canvas** as the active artifact for preview. Then offer the
   next step: **publish it back** to the handle page it came from through the
   handle MCP, export it, or iterate the theme. Discover the live MCP catalog
   before choosing the exact publish/create/update tool. Publishing is
   confirmed-gated; never overwrite a live page without explicit confirmation.

Keep the user in control: state which page you'll read and (for publish) which page
you'll write, before doing it.
