import { asyncHandler } from '../utils/asyncHandler.js';
import * as supplierService from '../services/supplier.service.js';

export const listSuppliers = asyncHandler(async (req, res) => {
  const result = await supplierService.listSuppliers(req.query);
  res.json({ success: true, ...result });
});

export const getSupplier = asyncHandler(async (req, res) => {
  const data = await supplierService.getSupplierById(req.params.id);
  res.json({ success: true, data });
});

export const createSupplier = asyncHandler(async (req, res) => {
  const data = await supplierService.createSupplier(req.body);
  res.status(201).json({ success: true, data });
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const data = await supplierService.updateSupplier(req.params.id, req.body);
  res.json({ success: true, data });
});

export const deleteSupplier = asyncHandler(async (req, res) => {
  await supplierService.deleteSupplier(req.params.id);
  res.json({ success: true, message: 'Supplier deleted' });
});

export const linkProduct = asyncHandler(async (req, res) => {
  const data = await supplierService.linkSupplierProduct(req.params.id, req.body);
  res.status(201).json({ success: true, data });
});

export const unlinkProduct = asyncHandler(async (req, res) => {
  await supplierService.unlinkSupplierProduct(req.params.id, req.params.productId);
  res.json({ success: true, message: 'Product unlinked from supplier' });
});
