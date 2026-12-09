# Contributing

## Workflow

1. Start from the latest `main`.
2. Create a focused branch linked to a GitHub issue.
3. Keep changes small and reviewable.
4. Run relevant builds and checks before opening a pull request.
5. Describe scope, tests, risks, and follow-up work in the PR.
6. Do not merge without the required review.

## Workspace commands

Run from the repository root:

- `npm install` — install all workspace dependencies
- `npm run dev:web` — start the React web client
- `npm run dev:api` — start the API in watch mode
- `npm run build:web` — type-check and build the web client
- `npm run build:api` — compile the API
- `npm run build` — build both workspaces

## Engineering rules

- Keep business rules and authorization enforcement in the API.
- Keep shared package content limited to cross-boundary contracts.
- Validate requirements with process owners before implementing workflows.
- Never commit secrets, real customer data, or employee personal data.
- Update documentation when workspace commands or architecture change.

1. Create or select an issue describing the problem and expected outcome.
2. Confirm scope, acceptance criteria, and dependencies.
3. Create a focused branch from the agreed integration branch.
4. Make small, reviewable commits.
5. Run formatting, linting, type checks, and tests.
6. Open a pull request, link the issue, and describe verification.
7. Address review feedback; merge only when required checks pass.

## Branch naming

- `feat/<description>` — capability
- `fix/<description>` — defect
- `docs/<description>` — documentation
- `chore/<description>` — maintenance
- `refactor/<description>` — restructuring
- `test/<description>` — tests

## Commit messages

Use Conventional Commits: `type(scope): imperative summary`.

Examples:

- `docs(requirements): define production discovery questions`
- `feat(inventory): record stock adjustment`

## Engineering standards

- TypeScript strict mode for application code.
- Keep domain rules out of controllers and UI components.
- Validate external input and enforce authorization server-side.
- Use explicit, reviewed database migrations.
- Do not commit secrets or sensitive business data.
- Prefer focused abstractions and readable code.

## Current phase

This repository is in requirements discovery. Do not begin feature implementation until workflows, business rules, and acceptance criteria are reviewed.
