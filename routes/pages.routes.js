// ==========================================================
// routes/pages.routes.js
// All content/marketing page routes live here.
// ==========================================================

import { Router } from 'express';
import { attachSpamTrapFields } from '../middleware/spam-protection.middleware.js';
import {
  renderHome,
  renderServices,
  renderWhyUs,
  renderPricing,
  renderAbout,
  renderContact,
} from '../controllers/pages.controller.js';

const router = Router();

router.get('/', renderHome);
router.get('/services', renderServices);
router.get('/why-us', renderWhyUs);
router.get('/pricing', renderPricing);
router.get('/about', renderAbout);
router.get('/contact', attachSpamTrapFields, renderContact);

export default router;
