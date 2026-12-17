import { Router } from 'express';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { productCreateSchema, productUpdateSchema } from '../validators/master.validator.js';
import * as productController from '../controllers/product.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', productController.listProducts);
router.get('/:id', productController.getProduct);
router.post('/', authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER), validate(productCreateSchema), productController.createProduct);
router.put('/:id', authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER), validate(productUpdateSchema), productController.updateProduct);
router.delete('/:id', authorize(ROLES.ADMIN), productController.deleteProduct);

export default router;
