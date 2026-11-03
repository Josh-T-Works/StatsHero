import loadWasmModule from './wasm/takeout_parser.js';

type WorkerRequest = { file: File };
type WorkerResponse =
  | { type: 'progress'; message: string }
  | { type: 'result'; data: Array<Record<string, unknown>> }
  | { type: 'error'; message: string };

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const postResponse = (response: WorkerResponse) => self.postMessage(response);

  try {
    postResponse({ type: 'progress', message: 'Reading your Takeout file...' });
    const arrayBuffer = await event.data.file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    postResponse({ type: 'progress', message: 'Parsing activity in the background...' });
    const WasmModule = await loadWasmModule();
    const padding = 64;
    const bufferPtr = WasmModule._malloc(bytes.length + padding);
    if (!bufferPtr) {
      throw new Error('There is not enough memory to process this file.');
    }

    let extractedData: Array<Record<string, unknown>>;
    try {
      WasmModule.HEAPU8.set(bytes, bufferPtr);
      WasmModule.HEAPU8.fill(0, bufferPtr + bytes.length, bufferPtr + bytes.length + padding);
      extractedData = WasmModule.parseTakeout(bufferPtr, bytes.length) as Array<Record<string, unknown>>;
    } finally {
      WasmModule._free(bufferPtr);
    }

    postResponse({ type: 'result', data: extractedData });
  } catch (error) {
    postResponse({
      type: 'error',
      message: error instanceof Error ? error.message : 'An unexpected error occurred while parsing the file.',
    });
  }
};
