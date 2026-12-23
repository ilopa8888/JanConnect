process.loadEnvFile(); // Loads environment variables from .env file
const express = require('express');
const cors = require('cors');
const app = express();
const redisClient = require('./db/redis');

app.use(express.json({ limit: '10kb' }));
app.use(cors({ origin: 'http://localhost:5173' }));

async function startServer() {
  await redisClient.connect();

  const adminComplaints = require('./routes/adminComplaints');
  const authRoutes = require('./routes/auth');

  app.use('/api/admin', adminComplaints);
  app.use('/api/auth', authRoutes);

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exitCode = 1;
});
