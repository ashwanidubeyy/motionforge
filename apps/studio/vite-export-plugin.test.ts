import type { IncomingMessage, ServerResponse } from "node:http";
import { describe, expect, it, vi } from "vitest";
import { createMotionforgeExportHandler } from "./vite-export-plugin";

function mockResponse(): ServerResponse & {
  statusCode: number;
  body: string;
  headers: Record<string, string>;
} {
  const headers: Record<string, string> = {};
  return {
    statusCode: 200,
    body: "",
    headers,
    setHeader(name: string, value: string) {
      headers[name] = value;
    },
    end(chunk?: string | Buffer) {
      if (chunk !== undefined) {
        this.body = typeof chunk === "string" ? chunk : chunk.toString("utf8");
      }
    },
  } as ServerResponse & {
    statusCode: number;
    body: string;
    headers: Record<string, string>;
  };
}

describe("createMotionforgeExportHandler", () => {
  it("ignores non-export paths", async () => {
    const next = vi.fn();
    const handler = createMotionforgeExportHandler("/tmp/studio");
    await handler(
      { url: "/index.html", method: "GET" } as IncomingMessage,
      mockResponse(),
      next,
    );
    expect(next).toHaveBeenCalled();
  });

  it("returns 405 for GET on export path", async () => {
    const next = vi.fn();
    const res = mockResponse();
    const handler = createMotionforgeExportHandler("/tmp/studio");
    await handler(
      { url: "/motionforge/export", method: "GET" } as IncomingMessage,
      res,
      next,
    );
    expect(res.statusCode).toBe(405);
    expect(next).not.toHaveBeenCalled();
  });
});