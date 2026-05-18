import { Router } from 'express';
import * as controller from './user.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';
import { validate } from '../../shared/middleware/validation.middleware';
import { updateProfileSchema, searchUsersSchema } from './user.schema';

const router = Router();

router.use(authenticate);

router.get('/me', controller.getProfile);
router.patch('/me', validate(updateProfileSchema), controller.updateProfile);
router.get('/search', validate(searchUsersSchema, 'query'), controller.searchUsers);

export default router;
