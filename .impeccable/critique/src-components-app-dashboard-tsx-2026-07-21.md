# Dashboard critique and refinement

> Target: `src/components/app/Dashboard.tsx`
> Register: product
> Baseline reviewed: 2026-07-21

## Baseline assessment

The original dashboard was technically calm and legible, but it used a familiar KPI-first layout that repeated the same invoice context in the page title, four metrics, a draft card, a value breakdown, a table, and a settings strip. The only meaningful action, continuing the invoice, competed with all of that summary information.

### Nielsen heuristic score: 27/40

| Heuristic | Score | Baseline finding |
| --- | ---: | --- |
| Visibility of system status | 3 | Save state was visible, but the dashboard did not make document readiness visible. |
| Match with the real world | 4 | Invoice terminology and sequence were natural. |
| User control and freedom | 3 | The editor route was always available, but there was no direct path from a missing piece to its resolution. |
| Consistency and standards | 3 | Existing product controls were consistent, while dashboard panels used their own visual logic. |
| Error prevention | 4 | Autosave and a draft model reduce loss risk. |
| Recognition rather than recall | 3 | The main action was visible, but current document context was spread across several areas. |
| Flexibility and efficiency | 2 | The overview did not help a returning user identify the next incomplete invoice step. |
| Aesthetic and minimalist design | 2 | Four KPI blocks and three secondary panels made the summary feel more expansive than the task. |
| Error recovery | 2 | The failed-save state named the problem but gave no task-oriented next step. |
| Help and documentation | 1 | No contextual explanation of what makes an invoice ready. |

## Priority fixes applied

1. Replaced the KPI-first composition with a single workboard: a document sheet and a readiness navigator share the same visible context.
2. Removed duplicated invoice information. Parties, dates, items, and total now appear once, in their natural document order.
3. Made readiness explicit through three meaningful checks: parties, billable items, and document output.
4. Established a restrained paper system: warm paper, navy ink, hairline rules, and vermilion only for the active document identity and deliberate actions.
5. Preserved the compact global menu rather than restoring the reference image's permanent sidebar. The dark surface is local to the readiness panel, where it carries real workflow information.

## Huashu design review

| Dimension | Baseline | Refined intent |
| --- | ---: | --- |
| Philosophy alignment | 6/10 | A bounded control sheet with quiet paper surfaces and one strong ink panel. |
| Visual hierarchy | 7/10 | Document identity, total, and readiness now form one predictable scan path. |
| Craft quality | 7/10 | Shared spacing, rules, and type weights replace unrelated panel treatments. |
| Functionality | 6/10 | The dashboard now explains whether the document is ready and what to inspect. |
| Originality | 5/10 | The generic dashboard template is replaced with an invoice-specific editorial board. |

## Validation

- `pnpm verify` passes.
- The primary dashboard action opens `/app/invoices/new`.
