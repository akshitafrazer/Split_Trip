import express from 'express';
import cors from 'cors';
import trips from './routes/trips.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/trips', trips);

app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid value or id' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

export default app;
