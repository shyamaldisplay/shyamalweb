import { Router } from 'express';
import { requireAdmin } from '../../middleware/auth';
import { noStore } from '../../middleware/noStore';
import {
  invalidatePublicCacheOnDelete,
  invalidatePublicCacheOnWrite,
} from '../../middleware/cacheInvalidation';
import authRouter from './auth';
import dashboardRouter from './dashboard';
import reportsRouter from './reports';
import categoriesRouter from './categories';
import productsRouter from './products';
import variantsRouter from './variants';
import uploadRouter from './upload';
import bannersRouter from './banners';
import inquiriesRouter from './inquiries';
import customersRouter from './customers';
import settingsRouter from './settings';
import businessProfilesRouter from './businessProfiles';
import metaRouter from './meta';
import invoicesRouter from './invoices';
import paymentsRouter from './payments';

const router = Router();

router.use(noStore);
router.use('/auth', authRouter);

router.use(requireAdmin);
router.use('/dashboard', dashboardRouter);
router.use('/reports', reportsRouter);
router.use('/categories', invalidatePublicCacheOnWrite, categoriesRouter);
router.use('/products', invalidatePublicCacheOnWrite, productsRouter);
router.use('/variants', invalidatePublicCacheOnWrite, variantsRouter);
router.use('/upload', invalidatePublicCacheOnDelete, uploadRouter);
router.use('/banners', invalidatePublicCacheOnWrite, bannersRouter);
router.use('/inquiries', inquiriesRouter);
router.use('/customers', customersRouter);
router.use('/settings', invalidatePublicCacheOnWrite, settingsRouter);
router.use('/business-profiles', invalidatePublicCacheOnWrite, businessProfilesRouter);
router.use('/meta', metaRouter);
router.use('/invoices', invoicesRouter);
router.use('/payments', paymentsRouter);

export default router;
