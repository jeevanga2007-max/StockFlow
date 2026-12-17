import { asyncHandler } from '../utils/asyncHandler.js';
import * as inventoryService from '../services/inventory.service.js';

export const listInventory = asyncHandler(async (req, res) => {
  const result = await inventoryService.listInventory(req.query);
  res.json({ success: true, ...result });
});

export const getLowStock = asyncHandler(async (req, res) => {
  const data = await inventoryService.getLowStockAlerts();
  res.json({ success: true, data });
});

export const listMovements = asyncHandler(async (req, res) => {
  const result = await inventoryService.listStockMovements(req.query);
  res.json({ success: true, ...result });
});

export const stockIn = asyncHandler(async (req, res) => {
  const data = await inventoryService.stockIn(req.body, req.user.id);
  res.status(201).json({ success: true, data });
});

export const stockOut = asyncHandler(async (req, res) => {
  const data = await inventoryService.stockOut(req.body, req.user.id);
  res.json({ success: true, data });
});

export const adjustStock = asyncHandler(async (req, res) => {
  const data = await inventoryService.adjustStock(req.body, req.user.id);
  res.json({ success: true, data });
});

export const recordDamaged = asyncHandler(async (req, res) => {
  const data = await inventoryService.recordDamagedStock(req.body, req.user.id);
  res.json({ success: true, data });
});
