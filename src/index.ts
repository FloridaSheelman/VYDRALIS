interface Env {
  APP_NAME: string;
  APP_ENV: string;
  PUBLIC_SITE_URL?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  BRAIN_RUNTIME_URL?: string;
  BRAIN_RUNTIME_TOKEN?: string;
}

function corsHeaders(request: Request, env: Env): Headers {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "vary": "Origin",
  });
  const origin = request.headers.get("origin");
  if (origin && env.PUBLIC_SITE_URL) {
    try {
      if (new URL(origin).origin === new URL(env.PUBLIC_SITE_URL).origin) {
        headers.set("access-control-allow-origin", origin);
        headers.set("access-control-allow-methods", "GET, POST, OPTIONS");
        headers.set("access-control-allow-headers", "authorization, content-type");
        headers.set("access-control-max-age", "86400");
      }
    } catch {
      // Invalid deployment configuration: do not emit permissive CORS headers.
    }
  }
  return headers;
}

function json(request: Request, env: Env, data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders(request, env),
  });
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function syncUserMemoryEmbeddings(env: Env, userId: string, userToken: string): Promise<void> {
  if (!env.SUPABASE_SERVICE_ROLE_KEY || !env.BRAIN_RUNTIME_URL || !env.BRAIN_RUNTIME_TOKEN ||
      !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return;

  const pageSize = 200;
  const maxPages = 51; // Includes an empty sentinel page at exactly 10,000 rows.
  const ownerHeaders: HeadersInit = {
    apikey: env.SUPABASE_ANON_KEY,
    authorization: `Bearer ${userToken}`,
    accept: "application/json",
  };

  try {
    const activeMemoryIds = new Set<string>();
    const validMemories: Array<{ id: string; memory_key: string; content: string }> = [];
    let memoriesComplete = false;
    let lastMemoryId: string | null = null;

    // Keyset pagination avoids offset drift when memories are archived or edited
    // while a multi-page scan is in progress.
    for (let page = 0; page < maxPages; page++) {
      const url = new URL("/rest/v1/user_memories", env.SUPABASE_URL);
      url.searchParams.set("select", "id,memory_key,content");
      url.searchParams.set("user_id", `eq.${userId}`);
      url.searchParams.set("is_active", "eq.true");
      url.searchParams.set("order", "id.asc");
      url.searchParams.set("limit", String(pageSize));
      if (lastMemoryId) url.searchParams.set("id", `gt.${lastMemoryId}`);
      const response = await fetch(url, { headers: ownerHeaders });
      if (!response.ok) return;
      const rows = await response.json() as Array<{ id?: unknown; memory_key?: unknown; content?: unknown }>;
      if (!Array.isArray(rows)) return;
      for (const row of rows) {
        // An incomplete/malformed owner scan must never authorize destructive cleanup.
        if (typeof row.id !== "string" || !row.id) return;
        activeMemoryIds.add(row.id);
        if (typeof row.memory_key === "string" && typeof row.content === "string" && row.content.trim()) {
          validMemories.push({ id: row.id, memory_key: row.memory_key, content: row.content });
        }
      }
      if (rows.length < pageSize) {
        memoriesComplete = true;
        break;
      }
      const nextId = rows[rows.length - 1]?.id;
      if (typeof nextId !== "string" || nextId === lastMemoryId) return;
      lastMemoryId = nextId;
    }
    if (!memoriesComplete) return;

    const hashes = new Map<string, string>();
    let indexedComplete = false;
    let lastIndexedId: string | null = null;
    for (let page = 0; page < maxPages; page++) {
      const url = new URL("/rest/v1/user_memory_embeddings", env.SUPABASE_URL);
      url.searchParams.set("select", "memory_id,content_hash");
      url.searchParams.set("user_id", `eq.${userId}`);
      url.searchParams.set("order", "memory_id.asc");
      url.searchParams.set("limit", String(pageSize));
      if (lastIndexedId) url.searchParams.set("memory_id", `gt.${lastIndexedId}`);
      const response = await fetch(url, { headers: ownerHeaders });
      if (!response.ok) return;
      const rows = await response.json() as Array<{ memory_id?: unknown; content_hash?: unknown }>;
      if (!Array.isArray(rows)) return;
      for (const row of rows) {
        // A partial index scan must not authorize archive deletion.
        if (typeof row.memory_id !== "string" || !row.memory_id ||
            typeof row.content_hash !== "string" || !/^[a-f0-9]{64}$/i.test(row.content_hash)) return;
        hashes.set(row.memory_id, row.content_hash);
      }
      if (rows.length < pageSize) {
        indexedComplete = true;
        break;
      }
      const nextId = rows[rows.length - 1]?.memory_id;
      if (typeof nextId !== "string" || nextId === lastIndexedId) return;
      lastIndexedId = nextId;
    }
    if (!indexedComplete) return;

    // Archive is a soft-delete, so the FK cascade cannot remove its vector.
    // Candidate discovery uses complete owner-scoped scans, but the final delete
    // re-checks is_active atomically in Postgres to close the scan/delete race.
    const staleIds = [...hashes.keys()].filter(memoryId => !activeMemoryIds.has(memoryId));
    for (let offset = 0; offset < staleIds.length; offset += 100) {
      const batch = staleIds.slice(offset, offset + 100);
      const response = await fetch(new URL("/rest/v1/rpc/delete_stale_user_memory_embeddings", env.SUPABASE_URL), {
        method: "POST",
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ p_user_id: userId, p_memory_ids: batch }),
      });
      if (!response.ok) return;
      const deletedCount = await response.json() as unknown;
      if (typeof deletedCount !== "number" || !Number.isInteger(deletedCount) ||
          deletedCount < 0 || deletedCount > batch.length) return;
      for (const memoryId of batch) hashes.delete(memoryId);
    }

    const pending: Array<{ id: string; memory_key: string; content: string; content_hash: string }> = [];
    for (const memory of validMemories) {
      const contentHash = await sha256Hex(`${memory.memory_key}\n${memory.content}`);
      if (hashes.get(memory.id) !== contentHash) pending.push({ ...memory, content_hash: contentHash });
      if (pending.length >= 64) break;
    }
    if (pending.length === 0) return;

    const embeddingResponse = await fetch(new URL("/v1/embeddings", env.BRAIN_RUNTIME_URL), {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.BRAIN_RUNTIME_TOKEN}`,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        texts: pending.map(memory => `${memory.memory_key}\n${memory.content}`.slice(0, 12000)),
        input_type: "passage",
      }),
    });
    if (!embeddingResponse.ok) return;
    const embeddingBody = await embeddingResponse.json() as {
      data?: Array<{ index?: unknown; embedding?: unknown }>;
    };
    if (!Array.isArray(embeddingBody.data) || embeddingBody.data.length !== pending.length) return;

    const vectors: Array<number[] | undefined> = new Array(pending.length);
    for (const row of embeddingBody.data) {
      if (typeof row.index !== "number" || !Number.isInteger(row.index) ||
          row.index < 0 || row.index >= pending.length ||
          !Array.isArray(row.embedding) || row.embedding.length !== 1024 ||
          !row.embedding.every(value => typeof value === "number" && Number.isFinite(value))) return;
      vectors[row.index] = row.embedding as number[];
    }
    if (vectors.some(vector => !vector)) return;

    const upsertRows = pending.map((memory, index) => ({
      memory_id: memory.id,
      user_id: userId,
      embedding: `[${vectors[index]!.join(",")}]`,
      content_hash: memory.content_hash,
      model_id: "nvidia/Nemotron-3.5-Embed-1B-BF16",
    }));
    const upsertUrl = new URL("/rest/v1/user_memory_embeddings", env.SUPABASE_URL);
    upsertUrl.searchParams.set("on_conflict", "memory_id");
    const upsertResponse = await fetch(upsertUrl, {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        "content-type": "application/json",
        prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify(upsertRows),
    });
    if (!upsertResponse.ok) return;
  } catch {
    // Indexing and reconciliation are best-effort; lexical retrieval remains available.
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      const supabaseConfigured = Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY);
      return json(request, env, {
        status: "ok",
        service: env.APP_NAME || "VYDRALIS",
        environment: env.APP_ENV || "development",
        capabilities: {
          staticAssets: true,
          authenticationBackendConfigured: supabaseConfigured,
          brain: false,
        },
        timestamp: new Date().toISOString(),
      });
    }

    if (url.pathname === "/api/brain/status" && request.method === "GET") {
      const configured = Boolean(env.BRAIN_RUNTIME_URL && env.BRAIN_RUNTIME_TOKEN);
      let runtimeHealthy = false;
      let runtimeState = configured ? "unhealthy" : "not_configured";
      if (configured) {
        try {
          const healthUrl = new URL("/health", env.BRAIN_RUNTIME_URL);
          if (healthUrl.protocol !== "https:") throw new Error("HTTPS required");
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 3000);
          try {
            const health = await fetch(healthUrl, {
              headers: { authorization: `Bearer ${env.BRAIN_RUNTIME_TOKEN}`, accept: "application/json" },
              signal: controller.signal,
            });
            const healthBody = health.ok ? await health.json() as { generationVerified?: unknown } : {};
            runtimeHealthy = health.ok && healthBody.generationVerified === true;
            runtimeState = runtimeHealthy ? "healthy" : "unhealthy";
          } finally {
            clearTimeout(timeout);
          }
        } catch {
          runtimeHealthy = false;
          runtimeState = "unhealthy";
        }
      }
      return json(request, env, {
        service: "VYDRALIS BRAIN",
        status: runtimeHealthy ? "runtime_healthy" : configured ? "runtime_unhealthy" : "runtime_not_configured",
        runtimeConfigured: configured,
        runtimeHealthy,
        runtimeState,
        responseGenerationAvailable: runtimeHealthy,
        generationVerified: runtimeHealthy,
        routingPolicy: "private_runtime_only",
        externalProvidersAllowed: false,
        historyPersistenceConfigured: Boolean(env.SUPABASE_SERVICE_ROLE_KEY),
        note: runtimeHealthy
          ? "Private runtime health and model generation verification passed."
          : configured
            ? "Private inference runtime did not pass its health check. AI responses remain unavailable."
            : "No private inference runtime is connected. VYDRALIS will not fabricate AI responses.",
      });
    }

    if (url.pathname === "/api/brain/chat" && request.method === "POST") {
      const authorization = request.headers.get("authorization");
      const token = authorization?.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
      if (!token) return json(request, env, { error: "Authentication required" }, 401);
      if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
        return json(request, env, { error: "Authentication service is not configured" }, 503);
      }

      let payload: { message?: unknown; conversationId?: unknown };
      try {
        payload = await request.json() as { message?: unknown; conversationId?: unknown };
      } catch {
        return json(request, env, { error: "Request body must be valid JSON" }, 400);
      }
      const message = typeof payload.message === "string" ? payload.message.trim() : "";
      const conversationId = typeof payload.conversationId === "string" ? payload.conversationId : "";
      if (!message || message.length > 8000) {
        return json(request, env, { error: "Message must contain 1–8000 characters" }, 400);
      }
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(conversationId)) {
        return json(request, env, { error: "A valid conversationId is required" }, 400);
      }

      let user: { id: string };
      try {
        const authResponse = await fetch(new URL("/auth/v1/user", env.SUPABASE_URL), {
          headers: { apikey: env.SUPABASE_ANON_KEY, authorization: `Bearer ${token}` },
        });
        if (authResponse.status === 400 || authResponse.status === 401) {
          return json(request, env, { error: "Invalid or expired session" }, 401);
        }
        if (authResponse.status === 429) {
          return json(request, env, { error: "Authentication service is rate limited" }, 503);
        }
        if (!authResponse.ok) {
          return json(request, env, { error: "Authentication service unavailable" }, 502);
        }
        user = await authResponse.json() as { id: string };
        if (!user.id) return json(request, env, { error: "Invalid authentication response" }, 502);
      } catch {
        return json(request, env, { error: "Authentication service unavailable" }, 502);
      }

      if (!env.BRAIN_RUNTIME_URL || !env.BRAIN_RUNTIME_TOKEN) {
        return json(request, env, { error: "VYDRALIS Brain inference runtime is not connected yet" }, 503);
      }

      // Append-only RLS event with a database trigger enforcing 20 requests per minute.
      try {
        const rateLimit = await fetch(new URL("/rest/v1/brain_request_events", env.SUPABASE_URL), {
          method: "POST",
          headers: {
            apikey: env.SUPABASE_ANON_KEY,
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
            prefer: "return=minimal",
          },
          body: JSON.stringify({ user_id: user.id }),
        });
        if (!rateLimit.ok) {
          const failure = await rateLimit.json().catch(() => ({})) as { message?: unknown; code?: unknown };
          if (rateLimit.status === 400 &&
              (failure.message === "brain_rate_limit_exceeded" || failure.code === "P0001")) {
            return json(request, env, { error: "Brain request limit reached. Try again in one minute." }, 429);
          }
          return json(request, env, { error: "Could not verify Brain request quota" }, 503);
        }
      } catch {
        return json(request, env, { error: "Could not verify Brain request quota" }, 503);
      }

      try {
        const ownershipUrl = new URL("/rest/v1/conversations", env.SUPABASE_URL);
        ownershipUrl.searchParams.set("select", "id");
        ownershipUrl.searchParams.set("id", `eq.${conversationId}`);
        ownershipUrl.searchParams.set("user_id", `eq.${user.id}`);
        const ownership = await fetch(ownershipUrl, {
          headers: {
            apikey: env.SUPABASE_ANON_KEY,
            authorization: `Bearer ${token}`,
            accept: "application/json",
          },
        });
        if (!ownership.ok) return json(request, env, { error: "Could not verify conversation access" }, 502);
        const ownedRows = await ownership.json() as Array<{ id: string }>;
        if (!ownedRows.length) return json(request, env, { error: "Conversation not found" }, 404);
      } catch {
        return json(request, env, { error: "Could not verify conversation access" }, 502);
      }

      // Load only this user's recent messages from the already-verified conversation.
      // RLS is still enforced by Supabase using the user's access token.
      let contextMessages: Array<{ role: "user" | "assistant"; content: string }>;
      let sourceMessageId: string | null = null;
      try {
        const contextUrl = new URL("/rest/v1/messages", env.SUPABASE_URL);
        contextUrl.searchParams.set("select", "id,role,content,created_at");
        contextUrl.searchParams.set("conversation_id", `eq.${conversationId}`);
        contextUrl.searchParams.set("user_id", `eq.${user.id}`);
        contextUrl.searchParams.set("order", "created_at.desc");
        contextUrl.searchParams.set("limit", "12");
        const contextResponse = await fetch(contextUrl, {
          headers: {
            apikey: env.SUPABASE_ANON_KEY,
            authorization: `Bearer ${token}`,
            accept: "application/json",
          },
        });
        if (!contextResponse.ok) {
          return json(request, env, { error: "Could not load conversation context" }, 502);
        }
        const rows = await contextResponse.json() as Array<{ id?: unknown; role?: unknown; content?: unknown }>;
        const sourceRow = rows.find(row => row.role === "user" && row.content === message && typeof row.id === "string");
        if (sourceRow && typeof sourceRow.id === "string") sourceMessageId = sourceRow.id;
        let totalChars = 0;
        const selected: Array<{ role: "user" | "assistant"; content: string }> = [];
        for (const row of rows) {
          if ((row.role !== "user" && row.role !== "assistant") ||
              typeof row.content !== "string" || !row.content.length) continue;
          const content = row.content.slice(0, 8000);
          if (totalChars + content.length > 24000) continue;
          selected.push({ role: row.role, content });
          totalChars += content.length;
        }
        contextMessages = selected.reverse();
      } catch {
        return json(request, env, { error: "Could not load conversation context" }, 502);
      }

      if (!env.BRAIN_RUNTIME_URL || !env.BRAIN_RUNTIME_TOKEN) {
        return json(request, env, { error: "VYDRALIS Brain inference runtime is not connected yet" }, 503);
      }

      // Retrieve relevant memories with RLS-scoped full-text search, then fall back to importance/recency.
      // Both paths use the user's access token; the service-role key is never used for reads.
      let memories: Array<{ key: string; category: string; content: string; importance: number }> = [];
      try {
        let rows: Array<{ memory_key?: unknown; category?: unknown; content?: unknown; importance?: unknown }> = [];
        const searchResponse = await fetch(new URL("/rest/v1/rpc/search_user_memories", env.SUPABASE_URL), {
          method: "POST",
          headers: {
            apikey: env.SUPABASE_ANON_KEY,
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({ search_text: message.slice(0, 1000), result_limit: 10 }),
        });
        if (searchResponse.ok) {
          const matches = await searchResponse.json() as typeof rows;
          if (Array.isArray(matches)) rows = matches;
        }
        if (!searchResponse.ok || rows.length === 0) {
          const fallbackUrl = new URL("/rest/v1/user_memories", env.SUPABASE_URL);
          fallbackUrl.searchParams.set("select", "memory_key,category,content,importance");
          fallbackUrl.searchParams.set("user_id", `eq.${user.id}`);
          fallbackUrl.searchParams.set("is_active", "eq.true");
          fallbackUrl.searchParams.set("order", "importance.desc,updated_at.desc");
          fallbackUrl.searchParams.set("limit", "10");
          const fallbackResponse = await fetch(fallbackUrl, {
            headers: {
              apikey: env.SUPABASE_ANON_KEY,
              authorization: `Bearer ${token}`,
              accept: "application/json",
            },
          });
          if (!fallbackResponse.ok) {
            return json(request, env, { error: "Could not load user memory" }, 502);
          }
          rows = await fallbackResponse.json() as typeof rows;
        }

        await syncUserMemoryEmbeddings(env, user.id, token);

        // Semantic retrieval is additive: if the private embedder or vector index is unavailable,
        // retain the existing RLS-scoped lexical results without blocking chat.
        try {
          const embeddingResponse = await fetch(new URL("/v1/embeddings", env.BRAIN_RUNTIME_URL), {
            method: "POST",
            headers: {
              authorization: `Bearer ${env.BRAIN_RUNTIME_TOKEN}`,
              "content-type": "application/json",
              accept: "application/json",
            },
            body: JSON.stringify({ texts: [message.slice(0, 1000)], input_type: "query" }),
          });
          if (embeddingResponse.ok) {
            const embeddingBody = await embeddingResponse.json() as {
              data?: Array<{ embedding?: unknown }>;
            };
            const vector = embeddingBody.data?.[0]?.embedding;
            if (Array.isArray(vector) && vector.length === 1024 &&
                vector.every(value => typeof value === "number" && Number.isFinite(value))) {
              const semanticResponse = await fetch(new URL("/rest/v1/rpc/search_user_memories_semantic", env.SUPABASE_URL), {
                method: "POST",
                headers: {
                  apikey: env.SUPABASE_ANON_KEY,
                  authorization: `Bearer ${token}`,
                  "content-type": "application/json",
                },
                body: JSON.stringify({
                  query_embedding: `[${vector.join(",")}]`,
                  result_limit: 10,
                }),
              });
              if (semanticResponse.ok) {
                const semanticRows = await semanticResponse.json() as typeof rows;
                if (Array.isArray(semanticRows) && semanticRows.length > 0) {
                  const merged = new Map<string, typeof rows[number]>();
                  for (const row of [...semanticRows, ...rows]) {
                    const key = typeof row.memory_key === "string" ? row.memory_key.toLowerCase() : "";
                    if (key && !merged.has(key)) merged.set(key, row);
                  }
                  rows = [...merged.values()];
                }
              }
            }
          }
        } catch {
          // Lexical memory retrieval remains the safe fallback.
        }

        let totalMemoryChars = 0;
        for (const row of rows) {
          if (typeof row.memory_key !== "string" || typeof row.category !== "string" ||
              typeof row.content !== "string" || !row.content.trim()) continue;
          const content = row.content.slice(0, 1200);
          if (totalMemoryChars + content.length > 6000) continue;
          memories.push({
            key: row.memory_key.slice(0, 120),
            category: row.category.slice(0, 40),
            content,
            importance: typeof row.importance === "number"
              ? Math.max(1, Math.min(5, Math.trunc(row.importance))) : 3,
          });
          totalMemoryChars += content.length;
        }
      } catch {
        return json(request, env, { error: "Could not load user memory" }, 502);
      }

      // Consent is explicit and defaults to off. Fail closed if the preference cannot be read.
      let memorySuggestionsEnabled = false;
      try {
        const settingsUrl = new URL("/rest/v1/user_memory_settings", env.SUPABASE_URL);
        settingsUrl.searchParams.set("select", "auto_suggestions_enabled");
        settingsUrl.searchParams.set("limit", "1");
        const settingsResponse = await fetch(settingsUrl, {
          headers: {
            apikey: env.SUPABASE_ANON_KEY,
            authorization: `Bearer ${token}`,
            accept: "application/json",
          },
        });
        if (!settingsResponse.ok) {
          return json(request, env, { error: "Could not verify memory suggestion consent" }, 502);
        }
        const settingsRows = await settingsResponse.json() as Array<{ auto_suggestions_enabled?: unknown }>;
        memorySuggestionsEnabled = settingsRows[0]?.auto_suggestions_enabled === true;
      } catch {
        return json(request, env, { error: "Could not verify memory suggestion consent" }, 502);
      }

      // Read the user's saved locale preference as an optional generation hint.
      let preferredLanguage: string | null = null;
      try {
        const profileUrl = new URL("/rest/v1/user_profiles", env.SUPABASE_URL);
        profileUrl.searchParams.set("select", "preferred_language");
        profileUrl.searchParams.set("id", `eq.${user.id}`);
        profileUrl.searchParams.set("limit", "1");
        const profileResponse = await fetch(profileUrl, {
          headers: { apikey: env.SUPABASE_ANON_KEY, authorization: `Bearer ${token}`, accept: "application/json" },
        });
        if (profileResponse.ok) {
          const profileRows = await profileResponse.json() as Array<{ preferred_language?: unknown }>;
          const candidate = profileRows[0]?.preferred_language;
          if (typeof candidate === "string" && /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(candidate)) preferredLanguage = candidate;
        }
      } catch {
        // Fall back to the language used in the current message.
      }

      let runtimeUrl: URL;
      try {
        runtimeUrl = new URL("/v1/generate", env.BRAIN_RUNTIME_URL);
        if (runtimeUrl.protocol !== "https:") throw new Error("HTTPS required");
      } catch {
        return json(request, env, { error: "Brain runtime configuration is invalid" }, 503);
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 25000);
      try {
        const inference = await fetch(runtimeUrl, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${env.BRAIN_RUNTIME_TOKEN}`,
          },
          body: JSON.stringify({
            task: "chat",
            routing: {
              policy: "private_runtime_only",
              requested_capability: "conversation",
              external_providers_allowed: false,
            },
            input: message,
            messages: contextMessages,
            memories,
            memory_suggestions_enabled: memorySuggestionsEnabled,
            preferred_language: preferredLanguage,
            conversation_id: conversationId,
            user_id: user.id,
          }),
          signal: controller.signal,
        });
        if (inference.status === 429) {
          return json(request, env, { error: "Brain runtime is busy; retry shortly" }, 503);
        }
        if (!inference.ok) {
          return json(request, env, { error: "Brain runtime is unavailable" }, 502);
        }
        const result = await inference.json() as { output?: unknown; memory_suggestions?: unknown };
        if (typeof result.output !== "string" || !result.output.trim()) {
          return json(request, env, { error: "Brain runtime returned an invalid response" }, 502);
        }
        const reply = result.output.slice(0, 24000);
        let memorySuggestionsPending = 0;
        if (memorySuggestionsEnabled && env.SUPABASE_SERVICE_ROLE_KEY && Array.isArray(result.memory_suggestions)) {
          const allowedCategories = new Set(["profile", "preference", "goal", "project", "fact", "instruction"]);
          const existingMemoryKeys = new Set(memories.map(item => item.key.toLowerCase()));
          const activeKeysUrl = new URL("/rest/v1/user_memories", env.SUPABASE_URL);
          activeKeysUrl.searchParams.set("select", "memory_key");
          activeKeysUrl.searchParams.set("user_id", `eq.${user.id}`);
          activeKeysUrl.searchParams.set("limit", "1000");
          const activeKeysResponse = await fetch(activeKeysUrl, {
            headers: {
              apikey: env.SUPABASE_ANON_KEY,
              authorization: `Bearer ${token}`,
              accept: "application/json",
            },
          });
          if (!activeKeysResponse.ok) throw new Error("Could not load active memory keys");
          const activeKeyRows = await activeKeysResponse.json() as Array<{ memory_key?: unknown }>;
          for (const row of activeKeyRows) {
            if (typeof row.memory_key === "string") existingMemoryKeys.add(row.memory_key.toLowerCase());
          }
          const pendingMemoryKeys = new Set<string>();
          const proposals: Array<Record<string, unknown>> = [];
          try {
            const pendingUrl = new URL("/rest/v1/user_memory_suggestions", env.SUPABASE_URL);
            pendingUrl.searchParams.set("select", "memory_key");
            pendingUrl.searchParams.set("user_id", `eq.${user.id}`);
            pendingUrl.searchParams.set("status", "eq.pending");
            pendingUrl.searchParams.set("limit", "1000");
            const pendingController = new AbortController();
            const pendingTimeout = setTimeout(() => pendingController.abort(), 2000);
            let pendingResponse: Response;
            try {
              pendingResponse = await fetch(pendingUrl, {
                headers: {
                  apikey: env.SUPABASE_SERVICE_ROLE_KEY,
                  authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
                  accept: "application/json",
                },
                signal: pendingController.signal,
              });
            } finally {
              clearTimeout(pendingTimeout);
            }
            if (!pendingResponse.ok) throw new Error("Could not load pending memory suggestions");
            const pendingRows = await pendingResponse.json() as Array<{ memory_key?: unknown }>;
            for (const row of pendingRows) {
              if (typeof row.memory_key === "string") pendingMemoryKeys.add(row.memory_key.toLowerCase());
            }

            const seenKeys = new Set<string>();
            for (const candidate of result.memory_suggestions.slice(0, 3)) {
              if (!candidate || typeof candidate !== "object") continue;
              const item = candidate as { memory_key?: unknown; content?: unknown; category?: unknown; importance?: unknown };
              if (typeof item.memory_key !== "string" || typeof item.content !== "string") continue;
              const key = item.memory_key.trim();
              const normalizedKey = key.toLowerCase();
              const content = item.content.trim();
              const category = typeof item.category === "string" ? item.category : "fact";
              const importance = typeof item.importance === "number" ? Math.trunc(item.importance) : 3;
              if (!key || key.length > 120 || !content || content.length > 4000 ||
                  !allowedCategories.has(category) || importance < 1 || importance > 5 ||
                  existingMemoryKeys.has(normalizedKey) || pendingMemoryKeys.has(normalizedKey) ||
                  seenKeys.has(normalizedKey)) continue;
              seenKeys.add(normalizedKey);
              proposals.push({
                user_id: user.id,
                conversation_id: conversationId,
                source_message_id: sourceMessageId,
                memory_key: key,
                content,
                category,
                importance,
                status: "pending",
              });
            }
            if (proposals.length) {
              const suggestionController = new AbortController();
              const suggestionTimeout = setTimeout(() => suggestionController.abort(), 2500);
              let suggestionResponse: Response;
              try {
                suggestionResponse = await fetch(new URL("/rest/v1/user_memory_suggestions", env.SUPABASE_URL), {
                  method: "POST",
                  headers: {
                    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
                    authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
                    "content-type": "application/json",
                    prefer: "return=representation",
                  },
                  body: JSON.stringify(proposals),
                  signal: suggestionController.signal,
                });
              } finally {
                clearTimeout(suggestionTimeout);
              }
              if (suggestionResponse.ok) {
                const saved = await suggestionResponse.json() as unknown[];
                memorySuggestionsPending = Array.isArray(saved) ? saved.length : proposals.length;
              }
            }
          } catch {
            // Memory suggestions are optional and never block a valid assistant response.
          }
        }
        let historySaved = false;
        if (env.SUPABASE_SERVICE_ROLE_KEY) {
          try {
            const persistResponse = await fetch(new URL("/rest/v1/messages", env.SUPABASE_URL), {
              method: "POST",
              headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY, "content-type": "application/json", prefer: "return=minimal" },
              body: JSON.stringify({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: reply }),
            });
            historySaved = persistResponse.ok;
          } catch {
            // Keep the generated answer if history persistence is temporarily unavailable.
          }
        }
        return json(request, env, { reply, historySaved, memorySuggestionsPending });
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return json(request, env, { error: "Brain runtime timed out" }, 504);
        }
        return json(request, env, { error: "Brain runtime is unavailable" }, 502);
      } finally {
        clearTimeout(timeout);
      }
    }

    if (url.pathname === "/api/me" && request.method === "GET") {
      const authorization = request.headers.get("authorization");
      const token = authorization?.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
      if (!token) {
        return json(request, env, { error: "Authentication required" }, 401);
      }
      if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
        return json(request, env, { error: "Supabase is not configured" }, 503);
      }

      try {
        const response = await fetch(new URL("/auth/v1/user", env.SUPABASE_URL), {
          headers: {
            apikey: env.SUPABASE_ANON_KEY,
            authorization: `Bearer ${token}`,
          },
        });
        if (response.status === 400 || response.status === 401) {
          return json(request, env, { error: "Invalid or expired session" }, 401);
        }
        if (response.status === 429) {
          return json(request, env, { error: "Authentication service is rate limited" }, 503);
        }
        if (!response.ok) {
          return json(request, env, { error: "Authentication service unavailable" }, 502);
        }
        const user = await response.json() as {
          id: string;
          email?: string;
          created_at?: string;
        };
        return json(request, env, {
          id: user.id,
          email: user.email ?? null,
          createdAt: user.created_at ?? null,
        });
      } catch {
        return json(request, env, { error: "Authentication service unavailable" }, 502);
      }
    }

    return json(request, env, { error: "Not found" }, 404);
  },
};
