import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { spawn, ChildProcessWithoutNullStreams } from "node:child_process";
import { once } from "node:events";
import { createInterface, Interface } from "node:readline";
import {
  OracleSubmissionReceipt,
  OracleSubmitterPort,
  OracleUpdate,
} from "../ports/oracle-submitter.port";

// Line-delimited JSON-RPC 2.0 over stdin/stdout to a Python child process that
// owns the hyperliquid-python-sdk. The Python side is expected at the path in
// HIP3_PYTHON_SIDECAR_PATH (default: scripts/hip3_python_sidecar.py at the
// repo root) and must accept {"method":"submit","params":{...},"id":N}.
//
// Rationale (ADR-007): keep the EIP-712 domain separator and signing bytes
// produced by the authoritative Python SDK. The TS host is only responsible
// for lifecycle, serialization, and retry bookkeeping.
//
// v1 never boots this adapter automatically. It is used only when
// Hip3MarketModule is explicitly configured to swap the OracleSubmitterPort
// binding. Tests that exercise it set HIP3_TESTNET=1 and run under the
// opt-in `npm run test:testnet -w @tradeinflation/hip3-market` script.

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id: number;
  method: string;
  params: unknown;
}

interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: number;
  result?: unknown;
  error?: { code: number; message: string };
}

interface SubmitResult {
  marketId: string;
  legId: string;
  nonce: number;
  submittedAt: string;
  providerRef?: string;
}

@Injectable()
export class PythonSidecarSubmitterAdapter implements OracleSubmitterPort {
  private readonly logger = new Logger(PythonSidecarSubmitterAdapter.name);
  private child: ChildProcessWithoutNullStreams | null = null;
  private reader: Interface | null = null;
  private nextId = 1;
  private readonly pending = new Map<
    number,
    { resolve: (v: JsonRpcResponse) => void; reject: (err: Error) => void }
  >();
  private readonly pythonBin: string;
  private readonly sidecarPath: string;

  constructor(private readonly configService: ConfigService) {
    this.pythonBin = configService.get<string>("HIP3_PYTHON_BIN") ?? "python";
    this.sidecarPath =
      configService.get<string>("HIP3_PYTHON_SIDECAR_PATH") ??
      "scripts/hip3_python_sidecar.py";
  }

  async submit(update: OracleUpdate): Promise<OracleSubmissionReceipt> {
    return this.call("submit", update);
  }

  async retry(update: OracleUpdate): Promise<OracleSubmissionReceipt> {
    return this.call("retry", update);
  }

  async close(): Promise<void> {
    if (!this.child) return;
    this.child.stdin.end();
    try {
      await once(this.child, "exit");
    } catch {
      // ignore; the child may have already exited.
    }
    this.child = null;
    this.reader = null;
  }

  private async call(
    method: "submit" | "retry",
    update: OracleUpdate,
  ): Promise<OracleSubmissionReceipt> {
    const child = this.ensureChild();
    const id = this.nextId++;
    const request: JsonRpcRequest = {
      jsonrpc: "2.0",
      id,
      method,
      params: update,
    };

    const response = await new Promise<JsonRpcResponse>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      child.stdin.write(JSON.stringify(request) + "\n", (err) => {
        if (err) {
          this.pending.delete(id);
          reject(err);
        }
      });
    });

    if (response.error) {
      throw new Error(
        `Python sidecar ${method} failed (code=${response.error.code}): ${response.error.message}`,
      );
    }

    const result = response.result as SubmitResult | undefined;
    if (!result) {
      throw new Error(`Python sidecar ${method} returned no result`);
    }

    return {
      marketId: result.marketId,
      legId: result.legId,
      nonce: result.nonce,
      submittedAt: result.submittedAt,
      providerRef: result.providerRef ?? `python:${method}`,
    };
  }

  private ensureChild(): ChildProcessWithoutNullStreams {
    if (this.child) return this.child;

    this.logger.log(
      `Spawning Python sidecar: ${this.pythonBin} ${this.sidecarPath}`,
    );
    const child = spawn(this.pythonBin, [this.sidecarPath], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    this.child = child;

    const reader = createInterface({ input: child.stdout });
    this.reader = reader;
    reader.on("line", (line) => this.handleLine(line));

    child.stderr.on("data", (buf: Buffer) => {
      this.logger.warn(`[python-sidecar stderr] ${buf.toString().trim()}`);
    });

    child.on("exit", (code, signal) => {
      this.logger.warn(
        `Python sidecar exited code=${code} signal=${signal}; failing ${this.pending.size} in-flight call(s).`,
      );
      for (const { reject } of this.pending.values()) {
        reject(new Error(`Python sidecar exited (code=${code} signal=${signal})`));
      }
      this.pending.clear();
      this.child = null;
      this.reader = null;
    });

    return child;
  }

  private handleLine(line: string): void {
    const trimmed = line.trim();
    if (trimmed.length === 0) return;

    let parsed: JsonRpcResponse;
    try {
      parsed = JSON.parse(trimmed) as JsonRpcResponse;
    } catch (err) {
      this.logger.warn(`Non-JSON line from sidecar: ${trimmed}`);
      return;
    }

    const waiter = this.pending.get(parsed.id);
    if (!waiter) {
      this.logger.warn(`Unmatched response id=${parsed.id}`);
      return;
    }
    this.pending.delete(parsed.id);
    waiter.resolve(parsed);
  }
}
