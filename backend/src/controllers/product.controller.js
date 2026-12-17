import { asyncHandler } from '../utils/asyncHandler.js';
import * as productService from '../services/product.service.js';

export const listProducts = asyncHandler(async (req, res) => {
  const result = await productService.listProducts(req.query);
  res.json({ success: true, ...result });
});

export const getProduct = asyncHandler(async (req, res) => {
  const data = await productService.getProductById(req.params.id);
  res.json({ success: true, data });
});

export const createProduct = asyncHandler(async (req, res) => {
  const data = await productService.createProduct(req.body);
  res.status(201).json({ success: true, data });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const data = await productService.updateProduct(req.params.id, req.body);
  res.json({ success: true, data });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const result = await productService.deleteOrArchiveProduct(req.params.id);
  res.json({ success: true, ...result });
});
