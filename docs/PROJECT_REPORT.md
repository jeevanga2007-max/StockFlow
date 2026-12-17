# StockFlow – Smart Inventory & Supply Chain Management System
**Micro Project Report — Database Management Systems (26CS3IPDBM)**

---

## 1. Problem Statement

### Real-World Problem
Small and mid-sized businesses often manage products, suppliers, warehouses, purchase orders, and customer sales using disconnected spreadsheets. This leads to duplicate product entries, inaccurate stock counts, overselling of out-of-stock items, and slow order fulfillment across multiple storage locations.

**StockFlow** solves this by centralizing inventory, procurement, sales, warehouse transfers, and shipment tracking on a normalized PostgreSQL relational database connected to a Node.js/Express REST API and React dashboard.

### Objectives
- Design a normalized relational database (up to 3NF/BCNF) using an ER diagram and ER-to-relational mapping.
- Enforce data integrity with `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `NOT NULL`, and `CHECK` constraints (such as preventing negative stock).
- Implement full CRUD operations and atomic transactions for receiving purchase orders, reserving/dispatching sales orders, and transferring stock between warehouses.
- Generate business insights using SQL `JOIN`s, `GROUP BY`, `HAVING`, aggregate functions (`COUNT`, `SUM`, `AVG`), and views.

### Scope
- **Users & Roles**:
  - `ADMIN`: Full access to users, master data, orders, transfers, shipments, and reports.
  - `WAREHOUSE_MANAGER`: Manages inventory (`stock-in`, `stock-out`, adjustments, damaged stock), receives purchase orders, dispatches sales orders, transfers stock, and updates shipments.
  - `SALES_PURCHASE_MANAGER`: Manages suppliers, customers, purchase orders, and sales orders.

---

## 2. Design

### 2.1 ER Diagram
*(Include screenshot/export of the Mermaid ER diagram from `docs/ER_DIAGRAM.md` here.)*

| Relationship | Entities | Cardinality | Description |
| :--- | :--- | :--- | :--- |
| CLASSIFIES | `CATEGORIES` – `PRODUCTS` | `1 : N` | Each category contains many products; each product belongs to one category. |
| SUPPLIES | `SUPPLIERS` – `PRODUCTS` | `M : N` | Resolved via `SUPPLIER_PRODUCTS` with `supply_price` and `lead_time_days`. |
| STOCKED_IN | `PRODUCTS` – `WAREHOUSES` | `M : N` | Resolved via `INVENTORY` with `UNIQUE(product_id, warehouse_id)`. |
| CONTAINS (PO) | `PURCHASE_ORDERS` – `PRODUCTS` | `M : N` | Resolved via `PURCHASE_ORDER_ITEMS`. |
| CONTAINS (SO) | `SALES_ORDERS` – `PRODUCTS` | `M : N` | Resolved via `SALES_ORDER_ITEMS`. |
| SHIPS_VIA | `SALES_ORDERS` – `SHIPMENTS` | `1 : 1` | Each sales order has at most one shipment. |

### 2.2 Schema Diagram (ER-to-Relational Mapping)
1. **Strong Entities**: `users`, `categories`, `products`, `suppliers`, `warehouses`, `customers`, `purchase_orders`, `sales_orders`, `shipments` become tables with `SERIAL PRIMARY KEY`.
2. **1:N Foreign Keys**: `products.category_id -> categories(id)`, `purchase_orders.supplier_id -> suppliers(id)`, `sales_orders.customer_id -> customers(id)`, `stock_movements.product_id -> products(id)`.
3. **M:N Associative Tables**: `supplier_products`, `inventory`, `purchase_order_items`, `sales_order_items`.

### 2.3 Normalization (1NF → 2NF → 3NF / BCNF)
- **Unnormalized Form (UNF)**: `ORDER_FORM(so_id, customer_name, customer_email, warehouse_name, {product_id, product_name, category_name, quantity, unit_price})`
- **1NF**: Remove repeating `{...}` product groups by placing order lines into `sales_order_items` so every column holds atomic values.
- **2NF**: Remove partial dependencies on composite keys by separating `products` (depends only on `product_id`) and `sales_orders` (depends only on `sales_order_id`) from `sales_order_items`.
- **3NF**: Remove transitive dependencies (`product_id -> category_id -> category_name`, `so_id -> customer_id -> customer_email`, `inventory_id -> warehouse_id -> location`) by keeping `categories`, `customers`, and `warehouses` in their own tables. Every non-key attribute depends only on the primary key.

---

## 3. Implementation

### 3.1 Table Creation (DDL)
Implemented in [`database/schema.sql`](../database/schema.sql) with 17 tables, `CHECK` constraints (`quantity_on_hand >= 0`, `quantity_reserved <= quantity_on_hand`), `UNIQUE` constraints (`sku`, `email`, `(product_id, warehouse_id)`), and generated columns (`quantity_available`).

### 3.2 Data Insertion (DML)
Implemented in [`database/seed.sql`](../database/seed.sql) with realistic records across all core tables.

### 3.3 SQL Queries & Data Analysis
Implemented in [`database/dbms_queries.sql`](../database/dbms_queries.sql) and [`database/views.sql`](../database/views.sql):
1. **Multi-table `INNER JOIN`**: Inventory valuation across `inventory`, `products`, `categories`, and `warehouses`.
2. **`GROUP BY` with `HAVING`**: Categories with total inventory value above ₹5,000.
3. **Correlated Subquery**: Products priced above their own category average.
4. **Nested Subquery (`NOT IN`)**: Products with zero sales orders.
5. **Views**: `v_low_stock_alerts`, `v_warehouse_inventory_summary`, `v_top_selling_products`.

### 3.4 Frontend and Backend
- **Backend**: Node.js + Express (`backend/src/`) connects to PostgreSQL using `pg.Pool` and executes parameterized SQL queries (`$1, $2, ...`) with `BEGIN / COMMIT / ROLLBACK` transactions for stock-in/out, PO receiving, SO dispatch, and warehouse transfers.
- **Frontend**: React + Vite + Tailwind CSS (`frontend/src/`) calls the Express REST API via Axios (`http://localhost:5001/api`).

---

## 4. Output (Screenshots Checklist)
Capture screenshots from `http://localhost:5173` for your final PDF:
1. **Login Page** (`/login`)
2. **Dashboard Overview** (`/`) — stat cards, bar chart, low-stock alerts
3. **Products Page** (`/products`) — search, filter, add/edit modal
4. **Inventory Page** (`/inventory`) — stock levels + Stock-In/Out modal + Movement History
5. **Purchase Orders & Sales Orders** (`/purchase-orders`, `/sales-orders`)
6. **Reports Page** (`/reports`) — category valuation and top-selling products

---

## 5. Conclusion
StockFlow successfully models a real-world inventory and supply chain workflow in a 3NF PostgreSQL database. By combining relational constraints, ACID transactions, and role-based REST APIs, it prevents negative stock, avoids duplicate inventory records, and provides live operational analytics.

### Limitations & Future Enhancements
- Currently runs on a local PostgreSQL instance; can be extended with cloud hosting, email notifications for low-stock alerts, and barcode/QR scanning.

---

## 6. References
1. Elmasri & Navathe, *Fundamentals of Database Systems*, 7th Edition.
2. PostgreSQL 16 Documentation: https://www.postgresql.org/docs/16/
3. Express.js Documentation: https://expressjs.com/
4. React Documentation: https://react.dev/
