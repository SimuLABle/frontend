# SimuLABle — Frontend

[![CI](https://github.com/SimuLABle/frontend/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/SimuLABle/frontend/actions/workflows/ci.yml)
![Coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2FSimuLABle%2Ffrontend%2Fcoverage-badge%2Fcoverage.json)
![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Taiga UI](https://img.shields.io/badge/Taiga_UI-5-7950F2)
![Vitest](https://img.shields.io/badge/Vitest-4-6E9F18?logo=vitest&logoColor=white)

Frontend application of [SimuLABle](https://github.com/SimuLABle/SimuLABle),
a development and learning platform dedicated to cellular automata.

The project aims to provide a web interface for exploring environments,
developing automata, running simulations, completing challenges and
managing user accounts.

## Tech stack

| Technology | Purpose |
| --- | --- |
| Angular | Application framework |
| TypeScript | Programming language |
| Tailwind CSS | Styling and responsive layouts |
| Taiga UI | UI components |
| RxJS | Asynchronous operations |
| Angular Signals | Reactive state management |
| Vitest | Unit testing |
| V8 | Code coverage |
| ESLint | Static code analysis |

## Getting started

### Prerequisites

- Node.js
- npm
- Just
- A configured SimuLABle development environment

Refer to the [main repository](https://github.com/SimuLABle/SimuLABle)
for the complete project setup and backend configuration.

### Installation

From the root directory of the SimuLABle project:

```bash
just fi
```

This installs the frontend dependencies.

Alternatively, from the frontend directory:

```bash
npm ci
```

### Development server

To start the complete application, including the frontend,
backend and engine, run from the project root:

```bash
just start
```

To start only the frontend:

```bash
just fs
```

The frontend is available by default at:

http://127.0.0.1:4200

The application automatically reloads whenever source files are modified.

## Backend communication

During development, API requests are forwarded to the backend using
the Angular development proxy configured in `proxy.conf.json`.

| Service | Default address |
| --- | --- |
| Frontend | `http://127.0.0.1:4200` |
| Backend | `http://127.0.0.1:3000` |

The backend origin configuration must be consistent with the frontend
address.

Authentication requests are handled by the Better Auth integration
provided by the Rust backend.

## Available commands

### Frontend commands

Run these commands from the root directory of the SimuLABle project.

| Command | Description |
| --- | --- |
| `just fi` | Install frontend dependencies |
| `just fs` | Start the frontend development server |
| `just fb` | Build the frontend |
| `just fw` | Build in watch mode |
| `just fl` | Run frontend linting |
| `just ft` | Run frontend tests |

### Project-wide commands

| Command | Description |
| --- | --- |
| `just up` | Install frontend dependencies and build the backend |
| `just start` | Start the frontend, backend and engine |
| `just build` | Build the frontend and backend |
| `just lint` | Lint the frontend and backend |
| `just test` | Run frontend and backend tests |
| `just cicd` | Run linting, building and testing |

### Standalone frontend commands

When working directly inside the frontend repository, npm commands
can also be used.

| Command | Description |
| --- | --- |
| `npm ci` | Install dependencies from the lock file |
| `npm start` | Start the development server |
| `npm run build` | Create a production build |
| `npm run watch` | Build in watch mode |
| `npm run test` | Run unit tests once |
| `npm run test:watch` | Run unit tests in watch mode |
| `npm run test:coverage` | Run tests and generate coverage reports |
| `npm run lint` | Run static code analysis |

## Project structure

```text
src/
└── app/
    ├── core/
    │   └── auth/
    │       ├── errors/
    │       ├── guards/
    │       ├── session/
    │       └── validators/
    ├── devtools/
    │   ├── session-inspector/
    │   └── ui-kit/
    ├── layout/
    │   ├── footer/
    │   ├── gateway/
    │   └── header/
    ├── pages/
    │   ├── home/
    │   ├── login/
    │   └── register/
    ├── shared/
    ├── app.config.ts
    └── app.routes.ts
```

| Directory | Responsibility |
| --- | --- |
| `core/` | Application-wide services and business logic |
| `devtools/` | Development-only tools |
| `layout/` | Shared application layout |
| `pages/` | Application pages |
| `shared/` | Reusable components, services and utilities |

Unit tests are located alongside the files they test, using the
`.spec.ts` naming convention.

## Authentication

Authentication relies on the Better Auth integration provided by
the SimuLABle backend.

The frontend handles:

- Account registration.
- Sign-in using an email address or username.
- Sign-out.
- Reactive form validation.
- Username availability checks.
- Password visibility and strength estimation.
- Reactive authentication state.
- Session restoration and monitoring.
- Cross-tab session synchronization.
- Authentication and role-based route guards.
- Centralized authentication error handling.

Session validation, credential management and authorization enforcement
remain the responsibility of the backend.

## Development tools

Development tools are accessible from the wrench icon in the header.

| Tool | Description |
| --- | --- |
| UI Kit | Design system and component showcase |
| Session inspector | Authentication and session state inspection |
| Theme switch | Toggle between light and dark themes |

Development tool routes:

- `/devtools/ui-kit`
- `/devtools/session`

These tools are enabled only in development configurations,
regardless of the current user's authentication state or role.

Their routes are excluded from production configurations.

## Testing

The frontend uses Vitest for unit testing.

From the root directory of the SimuLABle project:

```bash
just ft
```

Alternatively, from the frontend directory:

```bash
npm run test
```

To run tests in watch mode:

```bash
npm run test:watch
```

Tests cover authentication services, session management, route guards,
HTTP interceptors, form validation, error handling and UI components.

## Code coverage

Code coverage is measured using the Vitest V8 coverage provider.

From the frontend directory:

```bash
npm run test:coverage
```

Coverage reports are generated in:

```text
coverage/frontend/
```

The following report formats are available:

| Format | Purpose |
| --- | --- |
| Text | Coverage results in the terminal |
| HTML | Interactive coverage report |
| JSON summary | Machine-readable coverage statistics |
| LCOV | Integration with coverage tools |

To view the detailed report, open:

```text
coverage/frontend/index.html
```

Coverage includes the frontend TypeScript source files, including
files that do not yet have associated tests.

Test files, TypeScript declaration files and HTML templates are
excluded from the coverage scope.

The coverage badge displayed at the top of this README represents
line coverage from the latest successful coverage publication
on the `develop` branch.

Coverage reports are generated artifacts and should not be committed
to the repository.

## Continuous integration

GitHub Actions is used to automatically validate frontend changes.

The CI workflow performs:

- Dependency installation using `npm ci`.
- Static code analysis using ESLint.
- Production build verification.
- Unit testing.
- Code coverage measurement.

The coverage badge is automatically updated after successful
validation of changes pushed or merged into the `develop` branch.

Badge data is published to the dedicated `coverage-badge` branch.

## Code quality

Before submitting a pull request, validate the frontend
from the project root:

```bash
just fl
just fb
just ft
```

Alternatively, from the frontend directory:

```bash
npm run lint
npm run build
npm run test
```

To validate both the frontend and backend:

```bash
just cicd
```

## Production build

From the project root:

```bash
just fb
```

Alternatively, from the frontend directory:

```bash
npm run build
```

Build artifacts are generated in `dist/frontend/`, relative to
the frontend directory.

The production build includes application optimizations and lazy-loaded
routes where applicable.

Production deployments must provide an appropriate reverse proxy
or server configuration to forward `/api` requests to the backend.

The Angular development proxy is not included in production builds.

## Contributing

Create a dedicated feature or fix branch from `develop`.

Use Conventional Commits to keep the project history consistent:

| Prefix | Purpose |
| --- | --- |
| `feat` | New functionality |
| `fix` | Bug fixes |
| `refactor` | Code restructuring |
| `test` | Test additions or improvements |
| `docs` | Documentation changes |
| `chore` | Maintenance and dependency updates |
| `ci` | Continuous integration changes |
| `perf` | Performance improvements |
| `style` | Code formatting changes |

Ensure that linting, building and testing succeed before submitting
a pull request targeting the `develop` branch.

## Documentation

- [SimuLABle](https://github.com/SimuLABle/SimuLABle)
- [Angular](https://angular.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Taiga UI](https://taiga-ui.dev/)
- [RxJS](https://rxjs.dev/)
- [Vitest](https://vitest.dev/)
- [Better Auth for Rust](https://github.com/better-auth-rs/better-auth-rs)
- [Just](https://github.com/casey/just)