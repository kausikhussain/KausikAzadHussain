# Verification: DevDocs AI (`src/content/projects/devdocs-ai.ts`)

Repo: https://github.com/kausikhussain/devdocs-ai (not a fork; created 2026-11-04, last push 2026-11-04)
Verified on 2026-11-08 against the GitHub API and raw files at `HEAD` (branch `main`).

Base for raw links below: `https://raw.githubusercontent.com/kausikhussain/devdocs-ai/HEAD/`

## Claims → evidence

| Claim on the page | Evidence |
| --- | --- |
| Solo project, 11 commits, single contributor | https://api.github.com/repos/kausikhussain/devdocs-ai/contributors (kausikhussain 11); commits list (all 2026-11-04, author kausikhussain) |
| Year 2026 | Commit dates 2026-11-04 06:18Z to 12:22Z |
| CI passed on all recorded runs | https://api.github.com/repos/kausikhussain/devdocs-ai/actions/runs: 3 runs (fe0364f, e002787, 1b15197), all `completed/success` |
| CI = pytest on Python 3.11 (SQLite) + frontend `tsc -b && vite build` on Node 22 | `.github/workflows/ci.yml` |
| 21 pytest test functions (README's "15" is outdated) | `backend/tests/test_auth.py` (6), `test_document_processing.py` (5), `test_isolation_and_security.py` (1), `test_rag_pipeline.py` (3), `test_advanced_rag.py` (6) |
| Eval harness exists, no results committed | `backend/tests/eval_rag.py`; no results file in the tree |
| Stack: FastAPI 0.115.5, Pydantic 2.10, SQLAlchemy 2.0.36, Alembic, ChromaDB 0.5.23, PyMuPDF, python-docx, openai, httpx, bcrypt, PyJWT, pytest | `backend/requirements.txt` |
| Frontend: React 18, Vite 6, TS 5.6, Tailwind 3, React Router 6, Axios, lucide-react | `frontend/package.json` (TanStack Query is listed but not used, so it is omitted); `frontend/src/App.tsx`, `main.tsx` |
| JWT HS256, 24 h expiry, bcrypt, OAuth2 bearer dependency | `backend/app/core/security.py`, `core/config.py`, `api/deps.py` |
| Routers at `/api/v1` and `/api` | `backend/app/main.py` |
| Extension allow-list, 1 MB streamed reads with 50 MB limit, magic bytes (%PDF-, PK\x03\x04), sanitised UUID-prefixed names | `backend/app/api/documents.py`, `backend/app/services/document_processor.py` |
| Ingestion is synchronous in the upload request; workers package empty; BackgroundTasks imported, unused | `documents.py` (`document_processor.process_document` called inline); `backend/app/workers/__init__.py` (47 bytes) |
| PDF page-by-page via PyMuPDF; DOCX split into ~2,500-char estimated pages; < 20 chars of text → FAILED with OCR hint | `services/parsers/pdf.py` / `services/pdf_parser.py`; `services/docx_parser.py`; `document_processor.py` |
| Chunker: 2,000 chars, 350 overlap, paragraph/sentence/word break preference, per page, chunk_id encodes doc/page/index | `services/chunking/chunker.py` and legacy `services/chunker.py` (same parameters) |
| Embeddings: OpenAI `text-embedding-3-small` (1,536) when key set, else hashed words + trigrams with stop-word filtering | `services/embeddings/service.py`; `core/config.py` |
| Stop-word filtering added for out-of-domain rejection | Commit e002787 "fix(embeddings): add stop-word filtering to fallback embeddings for robust out-of-domain rejection" |
| ChromaDB PersistentClient, one collection, cosine HNSW, user_id/document_id metadata, score = 1 − distance | `services/vector_store/chroma.py` |
| Retriever top-k 5, similarity ≥ 0.20 | `services/retrieval/retriever.py`; `core/config.py` (TOP_K_RESULTS, SIMILARITY_THRESHOLD) |
| Grounding system prompt, untrusted-document instruction, "not enough information" answer | `services/rag/pipeline.py` |
| Provider order Gemini → OpenAI → fallback; Gemini via REST/httpx, `gemini-2.5-flash`; OpenAI `gpt-4o-mini` | `services/generation/factory.py`, `gemini.py`, `openai_provider.py`; `core/config.py` |
| Fallback answer quotes the top passage | `services/generation/fallback.py` |
| Citation validation: regex, keep only retrieved IDs, otherwise top 3 retrieved | `services/citations/service.py` |
| SSE streaming end to end, persistence after stream | `services/rag/pipeline.py` (stream_answer_question), `api/chat.py` (`/chat/stream`), `frontend/src/services/chatService.ts` (streamMessage), `frontend/src/pages/DashboardPage.tsx` (uses streamMessage) |
| Summary uses first 12 chunks, comparison first 6 per doc, storage order; templated fallback incl. fixed "Page 1: System architecture…" line | `services/rag/summarizer.py`, `services/rag/comparator.py` |
| Conversations CRUD + Markdown export | `api/conversations.py` (`/{id}/export`); `chatService.exportConversation` |
| SQL models: users, documents, conversations, messages, message_sources | `backend/app/database/models.py`; `migrations/versions/fd3e31b4e361_initial_migration.py` |
| SQLite default, PostgreSQL 16 in Compose with health check; Nginx frontend image | `core/config.py`; `docker-compose.yml`; `frontend/Dockerfile`, `frontend/nginx.conf` |
| Tenant isolation test | `backend/tests/test_isolation_and_security.py` |
| Duplicate legacy flat modules still used by ingestion | `document_processor.py` imports `app.services.pdf_parser`, `docx_parser`, `text_parser`, `chunker`; chat uses subpackages |
| Token in localStorage; secrets in Compose | `chatService.ts` (`localStorage.getItem('devdocs_token')`); `docker-compose.yml` |
| No deployment | No homepage on the repo, no deploy config beyond Compose |

## Deliberately NOT claimed

Any accuracy, latency or evaluation figure; a live deployment; background workers; OCR; Gemini embeddings
(`EMBEDDING_PROVIDER` exists in config but is unused); hybrid search or reranking; "production-ready"
(README wording); "10x faster than pypdf" (README wording, unsourced); "hallucination-resistant" as a
measured property.

## Snippets

All four are simplified adaptations, not verbatim:
- Tenant-scoped query: `backend/app/services/vector_store/chroma.py` (`query`), with error handling and the empty-collection guard condensed.
- Citation validation: `backend/app/services/citations/service.py` (`to_source` stands in for the inline dict construction).
- Fallback embedding: `backend/app/services/embeddings/service.py` (`_fallback_embed`).
- Streaming: `backend/app/services/rag/pipeline.py` (`stream_answer_question`; `sse`, `build_prompt` and `NOT_ENOUGH_INFO` stand in for inline f-strings).

## Visual

`visual: "telemed-flow"` was chosen only because the brief forbids new visual types. That component's
built-in aria-label and content describe JanSehat (languages, symptom checker, pharmacy map), so it
does NOT depict DevDocs AI. The lead should either add a dedicated visual or hide the visual for this
project. The caption already says the animation is generic.

## Owner must confirm

1. The repo was built in one day (4 Nov 2026), and `PROJECT_AUDIT.md` refers to a "Master Prompt" / "Master Engineering Specification", which suggests heavy AI-assisted generation. The page describes the work as Kausik's (true per git history) and does not mention tooling. Confirm you are comfortable defending every part of it in an interview (the repo even includes `INTERVIEW_PREP.md`), and decide whether to disclose AI-assisted development.
2. Confirm that no deployment exists. If you deploy it, add a `live` link.
3. Confirm you have run it with a real Gemini or OpenAI key. CI runs only the offline fallback, so only the fallback path is proven by CI.
4. If `eval_rag.py` has been run, the results could be published in the repo and then cited. Until then, no numbers.
