import { Router } from 'express';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createSalesOrderSchema } from '../validators/operations.validator.js';
import * as soController from '../controllers/salesOrder.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', soController.listSalesOrders);
router.get('/:id', soController.getSalesOrder);

router.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.SALES_PURCHASE_MANAGER),
  validate(createSalesOrderSchema),
  soController.createSalesOrder
);
router.post(
  '/:id/confirm',
  authorize(ROLES.ADMIN, ROLES.SALES_PURCHASE_MANAGER),
  soController.confirmSalesOrder
);
router.post(
  '/:id/dispatch',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  soController.dispatchSalesOrder
);
router.post(
  '/:id/cancel',
  authorize(ROLES.ADMIN, ROLES.SALES_PURCHASE_MANAGER),
  soController.cancelSalesOrder
);
router.post(
  '/:id/return',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.SALES_PURCHASE_MANAGER),
  soController.returnSalesOrder
);

export default router;
