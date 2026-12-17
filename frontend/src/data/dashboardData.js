import { Building2, ClipboardList, PackagePlus, ShoppingBag } from 'lucide-react';

export const DASHBOARD_STATS = [
  {
    id: 'total-products',
    label: 'Total Products',
    value: '1,482',
    trend: '+6.4%',
    trendDirection: 'up',
    subtitle: 'across 14 categories',
  },
  {
    id: 'active-warehouses',
    label: 'Active Warehouses',
    value: '8',
    trend: '91% cap.',
    trendDirection: 'neutral',
    subtitle: '3 regional distribution hubs',
  },
  {
    id: 'pending-orders',
    label: 'Pending Orders',
    value: '27',
    trend: '14 PO · 13 SO',
    trendDirection: 'neutral',
    subtitle: 'awaiting fulfillment',
  },
  {
    id: 'low-stock-items',
    label: 'Low Stock Items',
    value: '19',
    trend: '+4 flagged',
    trendDirection: 'down',
    subtitle: 'below reorder point',
  },
];

export const INVENTORY_OVERVIEW_DATA = [
  { category: 'Electronics', inStock: 420, reserved: 85 },
  { category: 'Hardware', inStock: 365, reserved: 60 },
  { category: 'Packaging', inStock: 510, reserved: 95 },
  { category: 'Networking', inStock: 245, reserved: 42 },
  { category: 'Safety Gear', inStock: 310, reserved: 38 },
  { category: 'Sensors', inStock: 195, reserved: 54 },
];

export const MONTHLY_SALES_DATA = [
  { month: 'Jul', revenue: 68400, orders: 142 },
  { month: 'Aug', revenue: 74200, orders: 158 },
  { month: 'Sep', revenue: 71900, orders: 151 },
  { month: 'Oct', revenue: 86500, orders: 179 },
  { month: 'Nov', revenue: 94800, orders: 196 },
  { month: 'Dec', revenue: 108400, orders: 224 },
];

export const LOW_STOCK_ALERTS = [
  {
    id: 'alert-1',
    name: 'Industrial Barcode Scanner',
    sku: 'SKU-4092',
    warehouse: 'West Hub (WH-01)',
    available: 12,
    reorderPoint: 40,
    status: 'low_stock',
  },
  {
    id: 'alert-2',
    name: 'RFID Smart Tag Pack (500ct)',
    sku: 'SKU-1044',
    warehouse: 'Central Hub (WH-02)',
    available: 0,
    reorderPoint: 25,
    status: 'out_of_stock',
  },
  {
    id: 'alert-3',
    name: 'Thermal Shipping Labels',
    sku: 'SKU-2180',
    warehouse: 'Central Hub (WH-02)',
    available: 18,
    reorderPoint: 60,
    status: 'low_stock',
  },
  {
    id: 'alert-4',
    name: 'Hydraulic Pallet Jack Seal Kit',
    sku: 'SKU-6731',
    warehouse: 'East Hub (WH-03)',
    available: 4,
    reorderPoint: 20,
    status: 'critical',
  },
  {
    id: 'alert-5',
    name: 'ESD Anti-Static Tote Bin',
    sku: 'SKU-3319',
    warehouse: 'North Hub (WH-04)',
    available: 22,
    reorderPoint: 50,
    status: 'low_stock',
  },
];

export const RECENT_PURCHASE_ORDERS = [
  {
    id: 'PO-2026-118',
    supplier: 'Apex Electronics Corp.',
    items: '240 units',
    total: '$18,450',
    eta: 'Dec 19',
    status: 'in_transit',
  },
  {
    id: 'PO-2026-117',
    supplier: 'Nordic Packaging Group',
    items: '1,200 units',
    total: '$6,820',
    eta: 'Dec 18',
    status: 'approved',
  },
  {
    id: 'PO-2026-116',
    supplier: 'Vanguard Sensor Systems',
    items: '85 units',
    total: '$12,900',
    eta: 'Dec 21',
    status: 'pending',
  },
  {
    id: 'PO-2026-115',
    supplier: 'Kestrel Industrial Supply',
    items: '410 units',
    total: '$9,340',
    eta: 'Dec 16',
    status: 'delivered',
  },
];

export const RECENT_SALES_ORDERS = [
  {
    id: 'SO-2026-492',
    customer: 'Meridian Retail Group',
    items: '165 units',
    total: '$24,180',
    date: 'Dec 17',
    status: 'processing',
  },
  {
    id: 'SO-2026-491',
    customer: 'Cobalt Logistics LLC',
    items: '90 units',
    total: '$11,640',
    date: 'Dec 17',
    status: 'shipped',
  },
  {
    id: 'SO-2026-490',
    customer: 'Harborline Fulfillment',
    items: '310 units',
    total: '$31,900',
    date: 'Dec 16',
    status: 'delivered',
  },
  {
    id: 'SO-2026-489',
    customer: 'Summit Hardware Co.',
    items: '48 units',
    total: '$5,420',
    date: 'Dec 16',
    status: 'pending',
  },
];

export const QUICK_ACTIONS = [
  {
    id: 'add-product',
    label: 'Add Product',
    description: 'Register a new SKU, pricing tier, and reorder threshold.',
    route: '/products',
    routeLabel: 'Open Product Management',
    icon: PackagePlus,
  },
  {
    id: 'add-warehouse',
    label: 'Add Warehouse',
    description: 'Configure a new storage facility, capacity, and regional zone.',
    route: '/warehouses',
    routeLabel: 'Open Warehouse Management',
    icon: Building2,
  },
  {
    id: 'create-po',
    label: 'Create Purchase Order',
    description: 'Draft an inbound replenishment order for an approved supplier.',
    route: '/purchase-orders',
    routeLabel: 'Open Purchase Orders',
    icon: ClipboardList,
  },
  {
    id: 'create-so',
    label: 'Create Sales Order',
    description: 'Allocate warehouse stock and schedule an outbound customer order.',
    route: '/sales-orders',
    routeLabel: 'Open Sales Orders',
    icon: ShoppingBag,
  },
];
