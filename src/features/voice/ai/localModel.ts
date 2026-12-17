import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import type { TextModel } from './textModel';

const MODEL_URL =
  'https://huggingface.co/bartowski/Qwen_Qwen3-0.6B-GGUF/resolve/main/Qwen_Qwen3-0.6B-Q4_K_M.gguf';
const MAX_TOKENS = 400;
const TIMEOUT_MS = 15_000;

export const MODEL_INFO = {
  size: '480 MB',
  where: 'Ela roda no próprio celular, sem internet.',
};

const modelFile = () => new File(new Directory(Paths.document, 'models'), 'qwen3-0.6b-q4.gguf');
const partialFile = () => new File(new Directory(Paths.cache), 'qwen3-0.6b-q4.part');

export const isModelSupported = Platform.OS !== 'web';

export const isModelInstalled = (): boolean => isModelSupported && modelFile().exists;

/** Downloads to a temporary file first, so an interrupted download is never taken as ready. */
export async function installModel(onProgress: (fraction: number) => void): Promise<void> {
  const target = modelFile();
  target.parentDirectory.create({ intermediates: true, idempotent: true });
  const partial = await File.downloadFileAsync(MODEL_URL, partialFile(), {
    idempotent: true,
    onProgress: ({ bytesWritten, totalBytes }) => {
      if (totalBytes > 0) onProgress(bytesWritten / totalBytes);
    },
  });
  await partial.move(target, { overwrite: true });
}

export async function removeModel(): Promise<void> {
  loaded = null;
  const { releaseAllLlama } = await import('llama.rn');
  await releaseAllLlama();
  if (modelFile().exists) modelFile().delete();
}

let loaded: Promise<TextModel> | null = null;

async function load(): Promise<TextModel> {
  const { initLlama } = await import('llama.rn');
  const context = await initLlama({ model: modelFile().uri, n_ctx: 1024, n_gpu_layers: 99 });
  return {
    timeoutMs: TIMEOUT_MS,
    async complete(prompt, schema) {
      const { text } = await context.completion({
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_schema', json_schema: { strict: true, schema } },
        enable_thinking: false,
        temperature: 0,
        n_predict: MAX_TOKENS,
      });
      return text;
    },
  };
}

/** Loading takes a few seconds, so call it when recording starts and reuse it when it ends. */
export async function getLocalModel(): Promise<TextModel | null> {
  if (!isModelInstalled()) return null;
  loaded ??= load();
  try {
    return await loaded;
  } catch {
    loaded = null;
    return null;
  }
}
