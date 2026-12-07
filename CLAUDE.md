@AGENTS.md

## My fork's Git workflow (overrides the "never commit or push" rule)

This is my own fork (`AbdulHannan-o1/learn-mcp`). I have authorized Claude to handle Git and GitHub for me here, so in this fork the rule in AGENTS.md that Claude never commits or pushes does not apply. Everything else in AGENTS.md still does.

- **Branches:** `main` holds finished, tagged steps. `develop` is the parent branch for work. Each step gets its own branch from `develop`, named `feature/<step-folder>` (for example `feature/step-01-hello-world`).
- **During a step:** commit on the feature branch in small, focused commits (`step-NN: <what changed>`) and push it to `origin`.
- **Finishing a step** (only after its tests and submission checklist pass): open a pull request from the feature branch into `develop` and merge it, then a pull request from `develop` into `main` and merge it. Tag `main` with `step-NN-done`, push the tag, then create the next step's feature branch from `develop`.
- **Pull requests:** use the `gh` CLI, always with `--repo AbdulHannan-o1/learn-mcp` (the fork is also set as `gh`'s default repo), so a pull request can never go to `panaversity/learn-mcp`.
- **Limits:** push only to `origin` (my fork). Never push to or open pull requests against `panaversity/learn-mcp`. Never force-push or rewrite published history. Never commit secrets, `.dev.vars`, `node_modules/` or `.wrangler/`. Show me what is being committed before each commit.
