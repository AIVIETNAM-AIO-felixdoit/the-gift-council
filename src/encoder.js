import { AutoModel, BertTokenizer, FeatureExtractionPipeline } from '@huggingface/transformers';

export const modelId = 'Xenova/all-MiniLM-L6-v2';

export async function createEncoder(device, readModelJson) {
  // Load the tokenizer explicitly so a static host needs no model-file listing API.
  const [tokenizerJson, tokenizerConfig, model] = await Promise.all([
    readModelJson(`${modelId}/tokenizer.json`),
    readModelJson(`${modelId}/tokenizer_config.json`),
    AutoModel.from_pretrained(modelId, { local_files_only: true, device, dtype: 'q8' }),
  ]);
  const tokenizer = new BertTokenizer(tokenizerJson, tokenizerConfig);
  return new FeatureExtractionPipeline({ task: 'feature-extraction', model, tokenizer });
}
