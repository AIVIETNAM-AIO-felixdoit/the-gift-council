import { env } from '@huggingface/transformers';
import { catalog } from './catalog.js';
import index from './catalog-vectors.json';
import { createEncoder } from './encoder.js';

let encoder;
const cachedQueries = new Map();

async function loadModel(base) {
  env.allowLocalModels = true;
  env.allowRemoteModels = false;
  env.localModelPath = new URL('models/', base).href;
  env.backends.onnx.wasm.wasmPaths = new URL('runtime/', base).href;
  env.backends.onnx.wasm.numThreads = 1;
  return createEncoder('wasm', async (file) => {
    const response = await fetch(new URL(file, env.localModelPath));
    if (!response.ok) throw new Error(`The model file ${file} failed to load.`);
    return response.json();
  });
}

self.onmessage = async ({ data: { id, interests, base } }) => {
  try {
    if (index.ids.length !== catalog.length || catalog.some((gift, i) => gift.id !== index.ids[i])) {
      throw new Error('Rebuild the catalog index before inference.');
    }
    if (!cachedQueries.has(interests)) {
      encoder ??= loadModel(base);
      const createEmbedding = await encoder;
      self.postMessage({ id, status: 'matching' });
      const embedding = await createEmbedding(interests, { pooling: 'mean', normalize: true });
      const vector = embedding.data;
      const similarities = index.vectors.map((row) => row.reduce((similarity, value, i) => similarity + value * vector[i], 0));
      if (cachedQueries.size >= 24) cachedQueries.delete(cachedQueries.keys().next().value);
      cachedQueries.set(interests, similarities);
    }
    self.postMessage({ id, similarities: cachedQueries.get(interests) });
  } catch (error) {
    encoder = undefined;
    self.postMessage({ id, error: error.message });
  }
};
