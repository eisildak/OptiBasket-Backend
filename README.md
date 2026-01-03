# OptiBasket Backend API

Backend API for OptiBasket - A product price comparison platform where companies can manage their product prices and customers can compare prices across different vendors.

## 🚀 Features

- **Company Management**: Registration, authentication, and profile management
- **Product Management**: CRUD operations for products with Excel bulk upload
- **Price Comparison**: Public API for comparing product prices across companies
- **JWT Authentication**: Secure authentication for companies and users
- **Excel Upload**: Bulk product upload via Excel files
- **PostgreSQL Database**: Reliable data storage with Prisma ORM

## 📋 Prerequisites

- Node.js 18+
- PostgreSQL 14+ (or Docker)
- npm or yarn

## 🛠️ Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Database

**Option A: Using Docker**
```bash
docker-compose up -d
```

**Option B: Local PostgreSQL**
- Install PostgreSQL locally
- Create database named `optibasket`

### 3. Environment Configuration

```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
PORT=3000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:password@localhost:5432/optibasket?schema=public"
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5000
```

### 4. Run Migrations

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 5. Start Development Server

```bash
npm run dev
```

Server will run on `http://localhost:3000`

## 📚 API Documentation

### Authentication Endpoints

#### Company Registration
```http
POST /api/auth/company/register
Content-Type: application/json

{
  "name": "Market A",
  "email": "market@example.com",
  "password": "password123",
  "phone": "+90 555 123 4567",
  "address": "Istanbul, Turkey"
}
```

#### Company Login
```http
POST /api/auth/company/login
Content-Type: application/json

{
  "email": "market@example.com",
  "password": "password123"
}
```

#### User Registration
```http
POST /api/auth/user/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe"
}
```

### Product Endpoints

#### Upload Products from Excel
```http
POST /api/products/upload
Authorization: Bearer {company_token}
Content-Type: multipart/form-data

file: [Excel file]
```

**Excel Format:**
| name | barcode | category | brand | price | stock | unit |
|------|---------|----------|-------|-------|-------|------|
| Apple | 123456 | Fruits | Fresh | 5.99 | 100 | kg |

#### Get Company Products
```http
GET /api/products?page=1&limit=50&search=apple&category=fruits
Authorization: Bearer {company_token}
```

#### Compare Product Prices (Public)
```http
GET /api/products/compare?name=apple
# or
GET /api/products/compare?barcode=123456
```

#### Create Product
```http
POST /api/products
Authorization: Bearer {company_token}
Content-Type: application/json

{
  "name": "Apple",
  "barcode": "123456",
  "category": "Fruits",
  "brand": "Fresh",
  "price": 5.99,
  "stock": 100,
  "unit": "kg"
}
```

#### Update Product
```http
PUT /api/products/{id}
Authorization: Bearer {company_token}
Content-Type: application/json

{
  "price": 6.99,
  "stock": 150
}
```

#### Delete Product
```http
DELETE /api/products/{id}
Authorization: Bearer {company_token}
```

### Company Endpoints

#### Get Company Profile
```http
GET /api/companies/profile
Authorization: Bearer {company_token}
```

#### Update Company Profile
```http
PUT /api/companies/profile
Authorization: Bearer {company_token}
Content-Type: application/json

{
  "name": "Market A Plus",
  "phone": "+90 555 999 8888",
  "address": "New Address"
}
```

## 🗄️ Database Schema

### Company
- id (UUID)
- name
- email (unique)
- password (hashed)
- phone
- address
- isActive
- createdAt
- updatedAt

### Product
- id (UUID)
- companyId (FK)
- name
- barcode
- category
- brand
- description
- price
- stock
- unit
- imageUrl
- isActive
- createdAt
- updatedAt

### User
- id (UUID)
- email (unique)
- password (hashed)
- firstName
- lastName
- phone
- isActive
- createdAt
- updatedAt

## 🔧 Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run prisma:generate` - Generate Prisma Client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio (Database GUI)

## 📝 Project Structure

```
src/
├── index.ts              # Application entry point
├── lib/
│   └── prisma.ts         # Prisma client singleton
├── middleware/
│   └── auth.middleware.ts # JWT authentication middleware
└── routes/
    ├── auth.routes.ts    # Authentication endpoints
    ├── company.routes.ts # Company management endpoints
    └── product.routes.ts # Product management endpoints
```

## 🔐 Security

- Passwords hashed with bcrypt
- JWT token-based authentication
- Request validation with express-validator
- CORS configuration
- File upload size limits

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Variables for Production
- Set `NODE_ENV=production`
- Use strong `JWT_SECRET`
- Configure proper `DATABASE_URL`
- Set appropriate `ALLOWED_ORIGINS`

## 📄 License

ISC
