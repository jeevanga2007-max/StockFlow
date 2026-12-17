import { asyncHandler } from '../utils/asyncHandler.js';
import * as soService from '../services/salesOrder.service.js';

export const listSalesOrders = asyncHandler(async (req, res) => {
  const result = await soService.listSalesOrders(req.query);
  res.json({ success: true, ...result });
});

export const getSalesOrder = asyncHandler(async (req, res) => {
  const data = await soService.getSalesOrderById(req.params.id);
  res.json({ success: true, data });
});

export const createSalesOrder = asyncHandler(async (req, res) => {
  const data = await soService.createSalesOrder(req.body, req.user.id);
  res.status(201).json({ success: true, data });
});

export const confirmSalesOrder = asyncHandler(async (req, res) => {
  const data = await soService.confirmSalesOrder(req.params.id);
  res.json({ success: true, data });
});

export const dispatchSalesOrder = asyncHandler(async (req, res) => {
  const data = await soService.dispatchSalesOrder(req.params.id, req.user.id);
  res.json({ success: true, data });
});

export const cancelSalesOrder = asyncHandler(async (req, res) => {
  const data = await soService.cancelSalesOrder(req.params.id);
  res.json({ success: true, data });
});

export const returnSalesOrder = asyncHandler(async (req, res) => {
  const data = await soService.returnSalesOrder(req.params.id, req.user.id);
  res.json({ success: true, data });
});
