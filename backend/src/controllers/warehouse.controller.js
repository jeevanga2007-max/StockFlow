import { asyncHandler } from '../utils/asyncHandler.js';
import * as warehouseService from '../services/warehouse.service.js';

export const listWarehouses = asyncHandler(async (req, res) => {
  const result = await warehouseService.listWarehouses(req.query);
  res.json({ success: true, ...result });
});

export const getWarehouse = asyncHandler(async (req, res) => {
  const data = await warehouseService.getWarehouseById(req.params.id);
  res.json({ success: true, data });
});

export const createWarehouse = asyncHandler(async (req, res) => {
  const data = await warehouseService.createWarehouse(req.body);
  res.status(201).json({ success: true, data });
});

export const updateWarehouse = asyncHandler(async (req, res) => {
  const data = await warehouseService.updateWarehouse(req.params.id, req.body);
  res.json({ success: true, data });
});

export const deleteWarehouse = asyncHandler(async (req, res) => {
  await warehouseService.deleteWarehouse(req.params.id);
  res.json({ success: true, message: 'Warehouse deleted' });
});
