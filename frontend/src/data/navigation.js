import {
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Truck,
  Warehouse,
} from 'lucide-react';

export const NAV_ITEMS = [
  {
    path: '/',
    label: 'Dashboard',
    section: 'Overview',
    description: 'Real-time operational overview across inventory, orders, and fulfillment.',
    icon: LayoutDashboard,
  },
  {
    path: '/products',
    label: 'Product Management',
    section: 'Catalog & Stock',
    description: 'Manage SKUs, pricing tiers, categories, and reorder thresholds.',
    icon: Package,
  },
  {
    path: '/warehouses',
    label: 'Warehouse Management',
    section: 'Catalog & Stock',
    description: 'Monitor warehouse capacity, zones, and regional distribution hubs.',
    icon: Warehouse,
  },
  {
    path: '/suppliers',
    label: 'Supplier Management',
    section: 'Catalog & Stock',
    description: 'Track vendor performance, lead times, and procurement contracts.',
    icon: Building2,
  },
  {
    path: '/purchase-orders',
    label: 'Purchase Orders',
    section: 'Orders & Logistics',
    description: 'Create, approve, and receive inbound replenishment orders.',
    icon: ClipboardList,
  },
  {
    path: '/sales-orders',
    label: 'Sales Orders',
    section: 'Orders & Logistics',
    description: 'Manage customer fulfillment, allocations, and order dispatch.',
    icon: ShoppingBag,
  },
  {
    path: '/inventory',
    label: 'Inventory Management',
    section: 'Orders & Logistics',
    description: 'Audit stock levels, bin transfers, and low-stock alerts.',
    icon: Boxes,
  },
  {
    path: '/shipments',
    label: 'Shipment Tracking',
    section: 'Orders & Logistics',
    description: 'Follow carrier milestones, ETAs, and delivery exceptions.',
    icon: Truck,
  },
  {
    path: '/analytics',
    label: 'Analytics & Reports',
    section: 'Insights',
    description: 'Analyze inventory turnover, supplier SLA, and demand trends.',
    icon: BarChart3,
  },
];

export function getRouteMeta(pathname) {
  return NAV_ITEMS.find((item) => item.path === pathname) || NAV_ITEMS[0];
}
