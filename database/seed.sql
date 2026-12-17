-- ============================================================================
-- StockFlow: Realistic Demo Seed Data
-- ============================================================================
-- Note: Default password for all seeded users is "Password@123"
-- bcryptjs hash (cost 10) for "Password@123":
-- $2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi (we will also support /api/auth/login seeding)

INSERT INTO users (full_name, email, password_hash, role) VALUES
('Aarav Sharma', 'admin@stockflow.local', '$2a$10$omEShZ8tvJcTO4XmE52SMePtbbWtrB0L27.dbo7MnG7b5FmpOmX1S', 'ADMIN'),
('Priya Nair', 'warehouse@stockflow.local', '$2a$10$omEShZ8tvJcTO4XmE52SMePtbbWtrB0L27.dbo7MnG7b5FmpOmX1S', 'WAREHOUSE_MANAGER'),
('Rohan Verma', 'sales@stockflow.local', '$2a$10$omEShZ8tvJcTO4XmE52SMePtbbWtrB0L27.dbo7MnG7b5FmpOmX1S', 'SALES_PURCHASE_MANAGER');

INSERT INTO categories (name, description) VALUES
('Electronics & Peripherals', 'Monitors, keyboards, mice, docking stations, and networking gear'),
('Office Furniture', 'Ergonomic chairs, standing desks, and storage cabinets'),
('Packaging & Logistics', 'Corrugated boxes, pallet wrap, thermal labels, and tape'),
('Industrial Tools', 'Barcode scanners, label printers, and warehouse safety equipment');

INSERT INTO products (sku, name, description, category_id, unit_price, reorder_level) VALUES
('SF-EL-1001', '27-inch 4K IPS Monitor', 'UltraSharp business display with USB-C hub', 1, 349.00, 15),
('SF-EL-1002', 'Wireless Mechanical Keyboard', 'Hot-swappable tactile keyboard with multi-device Bluetooth', 1, 89.50, 25),
('SF-EL-1003', 'USB-C Gigabit Ethernet Dock', '10-in-1 dual HDMI docking station', 1, 119.00, 20),
('SF-FN-2001', 'Ergonomic Mesh Office Chair', 'Adjustable lumbar support and 4D armrests', 2, 279.00, 10),
('SF-FN-2002', 'Electric Standing Desk Frame', 'Dual-motor height-adjustable steel frame', 2, 399.00, 8),
('SF-PK-3001', 'Heavy-Duty Shipping Boxes (50-Pack)', '18x14x12 double-wall corrugated cartons', 3, 64.00, 40),
('SF-PK-3002', 'Thermal Shipping Labels (1000 Roll)', '4x6 direct thermal adhesive labels', 3, 24.50, 50),
('SF-TL-4001', '2D Wireless Barcode Scanner', 'Handheld USB/Bluetooth warehouse scanner with cradle', 4, 145.00, 12);

INSERT INTO suppliers (name, contact_person, email, phone, address) VALUES
('Apex Tech Distributors', 'Vikram Mehta', 'orders@apextech.example.com', '+91-98200-11223', 'Plot 42, Electronic City, Bengaluru'),
('Ergon Workspace Pvt Ltd', 'Sneha Kapoor', 'supply@ergonwork.example.com', '+91-98111-33445', 'Sector 18, Gurugram, Haryana'),
('PackRight Logistics Supplies', 'Karan Joshi', 'sales@packright.example.com', '+91-98450-77889', 'MIDC Phase II, Pune, Maharashtra');

INSERT INTO supplier_products (supplier_id, product_id, supply_price, lead_time_days, is_preferred) VALUES
(1, 1, 280.00, 5, TRUE),
(1, 2, 62.00, 3, TRUE),
(1, 3, 85.00, 4, TRUE),
(1, 8, 105.00, 4, TRUE),
(2, 4, 210.00, 7, TRUE),
(2, 5, 310.00, 7, TRUE),
(3, 6, 44.00, 2, TRUE),
(3, 7, 15.00, 2, TRUE);

INSERT INTO warehouses (name, code, location, capacity, manager_id) VALUES
('Central Distribution Hub', 'WH-BLR-01', 'Bengaluru, Karnataka', 5000, 2),
('West Regional Depot', 'WH-MUM-02', 'Navi Mumbai, Maharashtra', 3500, 2),
('North Fulfillment Center', 'WH-DEL-03', 'Gurugram, Haryana', 3000, 2);

INSERT INTO inventory (product_id, warehouse_id, quantity_on_hand, quantity_reserved, damaged_quantity) VALUES
(1, 1, 45, 5, 1),
(2, 1, 80, 10, 0),
(3, 1, 14, 2, 0),   -- Low stock (12 available <= 20 reorder)
(4, 1, 22, 0, 0),
(5, 2, 12, 2, 0),
(6, 2, 120, 15, 2),
(7, 2, 35, 5, 0),   -- Low stock (30 available <= 50 reorder)
(8, 3, 18, 0, 0),
(1, 3, 10, 2, 0);   -- Low stock (8 available <= 15 reorder)

INSERT INTO customers (name, email, phone, address) VALUES
('NovaTech Solutions', 'procurement@novatech.example.com', '+91-99001-22334', 'MG Road, Bengaluru'),
('Meridian Retail Group', 'buying@meridianretail.example.com', '+91-99102-44556', 'Bandra West, Mumbai'),
('Crestline Consulting', 'ops@crestline.example.com', '+91-98710-66778', 'CyberHub, Gurugram');

INSERT INTO purchase_orders (po_number, supplier_id, warehouse_id, status, total_amount, expected_date, received_date, notes, created_by, approved_by) VALUES
('PO-2026-0001', 1, 1, 'RECEIVED', 7040.00, CURRENT_DATE - 10, NOW() - INTERVAL '8 days', 'Q4 electronics restock', 3, 1),
('PO-2026-0002', 3, 2, 'PENDING', 2950.00, CURRENT_DATE + 4, NULL, 'Urgent packaging replenishment', 3, NULL);

INSERT INTO purchase_order_items (purchase_order_id, product_id, quantity, unit_cost) VALUES
(1, 1, 20, 280.00),
(1, 2, 23, 62.61),
(2, 6, 50, 44.00),
(2, 7, 50, 15.00);

INSERT INTO sales_orders (so_number, customer_id, warehouse_id, status, total_amount, order_date, notes, created_by) VALUES
('SO-2026-0001', 1, 1, 'DELIVERED', 2193.00, NOW() - INTERVAL '6 days', 'Office expansion batch', 3),
('SO-2026-0002', 2, 1, 'CONFIRMED', 1745.00, NOW() - INTERVAL '1 day', 'Priority dispatch requested', 3);

INSERT INTO sales_order_items (sales_order_id, product_id, quantity, unit_price) VALUES
(1, 1, 5, 349.00),
(1, 2, 5, 89.60),
(2, 1, 5, 349.00);

INSERT INTO shipments (sales_order_id, tracking_number, carrier, status, dispatch_date, estimated_delivery_date, actual_delivery_date, notes) VALUES
(1, 'TRK-SF-20260001', 'BlueDart Express', 'DELIVERED', NOW() - INTERVAL '5 days', CURRENT_DATE - 3, NOW() - INTERVAL '3 days', 'Signed by NovaTech reception'),
(2, 'TRK-SF-20260002', 'Delhivery Surface', 'PENDING', NULL, CURRENT_DATE + 3, NULL, 'Awaiting warehouse dispatch');
