import { asyncHandler } from '../utils/asyncHandler.js';
import { loginUser } from '../services/auth.service.js';

export const login = asyncHandler(async (req, res) => {
  const data = await loginUser(req.body);
  res.json({ success: true, ...data });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});
