import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { testConnection } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';
import { AppError } from './utils/AppError.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import categoryRoutes from './routes/category.routes.js';
import productRoutes from './routes/product.routes.js';
import supplierRoutes from './routes/supplier.routes.js';
import customerRoutes from './routes/customer.routes.js';
import warehouseRoutes from './routes/warehouse.routes.js';
import inventoryRoutes from './routes/inventory.routes.js';
import purchaseOrderRoutes from './routes/purchaseOrder.routes.js';
import salesOrderRoutes from './routes/salesOrder.routes.js';
import transferRoutes from './routes/transfer.routes.js';
import shipmentRoutes from './routes/shipment.routes.js';
import reportRoutes from './routes/report.routes.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan(env.nodeEnv === 'development' ? 'dev' : 'combined'));

// Health check
app.get('/api/health', async (req, res, next) => {
  try {
    let dbStatus = 'disconnected';
    let dbTime = null;
    try {
      const row = await testConnection();
      dbStatus = 'connected';
      dbTime = row.now;
    } catch {
      dbStatus = 'disconnected';
    }
    res.json({
      success: true,
      service: 'StockFlow API',
      environment: env.nodeEnv,
      database: dbStatus,
      timestamp: dbTime || new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/warehouses', warehouseRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
app.use('/api/sales-orders', salesOrderRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/reports', reportRoutes);

// 404 fallback
app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
});

app.use(errorHandler);

export default app;
