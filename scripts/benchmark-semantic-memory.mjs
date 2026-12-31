import assert from "node:assert/strict";

const baseUrl = (process.env.BRAIN_RUNTIME_URL || "").replace(/\/$/, "");
const token = process.env.BRAIN_RUNTIME_TOKEN || "";
const nvidiaApiKey = process.env.NVIDIA_API_KEY || "";
const useHostedNim = !baseUrl && Boolean(nvidiaApiKey);
if ((!baseUrl || !token) && !useHostedNim) {
  console.error("Set BRAIN_RUNTIME_URL and BRAIN_RUNTIME_TOKEN for private NIM, or NVIDIA_API_KEY for the NVIDIA-hosted evaluation endpoint.");
  process.exit(2);
}
if (baseUrl && !token) {
  console.error("BRAIN_RUNTIME_TOKEN is required when BRAIN_RUNTIME_URL is set.");
  process.exit(2);
}

const passages = [
  {
    key: "godot_game",
    text: "Лоиҳа бозии ҷаҳонии нақшофариро бо муҳаррики Godot 4 месозад.",
  },
  {
    key: "tajik_capital",
    text: "Столица Таджикистана — Душанбе.",
  },
  {
    key: "isolated_memory",
    text: "Each user's long-term memory is isolated from every other account.",
  },
  {
    key: "embedding_dimensions",
    text: "NVIDIA Nemotron 3.5 Embed 1B returns normalized 1024-dimensional vectors for this semantic index.",
  },
  {
    key: "hnsw_index",
    text: "Индекс HNSW ускоряет поиск ближайших векторов по косинусному расстоянию.",
  },
  {
    key: "tajik_language_code",
    text: "The ISO 639-1 language code for Tajik is tg.",
  },
];

const queries = [
  ["tg", "Лоиҳа бо кадом муҳаррик сохта мешавад?", "godot_game"],
  ["ru", "На каком движке создаётся ролевая игра?", "godot_game"],
  ["en", "Which game engine is used for the role-playing game?", "godot_game"],
  ["tg", "Пойтахти Тоҷикистон кадом шаҳр аст?", "tajik_capital"],
  ["ru", "Как называется столица Таджикистана?", "tajik_capital"],
  ["en", "What is the capital city of Tajikistan?", "tajik_capital"],
  ["tg", "Хотираи дарозмуддати корбарон чӣ гуна ҷудо нигоҳ дошта мешавад?", "isolated_memory"],
  ["ru", "Как изолируется долговременная память разных пользователей?", "isolated_memory"],
  ["en", "How is long-term memory separated between user accounts?", "isolated_memory"],
  ["tg", "Векторҳои модели ҷорӣ чанд андоза доранд?", "embedding_dimensions"],
  ["ru", "Какую размерность имеют векторы текущей модели эмбеддингов?", "embedding_dimensions"],
  ["en", "What dimensionality do vectors from the current embedding model have?", "embedding_dimensions"],
  ["tg", "Кадом индекс ҷустуҷӯи наздиктарин векторҳоро метезонад?", "hnsw_index"],
  ["ru", "Какой индекс ускоряет поиск ближайших векторов по косинусному расстоянию?", "hnsw_index"],
  ["en", "Which index speeds up nearest-neighbor cosine vector search?", "hnsw_index"],
  ["tg", "Рамзи забони тоҷикӣ дар ISO 639-1 чист?", "tajik_language_code"],
  ["ru", "Какой двухбуквенный код у таджикского языка по ISO 639-1?", "tajik_language_code"],
  ["en", "What is the ISO 639-1 code for the Tajik language?", "tajik_language_code"],
];

async function embed(texts, inputType) {
  const endpoint = useHostedNim
    ? "https://integrate.api.nvidia.com/v1/embeddings"
    : new URL("/v1/embeddings", baseUrl);
  const body = useHostedNim
    ? {
        model: "nvidia/nemotron-3.5-embed-1b",
        input: texts,
        input_type: inputType,
        dimensions: 1024,
        encoding_format: "float",
        truncate: "END",
      }
    : { texts, input_type: inputType };
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      authorization: `Bearer ${useHostedNim ? nvidiaApiKey : token}`,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) {
    throw new Error(`Embedding request failed (${response.status}): ${(await response.text()).slice(0, 500)}`);
  }
  const responseBody = await response.json();
  assert.ok(Array.isArray(responseBody.data) && responseBody.data.length === texts.length, "Unexpected embedding count");
  const vectors = new Array(texts.length);
  for (const row of responseBody.data) {
    assert.ok(Number.isInteger(row.index) && row.index >= 0 && row.index < texts.length, "Invalid embedding index");
    assert.ok(Array.isArray(row.embedding) && row.embedding.length === 1024, "Expected 1024-dimensional vectors");
    assert.ok(row.embedding.every(value => typeof value === "number" && Number.isFinite(value)), "Non-finite vector value");
    vectors[row.index] = row.embedding;
  }
  assert.ok(vectors.every(Boolean), "Embedding response omitted one or more vectors");
  return vectors;
}

function cosine(left, right) {
  let dot = 0, leftNorm = 0, rightNorm = 0;
  for (let i = 0; i < left.length; i++) {
    dot += left[i] * right[i];
    leftNorm += left[i] * left[i];
    rightNorm += right[i] * right[i];
  }
  return dot / (Math.sqrt(leftNorm) * Math.sqrt(rightNorm));
}

const passageVectors = await embed(passages.map(item => item.text), "passage");
const queryVectors = await embed(queries.map(item => item[1]), "query");
const byKey = new Map(passages.map((item, index) => [item.key, index]));
const metrics = new Map(["tg", "ru", "en"].map(language => [language, { count: 0, recallAt1: 0, recallAt3: 0, reciprocalRank: 0 }]));

for (let index = 0; index < queries.length; index++) {
  const [language, query, expectedKey] = queries[index];
  const ranked = passageVectors
    .map((vector, passageIndex) => ({ key: passages[passageIndex].key, score: cosine(queryVectors[index], vector) }))
    .sort((left, right) => right.score - left.score);
  const rank = ranked.findIndex(item => item.key === expectedKey) + 1;
  const metric = metrics.get(language);
  metric.count++;
  if (rank === 1) metric.recallAt1++;
  if (rank > 0 && rank <= 3) metric.recallAt3++;
  metric.reciprocalRank += rank > 0 ? 1 / rank : 0;
  console.log(`[${language}] expected=${expectedKey} rank=${rank} top1=${ranked[0].key} score=${ranked[0].score.toFixed(4)} query="${query}"`);
}

console.log("\nSemantic retrieval benchmark (6 passages, 18 multilingual queries)");
console.log(useHostedNim ? "Inference: NVIDIA-hosted NIM evaluation endpoint (synthetic data only)" : "Inference: private self-hosted NIM runtime");
for (const [language, metric] of metrics) {
  console.log(`${language}: Recall@1=${(metric.recallAt1 / metric.count).toFixed(3)} Recall@3=${(metric.recallAt3 / metric.count).toFixed(3)} MRR=${(metric.reciprocalRank / metric.count).toFixed(3)} n=${metric.count}`);
}
console.log("Note: Tajik is an experimental evaluation target; it is not in the model card's 34-language text evaluation list.");
