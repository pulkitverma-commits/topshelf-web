export const MAX_TRANSFER_BYTES = 1_048_576;
export const USERNAME = /^[a-z0-9_]{1,32}$/;
export const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;
export const APP_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/;
export const PAYLOAD_TYPE = /^[a-z][a-z0-9_]{0,63}$/;

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string,
              public readonly headers?: Record<string, string>) {
    super(code);
  }
}

export function json(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
}

export function empty() {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

export function invalid(): never {
  throw new ApiError(400, "invalid_request");
}

export async function objectBody(request: Request, limit = 16_384): Promise<Record<string, unknown>> {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") throw new ApiError(415, "json_required");
  const length = request.headers.get("content-length");
  if (length !== null && Number(length) > limit) throw new ApiError(413, "payload_too_large");
  const reader = request.body?.getReader();
  if (!reader) return invalid();

  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > limit) {
        await reader.cancel().catch(() => undefined);
        throw new ApiError(413, "payload_too_large");
      }
      chunks.push(value);
    }
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
    if (!value || typeof value !== "object" || Array.isArray(value)) return invalid();
    return value as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    return invalid();
  } finally {
    reader.releaseLock();
  }
}

export function matching(value: unknown, pattern: RegExp): string {
  if (typeof value !== "string" || !pattern.test(value)) return invalid();
  return value;
}

export function limitParam(input: string | null, fallback: number, max: number): number {
  if (input === null) return fallback;
  if (!/^[1-9][0-9]{0,2}$/.test(input) || Number(input) > max) return invalid();
  return Number(input);
}

export function sinceParam(value: string | null): Date | null {
  if (value === null) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) return invalid();
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 19) !== value.slice(0, 19)) return invalid();
  return date;
}

export function postgresCode(error: unknown): string | undefined {
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string") {
    return error.code;
  }
}
