import { asyncHandler } from '../utils/asyncHandler.js';
import * as poService from '../services/purchaseOrder.service.js';

export const listPurchaseOrders = asyncHandler(async (req, res) => {
  const result = await poService.listPurchaseOrders(req.query);
  res.json({ success: true, ...result });
});

export const getPurchaseOrder = asyncHandler(async (req, res) => {
  const data = await poService.getPurchaseOrderById(req.params.id);
  res.json({ success: true, data });
});

export const createPurchaseOrder = asyncHandler(async (req, res) => {
  const data = await poService.createPurchaseOrder(req.body, req.user.id);
  res.status(201).json({ success: true, data });
});

export const approvePurchaseOrder = asyncHandler(async (req, res) => {
  const data = await poService.approvePurchaseOrder(req.params.id, req.user.id);
  res.json({ success: true, data });
});

export const receivePurchaseOrder = asyncHandler(async (req, res) => {
  const data = await poService.receivePurchaseOrder(req.params.id, req.user.id);
  res.json({ success: true, data });
});

export const cancelPurchaseOrder = asyncHandler(async (req, res) => {
  const data = await poService.cancelPurchaseOrder(req.params.id);
  res.json({ success: true, data });
});
