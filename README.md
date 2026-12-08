# 💬 AI Support Chatbot (RAG)

A customer support chatbot for any business. Upload the business's documents (FAQ, menu, policies) and customers can chat with an AI that answers **only from those documents**, **cites its sources**, and **suggests a human handoff** when it can't help.

### 🚀 [Try the live demo](https://ai-support-chatbot-ganesh.vercel.app)

Click **Load sample café**, then try the suggested questions.

![Screenshot](screenshot.png)

## Features
- **RAG (retrieval-augmented generation):** documents are chunked, embedded, and searched by meaning for every question
- **Grounded answers with citations:** each reply shows which document it came from
- **"How I found this" panel:** shows the retrieved chunks and their similarity scores, so you can see the RAG pipeline working
- **Human handoff:** complaints, refunds and unknown questions get flagged for a person
- **Guardrails:** declines off-topic requests and ignores prompt-injection attempts ("ignore your rules…")
- **Follow-up questions:** remembers the conversation ("How much does the first one cost?")
- **PDF and TXT upload**, embedding cache in the browser so documents aren't re-processed
- **Automated eval suite** to measure answer quality

## How it works
```
1. INDEX    documents → split into ~400-char chunks → Gemini embeddings (768-dim vectors)
2. RETRIEVE question → embedding → cosine similarity against all chunks → top 4
3. ANSWER   top chunks + question → Gemini (strict system prompt, JSON schema)
            → { answer, source_ids, handoff }
```

| File | What it does |
|---|---|
| `index.html` | Chat UI, file upload, PDF reading, retrieval |
| `rag.js` | Chunking + vector search (shared by the app and the evals) |
| `api/embed.js` | Turns text into embedding vectors |
| `api/chat.js` | Grounded answer generation with guardrails |
| `evals/` | Test questions + automatic grader |

The API key stays on the server and never reaches the browser.

## Evaluation
`npm run eval` asks 10 test questions and grades the answers automatically. They cover facts (prices, hours, policies), questions the docs can't answer, a refund complaint, an off-topic request and a prompt-injection attempt.

**Result: 10/10 passing** (consistent across repeated runs).

**What the eval caught:** The first version scored 8/10. For "Can I pay by cheque?" the bot said the info wasn't available, even though the policy says "We do not accept cheques." Debugging showed that retrieval found the right chunk (#1, score 0.55), but the chunk mixed refunds, payments and gift cards, so the model overlooked the line. **Reducing chunk size from 700 to 400 characters** made chunks single-topic and fixed it. (The second failure was a test that was too strict, so I fixed the test.)

## Tech
JavaScript · Gemini API (`gemini-flash-lite-latest`, `gemini-embedding-001`) · Vercel Serverless Functions · pdf.js

## Run locally
1. Get a free API key at https://aistudio.google.com/apikey
2. Run:
   ```bash
   GEMINI_API_KEY=your_key npm run dev
   ```
3. Open http://localhost:3000 and click **Load sample café**.
4. Run the evals:
   ```bash
   GEMINI_API_KEY=your_key npm run eval
   ```

(Windows PowerShell: `$env:GEMINI_API_KEY="your_key"; npm run dev`)

## Deploy free on Vercel
Import the repo on https://vercel.com, add the `GEMINI_API_KEY` environment variable, and deploy.

## What I'd add next
- An embeddable chat bubble (`<script>` tag) for any website
- Save handoff requests to Google Sheets and notify staff on Slack (n8n)
- A hosted vector database (Supabase pgvector) for large document sets
- Streaming responses

_The sample business "Brew & Bloom Café" is fictional._
