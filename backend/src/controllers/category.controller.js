import { asyncHandler } from '../utils/asyncHandler.js';
import * as categoryService from '../services/category.service.js';

export const listCategories = asyncHandler(async (req, res) => {
  const result = await categoryService.listCategories(req.query);
  res.json({ success: true, ...result });
});

export const getCategory = asyncHandler(async (req, res) => {
  const data = await categoryService.getCategoryById(req.params.id);
  res.json({ success: true, data });
});

export const createCategory = asyncHandler(async (req, res) => {
  const data = await categoryService.createCategory(req.body);
  res.status(201).json({ success: true, data });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const data = await categoryService.updateCategory(req.params.id, req.body);
  res.json({ success: true, data });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  await categoryService.deleteCategory(req.params.id);
  res.json({ success: true, message: 'Category deleted' });
});
