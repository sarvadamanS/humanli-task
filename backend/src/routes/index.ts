import { Router } from 'express';
import adminRoutes from './admin.routes';
import authRoutes from './auth.routes';
import notificationRoutes from './notification.routes';
import ticketRoutes from './ticket.routes';

const router = Router();
router.get('/health', (_req, res) => res.json({ success: true, status: 'ok' }));
router.use('/auth', authRoutes);
router.use('/tickets', ticketRoutes);
router.use('/admin', adminRoutes);
router.use('/notifications', notificationRoutes);
export default router;
