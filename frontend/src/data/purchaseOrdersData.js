export const PO_STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'received', label: 'Received' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const PO_STATUS_VARIANTS = {
  draft: 'neutral',
  pending: 'warning',
  approved: 'info',
  received: 'success',
  cancelled: 'danger',
};

export const PO_SUPPLIERS = [
  {
    id: 'SUP-101',
    name: 'Apex Electronics Corp.',
    contactPerson: 'Vikram Mehta',
    email: 'v.mehta@apexelectronics.com',
    phone: '+91 98204 51290',
    location: 'Mumbai, MH',
  },
  {
    id: 'SUP-102',
    name: 'Nordic Packaging Group',
    contactPerson: 'Ananya Sharma',
    email: 'ananya@nordicpack.in',
    phone: '+91 98450 77312',
    location: 'Bengaluru, KA',
  },
  {
    id: 'SUP-103',
    name: 'Vanguard Sensor Systems',
    contactPerson: 'Rohan Deshmukh',
    email: 'rohan@vanguardsensors.io',
    phone: '+91 97654 22810',
    location: 'Pune, MH',
  },
  {
    id: 'SUP-104',
    name: 'Kestrel Industrial Supply',
    contactPerson: 'Siddharth Rao',
    email: 's.rao@kestrelsupply.com',
    phone: '+91 98112 64095',
    location: 'Gurugram, HR',
  },
  {
    id: 'SUP-106',
    name: 'Helios Safety & Gear Ltd.',
    contactPerson: 'Nikhil Verma',
    email: 'nikhil@heliosgear.in',
    phone: '+91 99031 84520',
    location: 'Ahmedabad, GJ',
  },
];

export const PO_PRODUCT_CATALOG = [
  { sku: 'SKU-4092', name: 'Industrial Barcode Scanner', defaultPrice: 189.0 },
  { sku: 'SKU-2180', name: 'Thermal Shipping Labels (Case)', defaultPrice: 44.5 },
  { sku: 'SKU-8840', name: 'Pallet Stretch Film Roll (18 in)', defaultPrice: 32.0 },
  { sku: 'SKU-1044', name: 'RFID Smart Tag Pack (500ct)', defaultPrice: 245.0 },
  { sku: 'SKU-6731', name: 'Hydraulic Pallet Jack Seal Kit', defaultPrice: 78.25 },
  { sku: 'SKU-5510', name: 'Managed PoE Warehouse Switch (24-Port)', defaultPrice: 429.0 },
  { sku: 'SKU-7120', name: 'High-Visibility Safety Vest (Class 2)', defaultPrice: 19.75 },
  { sku: 'SKU-3905', name: 'Cold-Chain Temperature Logger', defaultPrice: 112.0 },
];

export const INITIAL_PURCHASE_ORDERS = [
  {
    id: 'po-118',
    poNumber: 'PO-2026-118',
    supplierId: 'SUP-101',
    orderDate: '2026-12-15',
    expectedDelivery: '2026-12-22',
    status: 'approved',
    notes: 'Priority replenishment for West Coast Hub Q4 fulfillment.',
    items: [
      { sku: 'SKU-4092', name: 'Industrial Barcode Scanner', quantity: 60, unitPrice: 189.0 },
      { sku: 'SKU-5510', name: 'Managed PoE Warehouse Switch (24-Port)', quantity: 12, unitPrice: 429.0 },
    ],
  },
  {
    id: 'po-117',
    poNumber: 'PO-2026-117',
    supplierId: 'SUP-102',
    orderDate: '2026-12-14',
    expectedDelivery: '2026-12-20',
    status: 'pending',
    notes: 'Deliver to Central Distribution Center Dock B.',
    items: [
      { sku: 'SKU-2180', name: 'Thermal Shipping Labels (Case)', quantity: 120, unitPrice: 44.5 },
      { sku: 'SKU-8840', name: 'Pallet Stretch Film Roll (18 in)', quantity: 90, unitPrice: 32.0 },
    ],
  },
  {
    id: 'po-116',
    poNumber: 'PO-2026-116',
    supplierId: 'SUP-103',
    orderDate: '2026-12-12',
    expectedDelivery: '2026-12-21',
    status: 'pending',
    notes: 'Requires calibration certificates included in shipment.',
    items: [
      { sku: 'SKU-1044', name: 'RFID Smart Tag Pack (500ct)', quantity: 35, unitPrice: 245.0 },
      { sku: 'SKU-3905', name: 'Cold-Chain Temperature Logger', quantity: 40, unitPrice: 112.0 },
    ],
  },
  {
    id: 'po-115',
    poNumber: 'PO-2026-115',
    supplierId: 'SUP-104',
    orderDate: '2026-12-08',
    expectedDelivery: '2026-12-15',
    status: 'received',
    notes: 'Inspected and checked into East Coast Fulfillment.',
    items: [
      { sku: 'SKU-6731', name: 'Hydraulic Pallet Jack Seal Kit', quantity: 80, unitPrice: 78.25 },
    ],
  },
  {
    id: 'po-114',
    poNumber: 'PO-2026-114',
    supplierId: 'SUP-106',
    orderDate: '2026-12-16',
    expectedDelivery: '2026-12-27',
    status: 'draft',
    notes: 'Awaiting regional manager budget sign-off.',
    items: [
      { sku: 'SKU-7120', name: 'High-Visibility Safety Vest (Class 2)', quantity: 250, unitPrice: 19.75 },
    ],
  },
  {
    id: 'po-113',
    poNumber: 'PO-2026-113',
    supplierId: 'SUP-101',
    orderDate: '2026-12-04',
    expectedDelivery: '2026-12-11',
    status: 'received',
    notes: 'All serial numbers logged on arrival.',
    items: [
      { sku: 'SKU-4092', name: 'Industrial Barcode Scanner', quantity: 45, unitPrice: 185.0 },
    ],
  },
  {
    id: 'po-112',
    poNumber: 'PO-2026-112',
    supplierId: 'SUP-102',
    orderDate: '2026-12-02',
    expectedDelivery: '2026-12-09',
    status: 'cancelled',
    notes: 'Cancelled due to revised Q4 packaging forecast.',
    items: [
      { sku: 'SKU-8840', name: 'Pallet Stretch Film Roll (18 in)', quantity: 150, unitPrice: 32.0 },
    ],
  },
];

export function calculateOrderTotal(items = []) {
  return items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
    0
  );
}

export function calculateOrderUnits(items = []) {
  return items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}
