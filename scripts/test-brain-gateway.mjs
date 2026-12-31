import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker from "../src/index.ts";

const userId = "11111111-1111-4111-8111-111111111111";
const conversationId = "22222222-2222-4222-8222-222222222222";
const supabaseUrl = "https://project.example.supabase.co";
const token = "test-user-access-token";
const originalFetch = globalThis.fetch;

let mode = "owned";
let runtimeCalls = 0;
let persistedMessages = 0;
let runtimeHealthStatus = 200;
let runtimeGenerationVerified = true;
let memoryConsent = false;
let savedSuggestions = 0;
let rateLimitAllowed = true;
let rateLimitCalls = 0;
let ownershipCalls = 0;
let memorySearchRows = [];
let semanticSearchRows = [];
let indexedEmbeddings = [];
let memoryIndexRows = null;
let embeddingWrites = 0;
let embeddingIndexScanPages = 0;
let archivedEmbeddingDeletes = 0;
let archivedDeleteBatchSizes = [];
const activeDuringCleanupIds = new Set();
let embeddingServiceAvailable = true;
let semanticSearchCalls = 0;
let expectedMemoryContext = [
  { key: "language", category: "preference", content: "Reply in Russian", importance: 5 },
  { key: "project", category: "project", content: "Building VYDRALIS", importance: 4 },
];
globalThis.fetch = async (input, init = {}) => {
  const url = new URL(input);
  if (url.pathname === "/auth/v1/user") {
    assert.equal(new Headers(init.headers).get("authorization"), `Bearer ${token}`);
    return new Response(JSON.stringify({ id: userId }), { status: 200 });
  }
  if (url.pathname === "/rest/v1/brain_request_events") {
    assert.equal(init.method, "POST");
    assert.equal(new Headers(init.headers).get("authorization"), `Bearer ${token}`);
    assert.equal(JSON.parse(init.body).user_id, userId);
    rateLimitCalls++;
    return rateLimitAllowed
      ? new Response(null, { status: 201 })
      : new Response(JSON.stringify({ code: "P0001", message: "brain_rate_limit_exceeded" }), { status: 400 });
  }
  if (url.pathname === "/rest/v1/conversations") {
    ownershipCalls++;
    assert.equal(url.searchParams.get("id"), `eq.${conversationId}`);
    assert.equal(url.searchParams.get("user_id"), `eq.${userId}`);
    return new Response(JSON.stringify(mode === "owned" ? [{ id: conversationId }] : []), { status: 200 });
  }
  if (url.pathname === "/rest/v1/messages" && init.method !== "POST") {
    assert.equal(url.searchParams.get("conversation_id"), `eq.${conversationId}`);
    assert.equal(url.searchParams.get("user_id"), `eq.${userId}`);
    assert.equal(url.searchParams.get("limit"), "12");
    // The endpoint orders newest-first; the gateway reverses it before inference.
    return new Response(JSON.stringify([
      { role: "user", content: "hello" },
      { role: "assistant", content: "Earlier answer" },
      { role: "user", content: "Earlier question" },
    ]), { status: 200 });
  }
  if (url.pathname === "/rest/v1/user_profiles") {
    return new Response(JSON.stringify([{ preferred_language: "ru" }]), { status: 200 });
  }
  if (url.pathname === "/rest/v1/user_memory_settings") {
    return new Response(JSON.stringify([{ auto_suggestions_enabled: memoryConsent }]), { status: 200 });
  }
  if (url.pathname === "/rest/v1/user_memory_suggestions" && init.method !== "POST") {
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer server-side-service-role-secret");
    assert.equal(url.searchParams.get("user_id"), `eq.${userId}`, "Pending suggestions must be scoped to the authenticated user");
    assert.equal(url.searchParams.get("status"), "eq.pending");
    return new Response(JSON.stringify([{ memory_key: "already_pending" }]), { status: 200 });
  }
  if (url.pathname === "/rest/v1/user_memory_suggestions" && init.method === "POST") {
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer server-side-service-role-secret");
    const proposals = JSON.parse(init.body);
    savedSuggestions += proposals.length;
    return new Response(JSON.stringify(proposals.map((item, index) => ({ ...item, id: `suggestion-${index}` }))), { status: 201 });
  }
  if (url.pathname === "/rest/v1/rpc/search_user_memories") {
    assert.equal(init.method, "POST");
    const search = JSON.parse(init.body);
    assert.equal(search.search_text, "hello");
    assert.equal(search.result_limit, 10);
    return new Response(JSON.stringify(memorySearchRows), { status: 200 });
  }
  if (url.pathname === "/v1/embeddings") {
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer private-runtime-secret");
    if (!embeddingServiceAvailable) return new Response(JSON.stringify({ error: "embedding service unavailable" }), { status: 503 });
    const body = JSON.parse(init.body);
    assert.ok(Array.isArray(body.texts) && body.texts.length > 0);
    if (body.texts.length === 1 && body.texts[0] === "hello") {
      assert.deepEqual(body, { texts: ["hello"], input_type: "query" });
    } else {
      assert.ok(body.texts.every(text => text.includes("\n")));
      assert.equal(body.input_type, "passage");
    }
    return new Response(JSON.stringify({
      dimensions: 1024,
      data: body.texts.map((text, index) => ({ index, embedding: Array(1024).fill(0.01) })),
    }), { status: 200 });
  }
  if (url.pathname === "/rest/v1/rpc/delete_stale_user_memory_embeddings") {
    assert.equal(init.method, "POST");
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer server-side-service-role-secret");
    const body = JSON.parse(init.body);
    assert.equal(body.p_user_id, userId);
    assert.ok(Array.isArray(body.p_memory_ids) && body.p_memory_ids.length <= 100);
    const candidates = body.p_memory_ids;
    const actuallyDeleted = candidates.filter(id => !activeDuringCleanupIds.has(id));
    archivedDeleteBatchSizes.push(candidates.length);
    archivedEmbeddingDeletes += actuallyDeleted.length;
    indexedEmbeddings = indexedEmbeddings.filter(row => !actuallyDeleted.includes(row.memory_id));
    return new Response(JSON.stringify(actuallyDeleted.length), { status: 200 });
  }
  if (url.pathname === "/rest/v1/user_memory_embeddings") {
    if (init.method === "POST") {
      assert.equal(new Headers(init.headers).get("authorization"), "Bearer server-side-service-role-secret");
      const rows = JSON.parse(init.body);
      assert.ok(rows.every(row => row.user_id === userId && row.content_hash.length === 64 && row.embedding.startsWith("[")));
      embeddingWrites += rows.length;
      indexedEmbeddings = rows.map(row => ({ memory_id: row.memory_id, content_hash: row.content_hash }));
      return new Response(null, { status: 201 });
    }
    assert.equal(new Headers(init.headers).get("authorization"), `Bearer ${token}`);
    assert.equal(url.searchParams.get("user_id"), `eq.${userId}`);
    assert.equal(url.searchParams.get("select"), "memory_id,content_hash");
    embeddingIndexScanPages++;
    const cursor = url.searchParams.get("memory_id")?.startsWith("gt.")
      ? url.searchParams.get("memory_id").slice(3) : null;
    const rows = indexedEmbeddings.filter(row => !cursor || row.memory_id > cursor)
      .sort((left, right) => left.memory_id.localeCompare(right.memory_id)).slice(0, 200);
    return new Response(JSON.stringify(rows), { status: 200 });
  }
  if (url.pathname === "/rest/v1/rpc/search_user_memories_semantic") {
    semanticSearchCalls++;
    assert.equal(init.method, "POST");
    assert.equal(new Headers(init.headers).get("authorization"), `Bearer ${token}`);
    const search = JSON.parse(init.body);
    assert.equal(search.result_limit, 10);
    assert.match(search.query_embedding, /^\[0\.01(?:,0\.01){1023}\]$/);
    return new Response(JSON.stringify(semanticSearchRows), { status: 200 });
  }
  if (url.pathname === "/rest/v1/user_memories") {
    assert.equal(url.searchParams.get("user_id"), `eq.${userId}`);
    assert.ok(["10", "200", "1000"].includes(url.searchParams.get("limit")));
    const memoryRows = [
      { id: "33333333-3333-4333-8333-333333333333", memory_key: "language", category: "preference", content: "Reply in Russian", importance: 5, is_active: true },
      { id: "44444444-4444-4444-8444-444444444444", memory_key: "project", category: "project", content: "Building VYDRALIS", importance: 4, is_active: true },
      { id: "55555555-5555-4555-8555-555555555555", memory_key: "archived_key", category: "fact", content: "Archived memory", importance: 3, is_active: false },
    ];
    if (url.searchParams.get("select") === "id,memory_key,content") {
      const cursor = url.searchParams.get("id")?.startsWith("gt.")
        ? url.searchParams.get("id").slice(3) : null;
      const rows = memoryIndexRows ?? memoryRows.filter(row => row.is_active).map(({ id, memory_key, content }) => ({ id, memory_key, content }));
      const page = rows.filter(row => !cursor || row.id > cursor)
        .sort((left, right) => left.id.localeCompare(right.id)).slice(0, 200);
      return new Response(JSON.stringify(page), { status: 200 });
    }
    if (url.searchParams.get("select") === "memory_key") {
      assert.equal(url.searchParams.get("is_active"), null, "Duplicate detection must include archived keys");
      return new Response(JSON.stringify(memoryRows.map(({ memory_key }) => ({ memory_key }))), { status: 200 });
    }
    assert.equal(url.searchParams.get("is_active"), "eq.true", "Archived memories must never enter Brain context");
    return new Response(JSON.stringify(memoryRows.filter(row => row.is_active)), { status: 200 });
  }
  if (url.pathname === "/rest/v1/messages" && init.method === "POST") {
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer server-side-service-role-secret");
    const body = JSON.parse(init.body);
    assert.equal(body.conversation_id, conversationId);
    assert.equal(body.user_id, userId);
    assert.equal(body.role, "assistant");
    assert.equal(body.content, "A real runtime response");
    persistedMessages++;
    return new Response(null, { status: 201 });
  }
  if (url.pathname === "/health") {
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer private-runtime-secret");
    return new Response(JSON.stringify({ status: runtimeHealthStatus === 200 ? "ok" : "unavailable", generationVerified: runtimeGenerationVerified }), { status: runtimeHealthStatus });
  }
  if (url.pathname === "/v1/generate") {
    runtimeCalls++;
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer private-runtime-secret");
    const body = JSON.parse(init.body);
    assert.equal(body.user_id, userId);
    assert.equal(body.conversation_id, conversationId);
    assert.equal(body.task, "chat");
    assert.equal(body.memory_suggestions_enabled, memoryConsent);
    assert.equal(body.preferred_language, "ru");
    assert.deepEqual(body.routing, {
      policy: "private_runtime_only",
      requested_capability: "conversation",
      external_providers_allowed: false,
    });
    assert.deepEqual(body.messages, [
      { role: "user", content: "Earlier question" },
      { role: "assistant", content: "Earlier answer" },
      { role: "user", content: "hello" },
    ]);
    assert.deepEqual(body.memories, expectedMemoryContext);
    return new Response(JSON.stringify({ output: "A real runtime response", memory_suggestions: [{ memory_key: "work_style", content: "Prefers concise technical answers", category: "preference", importance: 4 }, { memory_key: "language", content: "Duplicate active memory", category: "fact", importance: 3 }, { memory_key: "already_pending", content: "Duplicate pending proposal", category: "fact", importance: 3 }] }), { status: 200 });
  }
  throw new Error(`Unexpected mocked request: ${url}`);
};

