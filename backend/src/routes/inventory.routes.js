import { Router } from 'express';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { stockAdjustSchema, stockOperationSchema } from '../validators/operations.validator.js';
import * as inventoryController from '../controllers/inventory.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', inventoryController.listInventory);
router.get('/low-stock', inventoryController.getLowStock);
router.get('/movements', inventoryController.listMovements);

router.post(
  '/stock-in',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  validate(stockOperationSchema),
  inventoryController.stockIn
);
router.post(
  '/stock-out',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  validate(stockOperationSchema),
  inventoryController.stockOut
);
router.post(
  '/adjust',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  validate(stockAdjustSchema),
  inventoryController.adjustStock
);
router.post(
  '/damaged',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  validate(stockOperationSchema),
  inventoryController.recordDamaged
);

export default router;
