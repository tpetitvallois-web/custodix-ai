---
license: cc-by-4.0
language:
- en
- fr
pretty_name: Aucteva, AI tools' terms of use read and checked
size_categories:
- n<1K
task_categories:
- text-classification
- question-answering
tags:
- legal
- terms-of-service
- privacy
- gdpr
- ai-governance
- digital-literacy
configs:
- config_name: findings
  data_files: data/findings.jsonl
  default: true
- config_name: documents
  data_files: data/documents.jsonl
---

# Aucteva: AI tools' terms of use, read and checked

This dataset contains the terms of use of AI tools as read by [Aucteva](https://aucteva.pages.dev), an open-source student project that tells people what they really accept when they use an AI tool. Each finding answers one plain question (is my data used for training, how long is it kept, who is liable when the AI is wrong) and comes with the exact clause from the publisher's text.

It currently covers **{{DOCUMENTS}} documents** from **{{TOOLS}} AI tools** (ChatGPT, Gemini, Snapchat My AI, Character.AI, DeepSeek, Mistral AI, HireVue, Zoom and others), for **{{FINDINGS}} findings**: {{RISKY}} risky, {{UNCLEAR}} unclear, {{PROTECTIVE}} protective and {{NOT_COVERED}} points the text does not cover.

## Why every quote can be trusted

A language model reads the full text and proposes findings with quotes. Aucteva's code then searches every quote word for word in the original document, and a quote that cannot be found is discarded before it is saved. The quotes in this dataset were therefore all found in the source at reading time. The status of each clause comes from fixed rules, not from the model.

## Files

**`findings`** (default): one finding per row.

| Field | Content |
|---|---|
| `document_id` | Reading identifier, links to `documents` |
| `tool`, `vendor` | The AI tool and its publisher |
| `topic` | Code of the question (`training`, `retention`, `transfer`, `subprocessors`, `security`, `breach`, `audit`, `outputs`, `liability`, `automated`, `transparency`, `changes`), when available |
| `topic_label_fr` | The question, in French |
| `status` | `risky`, `unclear`, `protective` or `not_covered` |
| `quote` | The exact sentence from the publisher's text (empty when the text says nothing) |
| `quote_truncated` | `true` when the quote was shortened with an ellipsis |
| `explanation_fr` | What the clause means in practice, in French |
| `legal_basis_fr` | The reference used to assess it (GDPR article, contract law), in French |

**`documents`**: one document per row, with the tool, the publisher, the document title and a description in French, the source URL when it is public, the language and length of the text, the date of reading, a short summary in French, the number of quotes verified, and a link to the reading on Aucteva.

## Limits

- This is not legal advice. Findings are a reading aid that points to the source; the clause itself is what counts.
- Terms of use change. Each reading is a snapshot dated by `read_on`; check the publisher's current version.
- Explanations and legal bases are written in French; quotes keep the language of the source (mostly English).
- Some readings were made for a company use case (`reading: pro`), others for a private individual (`reading: public`), which can change how a clause is rated.

## License

The structure, statuses, explanations and summaries are released under **CC BY 4.0**. The quotes are short excerpts of the terms published by each vendor and remain their property; they are reproduced to identify and discuss the clauses. The full texts of the contracts are not included.

The code of Aucteva, including the quote verification, is open source under the MIT license: [github.com/tpetitvallois-web/custodix-ai](https://github.com/tpetitvallois-web/custodix-ai).

## Authors

Céline Lin, Enora Le Hello and Tom Petit Vallois, Université Paris 1 Panthéon-Sorbonne, for the Sopra Steria International Student Challenge 2026-2027.
