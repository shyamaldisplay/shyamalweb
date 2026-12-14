import { Router } from 'express';
import { noStore } from '../../middleware/noStore';
import settingsRouter from './settings';
import bannersRouter from './banners';
import categoriesRouter from './categories';
import productsRouter from './products';
import searchRouter from './search';
import inquiriesRouter from './inquiries';

const router = Router();

router.use('/settings', settingsRouter);
router.use('/banners', bannersRouter);
router.use('/categories', categoriesRouter);
router.use('/products', productsRouter);
router.use('/search', searchRouter);
router.use('/inquiries', noStore, inquiriesRouter);

export default router;
