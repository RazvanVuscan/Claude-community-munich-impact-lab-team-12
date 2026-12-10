# Claude-community-munich-impact-lab-team-12
CCHM Project for December Impact Lab 2026

The project is a web platform that raises AI adoption in a team that already has Claude: a hackathon as the steep start, and a learning path that carries it into real work. The problem statement is in [docs/initial-problem-statement.md](docs/initial-problem-statement.md), the terms we use in [GLOSSARY.md](GLOSSARY.md), the structure of the prototype in [docs/architecture.md](docs/architecture.md), and the open work in [docs/todo.md](docs/todo.md).

## Run the prototype

The app lives in `web/` and needs Node 20.12 or newer. The API key goes into a `.env` file in the repository root, which git ignores.

```bash
cp .env.example .env   # then add ANTHROPIC_API_KEY
cd web
npm install
npm run dev            # http://localhost:3000
```

Without an API key the app starts in demo mode: every screen works and Claude's replies are scripted. The badge in the header shows which mode is active.

Before you push, run `npm run check` in `web/`: it runs lint, typecheck, tests, the file-size and glossary checks and the build, exactly as CI does on every pull request, and needs Node 20.19 or newer because ESLint and Vitest require it.
