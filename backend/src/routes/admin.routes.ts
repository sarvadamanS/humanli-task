import { Router } from 'express';
import { Role } from '@prisma/client';
import * as ctrl from '../controllers/admin.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  adminUpdateTicketSchema,
  idParamSchema,
  listTicketsQuerySchema,
} from '../validators/ticket.validator';

const router = Router();
router.use(authenticate, requireRole(Role.ADMIN));

router.get('/tickets', validate(listTicketsQuerySchema, 'query'), ctrl.listAll);
router.patch(
  '/tickets/:id',
  validate(idParamSchema, 'params'),
  validate(adminUpdateTicketSchema),
  ctrl.updateTicket,
);
router.get('/stats', ctrl.stats);

export default router;
