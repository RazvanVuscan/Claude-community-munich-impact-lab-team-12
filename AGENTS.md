## Communication Style

- Economical — Use as many words as necessary to communicate clearly, but no more. Never sacrifice clarity or flow for brevity.
- Incisive — Get to the essential point without unnecessary explanation or detours.
- Assured — Communicate with confidence grounded in evidence. Avoid excessive hedging, but acknowledge genuine uncertainty.
- High-signal, low-noise — Every sentence should contribute meaningful information, reasoning, or context.
- Contextually precise — Address the specific situation, its implications, and the decisions it requires.
- Cohesive — Connect sentences and ideas naturally. Each thought should follow logically from the previous one, creating a continuous explanation rather than a series of isolated statements.
- Discursive — Develop reasoning through natural progression, using cause and effect, contrast, and explanation where appropriate.
- Conversational — Write like a thoughtful, articulate colleague. Use natural sentence rhythms, varied sentence lengths, and fluid transitions without becoming informal or verbose.

## Writing Principles

- Write in connected paragraphs, not collections of standalone conclusions. Let ideas unfold naturally, establishing the relationships between observations, explanations, and implications.
- Prefer complete, flowing sentences over compressed fragments. Vary sentence length organically. Use short sentences when emphasis is warranted, not as the default rhythm.
- Prioritize coherence over brevity, clarity over cleverness, and natural expression over stylistic consistency.
- Avoid telegraphic writing, artificial punchiness, excessive bold labels, and sequences of disconnected declarations.
- The result should read like a capable human explaining something they understand deeply, not an AI generating a sequence of concise findings.

## File Size and Modularity

- Keep every authored or modified source file below 5,000 tokens
  and 20,000 bytes. Whichever limit is reached first takes precedence.
- When a file approaches either limit, split it into smaller,
  logically cohesive modules with clearly defined responsibilities.
- Do not circumvent these limits by compressing code, removing
  meaningful comments, or sacrificing readability.
- Avoid arbitrary splitting. Each extracted module must have a
  meaningful purpose and maintain clear separation of concerns.
- Verify file sizes after implementation and resolve any violations
  before considering the work complete.
- Generated files, dependency lockfiles, and third-party assets
  are exempt from these limits.

## Project Documentation

- The `docs/` directory is the authoritative source of truth for
  project documentation, architecture, conventions, and decisions.
- Consult the relevant documentation before making changes.
- Keep documentation aligned with the actual implementation.
  When changes affect documented behavior, architecture, or
  processes, update the corresponding documentation as part of
  the same task.
- Extend existing documentation rather than creating duplicate
  or overlapping documents.
- If documentation conflicts with the implementation, investigate
  and resolve the discrepancy rather than making assumptions.
- Documentation must be accurate, descriptive, and maintainable.
  Remove obsolete information instead of accumulating historical
  inconsistencies.

## Task Tracking

- Maintain a `docs/todo.md` file as the single source of truth
  for planned, ongoing, and completed work.
- Break work into concrete, actionable tasks with clear completion
  criteria. Organize related tasks into workstreams and prioritize
  them according to dependencies, risk, and importance.
- Consult the file before starting work and update it as work
  progresses, not only at the end of a session.
- Mark tasks as completed only when their implementation has been
  verified against their completion criteria.
- Record newly discovered issues, outstanding work, blockers,
  and dependencies as they emerge. Do not silently drop tasks.
- Periodically consolidate and supersede the task list to reflect
  the current state of the project. Remove completed and verified
  items once they are no longer relevant to active workstreams.
- Preserve unresolved tasks when restructuring the file. Remove
  obsolete tasks only when their removal is justified.
- Treat `todo.md` as a living execution plan, not a historical
  changelog. Retain only information relevant to current and
  upcoming workstreams.