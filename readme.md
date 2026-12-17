# StockFlow — Smart Inventory & Supply Chain Management System

A full-stack DBMS web application built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **PostgreSQL 16**.

## Prerequisites
- **Node.js** (v18+ installed)
- **PostgreSQL 16** (running locally via Homebrew: `brew services start postgresql@16`)

## 1. Database Setup (PostgreSQL)
```bash
# Run all SQL scripts in order
PSQL="/opt/homebrew/opt/postgresql@16/bin/psql"
$PSQL -U postgres -d postgres -c "CREATE DATABASE stockflow;"
$PSQL -U postgres -d stockflow -f database/schema.sql
$PSQL -U postgres -d stockflow -f database/views.sql
$PSQL -U postgres -d stockflow -f database/procedures_triggers.sql
$PSQL -U postgres -d stockflow -f database/seed.sql
```

## 2. Backend Setup (`http://localhost:5001`)
```bash
cd backend
npm install
npm run dev
```
Check health endpoint: `http://localhost:5001/api/health`

## 3. Frontend Setup (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.

## Demo Login Accounts
Password for all demo accounts: `Password@123`
- **Admin**: `admin@stockflow.local`
- **Warehouse Manager**: `warehouse@stockflow.local`
- **Sales/Purchase Manager**: `sales@stockflow.local`

## Project Structure
- `database/` — 3NF PostgreSQL schema (`schema.sql`), views (`views.sql`), triggers/procedures (`procedures_triggers.sql`), demo data (`seed.sql`), and DBMS showcase queries (`dbms_queries.sql`).
- `backend/` — Express REST API with JWT authentication, RBAC, and PostgreSQL `pg` pool + transactions.
- `frontend/` — React + Vite + Tailwind CSS dashboard and management pages.
- `docs/` — ER diagram (`ER_DIAGRAM.md`) and BMSCE-format report (`PROJECT_REPORT.md`).
