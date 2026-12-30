import { Router } from 'express';
import {
  createRoom,
  joinRoom,
  setMeetingPoint,
  updateMyLocation,
} from '../controllers/roomController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.post('/', createRoom);
router.post('/:code/join', joinRoom);
router.patch('/:code/location', updateMyLocation);
router.patch('/:code/meetup', setMeetingPoint);

export default router;
