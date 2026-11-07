import type { Project } from "../types";

/**
 * DevDocs AI: retrieval-augmented documentation assistant (solo).
 *
 * Verification notes: docs/verification/devdocs-ai.md
 * Ground truth: kausikhussain/devdocs-ai, 11 commits on 4 Nov 2026, single contributor.
 * GitHub Actions CI (backend pytest + frontend tsc/vite build) passed on all 3 recorded runs.
 *
 * Not in the code (never claim): a deployment, evaluation scores or accuracy numbers, background
 * ingestion workers, OCR, Gemini embeddings, hybrid search or reranking.
 * The README's "15 tests" is out of date: the suite has 21 test functions.
 */
export const devdocsAi: Project = {
  slug: "devdocs-ai",
  title: "DevDocs AI",
  tagline: "RAG assistant that answers from your own technical documents with page-level citations",
  summary:
    "A solo full-stack RAG app. FastAPI ingests PDF, DOCX, Markdown and text files page by page, chunks and embeds them into a per-user ChromaDB index, and answers questions through Gemini, OpenAI or an offline fallback. Answers stream to a React UI, which shows citations that are checked against the retrieved chunks.",
  categories: ["ai", "web"],
  featured: true,
  order: 5,
  year: "2026",
  status: { label: "Prototype · solo", tone: "prototype" },
  accent: "#5eead4",
  visual: "rag-pipeline",
  visualCaption:
    "Illustrative animation of the ingest → embed → retrieve → cited-answer pipeline. Not a capture of DevDocs AI and not real output.",

  overview:
    "DevDocs AI is a documentation assistant built on retrieval-augmented generation. A user signs in, uploads technical documents and asks questions in plain language. The backend finds the most relevant passages in that user's own documents, asks a language model to answer only from them, and returns the answer with sources that point to a document and page. The repo includes a FastAPI backend, a React and TypeScript front end with three panels (conversations, chat, citation viewer), a pytest suite, a GitHub Actions pipeline and Docker Compose files.",
  problem:
    "Engineers lose time searching long manuals, API references and design docs. Keyword search fails when a question is worded differently from the text. A general-purpose chatbot can answer fluently but may invent signatures, defaults or configuration keys, and it cannot say where an answer came from, so the answer cannot be checked.",
  whyItMatters:
    "An answer about a system is only useful if it can be traced back to the source. Tying every answer to retrieved passages with a page number turns the model from an authority into a reading aid. The reader can open the cited page and check the claim.",
  objectives: [
    "Ingest PDF, DOCX, Markdown and plain-text files without losing which page each passage came from.",
    "Keep every user's documents and vectors isolated, both in the SQL database and in the vector store.",
    "Answer only from retrieved passages and say clearly when the documents do not contain the answer.",
    "Return citations that refer to chunks that were actually retrieved, and let the reader open the cited page.",
    "Run the whole pipeline locally and in CI without any API key.",
  ],
  solution:
    "On upload, the API checks the extension, the file's magic bytes and a 50 MB limit (read in 1 MB pieces), stores the file under a UUID-prefixed, sanitised name and ingests it in the same request. PyMuPDF extracts PDF text page by page. DOCX text is split into estimated pages of about 2,500 characters. A sliding-window chunker (2,000 characters, 350 overlap, preferring paragraph and sentence breaks) works within each page, so every chunk keeps its page number. Chunks are embedded with OpenAI text-embedding-3-small, or with a deterministic hashed fallback when no key is set, and upserted into a persistent ChromaDB collection in cosine space, tagged with user_id and document_id. For a question, the retriever embeds the query, searches only that user's vectors (optionally only selected documents), keeps the top 5 with similarity of at least 0.20 and builds a context block of labelled passages. A provider factory picks Gemini 2.5 Flash, then OpenAI gpt-4o-mini, then a local extractive fallback. The answer streams to the browser over Server-Sent Events. A citation validator then keeps only [Source: chunk_id] tags that match retrieved chunks, and the messages and their sources are saved to the SQL database.",
  role: {
    title: "Solo developer",
    team: "Solo project. All 11 commits in kausikhussain/devdocs-ai are by Kausik, and GitHub lists him as the only contributor.",
    contributions: [
      "Designed and built the FastAPI backend: JWT auth with bcrypt, SQLAlchemy models for users, documents, conversations, messages and message sources, an Alembic migration, and versioned routers mounted at both /api/v1 and /api.",
      "Built the ingestion pipeline: upload validation, page-preserving parsers for PDF, DOCX and text, a page-scoped sliding-window chunker, the embedding service and the ChromaDB vector store with per-user filtering.",
      "Built the RAG layer: a semantic retriever with a similarity threshold, a grounded system prompt, a provider factory for Gemini (REST via httpx), OpenAI and an offline fallback, a citation validator, and summarise and compare endpoints.",
      "Added Server-Sent Events streaming end to end: an async generator in the pipeline, a StreamingResponse route that saves the final answer and sources, and a fetch-based stream reader in the React client.",
      "Built the React 18 and TypeScript front end with three panels (conversation sidebar, chat with citation chips, page viewer), plus upload, summary and comparison modals and Markdown export.",
      "Wrote 21 pytest test functions covering auth, ingestion, tenant isolation, the RAG pipeline and streaming, an evaluation script, a GitHub Actions workflow, Dockerfiles, a Docker Compose stack and PowerShell setup scripts.",
    ],
  },
  stack: [
    {
      group: "Backend",
      items: ["Python 3.11", "FastAPI 0.115", "Pydantic v2", "SQLAlchemy 2.0", "Alembic", "Uvicorn"],
    },
    {
      group: "Retrieval & generation",
      items: [
        "ChromaDB (persistent, cosine HNSW)",
        "OpenAI text-embedding-3-small",
        "Gemini 2.5 Flash (REST via httpx)",
        "OpenAI gpt-4o-mini",
        "PyMuPDF",
        "python-docx",
      ],
    },
    { group: "Security", items: ["bcrypt", "PyJWT (HS256)", "OAuth2 bearer tokens"] },
    {
      group: "Frontend",
      items: ["React 18", "TypeScript", "Vite 6", "Tailwind CSS 3", "React Router 6", "Axios", "lucide-react"],
    },
    {
      group: "Data & delivery",
      items: ["SQLite (dev)", "PostgreSQL 16 (Compose)", "Docker", "Nginx", "GitHub Actions", "pytest"],
    },
  ],
  features: [
    {
      title: "Multi-format ingestion with page provenance",
      detail:
        "PDF text is extracted page by page with PyMuPDF. DOCX has no fixed pages, so its text is split into estimated pages of about 2,500 characters. TXT and Markdown are read as text. Image-only PDFs are marked FAILED with a message that OCR would be needed.",
      status: "implemented",
    },
    {
      title: "Upload hardening",
      detail:
        "Extension allow-list, magic-byte checks (%PDF- for PDF, PK zip header for DOCX), a 50 MB limit enforced while the file is read in 1 MB pieces, and filenames sanitised and prefixed with a UUID.",
      status: "implemented",
    },
    {
      title: "Page-scoped sliding-window chunking",
      detail:
        "2,000-character windows with 350 characters of overlap, preferring paragraph, sentence and word breaks. Chunks never cross a page, so every chunk ID encodes its document, page and index.",
      status: "implemented",
    },
    {
      title: "Per-user vector retrieval with document scoping",
      detail:
        "Every vector carries user_id and document_id metadata, and every query filters on user_id, optionally narrowed to selected documents. A pytest case checks that a second user cannot list, fetch, retrieve or delete the first user's document.",
      status: "implemented",
    },
    {
      title: "Grounded answers with provider fallback",
      detail:
        "The system prompt allows answers only from retrieved passages, asks for [Source: chunk_id] tags and treats document text as untrusted. The provider factory picks Gemini, then OpenAI, then a local fallback, and if the live provider throws, the pipeline falls back too.",
      status: "implemented",
    },
    {
      title: "Citation validation and page viewer",
      detail:
        "Only cited chunk IDs that were actually retrieved are kept. If the model cites none, the top three retrieved passages are attached instead, so a source chip shows what was retrieved, not proof that a sentence came from it. Clicking a citation opens that page's text.",
      status: "implemented",
    },
    {
      title: "Streaming chat over Server-Sent Events",
      detail:
        "/chat/stream sends a metadata event, the tokens as they arrive and a final event with the validated sources. It then saves the assistant message and its sources. The React client reads the stream with fetch and a TextDecoder.",
      status: "implemented",
    },
    {
      title: "Conversation history and Markdown export",
      detail:
        "Conversations, messages and per-message sources are stored in SQL. A conversation can be renamed, deleted, scoped to selected documents, or exported as a Markdown transcript with its citations.",
      status: "implemented",
    },
    {
      title: "Document summary and two-document comparison",
      detail:
        "The summary uses the first 12 stored chunks of a document and the comparison uses the first 6 of each. These are taken in storage order, not ranked by relevance, so long documents are only partly covered. If the provider fails, the fallback returns templated text, which includes a fixed placeholder line.",
      status: "prototype",
    },
    {
      title: "Offline mode with no API keys",
      detail:
        "Without keys, embeddings come from hashing words and character trigrams into 1,536 dimensions, with stop words removed, and answers quote the top passage. This keeps CI and local runs working, but it is lexical matching and extraction, not semantic search or generation.",
      status: "simulated",
    },
    {
      title: "Docker Compose stack",
      detail:
        "PostgreSQL 16 with a health check, the FastAPI image and a multi-stage Nginx image for the front end. The files are in the repo, but CI does not build or run the images.",
      status: "prototype",
    },
    {
      title: "Continuous integration",
      detail:
        "A GitHub Actions workflow runs the pytest suite on Python 3.11 with SQLite, and a TypeScript check and Vite production build on Node 22. All three recorded runs passed.",
      status: "implemented",
    },
    {
      title: "Background ingestion",
      detail:
        "Ingestion currently runs inside the upload request. The app/workers package is empty and BackgroundTasks is imported but not used.",
      status: "planned",
    },
  ],
  architecture: {
    caption:
      "The React client calls a JWT-protected FastAPI app. Uploads are parsed, chunked and embedded into a per-user ChromaDB collection in the same request. Questions are embedded, matched against that user's vectors, answered through the provider factory, checked by the citation validator and streamed back. SQL stores users, documents, messages and sources.",
    groups: [
      { id: "client", label: "Client" },
      { id: "api", label: "FastAPI" },
      { id: "ingest", label: "Ingestion" },
      { id: "rag", label: "Retrieval & generation" },
      { id: "store", label: "Storage" },
    ],
    nodes: [
      { id: "ui", label: "React 3-panel UI", sub: "Vite · SSE stream reader", group: "client", x: 8, y: 50 },
      { id: "api", label: "FastAPI routers", sub: "/api/v1 documents · chat · conversations", group: "api", x: 28, y: 50 },
      { id: "auth", label: "Auth", sub: "bcrypt · JWT HS256 · 24 h", group: "api", x: 28, y: 16 },
      { id: "parse", label: "Parsers", sub: "PyMuPDF · python-docx · text", group: "ingest", x: 50, y: 16 },
      { id: "chunk", label: "Chunker", sub: "per page · 2,000 chars · 350 overlap", group: "ingest", x: 72, y: 16 },
      { id: "embed", label: "Embedding service", sub: "text-embedding-3-small or hashed fallback", group: "ingest", x: 92, y: 36 },
      { id: "chroma", label: "ChromaDB", sub: "cosine HNSW · user_id filter", group: "store", x: 92, y: 72 },
      { id: "retr", label: "Retriever", sub: "top 5 · similarity ≥ 0.20", group: "rag", x: 70, y: 52 },
      { id: "llm", label: "Provider factory", sub: "Gemini → OpenAI → local fallback", group: "rag", x: 50, y: 72 },
      { id: "cite", label: "Citation validator", sub: "keep only retrieved chunk IDs", group: "rag", x: 28, y: 86 },
      { id: "sql", label: "SQL database", sub: "SQLite dev · PostgreSQL in Compose", group: "store", x: 70, y: 92 },
    ],
    edges: [
      { from: "ui", to: "api", label: "REST + SSE · Bearer JWT", kind: "data" },
      { from: "api", to: "auth", label: "verify token", kind: "control" },
      { from: "api", to: "parse", label: "upload (synchronous ingest)", kind: "data" },
      { from: "parse", to: "chunk", label: "pages", kind: "data" },
      { from: "chunk", to: "embed", label: "chunk texts", kind: "data" },
      { from: "embed", to: "chroma", label: "upsert vectors + metadata", kind: "data" },
      { from: "api", to: "retr", label: "question + document scope", kind: "data" },
      { from: "retr", to: "embed", label: "embed query", kind: "data" },
      { from: "chroma", to: "retr", label: "top-k where user_id", kind: "data" },
      { from: "retr", to: "llm", label: "grounded context", kind: "data" },
      { from: "llm", to: "cite", label: "answer text", kind: "stream" },
      { from: "cite", to: "ui", label: "tokens + verified sources", kind: "stream" },
      { from: "api", to: "sql", label: "users · documents · messages · sources", kind: "data" },
    ],
  },
  workflow: [
    {
      title: "Upload and validate",
      detail:
        "The client posts a file with its JWT. The API checks the extension, enforces the 50 MB limit while reading, checks the magic bytes, stores the file under a sanitised UUID name and creates a PENDING document row.",
    },
    {
      title: "Parse by page",
      detail:
        "PDFs are read page by page. DOCX text is split into estimated pages. If there is almost no text, the document is marked FAILED with an OCR hint instead of being indexed empty.",
    },
    {
      title: "Chunk, embed and index",
      detail:
        "Each page is cut into overlapping windows, embedded in one batch and upserted into ChromaDB with user, document, page and chunk metadata. The document row becomes COMPLETED with page and chunk counts.",
    },
    {
      title: "Retrieve for a question",
      detail:
        "The question is embedded and searched against the caller's vectors only, optionally limited to the documents selected for the conversation. Passages under 0.20 similarity are dropped. If nothing is left, the user is told the documents do not cover it.",
    },
    {
      title: "Generate and stream",
      detail:
        "Labelled passages and the question go to the selected provider with the grounding prompt. Tokens stream to the browser as Server-Sent Events.",
    },
    {
      title: "Validate and persist",
      detail:
        "The full answer is scanned for [Source: chunk_id] tags. Only tags that match retrieved chunks become citations, each with filename, page, excerpt and score. They are sent in the final event and saved with the message.",
    },
  ],
  decisions: [
    {
      title: "Chunk inside pages, never across them",
      context: "A citation is only useful if it points to a page the reader can open.",
      choice:
        "The chunker runs separately on each page, and the chunk ID encodes document, page and index. DOCX, which has no pages, is split into estimated pages first.",
      tradeoff:
        "Every chunk has an exact page, but a passage that crosses a page break is split in two, short pages become small chunks, and DOCX page numbers are approximations rather than printed pages.",
    },
    {
      title: "One shared collection, isolation by metadata filter",
      context: "Each user's documents must stay private, but managing a vector collection per user adds lifecycle code.",
      choice:
        "All vectors live in one ChromaDB collection tagged with user_id and document_id. Every query and delete filters on user_id, and SQL ownership checks guard every document route.",
      tradeoff:
        "The setup is simple and supports document-level scoping for free, but isolation depends on every code path remembering the filter. The tenant-isolation test exists for that reason.",
    },
    {
      title: "A provider factory with an offline fallback",
      context: "The project had to run in CI and on a laptop with no API keys, but still use real models when keys exist.",
      choice:
        "Generation goes through one interface with Gemini, OpenAI and a local extractive provider. Gemini is called over REST with httpx instead of adding an SDK. Embeddings use OpenAI when a key is set, otherwise a hashed 1,536-dimension vector.",
      tradeoff:
        "Tests and demos never need a key, but offline answers are quotations rather than generated text. Hashed and OpenAI vectors have the same dimension, so nothing stops an index from mixing the two spaces if a key is added later or one batch falls back.",
    },
    {
      title: "Validate citations against what was retrieved",
      context: "Models sometimes cite IDs that were never in their context, or cite nothing.",
      choice:
        "A regex pulls [Source: id] tags from the answer and keeps only IDs that match retrieved chunks. If none match, the top three retrieved passages are attached as supporting sources.",
      tradeoff:
        "The UI never shows a source that was not retrieved, but the fallback means a citation chip shows what was retrieved, not proof that a particular sentence came from that passage.",
    },
  ],
  challenges: [
    {
      problem:
        "With the offline hashed embeddings, unrelated questions still scored above the 0.20 threshold, because common words like 'what', 'is' and 'the' hashed into the same dimensions as document text.",
      solution:
        "Commit e002787 filters stop words before hashing, while character trigrams still give related word forms some overlap. Out-of-domain questions now fall below the threshold and get the 'not enough information' answer.",
    },
    {
      problem:
        "Streaming the answer and saving it are at odds: the HTTP response starts before the full text and sources are known.",
      solution:
        "The pipeline ends its stream with a done event that carries the validated sources. The route reads its own events as it forwards them, collects the tokens, and saves the assistant message and its sources once the generator finishes.",
    },
    {
      problem: "Uploaded files are untrusted: wrong extensions, huge files, path tricks in names and disguised binaries.",
      solution:
        "The size limit is enforced while the file streams in, the file is removed on any rejection, magic bytes must match the claimed type, names are reduced to a safe character set with a UUID prefix, and the prompt tells the model to treat document text as data, not instructions.",
    },
    {
      problem: "Scanned PDFs have no text layer, so ingestion would silently create an empty, useless index.",
      solution:
        "If the extracted text is under 20 characters, the document is marked FAILED with an explicit message that OCR would be needed. OCR itself is not implemented.",
    },
  ],
  snippets: [
    {
      title: "Every vector query is scoped to the caller",
      language: "python",
      source: "backend/app/services/vector_store/chroma.py",
      code: `def query(self, query_embedding, user_id, document_ids=None, top_k=5):
    user = {"user_id": {"$eq": str(user_id)}}
    if document_ids and len(document_ids) == 1:
        where = {"$and": [user, {"document_id": {"$eq": str(document_ids[0])}}]}
    elif document_ids:
        where = {"$and": [user, {"document_id": {"$in": [str(d) for d in document_ids]}}]}
    else:
        where = user

    res = self.collection.query(
        query_embeddings=[query_embedding],
        n_results=min(top_k, max(1, self.collection.count())),
        where=where,
        include=["documents", "metadatas", "distances"],
    )
    # Collection is in cosine space: similarity = 1 - distance, clamped to [0, 1].
    return [
        {"chunk_id": cid, "text": doc, "metadata": meta,
         "score": round(max(0.0, min(1.0, 1.0 - dist)), 4)}
        for cid, doc, meta, dist in zip(res["ids"][0], res["documents"][0],
                                        res["metadatas"][0], res["distances"][0])
    ]`,
    },
    {
      title: "Citations must match retrieved chunks",
      language: "python",
      source: "backend/app/services/citations/service.py",
      code: `def extract_and_validate_citations(llm_response, retrieved_chunks):
    chunk_map = {c["chunk_id"]: c for c in retrieved_chunks}
    sources, seen = [], set()

    # [Source: chunk_id] or [chunk_id]; anything not retrieved is ignored.
    for cid in re.findall(r"\\[(?:Source:\\s*)?([a-zA-Z0-9_\\-.]+?)\\]", llm_response):
        if cid in chunk_map and cid not in seen:
            seen.add(cid)
            sources.append(to_source(chunk_map[cid]))  # filename, page, 300-char excerpt, score

    # Nothing valid cited: attach the top supporting passages instead.
    if not sources:
        sources = [to_source(c) for c in retrieved_chunks[:3]]
    return sources`,
    },
    {
      title: "Offline embedding: hashed words and trigrams",
      language: "python",
      source: "backend/app/services/embeddings/service.py",
      code: `def _fallback_embed(self, text):
    vec = np.zeros(self.dimension, dtype=np.float32)  # 1,536, same as text-embedding-3-small
    words = [w.lower().strip(".,!?:;\\"'()[]{}") for w in text.split() if w.strip()]
    content = [w for w in words if w and w not in STOP_WORDS] or words
    if not content:
        vec[0] = 1.0
        return vec.tolist()

    for word in content:
        vec[int(hashlib.md5(word.encode()).hexdigest(), 16) % self.dimension] += 1.0
        for i in range(len(word) - 2):  # character trigrams give related forms some overlap
            tri = word[i:i + 3]
            vec[int(hashlib.md5(tri.encode()).hexdigest(), 16) % self.dimension] += 0.3

    norm = np.linalg.norm(vec)
    return (vec / norm if norm > 0 else vec).tolist()`,
    },
    {
      title: "Streaming tokens, then verified sources",
      language: "python",
      source: "backend/app/services/rag/pipeline.py",
      code: `async def stream_answer_question(self, question, user_id, document_ids=None, top_k=5):
    retrieved = retriever.retrieve(query=question, user_id=user_id,
                                   document_ids=document_ids, top_k=top_k)
    if not retrieved:
        yield sse({"token": NOT_ENOUGH_INFO})
        yield sse({"done": True, "sources": []})
        return

    prompt = build_prompt(self.build_context_window(retrieved), question)
    provider, tokens = get_generation_provider(), []
    try:
        async for token in provider.stream(prompt=prompt, system_prompt=SYSTEM_PROMPT):
            tokens.append(token)
            yield sse({"token": token})
    except Exception:
        text = FallbackProvider().generate(prompt=prompt, system_prompt=SYSTEM_PROMPT)
        tokens = [text]
        yield sse({"token": text})

    sources = citation_service.extract_and_validate_citations("".join(tokens), retrieved)
    yield sse({"done": True, "sources": sources})`,
    },
  ],
  results: [
    "Public repository with full source: github.com/kausikhussain/devdocs-ai (11 commits, 4 November 2026, single contributor).",
    "The GitHub Actions pipeline (pytest on Python 3.11 plus a TypeScript and Vite production build) passed on all three recorded runs.",
    "The repo contains 21 pytest test functions, including an end-to-end tenant-isolation test, and an evaluation script that ingests a sample PDF and checks page-level citations. No evaluation results are committed, so no accuracy or quality figures are shown here.",
    "No public deployment exists.",
  ],
  lessons: [
    "Provenance has to be designed in at ingestion. Once a chunk loses its page number, no prompt can restore a trustworthy citation.",
    "A fallback must not look like the real thing. Hashed embeddings and extractive answers keep CI green, but they share a vector dimension with real embeddings, so an index can mix the two spaces without any warning.",
    "Validating citations is not the same as attributing them. Filtering to retrieved IDs stops invented sources, but showing the top passages when nothing is cited is a retrieval trace, not evidence for a specific sentence.",
    "Refactors should finish the move. The service subpackages coexist with the older flat modules, and the ingestion path still imports the flat parser and chunker, so there are two copies of the same logic to keep in sync.",
  ],
  future: [
    "Next: move ingestion off the request path into a background worker, with document status polled by the client.",
    "Next: record which embedding provider built each index and refuse to mix spaces, re-embedding when the provider changes.",
    "Next: remove the duplicate flat service modules so ingestion and chat share one implementation.",
    "Next: rank chunks for summaries and comparisons instead of taking the first ones in storage order.",
    "Later: OCR for scanned PDFs, hybrid keyword and vector retrieval, and publishing evaluation results from the existing harness.",
    "Later: keep the token out of localStorage and move Compose secrets into environment files.",
  ],
  links: [{ label: "Source on GitHub", href: "https://github.com/kausikhussain/devdocs-ai", kind: "github" }],
  kaiPrompts: [
    "How does DevDocs AI keep one user's documents out of another user's answers?",
    "How does DevDocs AI make sure its citations are real?",
    "What happens in DevDocs AI when no API key is configured?",
    "How are documents chunked in DevDocs AI, and why per page?",
  ],
  sources: [
    "https://github.com/kausikhussain/devdocs-ai",
    "https://api.github.com/repos/kausikhussain/devdocs-ai/contributors",
    "https://api.github.com/repos/kausikhussain/devdocs-ai/commits?per_page=50",
    "https://api.github.com/repos/kausikhussain/devdocs-ai/actions/runs",
    "https://api.github.com/repos/kausikhussain/devdocs-ai/git/trees/HEAD?recursive=1",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/README.md",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/requirements.txt",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/frontend/package.json",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/docker-compose.yml",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/.github/workflows/ci.yml",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/core/config.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/api/documents.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/api/chat.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/document_processor.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/chunking/chunker.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/embeddings/service.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/vector_store/chroma.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/retrieval/retriever.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/rag/pipeline.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/rag/summarizer.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/rag/comparator.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/generation/factory.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/generation/gemini.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/generation/fallback.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/app/services/citations/service.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/backend/tests/test_isolation_and_security.py",
    "https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/frontend/src/services/chatService.ts",
  ],
};
