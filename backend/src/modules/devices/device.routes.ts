import { Router } from 'express';
import * as controller from './device.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';
import { validate } from '../../shared/middleware/validation.middleware';
import { registerDeviceSchema, updateDeviceSchema } from './device.schema';

const router = Router();

router.use(authenticate);

router.get('/', controller.getUserDevices);
router.post('/', validate(registerDeviceSchema), controller.registerDevice);
router.patch('/:id', validate(updateDeviceSchema), controller.updateDevice);
router.delete('/:id', controller.deactivateDevice);

export default router;
