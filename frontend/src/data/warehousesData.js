export const WAREHOUSE_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'inactive', label: 'Inactive' },
];

export const WAREHOUSE_STATUS_VARIANTS = {
  active: 'success',
  maintenance: 'warning',
  inactive: 'neutral',
};

export const INITIAL_WAREHOUSES = [
  {
    id: 'wh-1',
    name: 'West Coast Hub',
    code: 'WH-01',
    location: 'Oakland, CA',
    totalCapacity: 15000,
    usedCapacity: 12450,
    status: 'active',
    manager: 'Elena Rostova',
    zones: 14,
    lastAudit: 'Dec 14, 2026',
    storedProducts: [
      { sku: 'SKU-4092', name: 'Industrial Barcode Scanner', bin: 'A-12', quantity: 420 },
      { sku: 'SKU-4418', name: 'Rugged Warehouse Tablet Dock', bin: 'A-18', quantity: 185 },
      { sku: 'SKU-5510', name: 'Managed PoE Warehouse Switch', bin: 'B-04', quantity: 94 },
    ],
    inventorySummary: {
      totalSkus: 312,
      lowStockSkus: 7,
      outboundReady: 1180,
    },
  },
  {
    id: 'wh-2',
    name: 'Central Distribution Center',
    code: 'WH-02',
    location: 'Dallas, TX',
    totalCapacity: 22000,
    usedCapacity: 19360,
    status: 'active',
    manager: 'Marcus Vance',
    zones: 20,
    lastAudit: 'Dec 16, 2026',
    storedProducts: [
      { sku: 'SKU-2180', name: 'Thermal Shipping Labels (Case)', bin: 'C-02', quantity: 640 },
      { sku: 'SKU-1044', name: 'RFID Smart Tag Pack (500ct)', bin: 'C-09', quantity: 110 },
      { sku: 'SKU-3905', name: 'Cold-Chain Temperature Logger', bin: 'D-15', quantity: 260 },
    ],
    inventorySummary: {
      totalSkus: 468,
      lowStockSkus: 9,
      outboundReady: 2450,
    },
  },
  {
    id: 'wh-3',
    name: 'East Coast Fulfillment',
    code: 'WH-03',
    location: 'Newark, NJ',
    totalCapacity: 18000,
    usedCapacity: 11880,
    status: 'active',
    manager: 'Priya Nair',
    zones: 16,
    lastAudit: 'Dec 15, 2026',
    storedProducts: [
      { sku: 'SKU-8840', name: 'Pallet Stretch Film Roll (18 in)', bin: 'E-01', quantity: 890 },
      { sku: 'SKU-6731', name: 'Hydraulic Pallet Jack Seal Kit', bin: 'E-11', quantity: 76 },
      { sku: 'SKU-7408', name: 'Steel-Toe Composite Work Boot', bin: 'F-03', quantity: 310 },
    ],
    inventorySummary: {
      totalSkus: 284,
      lowStockSkus: 4,
      outboundReady: 940,
    },
  },
  {
    id: 'wh-4',
    name: 'Midwest Regional Depot',
    code: 'WH-04',
    location: 'Columbus, OH',
    totalCapacity: 12000,
    usedCapacity: 9480,
    status: 'maintenance',
    manager: 'David Chen',
    zones: 10,
    lastAudit: 'Dec 10, 2026',
    storedProducts: [
      { sku: 'SKU-3319', name: 'ESD Anti-Static Tote Bin (40L)', bin: 'B-07', quantity: 520 },
      { sku: 'SKU-7120', name: 'High-Visibility Safety Vest', bin: 'B-14', quantity: 415 },
    ],
    inventorySummary: {
      totalSkus: 176,
      lowStockSkus: 3,
      outboundReady: 420,
    },
  },
  {
    id: 'wh-5',
    name: 'Pacific Northwest Annex',
    code: 'WH-05',
    location: 'Tacoma, WA',
    totalCapacity: 8000,
    usedCapacity: 1200,
    status: 'inactive',
    manager: 'Hannah Brooks',
    zones: 6,
    lastAudit: 'Nov 28, 2026',
    storedProducts: [
      { sku: 'SKU-5102', name: 'Legacy Dual-Band Access Point', bin: 'Z-02', quantity: 48 },
    ],
    inventorySummary: {
      totalSkus: 28,
      lowStockSkus: 1,
      outboundReady: 0,
    },
  },
];

export function getUtilizationMetrics(warehouse) {
  const total = Math.max(0, Number(warehouse.totalCapacity) || 0);
  const used = Math.max(0, Number(warehouse.usedCapacity) || 0);
  const available = Math.max(0, total - used);
  const percent = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;

  return { total, used, available, percent };
}
