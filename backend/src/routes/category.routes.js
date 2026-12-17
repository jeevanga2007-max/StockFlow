import { Router } from 'express';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { categorySchema } from '../validators/master.validator.js';
import * as categoryController from '../controllers/category.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', categoryController.listCategories);
router.get('/:id', categoryController.getCategory);
router.post('/', authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER), validate(categorySchema), categoryController.createCategory);
router.put('/:id', authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER), validate(categorySchema.partial()), categoryController.updateCategory);
router.delete('/:id', authorize(ROLES.ADMIN), categoryController.deleteCategory);

export default router;
