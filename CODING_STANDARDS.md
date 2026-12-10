# Coding Standards

The reviewer applies these rules to every diff. They are the judgement calls that no automated check can make. The mechanical rules already fail `npm run check` in `web/` and in CI, so the reviewer doesn't repeat them: file size, layer imports, the glossary's avoided words, types, lint, tests and the build.

Each rule below came up in more than one review. Report every breach with its file and line.

## Docs move with the code

- `docs/architecture.md` describes every folder, module and state change a diff adds, moves or renames. A diff that adds a file to `domain/`, `data/` or a feature folder without the doc naming it breaks this rule.
- `docs/todo.md` records what the diff leaves unbuilt, such as stubs, stand-in buttons and seeded-only paths, as tasks with a "Done when…" criterion. It ticks a task only when the diff meets that criterion.
- `docs/hackathon-day.md` changes with any change to the day, its cycles or the sync.

## One name per concept

- A new domain concept gets a `GLOSSARY.md` entry in the same diff, named with an existing word where one fits.
- Code, UI text and docs use the glossary term for a concept, and a concept keeps one name across all three. A second name for an existing concept, such as "slice role" next to Role, is a breach even when the second name isn't on an _Avoid_ list.

## Who sees what

- Every new screen, figure or action that shows or changes data about a participant has a rule in the visibility policy and a row in the "Who sees what" table, and the two say the same thing.
- Team-level figures never let a reader single out a person. Counts such as "4/4" in a team of five count as singling out. If a diff can't avoid it, it records the risk under Risks in `docs/todo.md`.
- A rule lives in the policy. A disabled button or a hidden link is how the UI shows the rule, never the rule itself.

## State changes keep their rules inside

- A change that touches more than one slice, such as a hand-in, finishing practice, a sync decision, a merge or a level correction, is a pure `AppState → AppState` function in `domain/` with its guards inside. Screens only call it.
- A screen reads team state from the store. It copies state into `useState` only to hold what the viewer picked, and it falls back to the store's value, never to a hard-coded default such as cycle 1.
- Defaults such as empty maps and empty runs live next to their type in `domain/`, not inline in a screen.

## The demo stays consistent

The app is demoed live on seeded data, so a diff that touches seeded data keeps every screen telling the same story: the same task, the same fields, the same levels and the same current cycle. The seed contract in `docs/architecture.md` ("State") holds, and a change to it updates the seed tests in the same diff.

## Types and duplication

- An id uses its domain type (`FieldId`, `RoleId`, a participant id), not `string`. A status uses `WorkStatus`.
- A shape or a rule is defined once. A second copy of a union, a threshold or a lookup is a breach once the first copy is importable.
