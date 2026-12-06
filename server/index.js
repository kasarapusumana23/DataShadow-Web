
const express = require('express');
const cors = require('cors');

const benchmarkRoutes = require('./routes/benchmark');

const app = express();
const PORT = 5000;

app.use(cors({
  origin: 'http://localhost:5173'
}));

app.use(express.json({ limit: '10kb' }));

app.get('/', (req, res) => {
  res.json({
    message: 'DataShadow API is running!',
    status: 'success'
  });
});

app.use('/api/benchmark', benchmarkRoutes);

app.listen(PORT, () => {
  console.log(`DataShadow server running at http://localhost:${PORT}`);
});
