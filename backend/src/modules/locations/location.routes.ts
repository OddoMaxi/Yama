import { Router } from 'express';
import * as controller from './location.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';
import { validate } from '../../shared/middleware/validation.middleware';
import { updateLocationSchema, locationHistorySchema } from './location.schema';

const router = Router();

router.use(authenticate);

router.put('/me', validate(updateLocationSchema), controller.updateLocation);
router.get('/friends', controller.getFriendsLocations);
router.get('/history', validate(locationHistorySchema, 'query'), controller.getLocationHistory);
router.get('/:userId/last', controller.getLastLocation);

export default router;
