import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(message ?? code);
  }
}
export const ok = <T>(data: T, init?: ResponseInit) => NextResponse.json(data, init);
export const fail = (status: number, code: string, message?: string) =>
  NextResponse.json({ error: code, message: message ?? code }, { status });

/** Wrap a route handler: converts HttpError / ZodError / unexpected errors into JSON responses. */
export function route<A extends unknown[]>(handler: (...args: A) => Promise<Response> | Response) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (e) {
      if (e instanceof HttpError) return fail(e.status, e.code, e.message);
      if (e instanceof ZodError) return fail(400, "invalid_input", e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
      console.error("[api]", e);
      return fail(500, "server_error");
    }
  };
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, "invalid_json");
  }
}
