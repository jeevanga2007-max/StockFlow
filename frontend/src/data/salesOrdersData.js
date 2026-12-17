export const SO_ORDER_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const SO_ORDER_STATUS_VARIANTS = {
  pending: 'warning',
  processing: 'info',
  shipped: 'info',
  completed: 'success',
  cancelled: 'danger',
};

export const SO_PAYMENT_STATUS_OPTIONS = [
  { value: 'paid', label: 'Paid' },
  { value: 'pending', label: 'Pending' },
  { value: 'partial', label: 'Partial' },
  { value: 'refunded', label: 'Refunded' },
];

export const SO_PAYMENT_STATUS_VARIANTS = {
  paid: 'success',
  pending: 'warning',
  partial: 'info',
  refunded: 'neutral',
};

export const SO_PAYMENT_METHODS = [
  'Net 30 Invoice',
  'Corporate Card',
  'Wire Transfer',
  'ACH Direct',
];

export const SO_PRODUCT_CATALOG = [
  { sku: 'SKU-4092', name: 'Industrial Barcode Scanner', defaultPrice: 249.0 },
  { sku: 'SKU-2180', name: 'Thermal Shipping Labels (Case)', defaultPrice: 62.0 },
  { sku: 'SKU-8840', name: 'Pallet Stretch Film Roll (18 in)', defaultPrice: 45.0 },
  { sku: 'SKU-1044', name: 'RFID Smart Tag Pack (500ct)', defaultPrice: 315.0 },
  { sku: 'SKU-6731', name: 'Hydraulic Pallet Jack Seal Kit', defaultPrice: 105.0 },
  { sku: 'SKU-5510', name: 'Managed PoE Warehouse Switch (24-Port)', defaultPrice: 549.0 },
  { sku: 'SKU-7120', name: 'High-Visibility Safety Vest (Class 2)', defaultPrice: 28.5 },
  { sku: 'SKU-3905', name: 'Cold-Chain Temperature Logger', defaultPrice: 148.0 },
];

export const INITIAL_SALES_ORDERS = [
  {
    id: 'so-492',
    orderId: 'SO-2026-492',
    customerName: 'Meridian Retail Group',
    customerContact: 'orders@meridianretail.com · +1 (415) 890-2214',
    orderDate: '2026-12-17',
    paymentMethod: 'Net 30 Invoice',
    paymentStatus: 'paid',
    orderStatus: 'processing',
    items: [
      { sku: 'SKU-4092', name: 'Industrial Barcode Scanner', quantity: 40, unitPrice: 249.0 },
      { sku: 'SKU-2180', name: 'Thermal Shipping Labels (Case)', quantity: 125, unitPrice: 62.0 },
    ],
  },
  {
    id: 'so-491',
    orderId: 'SO-2026-491',
    customerName: 'Cobalt Logistics LLC',
    customerContact: 'procurement@cobaltlogistics.io · +1 (214) 553-9081',
    orderDate: '2026-12-16',
    paymentMethod: 'Wire Transfer',
    paymentStatus: 'paid',
    orderStatus: 'shipped',
    items: [
      { sku: 'SKU-5510', name: 'Managed PoE Warehouse Switch (24-Port)', quantity: 14, unitPrice: 549.0 },
      { sku: 'SKU-8840', name: 'Pallet Stretch Film Roll (18 in)', quantity: 80, unitPrice: 45.0 },
    ],
  },
  {
    id: 'so-490',
    orderId: 'SO-2026-490',
    customerName: 'Harborline Fulfillment',
    customerContact: 'ops@harborline.com · +1 (973) 402-1190',
    orderDate: '2026-12-15',
    paymentMethod: 'ACH Direct',
    paymentStatus: 'paid',
    orderStatus: 'completed',
    items: [
      { sku: 'SKU-1044', name: 'RFID Smart Tag Pack (500ct)', quantity: 60, unitPrice: 315.0 },
      { sku: 'SKU-3905', name: 'Cold-Chain Temperature Logger', quantity: 55, unitPrice: 148.0 },
    ],
  },
  {
    id: 'so-489',
    orderId: 'SO-2026-489',
    customerName: 'Summit Hardware Co.',
    customerContact: 'buying@summithardware.com · +1 (614) 712-4430',
    orderDate: '2026-12-14',
    paymentMethod: 'Corporate Card',
    paymentStatus: 'pending',
    orderStatus: 'pending',
    items: [
      { sku: 'SKU-6731', name: 'Hydraulic Pallet Jack Seal Kit', quantity: 32, unitPrice: 105.0 },
      { sku: 'SKU-7120', name: 'High-Visibility Safety Vest (Class 2)', quantity: 72, unitPrice: 28.5 },
    ],
  },
  {
    id: 'so-488',
    orderId: 'SO-2026-488',
    customerName: 'Northstar Cold Storage',
    customerContact: 'supply@northstarcold.com · +1 (206) 338-7820',
    orderDate: '2026-12-12',
    paymentMethod: 'Net 30 Invoice',
    paymentStatus: 'partial',
    orderStatus: 'pending',
    items: [
      { sku: 'SKU-3905', name: 'Cold-Chain Temperature Logger', quantity: 80, unitPrice: 148.0 },
    ],
  },
  {
    id: 'so-487',
    orderId: 'SO-2026-487',
    customerName: 'Evergreen Supply Partners',
    customerContact: 'accounts@evergreensupply.co · +1 (312) 609-1455',
    orderDate: '2026-12-10',
    paymentMethod: 'Wire Transfer',
    paymentStatus: 'paid',
    orderStatus: 'completed',
    items: [
      { sku: 'SKU-4092', name: 'Industrial Barcode Scanner', quantity: 24, unitPrice: 249.0 },
      { sku: 'SKU-7120', name: 'High-Visibility Safety Vest (Class 2)', quantity: 140, unitPrice: 28.5 },
    ],
  },
  {
    id: 'so-486',
    orderId: 'SO-2026-486',
    customerName: 'Cascade Distribution',
    customerContact: 'team@cascadedist.net · +1 (503) 441-9920',
    orderDate: '2026-12-08',
    paymentMethod: 'Corporate Card',
    paymentStatus: 'refunded',
    orderStatus: 'cancelled',
    items: [
      { sku: 'SKU-8840', name: 'Pallet Stretch Film Roll (18 in)', quantity: 65, unitPrice: 45.0 },
    ],
  },
];

export function calculateSalesTotal(items = []) {
  return items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
    0
  );
}

export function calculateSalesUnits(items = []) {
  return items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}
