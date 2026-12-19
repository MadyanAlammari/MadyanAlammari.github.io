// Reproduce numeric imputation, scaling, one-hot encoding and the evaluated MLP.
export function encode(model, row) {
  const missing = model.schema.numeric.map(name => row[name] == null || row[name] === '' || !Number.isFinite(Number(row[name])));
  const numeric = model.schema.numeric.map((name, i) => missing[i] ? model.numeric.imputer_statistics[i] : Number(row[name]));
  for (const index of model.numeric.missing_indicators) numeric.push(missing[index] ? 1 : 0);
  const result = numeric.map((value, i) => Math.fround((value - model.numeric.mean[i]) / model.numeric.scale[i]));
  model.schema.categorical.forEach((name, i) => {
    for (const category of model.categorical[i]) result.push(String(row[name]) === category ? 1 : 0);
  });
  return result;
}

export function predict(model, row) {
  let values = encode(model, row);
  model.layers.forEach((layer, index) => {
    values = layer.weight.map((weights, unit) => {
      let value = layer.bias[unit];
      for (let i = 0; i < weights.length; i++) value += weights[i] * values[i];
      value = Math.fround(value);
      return index < model.layers.length - 1 ? Math.max(0, value) : value;
    });
  });
  // sklearn inverse_transform preserves float32 for this trained pipeline.
  const scaled = Math.fround(Math.fround(values[0] * model.target.scale) + model.target.mean);
  return Math.max(0, Math.expm1(Math.max(-20, Math.min(20, scaled))));
}

export function validate(model, row) {
  const errors = [];
  for (const name of model.schema.numeric) {
    const value = Number(row[name]);
    const [low, high] = model.schema.ranges[name];
    if (row[name] == null || row[name] === '' || !Number.isFinite(value) || value < low || value > high) {
      errors.push(`${name.replaceAll('_', ' ')} must be between ${low.toLocaleString('en-US')} and ${high.toLocaleString('en-US')}.`);
    }
    if (['Year', 'Mileage'].includes(name) && !Number.isInteger(value)) errors.push(`${name} must be a whole number.`);
  }
  for (const name of model.schema.categorical) {
    if (!model.schema.options[name].includes(row[name])) errors.push(`Choose a supported ${name.replaceAll('_', ' ')}.`);
  }
  if (!model.schema.model_pairs[row.Make]?.includes(row.Type)) errors.push('Choose a model belonging to the selected make.');
  return errors;
}
