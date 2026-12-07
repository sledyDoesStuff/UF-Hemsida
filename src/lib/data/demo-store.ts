import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";

import { getStore, type Store } from "@netlify/blobs";

import { DEMO_IMAGE_PATH } from "@/lib/utils";

import { DataError } from "./errors";

/**
 * Where the demo database lives between requests.
 *
 * On Netlify every click can be served by a different serverless instance and
 * instances are recycled after a few minutes, so plain memory loses data: a
 * company created on one instance did not exist on the next one, and the
 * dashboard sent its owner back to "Skapa butik". There the whole demo
 * database is one JSON document in Netlify Blobs – read with strong
 * consistency and written with compare-and-swap (retried on conflict).
 * Uploaded images are moved out of the document into their own blobs and
 * served by /api/demo-bild/[id], which keeps the document small.
 *
 * Without Netlify (next dev / next start) the same logic runs on memory.
 */

const DOC_KEY = "demo-db";
const STORE_NAME = "uf-torget-demo";
const IMAGE_PREFIX = "bild/";
const IMAGE_ID = /^[a-f0-9]{32}$/;

interface Snapshot {
  /** Parsed document – shared by readers, never mutated. */
  state: unknown;
  /** The exact JSON it was parsed from (used to clone and to skip no-op writes). */
  json: string;
  etag: string;
}

interface Backing {
  kind: "netlify-blobs" | "memory";
  /** The current document, `known` when unchanged, or null when there is none yet. */
  read(known: Snapshot | null): Promise<Snapshot | null>;
  /** Writes when `etag` still matches (null = create). Returns the new snapshot, or null on conflict. */
  write(state: unknown, etag: string | null): Promise<Snapshot | null>;
}

export interface DemoStoreOptions<S> {
  /** A brand-new database. */
  seed(): S;
  /** Returns a replacement for an outdated document (old version, stale seed), or null to keep it. */
  upgrade(state: unknown): S | null;
}

type Holder = typeof globalThis & {
  __ufTorgetDemoSnapshot?: Snapshot | null;
  __ufTorgetDemoMemory?: Snapshot | null;
  __ufTorgetDemoBackingLogged?: string;
  netlifyBlobsContext?: unknown;
};
const holder = globalThis as Holder;

// --- Netlify Blobs ----------------------------------------------------------

function hasBlobsContext(): boolean {
  return Boolean(holder.netlifyBlobsContext || process.env.NETLIFY_BLOBS_CONTEXT);
}

const NULL_BODY_STATUSES = new Set([101, 204, 205, 304]);

/**
 * Next.js patches fetch() and tees GET response bodies. The Blobs client then
 * awaits body.cancel() on a 404, which never settles for a teed branch, and
 * the request hangs. So the client gets the unpatched fetch, and every body
 * is buffered before the client sees it.
 */
const blobsFetch: typeof fetch = async (input, init) => {
  const current = globalThis.fetch as typeof fetch & { _nextOriginalFetch?: typeof fetch };
  const response = await (current._nextOriginalFetch ?? current)(input, init);
  const body = NULL_BODY_STATUSES.has(response.status) ? null : await response.arrayBuffer();
  return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
};

let strongConsistency = true;

function blobStore(): Store {
  return getStore({ name: STORE_NAME, consistency: strongConsistency ? "strong" : "eventual", fetch: blobsFetch });
}

/** Strong consistency needs an extra endpoint in the context – fall back once if it is missing. */
async function withConsistencyFallback<T>(run: (store: Store) => Promise<T>): Promise<T> {
  try {
    return await run(blobStore());
  } catch (error) {
    if (!strongConsistency || (error as Error)?.name !== "BlobsConsistencyError") throw error;
    console.warn("[demo] Netlify Blobs saknar stöd för strong consistency här – använder eventual.");
    strongConsistency = false;
    return run(blobStore());
  }
}

function imageId(dataUrl: string): string {
  return createHash("sha256").update(dataUrl).digest("hex").slice(0, 32);
}

/** Moves every `data:image/...` string in the document into its own blob. */
async function extractImages(store: Store, value: unknown): Promise<void> {
  const uploads: Promise<unknown>[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const entries = Array.isArray(node) ? node.entries() : Object.entries(node);
    for (const [key, child] of entries) {
      if (typeof child === "string") {
        const match = /^data:(image\/(?:jpeg|png|webp));base64,([a-z0-9+/=]+)$/i.exec(child);
        if (!match) continue;
        const id = imageId(child);
        const bytes = Buffer.from(match[2], "base64");
        uploads.push(
          store.set(`${IMAGE_PREFIX}${id}`, new Uint8Array(bytes).buffer, { metadata: { contentType: match[1].toLowerCase() } }),
        );
        (node as Record<string | number, unknown>)[key as string | number] = `${DEMO_IMAGE_PATH}${id}`;
      } else {
        visit(child);
      }
    }
  };
  visit(value);
  await Promise.all(uploads);
}

