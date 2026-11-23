import loadWasmModule from './wasm/takeout_parser.js';

type WorkerRequest = { file: File };
type WorkerResponse =
  | { type: 'progress'; message: string }
  | { type: 'result'; data: Array<Record<string, unknown>> }
  | { type: 'error'; message: string };

// 250MB hard limit for WASM heap allocation
const MAX_FILE_SIZE = 250 * 1024 * 1024; 

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const postResponse = (response: WorkerResponse) => self.postMessage(response);

  try {
    const file = event.data.file;
    
    if (file.size > MAX_FILE_SIZE) {
      throw new Error('File exceeds the maximum safe processing size of 250MB.');
    }

    postResponse({ type: 'progress', message: 'Reading your Takeout file...' });
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    if (bytes.length === 0) {
      throw new Error('The provided file is empty.');
    }

    postResponse({ type: 'progress', message: 'Parsing activity in the background...' });
    const WasmModule = await loadWasmModule();
    
    const padding = 1024;

    // Call _malloc directly. It will automatically grow the WASM heap if needed.
    const bufferPtr = WasmModule._malloc(bytes.length + padding);
    
    // If _malloc returns 0, the allocation failed (browser memory limit reached).
    if (!bufferPtr) {
      throw new Error('Failed to allocate memory in WebAssembly. Try closing other tabs or using a smaller file.');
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