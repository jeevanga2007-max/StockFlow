export const DATE_RANGE_OPTIONS = [
  { value: '3m', label: 'Last 3 Months', months: 3 },
  { value: '6m', label: 'Last 6 Months', months: 6 },
  { value: '12m', label: 'Last 12 Months', months: 12 },
];

export const MONTHLY_SALES_SERIES = [
  { month: 'Jan', revenue: 54200, orders: 112, unitsSold: 1480 },
  { month: 'Feb', revenue: 58900, orders: 121, unitsSold: 1610 },
  { month: 'Mar', revenue: 63400, orders: 134, unitsSold: 1790 },
  { month: 'Apr', revenue: 61800, orders: 128, unitsSold: 1705 },
  { month: 'May', revenue: 69500, orders: 145, unitsSold: 1920 },
  { month: 'Jun', revenue: 72100, orders: 149, unitsSold: 2010 },
  { month: 'Jul', revenue: 68400, orders: 142, unitsSold: 1890 },
  { month: 'Aug', revenue: 74200, orders: 158, unitsSold: 2140 },
  { month: 'Sep', revenue: 71900, orders: 151, unitsSold: 2050 },
  { month: 'Oct', revenue: 86500, orders: 179, unitsSold: 2420 },
  { month: 'Nov', revenue: 94800, orders: 196, unitsSold: 2680 },
  { month: 'Dec', revenue: 108400, orders: 224, unitsSold: 3040 },
];

export const INVENTORY_BY_CATEGORY = [
  { category: 'Electronics', units: 505, value: 94200 },
  { category: 'Packaging', units: 605, value: 24800 },
  { category: 'Hardware', units: 375, value: 31400 },
  { category: 'Networking', units: 287, value: 118500 },
  { category: 'Safety Gear', units: 348, value: 14900 },
  { category: 'Sensors', units: 249, value: 52600 },
];

export const WAREHOUSE_UTILIZATION = [
  { warehouse: 'WH-01 West', used: 12450, available: 2550, utilization: 83 },
  { warehouse: 'WH-02 Central', used: 19360, available: 2640, utilization: 88 },
  { warehouse: 'WH-03 East', used: 11880, available: 6120, utilization: 66 },
  { warehouse: 'WH-04 Midwest', used: 9480, available: 2520, utilization: 79 },
  { warehouse: 'WH-05 NW', used: 1200, available: 6800, utilization: 15 },
];

export const ORDER_STATUS_BREAKDOWN_BY_RANGE = {
  '3m': [
    { status: 'Completed', count: 412, color: '#10B981' },
    { status: 'Processing', count: 98, color: '#4F46E5' },
    { status: 'Shipped', count: 54, color: '#0EA5E9' },
    { status: 'Pending', count: 24, color: '#F59E0B' },
    { status: 'Cancelled', count: 11, color: '#EF4444' },
  ],
  '6m': [
    { status: 'Completed', count: 748, color: '#10B981' },
    { status: 'Processing', count: 142, color: '#4F46E5' },
    { status: 'Shipped', count: 96, color: '#0EA5E9' },
    { status: 'Pending', count: 43, color: '#F59E0B' },
    { status: 'Cancelled', count: 21, color: '#EF4444' },
  ],
  '12m': [
    { status: 'Completed', count: 1384, color: '#10B981' },
    { status: 'Processing', count: 218, color: '#4F46E5' },
    { status: 'Shipped', count: 152, color: '#0EA5E9' },
    { status: 'Pending', count: 51, color: '#F59E0B' },
    { status: 'Cancelled', count: 34, color: '#EF4444' },
  ],
};

export const PERFORMANCE_SUMMARY_ROWS = [
  {
    id: 'perf-1',
    metric: 'On-Time Shipment SLA',
    value: '96.4%',
    benchmark: '95.0%',
    status: 'approved',
  },
  {
    id: 'perf-2',
    metric: 'Inventory Turnover Rate',
    value: '5.8x',
    benchmark: '5.0x',
    status: 'approved',
  },
  {
    id: 'perf-3',
    metric: 'Order Fulfillment Accuracy',
    value: '99.1%',
    benchmark: '98.5%',
    status: 'approved',
  },
  {
    id: 'perf-4',
    metric: 'Average Supplier Lead Time',
    value: '4.6 days',
    benchmark: '4.0 days',
    status: 'pending',
  },
];
