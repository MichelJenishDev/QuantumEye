# Implementation Guide — QuantumEye

## 1. Prerequisites
- Python 3.12+
- Node.js 20+ (installed via nvm on this machine)

## 2. Running Locally

### Backend
```bash
cd backend
.venv/bin/python scripts/seed_demo.py   # Optional: seeds real computed runs
.venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
OpenAPI docs: `http://127.0.0.1:8000/docs`

### Frontend
```bash
cd frontend
npm run dev
```
Dashboard: `http://127.0.0.1:5173`  
Role Selector: `http://127.0.0.1:5173/roles`

## 3. Verification Commands
```bash
cd backend && .venv/bin/pytest && .venv/bin/mypy app
cd frontend && npm run typecheck && npm test && npm run build
```
