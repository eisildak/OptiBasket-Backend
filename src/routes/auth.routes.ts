import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import prisma from '../lib/prisma';

const router = Router();

// Company Registration
router.post('/company/register',
  [
    body('name').notEmpty().withMessage('Company name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { name, email, password, phone, address } = req.body;

      const existingCompany = await prisma.company.findUnique({ where: { email } });
      if (existingCompany) {
        return res.status(400).json({ success: false, message: 'Company already exists' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const company = await prisma.company.create({
        data: {
          name,
          email,
          password: hashedPassword,
          phone,
          address,
        },
      });

      const token = jwt.sign(
        { id: company.id, email: company.email, type: 'company' },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as jwt.SignOptions
      );

      return res.status(201).json({
        success: true,
        data: {
          company: {
            id: company.id,
            name: company.name,
            email: company.email,
            phone: company.phone,
            address: company.address,
          },
          token,
        },
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Server error', error });
    }
  }
);

// Company Login
router.post('/company/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { email, password } = req.body;

      const company = await prisma.company.findUnique({ where: { email } });
      if (!company) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      if (!company.isActive) {
        return res.status(403).json({ success: false, message: 'Account is inactive' });
      }

      const isPasswordValid = await bcrypt.compare(password, company.password);
      if (!isPasswordValid) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { id: company.id, email: company.email, type: 'company' },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as jwt.SignOptions
      );

      return res.json({
        success: true,
        data: {
          company: {
            id: company.id,
            name: company.name,
            email: company.email,
            phone: company.phone,
            address: company.address,
          },
          token,
        },
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Server error', error });
    }
  }
);

// User Registration
router.post('/user/register',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { email, password, firstName, lastName, phone } = req.body;

      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ success: false, message: 'User already exists' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          phone,
        },
      });

      const token = jwt.sign(
        { id: user.id, email: user.email, type: 'user' },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as jwt.SignOptions
      );

      return res.status(201).json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            phone: user.phone,
          },
          token,
        },
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Server error', error });
    }
  }
);

// User Login
router.post('/user/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, errors: errors.array() });
      }

      const { email, password } = req.body;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      if (!user.isActive) {
        return res.status(403).json({ success: false, message: 'Account is inactive' });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, type: 'user' },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as jwt.SignOptions
      );

      return res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            phone: user.phone,
          },
          token,
        },
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: 'Server error', error });
    }
  }
);

export default router;
