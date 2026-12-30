import { Router } from 'express';
import {
  createPin,
  deletePin,
  getNearbyPins,
  togglePinUpvote,
} from '../controllers/pinController.js';
import { optionalAuth, protect } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, getNearbyPins);
router.post('/', protect, createPin);
router.post('/:id/upvote', protect, togglePinUpvote);
router.delete('/:id', protect, deletePin);

export default router;
