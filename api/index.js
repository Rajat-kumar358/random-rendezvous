import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';

// Load environment variables
dotenv.config();

// Import database connection
import connectDB from '../server/config/db.js';

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Import routes from server
import authRoutes from '../server/routes/authRoutes.js';
import documentRoutes from '../server/routes/documentRoutes.js';
import folderRoutes from '../server/routes/folderRoutes.js';
import adminRoutes from '../server/routes/adminRoutes.js';
import shareRoutes from '../server/routes/shareRoutes.js';
import commentRoutes from '../server/routes/commentRoutes.js';

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/folders', folderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/shares', shareRoutes);
app.use('/api/comments', commentRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'DocVault API is running...' });
});

// Default route
app.get('/', (req, res) => {
  res.send('DocVault API is running...');
});

// Export for Vercel
export default app;
