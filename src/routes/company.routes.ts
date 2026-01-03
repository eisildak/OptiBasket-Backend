import { Router, Request, Response } from 'express';
import { authMiddleware, companyOnly } from '../middleware/auth.middleware';
import prisma from '../lib/prisma';

const router = Router();

// Get company profile
router.get('/profile', authMiddleware, companyOnly, async (req: Request, res: Response) => {
  try {
    const company = await prisma.company.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found' });
    }

    res.json({ success: true, data: company });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error });
  }
});

// Update company profile
router.put('/profile', authMiddleware, companyOnly, async (req: Request, res: Response) => {
  try {
    const { name, phone, address } = req.body;

    const company = await prisma.company.update({
      where: { id: req.user!.id },
      data: { name, phone, address },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
      },
    });

    res.json({ success: true, data: company });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error });
  }
});

export default router;
