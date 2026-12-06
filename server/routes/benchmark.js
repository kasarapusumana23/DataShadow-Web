
const express = require('express');
const router = express.Router();

const { calculateBenchmark } =
  require('../services/benchmarkService');

router.post('/', (req, res) => {
  try {
    const result = calculateBenchmark(req.body);

    res.json({
      success: true,
      message: 'Privacy-preserving benchmark completed',
      result
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
