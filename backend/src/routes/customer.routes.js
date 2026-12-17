import { Router } from 'express';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { customerSchema } from '../validators/master.validator.js';
import * as customerController from '../controllers/customer.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', customerController.listCustomers);
router.get('/:id', customerController.getCustomer);
router.post('/', authorize(ROLES.ADMIN, ROLES.SALES_PURCHASE_MANAGER), validate(customerSchema), customerController.createCustomer);
router.put('/:id', authorize(ROLES.ADMIN, ROLES.SALES_PURCHASE_MANAGER), validate(customerSchema.partial()), customerController.updateCustomer);
router.delete('/:id', authorize(ROLES.ADMIN), customerController.deleteCustomer);

export default router;
