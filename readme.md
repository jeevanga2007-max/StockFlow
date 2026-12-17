# StockFlow — Smart Inventory & Supply Chain Management System

A full-stack DBMS web application built with **React + Vite + Tailwind CSS**, **Node.js + Express**, and **PostgreSQL 16**.

---

## Prerequisites (All Operating Systems)
1. **Node.js** (v18 or higher) — https://nodejs.org
2. **PostgreSQL** (v14–16) — https://www.postgresql.org/download/
3. **Git** (optional, for cloning) — https://git-scm.com

---

## Step 1: Install & Start PostgreSQL (By OS)

### macOS (Homebrew)
```bash
brew install postgresql@16
brew services start postgresql@16
```
*(Note: On macOS Homebrew, `psql` is located at `/opt/homebrew/opt/postgresql@16/bin/psql` if not in your `PATH`. Also create the `postgres` role if it doesn't exist:)*
```bash
psql -d postgres -c "CREATE ROLE postgres WITH SUPERUSER LOGIN PASSWORD 'postgres';"
```

### Windows
1. Download and run the **PostgreSQL Installer** from https://www.postgresql.org/download/windows/ (includes **pgAdmin 4** and **psql**).
2. During installation, set the password for the `postgres` superuser to **`postgres`** (or update `DATABASE_URL` in `backend/.env` to match your chosen password).
3. Ensure the **PostgreSQL** service is running (Windows Services → `postgresql-x64-16`).
4. Open **SQL Shell (psql)** or **Command Prompt** (add `C:\Program Files\PostgreSQL\16\bin` to System `PATH` if `psql` is not recognized).

### Linux (Ubuntu / Debian)
```bash
sudo apt update
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Set password for the postgres user to 'postgres'
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'postgres';"
```

---

## Step 2: Create Database & Load SQL Scripts

Run these commands from the **root `StockFlow/` folder** (Works on macOS, Windows PowerShell/CMD, and Linux):

```bash
psql -U postgres -d postgres -c "CREATE DATABASE stockflow;"
psql -U postgres -d stockflow -f database/schema.sql
psql -U postgres -d stockflow -f database/views.sql
psql -U postgres -d stockflow -f database/procedures_triggers.sql
psql -U postgres -d stockflow -f database/seed.sql
```
*(Alternatively, you can open **pgAdmin 4**, create a database named `stockflow`, and execute those 4 `.sql` files in the Query Tool in that exact order.)*

---

## Step 3: Configure Environment & Start Backend (`http://localhost:5001`)

1. Open a terminal in `backend/`:
   ```bash
   cd backend
   ```
2. Create `.env` from `.env.example`:
   - **macOS / Linux**:
     ```bash
     cp .env.example .env
     ```
   - **Windows (CMD / PowerShell)**:
     ```powershell
     copy .env.example .env
     ```
   *(If you used a different PostgreSQL password or port, update `DATABASE_URL` inside `backend/.env`.)*
3. Install dependencies and start the server:
   ```bash
   npm install
   npm run dev
   ```
4. Verify it works by opening **http://localhost:5001/api/health** — you should see `"database": "connected"`.

---

## Step 4: Start Frontend (`http://localhost:5173`)

Open a **second terminal** in `frontend/`:
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.

---

## Demo Login Accounts
Password for all demo accounts: **`Password@123`**
- **Admin**: `admin@stockflow.local`
- **Warehouse Manager**: `warehouse@stockflow.local`
- **Sales/Purchase Manager**: `sales@stockflow.local`

---

## Project Structure
- `database/` — 3NF PostgreSQL schema (`schema.sql`), views (`views.sql`), triggers/procedures (`procedures_triggers.sql`), demo data (`seed.sql`), and DBMS showcase queries (`dbms_queries.sql`).
- `backend/` — Express REST API with JWT authentication, RBAC, and PostgreSQL `pg` pool + transactions.
- `frontend/` — React + Vite + Tailwind CSS dashboard and management pages.
- `docs/` — ER diagram (`ER_DIAGRAM.md`) and BMSCE-format report (`PROJECT_REPORT.md`).
