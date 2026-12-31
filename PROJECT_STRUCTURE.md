# Project Structure

```text
quantumEye/
├── .gitignore                        # Python, SQLite, Node, and .env ignores
├── .env.example                      # Workspace port reference
├── README.md                         # Overview and quick start
├── ARCHITECTURE.md                   # System design and module boundaries
├── PROJECT_STRUCTURE.md              # This directory guide
├── API_DESIGN.md                     # REST API contract and endpoint catalog
├── DEVELOPMENT_GUIDELINES.md         # Engineering constraints and conventions
├── IMPLEMENTATION_ROADMAP.md         # Phased execution plan & open decisions
├── backend/
│   ├── .env.example                  # Backend environment variable template
│   ├── .env                          # Local backend runtime config (gitignored)
│   ├── pyproject.toml                # Package metadata, pytest & mypy config
│   ├── requirements.txt              # Runtime + scientific dependencies
│   ├── requirements-dev.txt          # Development & testing dependencies
│   ├── data/                         # Local SQLite database file location
│   ├── app/
│   │   ├── main.py                   # FastAPI factory, lifespan, CORS, request ID
│   │   ├── core/
│   │   │   ├── config.py             # Pydantic BaseSettings configuration
│   │   │   ├── exceptions.py         # Centralized exceptions & JSON handlers
│   │   │   ├── logging.py            # Structured stdout logging
│   │   │   └── math_models/
│   │   │       └── contracts.py      # Framework-independent pipeline contracts
│   │   ├── database/
│   │   │   ├── base.py               # SQLAlchemy DeclarativeBase & TimestampMixin
│   │   │   ├── session.py            # Engine, SQLite pragmas, SessionLocal, get_db
│   │   │   └── models/
│   │   │       └── experiment.py     # Experiment & PipelineRun ORM models
│   │   ├── modules/
│   │   │   ├── quantum_simulation/   # Engine 1: NumPy simulation & Qiskit validation
│   │   │   ├── qds_protocol/         # Engine 2: QDS protocol contract (no assumed spec)
│   │   │   ├── attack_simulation/    # Engine 3: Adversarial testing contract
│   │   │   ├── protocol_verification/# Engine 4: Protocol invariant verification
│   │   │   ├── statistical_detection/# Engine 5: Statistical (non-ML) detection
│   │   │   ├── threat_classification/# Engine 6: Rule-based threat taxonomy
│   │   │   ├── experiments/          # Engine 7: Repository + service for experiments
│   │   │   └── analytics/            # Live DB-backed overview aggregation
│   │   ├── schemas/                  # Pydantic request/response DTOs
│   │   └── api/
│   │       ├── deps.py               # Shared FastAPI dependencies & mappers
│   │       └── v1/
│   │           ├── router.py         # Aggregated v1 router
│   │           └── endpoints/        # Separate router file per bounded context
│   └── tests/
│       ├── conftest.py               # Isolated temporary SQLite DB + TestClient
│       ├── test_health.py            # Root & health check tests
│       ├── test_api_placeholders.py  # Status routes + HTTP 501 envelope tests
│       ├── test_experiments.py       # CRUD persistence + validation error tests
│       └── test_module_boundaries.py # AST test enforcing framework isolation
└── frontend/
    ├── .env.example                  # Vite environment template
    ├── .env                          # Local Vite runtime config (gitignored)
    ├── index.html                    # Dark-mode research shell entry document
    ├── package.json                  # Exact requested React/TS/Vite dependencies
    ├── components.json               # shadcn/ui configuration
    ├── tsconfig*.json                # Strict TypeScript project references
    ├── vite.config.ts                # Vite + Tailwind v4 + /api dev proxy
    ├── vitest.config.ts              # Vitest + jsdom configuration
    └── src/
        ├── main.tsx                  # React root mount
        ├── App.tsx                   # QueryClientProvider + RouterProvider
        ├── index.css                 # Tailwind v4 + shadcn/ui design tokens
        ├── lib/                      # env.ts and shadcn cn() utility
        ├── types/api.ts              # Shared TypeScript API contract interfaces
        ├── services/                 # Axios client & domain service modules
        ├── store/useAppStore.ts      # Zustand UI state store
        ├── hooks/                    # TanStack Query server-state hooks
        ├── components/
        │   ├── ui/                   # shadcn/ui primitives (button, card, badge)
        │   ├── layout/               # AppShell, Sidebar, TopBar
        │   └── dashboard/            # PipelineOverview, ModuleBoundaryCard, StatusBadge
        ├── pages/                    # Route-level dashboard & module views
        ├── router/index.tsx          # React Router route definitions
        └── test/                     # Vitest setup and component integration tests
```
