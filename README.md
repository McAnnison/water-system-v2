# SDK Alkaline Water Digital Operations Platform

A role-aware operations platform for production, inventory, dispatch, finance, and management reporting at SDK Alkaline Water Limited.

> Delivery status: engineering foundation and authentication interface scaffold. Authentication is currently frontend-only; production sign-in, invitation validation, persistence, and operational APIs are not implemented.

## Architecture

The repository is organized as a modular monolith with a separate React web client, Node.js/TypeScript API, and shared-contracts package.

- Web: React, TypeScript, Vite, Tailwind CSS
- API: Node.js and TypeScript
- Shared: transport types and validation contracts shared across the web and API
- Planned persistence: PostgreSQL with Prisma, subject to the approved data model
- API style: REST with documented contracts

## Repository layout

- `apps/web` — React/Vite web client
- `apps/api` — Node.js API scaffold
- `packages/shared` — shared transport contracts (placeholder)
A role-aware operations platform for production, inventory, dispatch,
workforce activity, and management reporting at SDK Alkaline Water Limited.

> Status: discovery and engineering foundation. Requirements are being validated;
> no production functionality is implemented yet.

## Objectives

- Capture production and stock activity accurately.
- Trace stock movement through dispatch and distribution.
- Define accountable role-based workflows.
- Provide reliable operational visibility and auditability.

## Architecture direction

Start with a modular monolith: one backend organized around business modules,
a separate React web client, and PostgreSQL.

## Repository layout

- `apps/api` — backend (planned)
- `apps/web` — web client (planned)
- `packages/shared` — shared contracts (planned)
- `docs/product` — charter, vision, scope
- `docs/requirements` — requirements and workflow baselines
- `docs/architecture` — system design and ADRs
- `docs/database` — ERD and data dictionary
- `docs/api` — API conventions and OpenAPI
- `docs/delivery` — roadmap and quality plan
- `infrastructure` — local and deployment configuration

## Prerequisites

- Node.js 22.12 or newer
- npm 10 or newer

## Getting started

Install dependencies at the repository root with `npm install`.

Run the web client with `npm run dev:web` and the API in a separate terminal with `npm run dev:api`.

The API exposes `GET http://localhost:4000/health`.

Build both workspaces with `npm run build`; use `npm run build:web` or `npm run build:api` for individual builds.

## Engineering principles

## Read first

1. [Project charter](docs/product/project-charter.md)
2. [Product vision and scope](docs/product/vision-and-scope.md)
3. [Requirements discovery plan](docs/requirements/discovery-plan.md)
4. [V1 requirements baseline](docs/requirements/v1-baseline.md)
5. [Architecture overview](docs/architecture/overview.md)
6. [Contributing guide](CONTRIBUTING.md)

Do not implement business rules based on assumptions.
Validate workflows with process owners first.

## Delivery principles

- Requirements and acceptance criteria precede implementation.
- Every change is linked to an issue and delivered through a pull request.
- Protect `main`; no direct feature commits.
- Enforce authentication and authorization on the server.
- Use explicit database migrations and test critical workflows.
- Never commit credentials or real customer/employee data.