try {
  const baseEnv = { APP_NAME: "VYDRALIS", APP_ENV: "test", SUPABASE_URL: supabaseUrl, SUPABASE_ANON_KEY: "public-test-key" };

  const status = await worker.fetch(new Request("https://vydralis.test/api/brain/status"), baseEnv);
  assert.equal(status.status, 200);
  const statusBody = await status.json();
  assert.equal(statusBody.runtimeConfigured, false);
  assert.equal(statusBody.responseGenerationAvailable, false);
  assert.equal(statusBody.runtimeState, "not_configured");
  assert.equal(statusBody.routingPolicy, "private_runtime_only");
  assert.equal(statusBody.externalProvidersAllowed, false);

  const unauthenticated = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), baseEnv);
  assert.equal(unauthenticated.status, 401);

  const oversized = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ message: "x".repeat(8001), conversationId }),
  }), baseEnv);
  assert.equal(oversized.status, 400);

  const notConfigured = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), baseEnv);
  assert.equal(notConfigured.status, 503);
  assert.equal(runtimeCalls, 0);

  mode = "not-owned";
  const forbiddenConversation = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), { ...baseEnv, BRAIN_RUNTIME_URL: "https://private-inference.example", BRAIN_RUNTIME_TOKEN: "private-runtime-secret" });
  assert.equal(forbiddenConversation.status, 404);
  assert.equal(runtimeCalls, 0);

  mode = "owned";
  const configuredEnv = { ...baseEnv,
    BRAIN_RUNTIME_URL: "https://private-inference.example",
    BRAIN_RUNTIME_TOKEN: "private-runtime-secret",
    SUPABASE_SERVICE_ROLE_KEY: "server-side-service-role-secret",
  };
  const healthyStatus = await worker.fetch(new Request("https://vydralis.test/api/brain/status"), configuredEnv);
  assert.equal(healthyStatus.status, 200);
  const healthyBody = await healthyStatus.json();
  assert.equal(healthyBody.runtimeConfigured, true);
  assert.equal(healthyBody.runtimeHealthy, true);
  assert.equal(healthyBody.runtimeState, "healthy");
  assert.equal(healthyBody.status, "runtime_healthy");
  assert.equal(healthyBody.responseGenerationAvailable, true);
  assert.equal(healthyBody.generationVerified, true);

  runtimeGenerationVerified = false;
  const unverifiedStatus = await worker.fetch(new Request("https://vydralis.test/api/brain/status"), configuredEnv);
  const unverifiedBody = await unverifiedStatus.json();
  assert.equal(unverifiedBody.runtimeHealthy, false);
  assert.equal(unverifiedBody.responseGenerationAvailable, false);
  runtimeGenerationVerified = true;

  runtimeHealthStatus = 503;
  const unhealthyStatus = await worker.fetch(new Request("https://vydralis.test/api/brain/status"), configuredEnv);
  const unhealthyBody = await unhealthyStatus.json();
  assert.equal(unhealthyBody.runtimeConfigured, true);
  assert.equal(unhealthyBody.runtimeHealthy, false);
  assert.equal(unhealthyBody.runtimeState, "unhealthy");
  assert.equal(unhealthyBody.responseGenerationAvailable, false);
  runtimeHealthStatus = 200;

  const generated = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(generated.status, 200);
  assert.deepEqual(await generated.json(), { reply: "A real runtime response", historySaved: true, memorySuggestionsPending: 0 });
  assert.equal(runtimeCalls, 1);
  assert.equal(persistedMessages, 1);
  assert.equal(savedSuggestions, 0);
  assert.equal(embeddingWrites, 2, "New active memories are indexed once through the private passage embedder");

  memoryConsent = true;
  memorySearchRows = [
    { memory_key: "language", category: "preference", content: "Reply in Russian", importance: 5 },
    { memory_key: "project", category: "project", content: "Building VYDRALIS", importance: 4 },
  ];
  const generatedWithConsent = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(generatedWithConsent.status, 200);
  assert.deepEqual(await generatedWithConsent.json(), { reply: "A real runtime response", historySaved: true, memorySuggestionsPending: 1 });
  assert.equal(runtimeCalls, 2);
  assert.equal(persistedMessages, 2);
  assert.equal(savedSuggestions, 1);
  assert.equal(embeddingWrites, 2, "Unchanged memories must not be re-embedded");

  semanticSearchRows = [
    { memory_key: "semantic_only", category: "fact", content: "The user is building a multilingual assistant", importance: 5 },
  ];
  expectedMemoryContext = [
    { key: "semantic_only", category: "fact", content: "The user is building a multilingual assistant", importance: 5 },
    { key: "language", category: "preference", content: "Reply in Russian", importance: 5 },
    { key: "project", category: "project", content: "Building VYDRALIS", importance: 4 },
  ];
  const generatedWithSemanticMemory = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(generatedWithSemanticMemory.status, 200);
  assert.deepEqual(await generatedWithSemanticMemory.json(), { reply: "A real runtime response", historySaved: true, memorySuggestionsPending: 1 });
  assert.equal(runtimeCalls, 3);
  assert.equal(persistedMessages, 3);
  assert.equal(embeddingWrites, 2);

  // If private embedding inference is down, chat must continue with lexical memory only.
  const semanticCallsBeforeFallback = semanticSearchCalls;
  embeddingServiceAvailable = false;
  expectedMemoryContext = [
    { key: "language", category: "preference", content: "Reply in Russian", importance: 5 },
    { key: "project", category: "project", content: "Building VYDRALIS", importance: 4 },
  ];
  const generatedWithEmbeddingFallback = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(generatedWithEmbeddingFallback.status, 200);
  assert.deepEqual(await generatedWithEmbeddingFallback.json(), { reply: "A real runtime response", historySaved: true, memorySuggestionsPending: 1 });
  assert.equal(runtimeCalls, 4);
  assert.equal(persistedMessages, 4);
  assert.equal(semanticSearchCalls, semanticCallsBeforeFallback, "Semantic RPC must be skipped when embeddings are unavailable");
  assert.equal(embeddingWrites, 2, "Embedding outage must not corrupt existing vectors");
  embeddingServiceAvailable = true;

  semanticSearchRows = [];
  expectedMemoryContext = [
    { key: "language", category: "preference", content: "Reply in Russian", importance: 5 },
    { key: "project", category: "project", content: "Building VYDRALIS", importance: 4 },
  ];

  const ownershipCallsBeforeLimitedRequest = ownershipCalls;
  rateLimitAllowed = false;
  const limited = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(limited.status, 429);
  assert.equal(ownershipCalls, ownershipCallsBeforeLimitedRequest, "Rate-limited requests must not read conversation history");
  assert.equal(runtimeCalls, 4);
  assert.equal(rateLimitCalls, 6, "Authenticated Brain attempts are quota-checked before conversation reads");

  rateLimitAllowed = true;
  // Archived memories are soft-deleted; their stale vectors must be removed.
  const archivedId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  indexedEmbeddings.push({ memory_id: archivedId, content_hash: "a".repeat(64) });
  const deletesBeforeArchive = archivedEmbeddingDeletes;
  memoryIndexRows = [
    { id: "33333333-3333-4333-8333-333333333333", memory_key: "language", content: "Reply in Russian" },
    { id: "44444444-4444-4444-8444-444444444444", memory_key: "project", content: "Building VYDRALIS" },
  ];
  const archiveCleanup = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(archiveCleanup.status, 200);
  assert.equal(archivedEmbeddingDeletes, deletesBeforeArchive + 1);
  assert.ok(!indexedEmbeddings.some(row => row.memory_id === archivedId), "Archived memory embedding must be removed");

  // Even when every memory is archived, reconciliation must still run.
  memoryIndexRows = [];
  indexedEmbeddings = [{ memory_id: archivedId, content_hash: "b".repeat(64) }];
  const deletesBeforeEmpty = archivedEmbeddingDeletes;
  const emptyMemoryCleanup = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(emptyMemoryCleanup.status, 200);
  assert.equal(archivedEmbeddingDeletes, deletesBeforeEmpty + 1, "An empty active-memory set must still purge archived vectors");
  assert.equal(indexedEmbeddings.length, 0);

  // Regression: an unindexed memory beyond the first 200 rows must not be starved.
  memoryIndexRows = Array.from({ length: 201 }, (_, index) => ({
    id: "aaaaaaaa-aaaa-4aaa-8aaa-" + String(index + 1).padStart(12, "0"),
    memory_key: "memory_" + (index + 1),
    content: "Memory content " + (index + 1),
  }));
  indexedEmbeddings = memoryIndexRows.slice(0, 200).map(row => ({
    memory_id: row.id,
    content_hash: createHash("sha256").update(row.memory_key + "\n" + row.content).digest("hex"),
  }));
  const writesBeforePagination = embeddingWrites;
  const paginatedIndexing = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(paginatedIndexing.status, 200);
  assert.equal(embeddingWrites, writesBeforePagination + 1, "The 201st memory must be embedded after the first 200 are already indexed");
  assert.equal(indexedEmbeddings[0].memory_id, memoryIndexRows[200].id, "Pagination must advance beyond the first page");

  // The embedding index itself must also paginate beyond the first 200 rows.
  memoryIndexRows = Array.from({ length: 201 }, (_, index) => ({
    id: "bbbbbbbb-bbbb-4bbb-8bbb-" + String(index + 1).padStart(12, "0"),
    memory_key: "indexed_memory_" + (index + 1),
    content: "Indexed memory content " + (index + 1),
  }));
  indexedEmbeddings = memoryIndexRows.map(row => ({
    memory_id: row.id,
    content_hash: createHash("sha256").update(row.memory_key + "\n" + row.content).digest("hex"),
  }));
  const embeddingPagesBefore = embeddingIndexScanPages;
  const writesBeforeIndexScan = embeddingWrites;
  const paginatedEmbeddingScan = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(paginatedEmbeddingScan.status, 200);
  assert.equal(embeddingIndexScanPages, embeddingPagesBefore + 2, "The embedding index scan must fetch a second page after 200 rows");
  assert.equal(embeddingWrites, writesBeforeIndexScan, "A fully indexed 201-row memory set must not trigger duplicate embeddings");

  // Content edits must invalidate the stored hash and trigger a fresh embedding.
  const editedMemory = {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    memory_key: "editable_fact",
    content: "Original content",
  };
  memoryIndexRows = [editedMemory];
  indexedEmbeddings = [{
    memory_id: editedMemory.id,
    content_hash: createHash("sha256").update(editedMemory.memory_key + "\n" + editedMemory.content).digest("hex"),
  }];
  const originalHash = indexedEmbeddings[0].content_hash;
  editedMemory.content = "Updated content";
  const writesBeforeEdit = embeddingWrites;
  const editedMemoryResponse = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(editedMemoryResponse.status, 200);
  assert.equal(embeddingWrites, writesBeforeEdit + 1, "Changed memory content must be re-embedded");
  assert.notEqual(indexedEmbeddings[0].content_hash, originalHash);

  // Empty-content active memories remain active for reconciliation, but are not embedded.
  const emptyContentId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
  memoryIndexRows = [{ id: emptyContentId, memory_key: "empty_fact", content: "   " }];
  indexedEmbeddings = [{ memory_id: emptyContentId, content_hash: "c".repeat(64) }];
  const deletesBeforeEmptyContent = archivedEmbeddingDeletes;
  const emptyContentResponse = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(emptyContentResponse.status, 200);
  assert.equal(archivedEmbeddingDeletes, deletesBeforeEmptyContent, "Active empty-content memories must not be treated as archived");
  assert.equal(indexedEmbeddings.length, 1);

  // A malformed active-memory row makes the scan incomplete; cleanup must fail closed.
  memoryIndexRows = [{ memory_key: "malformed", content: "Cannot establish identity" }];
  indexedEmbeddings = [{ memory_id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", content_hash: "d".repeat(64) }];
  const deletesBeforeMalformed = archivedEmbeddingDeletes;
  const malformedScanResponse = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(malformedScanResponse.status, 200);
  assert.equal(archivedEmbeddingDeletes, deletesBeforeMalformed, "Malformed scans must not trigger destructive archive cleanup");
  assert.equal(indexedEmbeddings.length, 1);

  // Malformed vector metadata must stop reconciliation before any destructive DELETE.
  memoryIndexRows = [];
  indexedEmbeddings = [{
    memory_id: "abababab-abab-4bab-8bab-abababababab",
    content_hash: "not-a-sha256-hash",
  }];
  const deletesBeforeMalformedIndex = archivedEmbeddingDeletes;
  const malformedIndexResponse = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(malformedIndexResponse.status, 200);
  assert.equal(archivedEmbeddingDeletes, deletesBeforeMalformedIndex, "Malformed embedding metadata must not authorize cleanup");
  assert.equal(indexedEmbeddings.length, 1);

  // A memory re-activated after candidate discovery must survive atomic cleanup.
  memoryIndexRows = [];
  const reactivatedId = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
  indexedEmbeddings = [{ memory_id: reactivatedId, content_hash: "f".repeat(64) }];
  activeDuringCleanupIds.add(reactivatedId);
  const deletesBeforeReactivationRace = archivedEmbeddingDeletes;
  const reactivationRace = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(reactivationRace.status, 200);
  assert.equal(archivedEmbeddingDeletes, deletesBeforeReactivationRace, "Atomic cleanup must preserve a memory re-activated after the scan");
  assert.equal(indexedEmbeddings.length, 1, "Re-activated memory vector must remain indexed");
  activeDuringCleanupIds.delete(reactivatedId);

  // Large archive cleanup must be chunked into bounded RPC requests.
  memoryIndexRows = [];
  const staleBatchRows = Array.from({ length: 205 }, (_, index) => ({
    memory_id: "ffffffff-ffff-4fff-8fff-" + String(index + 1).padStart(12, "0"),
    content_hash: "e".repeat(64),
  }));
  indexedEmbeddings = staleBatchRows.map(row => ({ ...row }));
  const deletesBeforeLargeArchive = archivedEmbeddingDeletes;
  const batchCountBeforeLargeArchive = archivedDeleteBatchSizes.length;
  const largeArchiveCleanup = await worker.fetch(new Request("https://vydralis.test/api/brain/chat", {
    method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ message: "hello", conversationId }),
  }), configuredEnv);
  assert.equal(largeArchiveCleanup.status, 200);
  assert.equal(archivedEmbeddingDeletes, deletesBeforeLargeArchive + 205);
  assert.deepEqual(archivedDeleteBatchSizes.slice(batchCountBeforeLargeArchive), [100, 100, 5]);
  assert.equal(indexedEmbeddings.length, 0, "All stale vectors must be removed across cleanup batches");

  console.log("VYDRALIS Brain gateway tests passed.");
} finally {
  globalThis.fetch = originalFetch;
}
