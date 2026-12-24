// A small neural network that says which piece is on a square. It was trained on
// generated diagrams, see "Read a puzzle from a picture" in the README.

/** The size of the picture of one square, in pixels. */
export const INPUT = 32;

/** Unpacks the weights. They are stored as one byte each to save space. */
export function loadNetwork(json, decode) {
  return json.map(({ weights, scale, ...layer }) => {
    const { type, inputs, outputs } = layer;
    const bytes = new Int8Array(decode(weights).buffer);
    const perOutput = bytes.length / outputs;
    const values = new Float32Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      const output = Math.floor(i / perOutput);
      let place = i;
      if (type === 'convolution') {
        // Sorted by input last, in the order in which convolve needs them.
        const input = Math.floor((i % perOutput) / 9);
        place = output * perOutput + (i % 9) * inputs + input;
      }
      values[place] = bytes[i] * scale[output];
    }
    return { ...layer, weights: values };
  });
}

/** Returns a probability for each of the 13 classes, see squares.mjs. */
export function classify(network, input) {
  let data = input;
  let size = INPUT;
  network.forEach((layer, i) => {
    if (layer.type === 'convolution') {
      data = convolve(layer, data, size);
      size = Math.ceil(size / layer.stride);
    } else {
      if (size > 1) data = channelsFirst(data, size);
      size = 1;
      data = connect(layer, data);
    }
    const isLast = i === network.length - 1;
    if (!isLast) data = data.map((value) => Math.max(value, 0));
  });
  const highest = Math.max(...data);
  const powers = Array.from(data, (value) => Math.exp(value - highest));
  const sum = powers.reduce((a, b) => a + b);
  return powers.map((value) => value / sum);
}

/**
 * A 3 x 3 filter for every output, with zeros around the edge. All values of a
 * pixel are next to each other, because that is a lot faster to read.
 */
function convolve({ inputs, outputs, stride, weights, bias }, data, size) {
  const newSize = Math.ceil(size / stride);
  const result = new Float32Array(newSize * newSize * outputs);
  for (let y = 0; y < newSize; y++) {
    for (let x = 0; x < newSize; x++) {
      const target = (y * newSize + x) * outputs;
      for (let output = 0; output < outputs; output++) {
        let sum = bias[output];
        for (let part = 0; part < 9; part++) {
          const fromY = y * stride + Math.floor(part / 3) - 1;
          const fromX = x * stride + (part % 3) - 1;
          if (fromY < 0 || fromX < 0 || fromY >= size || fromX >= size)
            continue;
          const from = (fromY * size + fromX) * inputs;
          const weight = (output * 9 + part) * inputs;
          for (let input = 0; input < inputs; input++) {
            sum += data[from + input] * weights[weight + input];
          }
        }
        result[target + output] = sum;
      }
    }
  }
  return result;
}

/** The order that the first connected layer has learned. */
function channelsFirst(data, size) {
  const pixels = size * size;
  const channels = data.length / pixels;
  return data.map(
    (_, i) => data[(i % pixels) * channels + Math.floor(i / pixels)],
  );
}

function connect({ inputs, outputs, weights, bias }, data) {
  const result = new Float32Array(outputs);
  for (let output = 0; output < outputs; output++) {
    let sum = bias[output];
    for (let input = 0; input < inputs; input++) {
      sum += data[input] * weights[output * inputs + input];
    }
    result[output] = sum;
  }
  return result;
}
