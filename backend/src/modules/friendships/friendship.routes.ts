import { Router } from 'express';
import * as controller from './friendship.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';
import { validate } from '../../shared/middleware/validation.middleware';
import { sendRequestSchema, respondRequestSchema } from './friendship.schema';

const router = Router();

router.use(authenticate);

router.get('/', controller.getFriends);
router.get('/pending', controller.getPendingRequests);
router.post('/request', validate(sendRequestSchema), controller.sendRequest);
router.patch('/request/:id', validate(respondRequestSchema), controller.respondToRequest);
router.delete('/:id', controller.removeFriend);

export default router;
