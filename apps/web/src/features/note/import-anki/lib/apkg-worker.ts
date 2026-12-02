import { readAnkiPackage } from "./read-package";

// Parsing a collection (unzip, zstd, SQLite) can take seconds; doing it here keeps the UI responsive.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<{ bytes: ArrayBuffer; wasmUrl: string }>) => void) | null;
  postMessage(message: unknown, transfer?: Transferable[]): void;
};

scope.onmessage = async (event) => {
  try {
    const result = await readAnkiPackage(new Uint8Array(event.data.bytes), event.data.wasmUrl);
    const transfer = Object.values(result.media).map((bytes) => bytes.buffer as ArrayBuffer);
    scope.postMessage({ ok: true, result }, transfer);
  } catch (error) {
    scope.postMessage({ ok: false, error: error instanceof Error ? error.message : String(error) });
  }
};
