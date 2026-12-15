import { getRequest } from "@tanstack/react-start/server";

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean; meta: Record<string, unknown> }>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}

export interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface R2ObjectMetadata {
  httpMetadata?: { contentType?: string; cacheControl?: string };
  size: number;
  etag: string;
}

export interface R2ObjectBody extends R2ObjectMetadata {
  body: ReadableStream;
}

export interface R2Bucket {
  head(key: string): Promise<R2ObjectMetadata | null>;
  get(key: string): Promise<R2ObjectBody | null>;
  put(
    key: string,
    value: ReadableStream | ArrayBuffer | string,
    options?: { httpMetadata?: { contentType?: string; cacheControl?: string } },
  ): Promise<void>;
}

export interface CloudflareBindings {
  DB: D1Database;
  SESSIONS: KVNamespace;
  MEDIA: R2Bucket;
  ADMIN_SETUP_TOKEN?: string;
  META_PAGE_ID?: string;
  META_PAGE_ACCESS_TOKEN?: string;
  INSTAGRAM_ACCOUNT_ID?: string;
  INSTAGRAM_ACCESS_TOKEN?: string;
  SOCIAL_CREDENTIALS_KEY?: string;
  X_USER_ACCESS_TOKEN?: string;
}

type CloudflareRequest = Request & {
  runtime?: { cloudflare?: { env?: Partial<CloudflareBindings> } };
};

export const now = () => new Date().toISOString();

/** Accesses bindings only during a request, as required by Nitro on Workers. */
export function bindings(): CloudflareBindings {
  const request = getRequest() as CloudflareRequest | undefined;
  const value = request?.runtime?.cloudflare?.env;

  if (!value?.DB || !value.SESSIONS || !value.MEDIA) {
    throw new Error("Cloudflare bindings are unavailable for this request.");
  }

  return value as CloudflareBindings;
}
