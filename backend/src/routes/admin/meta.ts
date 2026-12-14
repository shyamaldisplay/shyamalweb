import { Router } from 'express';
import { INDIAN_STATES } from '../../lib/states';

const router = Router();

router.get('/states', (_req, res) => {
  res.json({ data: INDIAN_STATES });
});

export default router;
