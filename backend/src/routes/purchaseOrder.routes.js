import { Router } from 'express';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createPurchaseOrderSchema } from '../validators/operations.validator.js';
import * as poController from '../controllers/purchaseOrder.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', poController.listPurchaseOrders);
router.get('/:id', poController.getPurchaseOrder);

router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.SALES_PURCHASE_MANAGER),
  validate(createPurchaseOrderSchema),
  poController.createPurchaseOrder
);
router.patch(
  '/:id/approve',
  authorize(ROLES.ADMIN),
  poController.approvePurchaseOrder
);
router.post(
  '/:id/receive',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  poController.receivePurchaseOrder
);
router.patch(
  '/:id/cancel',
  authorize(ROLES.ADMIN, ROLES.SALES_PURCHASE_MANAGER),
  poController.cancelPurchaseOrder
);

export default router;
