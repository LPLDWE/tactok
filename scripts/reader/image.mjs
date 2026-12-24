// Small image helpers. An image is { data, width, height } with one brightness
// from 0 to 255 per pixel.

/** Turns the RGBA pixels of a canvas into brightness. */
export function toGray(rgba, width, height) {
  const data = new Float32Array(width * height);
  for (let i = 0, j = 0; i < data.length; i++, j += 4) {
    data[i] = 0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2];
  }
  return { data, width, height };
}

/** Makes an image smaller. Every new pixel is the average of what it covers. */
export function shrink(image, factor) {
  if (factor >= 1) return image;
  const width = Math.max(1, Math.round(image.width * factor));
  const height = Math.max(1, Math.round(image.height * factor));
  const rows = resizeRows(image.data, image.width, image.height, width);
  const columns = resizeRows(
    transpose(rows, width, image.height),
    image.height,
    width,
    height,
  );
  return { data: transpose(columns, height, width), width, height };
}

function resizeRows(data, width, height, newWidth) {
  const result = new Float32Array(newWidth * height);
  const step = width / newWidth;
  for (let x = 0; x < newWidth; x++) {
    const start = x * step;
    const end = Math.min(start + step, width);
    for (let from = Math.floor(start); from < end; from++) {
      const share = (Math.min(end, from + 1) - Math.max(start, from)) / step;
      for (let y = 0; y < height; y++) {
        result[y * newWidth + x] += data[y * width + from] * share;
      }
    }
  }
  return result;
}

function transpose(data, width, height) {
  const result = new Float32Array(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      result[x * height + y] = data[y * width + x];
    }
  }
  return result;
}

export function blur(image, sigma) {
  const radius = Math.ceil(sigma * 2.5);
  const kernel = [];
  for (let i = -radius; i <= radius; i++) {
    kernel.push(Math.exp((-i * i) / (2 * sigma * sigma)));
  }
  const sum = kernel.reduce((a, b) => a + b);
  const { width, height } = image;
  const pass = (data, w, h) => {
    const result = new Float32Array(data.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let value = 0;
        for (let i = -radius; i <= radius; i++) {
          const from = Math.min(Math.max(x + i, 0), w - 1);
          value += data[y * w + from] * kernel[i + radius];
        }
        result[y * w + x] = value / sum;
      }
    }
    return result;
  };
  const rows = pass(image.data, width, height);
  const columns = pass(transpose(rows, width, height), height, width);
  return { data: transpose(columns, height, width), width, height };
}

/** The brightness between pixels. Outside of the image, the edge goes on. */
export function sample({ data, width, height }, x, y) {
  const cx = Math.min(Math.max(x - 0.5, 0), width - 1.001);
  const cy = Math.min(Math.max(y - 0.5, 0), height - 1.001);
  const left = Math.floor(cx);
  const top = Math.floor(cy);
  const dx = cx - left;
  const dy = cy - top;
  const i = top * width + left;
  return (
    (data[i] * (1 - dx) + data[i + 1] * dx) * (1 - dy) +
    (data[i + width] * (1 - dx) + data[i + width + 1] * dx) * dy
  );
}

/**
 * Removes shadows from a photo of a page: every pixel is compared to the paper
 * around it, which is about the lightest part of its neighbourhood.
 */
export function evenLight(image) {
  const { data, width, height } = image;
  const BLOCK = 24;
  const columns = Math.ceil(width / BLOCK);
  const rows = Math.ceil(height / BLOCK);
  const paper = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const values = [];
      for (
        let y = row * BLOCK;
        y < Math.min((row + 1) * BLOCK, height);
        y += 2
      ) {
        for (
          let x = column * BLOCK;
          x < Math.min((column + 1) * BLOCK, width);
          x += 2
        ) {
          values.push(data[y * width + x]);
        }
      }
      values.sort((a, b) => a - b);
      paper[row * columns + column] = values[Math.floor(values.length * 0.9)];
    }
  }
  const smooth = blur({ data: paper, width: columns, height: rows }, 1.2);
  const result = new Float32Array(data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const light = sample(smooth, (x + 0.5) / BLOCK, (y + 0.5) / BLOCK);
      const value = (data[y * width + x] / Math.max(light, 1)) * 255;
      result[y * width + x] = Math.min(value, 255);
    }
  }
  return { data: result, width, height };
}
