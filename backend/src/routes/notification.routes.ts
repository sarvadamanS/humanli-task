import { Router } from 'express';
import * as ctrl from '../controllers/notification.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { idParamSchema } from '../validators/ticket.validator';

const router = Router();
router.use(authenticate);

router.get('/', ctrl.list); // ?unread=true
router.patch('/read-all', ctrl.markAllRead);
router.patch('/:id/read', validate(idParamSchema, 'params'), ctrl.markRead);

export default router;
