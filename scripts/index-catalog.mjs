import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { env } from '@huggingface/transformers';
import { catalog, searchableGift } from '../src/catalog.js';
import { createEncoder } from '../src/encoder.js';

env.allowRemoteModels = false;
const modelRoot = new URL('../public/models/', import.meta.url);
env.localModelPath = fileURLToPath(modelRoot);
const encode = await createEncoder('cpu', async (file) => JSON.parse(await readFile(new URL(file, modelRoot), 'utf8')));
const embeddings = await encode(catalog.map(searchableGift), { pooling: 'mean', normalize: true });
const vectors = embeddings.tolist().map((row) => row.map((value) => Number(value.toFixed(6))));
await writeFile(new URL('../src/catalog-vectors.json', import.meta.url), JSON.stringify({ ids: catalog.map(({ id }) => id), vectors }));
console.log(`Indexed ${vectors.length} gifts into ${vectors[0].length}-dimension vectors.`);