const blobsBacking: Backing = {
  kind: "netlify-blobs",
  async read(known) {
    const result = await withConsistencyFallback((store) =>
      store.getWithMetadata(DOC_KEY, { type: "text", etag: known?.etag }),
    );
    if (!result) return null;
    if (result.data === null && known) return known;
    if (result.data === null || !result.etag) throw new Error("Netlify Blobs returnerade inget dokument.");
    return { state: JSON.parse(result.data), json: result.data, etag: result.etag };
  },
  async write(state, etag) {
    return withConsistencyFallback(async (store) => {
      await extractImages(store, state);
      const json = JSON.stringify(state);
      const result = await store.set(DOC_KEY, json, etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
      if (!result.modified || !result.etag) return null;
      return { state, json, etag: result.etag };
    });
  },
};

// --- Memory -----------------------------------------------------------------

const memoryBacking: Backing = {
  kind: "memory",
  async read() {
    return holder.__ufTorgetDemoMemory ?? null;
  },
  async write(state, etag) {
    const current = holder.__ufTorgetDemoMemory ?? null;
    if ((current?.etag ?? null) !== etag) return null;
    const snapshot = { state, json: JSON.stringify(state), etag: crypto.randomUUID() };
    holder.__ufTorgetDemoMemory = snapshot;
    return snapshot;
  },
};

function backing(): Backing {
  const chosen = hasBlobsContext() ? blobsBacking : memoryBacking;
  if (holder.__ufTorgetDemoBackingLogged !== chosen.kind) {
    holder.__ufTorgetDemoBackingLogged = chosen.kind;
    console.info(
      chosen.kind === "memory"
        ? "[demo] Demodatan sparas i minnet (nollställs vid omstart)."
        : "[demo] Demodatan sparas i Netlify Blobs.",
    );
  }
  return chosen;
}

// --- Public API -------------------------------------------------------------

const context = new AsyncLocalStorage<{ state: unknown; writable: boolean }>();
const MAX_ATTEMPTS = 8;
const pause = (attempt: number) => new Promise((resolve) => setTimeout(resolve, 25 * 2 ** attempt * Math.random()));

export function createDemoStore<S>(options: DemoStoreOptions<S>) {
  async function load(): Promise<Snapshot> {
    const store = backing();
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const cached = holder.__ufTorgetDemoSnapshot ?? null;
      const found = await store.read(cached?.etag ? cached : null);
      if (found) {
        const replacement = options.upgrade(found.state);
        if (!replacement) {
          holder.__ufTorgetDemoSnapshot = found;
          return found;
        }
        const written = await store.write(replacement, found.etag);
        if (written) return (holder.__ufTorgetDemoSnapshot = written);
      } else {
        const written = await store.write(options.seed(), null);
        if (written) return (holder.__ufTorgetDemoSnapshot = written);
      }
      // Another instance seeded or upgraded at the same time – read its result.
      await pause(attempt);
    }
    throw new Error("Kunde inte läsa demodatan.");
  }

  /** Runs `fn` against the current database (read-only). */
  async function read<T>(fn: () => T | Promise<T>): Promise<T> {
    if (context.getStore()) return fn();
    const snapshot = await load();
    return context.run({ state: snapshot.state, writable: false }, fn);
  }

  /**
   * Runs `fn` against a private copy of the database and saves it when it
   * changed. On a concurrent write from another instance the whole function
   * is re-run on the newer data, so `fn` must only touch the database.
   */
  async function write<T>(fn: () => T | Promise<T>): Promise<T> {
    const outer = context.getStore();
    if (outer) {
      if (!outer.writable) throw new Error("Demodatan kan inte ändras i ett läsanrop.");
      return fn();
    }
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const snapshot = await load();
      const draft = JSON.parse(snapshot.json) as S;
      const result = await context.run({ state: draft, writable: true }, fn);
      if (JSON.stringify(draft) === snapshot.json) return result;
      const written = await backing().write(draft, snapshot.etag);
      if (written) {
        holder.__ufTorgetDemoSnapshot = written;
        return result;
      }
      await pause(attempt);
    }
    throw new DataError("conflict", "Många ändrar demodatan just nu – försök igen om en stund.");
  }

  /** The database of the surrounding read()/write() call. */
  function current(): S {
    const scope = context.getStore();
    if (!scope) throw new Error("Demodatan används utanför read()/write().");
    return scope.state as S;
  }

  return { read, write, current };
}

/** An uploaded demo image (Netlify Blobs only), or null. */
export async function readDemoImage(id: string): Promise<{ bytes: ArrayBuffer; contentType: string } | null> {
  if (!IMAGE_ID.test(id) || !hasBlobsContext()) return null;
  const result = await withConsistencyFallback((store) =>
    store.getWithMetadata(`${IMAGE_PREFIX}${id}`, { type: "arrayBuffer" }),
  );
  if (!result?.data) return null;
  const contentType = String(result.metadata.contentType ?? "");
  if (!/^image\/(jpeg|png|webp)$/.test(contentType)) return null;
  return { bytes: result.data, contentType };
}
