import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

// Test helper mirroring the one in packages/oracle/test/helpers. Duplicated
// intentionally so the app package keeps its test tree self-contained (rootDir)
// and the oracle fixture directory is reached via an absolute path.
const FIXTURES_ROOT = resolve(__dirname, "..", "..", "..", "oracle", "test", "fixtures");

export interface StubResponseInit {
  status?: number;
  body: string;
  contentType?: string;
}

export function stubResponse(init: StubResponseInit): Response {
  return new Response(init.body, {
    status: init.status ?? 200,
    headers: { "content-type": init.contentType ?? "application/json" },
  });
}

export async function loadFixture(relativePath: string): Promise<string> {
  return readFile(join(FIXTURES_ROOT, relativePath), "utf-8");
}

export type FetchHandler = (
  url: string,
  init?: RequestInit,
) => Promise<Response> | Response;

export interface InstalledFetchStub {
  calls: string[];
  restore: () => void;
}

export function installFetchStub(handler: FetchHandler): InstalledFetchStub {
  const original = globalThis.fetch;
  const calls: string[] = [];

  (globalThis as { fetch: typeof fetch }).fetch = (async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    calls.push(url);
    return handler(url, init);
  }) as typeof fetch;

  return {
    calls,
    restore: () => {
      (globalThis as { fetch: typeof fetch }).fetch = original;
    },
  };
}
