import { Router } from 'express';
import { AuthController } from './auth.controller';
import { authGuard } from '../../common/guards/auth.guard';

const router = Router();

router.post('/register', AuthController.register);
router.post('/login', AuthController.login);
router.post('/refresh', AuthController.refresh);
router.get('/me', authGuard, AuthController.getMe);
router.post('/change-password', authGuard, AuthController.changePassword);

export const authRoutes = router;
