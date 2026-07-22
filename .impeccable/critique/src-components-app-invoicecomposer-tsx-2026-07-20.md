# Invoice Builder UX Critique — 2026-07-20

Target: `src/components/app/InvoiceComposer.tsx`

## Result

The previous three-pane composer exposed data entry, component inventory, and document structure at the same time. The primary user task is invoice drafting, so the implementation now uses a single editor sidebar with explicit modes and a dominant, sticky live preview.

## Design health snapshot

| Heuristic | Before | Applied response |
| --- | ---: | --- |
| Visibility of status | 2/4 | Persistent save indicator and direct live preview retained. |
| Match to real-world task | 2/4 | Data is now the default workflow; structural terms appear only in Layouts or Blocks. |
| User control | 2/4 | Section and block movement remain accessible through labelled controls. |
| Consistency | 3/4 | One sidebar vocabulary now applies to data, layout, and components. |
| Error prevention | 1/4 | Destructive actions remain labelled; undo feedback is a follow-up improvement. |
| Recognition | 2/4 | Layout and component choices now use visual cards and selected state. |
| Efficiency | 3/4 | Live preview and compact mode rail preserve fast iteration. |
| Minimalist design | 1/4 | Removed permanently visible outline and component inventory. |
| Error recovery | 1/4 | Follow-up: add undo after deleting or hiding a block. |
| Help | 1/4 | Contextual descriptions now explain each active mode. |

## Decisions applied

1. One active sidebar mode: **Data**, **Layout**, or **Blocks**.
2. **Data** is the default and keeps optional signature work collapsed.
3. **Layout** uses compact visual choices for paper size and section arrangement.
4. **Blocks** uses visual cards with direct add actions instead of an always-open technical drag inventory.
5. The preview remains sticky on desktop and becomes sequential on smaller screens.
6. Selection states expose `aria-pressed`, controls keep visible keyboard focus, and destructive icon actions have labels.

## Follow-up checks

- Add an undo toast for delete/hide operations.
- Measure and split the React PDF renderer from the initial interactive bundle.
- Run a two-account Supabase RLS test for cross-organization template visibility.
