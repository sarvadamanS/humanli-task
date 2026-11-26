import { Router } from 'express';
import * as ctrl from '../controllers/ticket.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  commentSchema,
  createTicketSchema,
  idParamSchema,
  listTicketsQuerySchema,
  paginationQuerySchema,
  updateTicketSchema,
} from '../validators/ticket.validator';

const router = Router();
router.use(authenticate);

router.post('/', validate(createTicketSchema), ctrl.create);
router.get('/', validate(listTicketsQuerySchema, 'query'), ctrl.list);

router.get('/:id', validate(idParamSchema, 'params'), ctrl.getOne);
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateTicketSchema), ctrl.update);
router.delete('/:id', validate(idParamSchema, 'params'), ctrl.remove);

router.get('/:id/activity', validate(idParamSchema, 'params'), ctrl.activity);
router.post('/:id/comments', validate(idParamSchema, 'params'), validate(commentSchema), ctrl.addComment);
router.get(
  '/:id/comments',
  validate(idParamSchema, 'params'),
  validate(paginationQuerySchema, 'query'),
  ctrl.listComments,
);

export default router;
