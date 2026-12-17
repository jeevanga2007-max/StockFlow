export const SUPPLIER_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export const INITIAL_SUPPLIERS = [
  {
    id: 'SUP-101',
    name: 'Apex Electronics Corp.',
    contactPerson: 'Vikram Mehta',
    email: 'v.mehta@apexelectronics.com',
    phone: '+91 98204 51290',
    location: 'Mumbai, MH',
    address: 'Plot 42, MIDC Industrial Estate, Andheri East, Mumbai, MH 400093',
    gstNumber: '27AABCA4821M1Z5',
    status: 'active',
    isNew: false,
    purchaseOrders: [
      { id: 'PO-2026-118', date: 'Dec 15, 2026', items: '240 units', amount: 18450, status: 'in_transit' },
      { id: 'PO-2026-094', date: 'Nov 22, 2026', items: '180 units', amount: 14200, status: 'delivered' },
      { id: 'PO-2026-071', date: 'Oct 10, 2026', items: '310 units', amount: 22900, status: 'delivered' },
    ],
  },
  {
    id: 'SUP-102',
    name: 'Nordic Packaging Group',
    contactPerson: 'Ananya Sharma',
    email: 'ananya@nordicpack.in',
    phone: '+91 98450 77312',
    location: 'Bengaluru, KA',
    address: '18 Peenya Phase II, Industrial Area, Bengaluru, KA 560058',
    gstNumber: '29AAACN7392K1Z8',
    status: 'active',
    isNew: true,
    purchaseOrders: [
      { id: 'PO-2026-117', date: 'Dec 14, 2026', items: '1,200 units', amount: 6820, status: 'approved' },
      { id: 'PO-2026-089', date: 'Nov 12, 2026', items: '950 units', amount: 5400, status: 'delivered' },
    ],
  },
  {
    id: 'SUP-103',
    name: 'Vanguard Sensor Systems',
    contactPerson: 'Rohan Deshmukh',
    email: 'rohan@vanguardsensors.io',
    phone: '+91 97654 22810',
    location: 'Pune, MH',
    address: 'Sector 7, Bhosari Industrial Zone, Pune, MH 411026',
    gstNumber: '27AAACV9104D1Z2',
    status: 'active',
    isNew: true,
    purchaseOrders: [
      { id: 'PO-2026-116', date: 'Dec 12, 2026', items: '85 units', amount: 12900, status: 'pending' },
      { id: 'PO-2026-082', date: 'Nov 03, 2026', items: '110 units', amount: 16500, status: 'delivered' },
    ],
  },
  {
    id: 'SUP-104',
    name: 'Kestrel Industrial Supply',
    contactPerson: 'Siddharth Rao',
    email: 's.rao@kestrelsupply.com',
    phone: '+91 98112 64095',
    location: 'Gurugram, HR',
    address: 'Unit 9, Udyog Vihar Phase IV, Gurugram, HR 122015',
    gstNumber: '06AAACK5521F1Z9',
    status: 'active',
    isNew: false,
    purchaseOrders: [
      { id: 'PO-2026-115', date: 'Dec 08, 2026', items: '410 units', amount: 9340, status: 'delivered' },
      { id: 'PO-2026-079', date: 'Oct 29, 2026', items: '290 units', amount: 7180, status: 'delivered' },
    ],
  },
  {
    id: 'SUP-105',
    name: 'Meridian Fasteners & Steel',
    contactPerson: 'Kavita Iyer',
    email: 'kavita@meridiansteel.co.in',
    phone: '+91 98401 33940',
    location: 'Chennai, TN',
    address: '214 Ambattur Industrial Estate, Chennai, TN 600058',
    gstNumber: '33AAACM8812L1Z4',
    status: 'inactive',
    isNew: false,
    purchaseOrders: [
      { id: 'PO-2026-052', date: 'Sep 18, 2026', items: '600 units', amount: 8950, status: 'delivered' },
    ],
  },
  {
    id: 'SUP-106',
    name: 'Helios Safety & Gear Ltd.',
    contactPerson: 'Nikhil Verma',
    email: 'nikhil@heliosgear.in',
    phone: '+91 99031 84520',
    location: 'Ahmedabad, GJ',
    address: 'Block C, Sanand GIDC Estate, Ahmedabad, GJ 382110',
    gstNumber: '24AAACH6147P1Z1',
    status: 'active',
    isNew: false,
    purchaseOrders: [
      { id: 'PO-2026-109', date: 'Dec 02, 2026', items: '520 units', amount: 11250, status: 'delivered' },
      { id: 'PO-2026-064', date: 'Oct 01, 2026', items: '340 units', amount: 7420, status: 'delivered' },
    ],
  },
];

export function extractLocationFromAddress(address) {
  const parts = String(address || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    const city = parts[parts.length - 2];
    const stateZip = parts[parts.length - 1].replace(/\d{5,6}/g, '').trim();
    return stateZip ? `${city}, ${stateZip}` : city;
  }

  return parts[0] || 'N/A';
}

export function getTotalPurchaseValue(supplier) {
  return (supplier?.purchaseOrders || []).reduce(
    (sum, po) => sum + (Number(po.amount) || 0),
    0
  );
}
