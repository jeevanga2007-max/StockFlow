import { Router } from 'express';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createUserSchema, updateUserSchema } from '../validators/auth.validator.js';
import * as userController from '../controllers/user.controller.js';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/', userController.listUsers);
router.post('/', validate(createUserSchema), userController.createUser);
router.put('/:id', validate(updateUserSchema), userController.updateUser);
router.delete('/:id', userController.deleteUser);

export default router;
