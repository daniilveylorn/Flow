# Flow agent instructions

## Objective
Build Flow from the ground up: a clean, minimal, dark visual workspace for personal product planning, user flows, design reasoning, concept mapping and development breakdowns. Do not fork or reskin OpenFlowKit. FLORA is the primary visual reference, not a functional specification. Nameco is an example project, not the product's domain.

## Product
- Projects contain user-defined, named canvas tabs. Support creating, renaming, reordering and switching tabs. Do not force a fixed template.
- User-flow screen nodes show a real screenshot (when supplied or captured), then a title and concise screen details underneath. Preserve image aspect ratio; support optional links to live screens, Obsidian notes, specifications or relevant pages. Never invent screenshots or links.
- Support general-purpose nodes for features, concepts, decisions, tasks, text and screens; editable connections, groups, annotations and nested breakdowns.
- Design-pillar boards map actual screens, features, interactions, friction, failure paths and intended outcomes, not merely abstract principles. Development boards map implementation stages, dependencies and feature interactions.
- Allow nodes and boards to link to each other. Use stable IDs so shared references resolve across tabs. Allow optional links and details without cluttering the canvas.
- Support project-specific boards/content created on request; do not generate unwanted pages or assume every project needs the same tabs.
- Core canvas interactions: drag, connect, edit, zoom, pan, select, undo/redo and save. Keep controls discoverable without crowding the canvas.
- Keep project/page content separate from platform code through a documented, versioned data schema and persistence interface. Start locally; plan separate GitHub-backed content storage later. Do not deploy to Hetzner until requested.

## Visual direction
Use actual FLORA screenshots under references/flora/ and the relevant findings in DESIGN.md. See references/README.md for the source collection. The product should feel cohesive, precise and understated, with a near-black charcoal canvas (slightly lighter than FLORA), very subtle low-contrast dots, compact controls, thin quiet borders, modest radii, legible restrained typography and clear surface hierarchy. Use lighter surfaces rather than heavy outlines. No generic dashboard aesthetic, decorative gradients, excessive rounding, bulky toolbars or nested panel clutter. Keep the grid noticeably less prominent than FLORA. Use shared design tokens. Screen cards prioritize the screenshot and clean details beneath, not a large card header. Optional links should be quiet and accessible.

## Workflow
- Build a fresh cohesive editor interface. React Flow is a candidate canvas engine; validate suitability before choosing dependencies. Do not inherit OpenFlowKit layout or implementation constraints.
- Begin with a concise architecture and visual plan; get approval before implementation. Then deliver a working local preview of the core workspace, using realistic project data, not a decorative mockup.
- Test the actual rendered interface with Playwright/Chromium. Verify interactions and compare relevant references at desktop viewport sizes. Do not claim tests or approval without evidence.
- Keep changes scoped; preserve existing content and concurrent edits. Do not push, merge, delete existing repositories or deploy without instruction. Maintain approved components unless permission is given to change them.
- Prefer simple, maintainable and performant code. Avoid unnecessary dependencies and features.

## Context and token efficiency
- Read this file first. Read only the relevant DESIGN.md sections, source files and tests for the task.
- Inspect only a few relevant FLORA screenshots initially; reuse documented findings. Never scan the full screenshot collection repeatedly. Use computed styles where available and open more images only when needed.
- Exclude reference images, dependencies, build output, lockfiles, logs, archives and generated files from routine searches unless relevant. Prefer rg/ast-grep and RTK where available; bound output.
- Keep replies extremely concise. Report changes, verified checks and blockers; no repeated history.

## Execution efficiency
- Prioritise implementation over prolonged exploration; reuse approved plans and existing findings rather than restarting research.
- Minimise unnecessary model calls, tool calls and context consumption. Batch related operations where practical.
- Prefer deterministic scripts and browser assertions over repeated AI-driven operations.
- Do not repeatedly inspect unchanged files or screenshots. Avoid unnecessary subagents.
- Complete and verify the requested task before responding; report blockers honestly if completion is not possible.
- Prioritise correctness over response speed. Never skip necessary checks to save tokens.
- Avoid unnecessary planning, commentary and speculative improvements. Stay within the approved scope.

## Obsidian
- Access the vault through GitHub CLI (`daniilveylorn/hub-vault`, `main`). Stay strictly within `Projects/Flow/Agents/`. Read Instructions.md, Brief.md, Notes.md and your explicitly assigned note only. Follow its restrictions; do not resolve links outside the folder or edit the canonical checklist. Maintain verified progress in the authorised agent notes.

## Visual iteration review
- For every visual iteration, capture the affected view before and after with Playwright, using matching viewport, board, zoom and position. Attach a compact labelled pair to the chat when supported; otherwise provide local screenshot paths. Capture only affected views, avoid repeated image reads and keep screenshots out of Git. Image review is not token-free.
- Provide a reusable development-only before/after visual comparison: Shift+Z on desktop and a small floating toggle on mobile. Compare the saved baseline with the current UI without reverting code or changing workspace data. Ignore keyboard shortcuts in text inputs. Keep comparison assets local, refresh the baseline before each iteration, and exclude the comparison controls from production.
- Treat FLORA screenshots as the concrete visual benchmark, not merely a dark colour reference. Compare relevant actual reference screens before implementing visual changes; resolve hierarchy, typography, node layout and spacing rather than applying superficial restyling.
