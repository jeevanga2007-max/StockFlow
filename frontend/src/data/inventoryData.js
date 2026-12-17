export const INVENTORY_WAREHOUSES = [
  { id: 'wh-1', code: 'WH-01', name: 'West Coast Hub (WH-01)' },
  { id: 'wh-2', code: 'WH-02', name: 'Central Distribution Center (WH-02)' },
  { id: 'wh-3', code: 'WH-03', name: 'East Coast Fulfillment (WH-03)' },
  { id: 'wh-4', code: 'WH-04', name: 'Midwest Regional Depot (WH-04)' },
];

export const STOCK_STATUS_OPTIONS = [
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
];

export const INITIAL_INVENTORY = [
  {
    id: 'inv-1',
    productName: 'Industrial Barcode Scanner',
    sku: 'SKU-4092',
    category: 'Electronics',
    warehouseId: 'wh-1',
    binLocation: 'A-12',
    availableQuantity: 12,
    reorderLevel: 40,
    unitValue: 189.0,
    lastUpdated: 'Dec 17, 2026',
    movements: [
      { id: 'mv-1', date: 'Dec 17, 2026', type: 'Outbound SO-2026-492', delta: -18 },
      { id: 'mv-2', date: 'Dec 12, 2026', type: 'Inbound PO-2026-113', delta: 30 },
    ],
  },
  {
    id: 'inv-2',
    productName: 'Industrial Barcode Scanner',
    sku: 'SKU-4092',
    category: 'Electronics',
    warehouseId: 'wh-2',
    binLocation: 'B-03',
    availableQuantity: 85,
    reorderLevel: 30,
    unitValue: 189.0,
    lastUpdated: 'Dec 16, 2026',
    movements: [
      { id: 'mv-3', date: 'Dec 14, 2026', type: 'Cycle Count Adjustment', delta: 5 },
    ],
  },
  {
    id: 'inv-3',
    productName: 'Thermal Shipping Labels (Case)',
    sku: 'SKU-2180',
    category: 'Packaging',
    warehouseId: 'wh-2',
    binLocation: 'C-02',
    availableQuantity: 18,
    reorderLevel: 60,
    unitValue: 44.5,
    lastUpdated: 'Dec 17, 2026',
    movements: [
      { id: 'mv-4', date: 'Dec 16, 2026', type: 'Outbound SO-2026-490', delta: -42 },
    ],
  },
  {
    id: 'inv-4',
    productName: 'Pallet Stretch Film Roll (18 in)',
    sku: 'SKU-8840',
    category: 'Packaging',
    warehouseId: 'wh-3',
    binLocation: 'E-01',
    availableQuantity: 340,
    reorderLevel: 80,
    unitValue: 32.0,
    lastUpdated: 'Dec 15, 2026',
    movements: [
      { id: 'mv-5', date: 'Dec 15, 2026', type: 'Inbound PO-2026-110', delta: 200 },
    ],
  },
  {
    id: 'inv-5',
    productName: 'RFID Smart Tag Pack (500ct)',
    sku: 'SKU-1044',
    category: 'Sensors',
    warehouseId: 'wh-2',
    binLocation: 'C-09',
    availableQuantity: 0,
    reorderLevel: 25,
    unitValue: 245.0,
    lastUpdated: 'Dec 16, 2026',
    movements: [
      { id: 'mv-6', date: 'Dec 16, 2026', type: 'Outbound SO-2026-490', delta: -34 },
    ],
  },
  {
    id: 'inv-6',
    productName: 'Hydraulic Pallet Jack Seal Kit',
    sku: 'SKU-6731',
    category: 'Hardware',
    warehouseId: 'wh-3',
    binLocation: 'E-11',
    availableQuantity: 14,
    reorderLevel: 20,
    unitValue: 78.25,
    lastUpdated: 'Dec 15, 2026',
    movements: [
      { id: 'mv-7', date: 'Dec 15, 2026', type: 'Inbound PO-2026-115', delta: 14 },
    ],
  },
  {
    id: 'inv-7',
    productName: 'Managed PoE Warehouse Switch (24-Port)',
    sku: 'SKU-5510',
    category: 'Networking',
    warehouseId: 'wh-1',
    binLocation: 'B-04',
    availableQuantity: 36,
    reorderLevel: 10,
    unitValue: 429.0,
    lastUpdated: 'Dec 14, 2026',
    movements: [
      { id: 'mv-8', date: 'Dec 11, 2026', type: 'Cycle Count Verified', delta: 0 },
    ],
  },
  {
    id: 'inv-8',
    productName: 'High-Visibility Safety Vest (Class 2)',
    sku: 'SKU-7120',
    category: 'Safety Gear',
    warehouseId: 'wh-4',
    binLocation: 'B-14',
    availableQuantity: 215,
    reorderLevel: 50,
    unitValue: 19.75,
    lastUpdated: 'Dec 13, 2026',
    movements: [
      { id: 'mv-9', date: 'Dec 10, 2026', type: 'Inbound PO-2026-109', delta: 150 },
    ],
  },
  {
    id: 'inv-9',
    productName: 'Cold-Chain Temperature Logger',
    sku: 'SKU-3905',
    category: 'Sensors',
    warehouseId: 'wh-2',
    binLocation: 'D-15',
    availableQuantity: 64,
    reorderLevel: 25,
    unitValue: 112.0,
    lastUpdated: 'Dec 16, 2026',
    movements: [
      { id: 'mv-10', date: 'Dec 15, 2026', type: 'Outbound SO-2026-490', delta: -16 },
    ],
  },
  {
    id: 'inv-10',
    productName: 'ESD Anti-Static Tote Bin (40L)',
    sku: 'SKU-3319',
    category: 'Hardware',
    warehouseId: 'wh-4',
    binLocation: 'B-07',
    availableQuantity: 22,
    reorderLevel: 50,
    unitValue: 38.5,
    lastUpdated: 'Dec 12, 2026',
    movements: [
      { id: 'mv-11', date: 'Dec 12, 2026', type: 'Transfer Out WH-04 -> WH-01', delta: -28 },
    ],
  },
];

export function deriveStockStatus(item) {
  if ((Number(item.availableQuantity) || 0) <= 0) return 'out_of_stock';
  if (Number(item.availableQuantity) <= Number(item.reorderLevel)) return 'low_stock';
  return 'in_stock';
}
