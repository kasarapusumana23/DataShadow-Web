
function calculateBenchmark(data) {
  // Validate request body
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid request body');
  }

  // Strict privacy allowlist
  const allowedFields = ['cardioMetabolicRisk'];

  const receivedFields = Object.keys(data);

  const unexpectedFields = receivedFields.filter(
    field => !allowedFields.includes(field)
  );

  if (unexpectedFields.length > 0) {
    throw new Error('Unexpected fields rejected');
  }

  // Require the derived score
  if (!Object.prototype.hasOwnProperty.call(data, 'cardioMetabolicRisk')) {
    throw new Error('Required derived score is missing');
  }

  const risk = data.cardioMetabolicRisk;

  // Strict numeric validation
  if (
    typeof risk !== 'number' ||
    !Number.isFinite(risk) ||
    risk < 0 ||
    risk > 100
  ) {
    throw new Error('Invalid score: expected a number between 0 and 100');
  }

  // Illustrative benchmark calculation
  const percentile = Math.max(
    1,
    Math.min(99, 100 - risk)
  );

  return {
    benchmark: 'Demo benchmark',
    percentile,
    category:
      risk >= 60
        ? 'Higher indicator band'
        : 'Lower indicator band',
    processedAt: new Date().toISOString()
  };
}

module.exports = { calculateBenchmark };
