import { Router } from 'express';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { warehouseSchema } from '../validators/master.validator.js';
import * as warehouseController from '../controllers/warehouse.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', warehouseController.listWarehouses);
router.get('/:id', warehouseController.getWarehouse);
router.post('/', authorize(ROLES.ADMIN), validate(warehouseSchema), warehouseController.createWarehouse);
router.put('/:id', authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER), validate(warehouseSchema.partial()), warehouseController.updateWarehouse);
router.delete('/:id', authorize(ROLES.ADMIN), warehouseController.deleteWarehouse);

export default router;
