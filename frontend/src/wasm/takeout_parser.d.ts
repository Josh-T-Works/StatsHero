interface TakeoutParserModule {
  HEAPU8: Uint8Array;
  _malloc(size: number): number;
  _free(pointer: number): void;
  parseTakeout(pointer: number, length: number): Array<Record<string, unknown>>;
}

declare function loadWasmModule(): Promise<TakeoutParserModule>;

export default loadWasmModule;
