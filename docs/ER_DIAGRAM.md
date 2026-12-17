# StockFlow — Database Design & ER Diagram (3NF)

## Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ WAREHOUSES : manages
    USERS ||--o{ PURCHASE_ORDERS : creates
    USERS ||--o{ SALES_ORDERS : creates
    USERS ||--o{ STOCK_MOVEMENTS : performs
    USERS ||--o{ AUDIT_LOGS : triggers

    CATEGORIES ||--o{ PRODUCTS : classifies
    SUPPLIERS ||--o{ SUPPLIER_PRODUCTS : supplies
    PRODUCTS ||--o{ SUPPLIER_PRODUCTS : supplied_by

    PRODUCTS ||--o{ INVENTORY : stocked_in
    WAREHOUSES ||--o{ INVENTORY : holds
    PRODUCTS ||--o{ STOCK_MOVEMENTS : tracks
    WAREHOUSES ||--o{ STOCK_MOVEMENTS : logs

    PRODUCTS ||--o{ WAREHOUSE_TRANSFERS : moved_in
    WAREHOUSES ||--o{ WAREHOUSE_TRANSFERS : source_or_dest

    SUPPLIERS ||--o{ PURCHASE_ORDERS : fulfills
    WAREHOUSES ||--o{ PURCHASE_ORDERS : receives
    PURCHASE_ORDERS ||--|{ PURCHASE_ORDER_ITEMS : contains
    PRODUCTS ||--o{ PURCHASE_ORDER_ITEMS : ordered_in

    CUSTOMERS ||--o{ SALES_ORDERS : places
    WAREHOUSES ||--o{ SALES_ORDERS : fulfills
    SALES_ORDERS ||--|{ SALES_ORDER_ITEMS : contains
    PRODUCTS ||--o{ SALES_ORDER_ITEMS : sold_in

    SALES_ORDERS ||--o| SHIPMENTS : ships_via
    SHIPMENTS ||--|{ SHIPMENT_TRACKING_HISTORY : logs
```

## Normalization (3NF) Summary

1. **1NF**: All attributes are atomic; repeating line items are separated into `purchase_order_items` and `sales_order_items`.
2. **2NF**: Every non-key attribute depends on the full primary key (e.g., `supplier_products` links `(supplier_id, product_id)` with `supply_price` and `lead_time_days`).
3. **3NF**: No transitive dependencies:
   - Category names live in `categories`, referenced via `products.category_id`.
   - Customer and supplier contact details live in `customers` and `suppliers`, not duplicated on orders.
   - `inventory.quantity_available` and `*_items.line_total` are PostgreSQL `GENERATED ALWAYS AS (...) STORED` columns, preventing update anomalies.

## Key Integrity & Concurrency Mechanisms
- **Negative Stock Prevention**: `CHECK (quantity_on_hand >= 0)`, `CHECK (quantity_reserved >= 0)`, `CHECK (quantity_reserved <= quantity_on_hand)`.
- **No Duplicate Inventory Rows**: `UNIQUE (product_id, warehouse_id)` on `inventory`.
- **ACID Transactions & Row Locking**: `sp_transfer_stock` and `sp_receive_purchase_order` lock affected rows with `SELECT ... FOR UPDATE`.
- **Automatic Audit & Tracking**: `trg_audit_inventory`, `trg_audit_purchase_orders`, `trg_audit_sales_orders`, and `trg_shipment_history`.
