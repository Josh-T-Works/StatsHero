import loadWasmModule from './wasm/takeout_parser.js';

class UserFriendlyError extends Error {}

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
      throw new UserFriendlyError('File is too large. Please upload a file under 250MB.');
    }

    postResponse({ type: 'progress', message: 'Reading your Takeout file...' });
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    if (bytes.length === 0) {
      throw new UserFriendlyError('File is empty. Please upload a valid MyActivity.json file.');
    }

    postResponse({ type: 'progress', message: 'Analyzing your watch history...' });
    const WasmModule = await loadWasmModule();

    const padding = 1024;

    // Call _malloc directly. It will automatically grow the WASM heap if needed.
    const bufferPtr = WasmModule._malloc(bytes.length + padding);

    // If _malloc returns 0, the allocation failed (browser memory limit reached).
    if (!bufferPtr) {
      throw new UserFriendlyError('Your browser ran out of memory while reading this file. Try closing other tabs and uploading again.');
    }

    let extractedData: Array<Record<string, unknown>>;
    try {
      WasmModule.HEAPU8.set(bytes, bufferPtr);
      WasmModule.HEAPU8.fill(0, bufferPtr + bytes.length, bufferPtr + bytes.length + padding);
      extractedData = WasmModule.parseTakeout(bufferPtr, bytes.length) as Array<Record<string, unknown>>;
    } catch (parseError) {
      console.error('WASM parse error:', parseError);
      if (parseError instanceof WebAssembly.RuntimeError) {
        throw new UserFriendlyError('Your browser ran out of memory while reading this file. Try closing other tabs and uploading again.');
      }
      throw new UserFriendlyError('Unable to process this file. Please upload a valid MyActivity.json file.');
    } finally {
      WasmModule._free(bufferPtr);
    }

    postResponse({ type: 'result', data: extractedData });
  } catch (error) {
    console.error('Worker processing error:', error);
    postResponse({
      type: 'error',
      message: error instanceof UserFriendlyError
        ? error.message
        : 'Something went wrong while reading your file. Please try again.',
    });
  }
};