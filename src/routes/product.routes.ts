import { Router, Request, Response } from 'express';
import multer from 'multer';
import xlsx from 'xlsx';
import { authMiddleware, companyOnly } from '../middleware/auth.middleware';
import prisma from '../lib/prisma';

const router = Router();

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.mimetype === 'application/vnd.ms-excel') {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed'));
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

// Upload products from Excel
router.post('/upload', authMiddleware, companyOnly, upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const workbook = xlsx.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet);

    const products = [];
    const errors = [];

    for (let i = 0; i < data.length; i++) {
      const row: any = data[i];
      
      try {
        // Expected columns: name, barcode, category, brand, description, price, stock, unit
        if (!row.name || !row.price) {
          errors.push({ row: i + 2, error: 'Name and price are required' });
          continue;
        }

        const productData = {
          name: String(row.name),
          barcode: row.barcode ? String(row.barcode) : null,
          category: row.category ? String(row.category) : null,
          brand: row.brand ? String(row.brand) : null,
          description: row.description ? String(row.description) : null,
          price: parseFloat(row.price),
          stock: row.stock ? parseInt(row.stock) : 0,
          unit: row.unit ? String(row.unit) : null,
          imageUrl: row.imageUrl ? String(row.imageUrl) : null,
        };

        let product;

        if (row.barcode) {
          product = await prisma.product.upsert({
            where: {
              companyId_barcode: {
                companyId: req.user!.id,
                barcode: String(row.barcode)
              }
            },
            update: productData,
            create: {
              ...productData,
              companyId: req.user!.id,
            },
          });
        } else {
          product = await prisma.product.upsert({
            where: {
              companyId_name: {
                companyId: req.user!.id,
                name: String(row.name)
              }
            },
            update: productData,
            create: {
              ...productData,
              companyId: req.user!.id,
            },
          });
        }

        products.push(product);
      } catch (error) {
        errors.push({ row: i + 2, error: 'Failed to process product' });
      }
    }

    res.json({
      success: true,
      data: {
        processed: products.length,
        errors: errors.length,
        errorDetails: errors,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error processing file', error });
  }
});

// Get all products for a company
router.get('/', authMiddleware, companyOnly, async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, search, category } = req.query;

    const where: any = { companyId: req.user!.id };
    
    if (search) {
      where.OR = [
        { name: { contains: String(search), mode: 'insensitive' } },
        { barcode: { contains: String(search), mode: 'insensitive' } },
      ];
    }
    
    if (category) {
      where.category = String(category);
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error });
  }
});

// Get product comparison (public endpoint)
router.get('/compare', async (req: Request, res: Response) => {
  try {
    const { name, barcode } = req.query;

    if (!name && !barcode) {
      return res.status(400).json({ 
        success: false, 
        message: 'Product name or barcode is required' 
      });
    }

    const where: any = { isActive: true };
    
    if (barcode) {
      where.barcode = String(barcode);
    } else if (name) {
      where.name = { contains: String(name), mode: 'insensitive' };
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        company: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { price: 'asc' },
    });

    res.json({
      success: true,
      data: {
        products,
        cheapest: products[0] || null,
        priceRange: products.length > 0 
          ? {
              min: Math.min(...products.map(p => p.price)),
              max: Math.max(...products.map(p => p.price)),
            }
          : null,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error });
  }
});

// Create/Update single product
router.post('/', authMiddleware, companyOnly, async (req: Request, res: Response) => {
  try {
    const { name, barcode, category, brand, description, price, stock, unit, imageUrl } = req.body;

    if (!name || !price) {
      return res.status(400).json({ success: false, message: 'Name and price are required' });
    }

    const product = await prisma.product.create({
      data: {
        companyId: req.user!.id,
        name,
        barcode,
        category,
        brand,
        description,
        price: parseFloat(price),
        stock: stock || 0,
        unit,
        imageUrl,
      },
    });

    res.status(201).json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error });
  }
});

// Update product
router.put('/:id', authMiddleware, companyOnly, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, barcode, category, brand, description, price, stock, unit, imageUrl, isActive } = req.body;

    const product = await prisma.product.updateMany({
      where: { id, companyId: req.user!.id },
      data: {
        name,
        barcode,
        category,
        brand,
        description,
        price: price ? parseFloat(price) : undefined,
        stock: stock !== undefined ? parseInt(stock) : undefined,
        unit,
        imageUrl,
        isActive,
      },
    });

    if (product.count === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, message: 'Product updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error });
  }
});

// Delete product
router.delete('/:id', authMiddleware, companyOnly, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await prisma.product.deleteMany({
      where: { id, companyId: req.user!.id },
    });

    if (result.count === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error });
  }
});

export default router;
