import { Router } from 'express';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { supplierSchema, supplierProductSchema } from '../validators/master.validator.js';
import * as supplierController from '../controllers/supplier.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', supplierController.listSuppliers);
router.get('/:id', supplierController.getSupplier);
router.post('/', authorize(ROLES.ADMIN, ROLES.SALES_PURCHASE_MANAGER), validate(supplierSchema), supplierController.createSupplier);
router.put('/:id', authorize(ROLES.ADMIN, ROLES.SALES_PURCHASE_MANAGER), validate(supplierSchema.partial()), supplierController.updateSupplier);
router.delete('/:id', authorize(ROLES.ADMIN), supplierController.deleteSupplier);

router.post('/:id/products', authorize(ROLES.ADMIN, ROLES.SALES_PURCHASE_MANAGER), validate(supplierProductSchema), supplierController.linkProduct);
router.delete('/:id/products/:productId', authorize(ROLES.ADMIN, ROLES.SALES_PURCHASE_MANAGER), supplierController.unlinkProduct);

export default router;
