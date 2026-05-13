import assert from "node:assert/strict";
import test from "node:test";

import { POST } from "../app/api/analyze/route.ts";
import type { AnalyzeResponse } from "../lib/api-contract.ts";

async function postAnalyze({
  file,
  headers,
}: {
  file?: File;
  headers?: HeadersInit;
} = {}) {
  const formData = new FormData();

  if (file) {
    formData.set("file", file);
  }

  const response = await POST(
    new Request("http://localhost/api/analyze", {
      method: "POST",
      body: formData,
      headers,
    }),
  );
  const json = (await response.json()) as AnalyzeResponse;

  return { response, json };
}

test("rejects requests without an uploaded file", async () => {
  const { response, json } = await postAnalyze();

  assert.equal(response.status, 400);
  assert.deepEqual(json, {
    ok: false,
    error: "Subi un archivo PDF para analizar.",
  });
});

test("rejects empty PDFs before invoking analysis", async () => {
  const { response, json } = await postAnalyze({
    file: new File([], "empty.pdf", { type: "application/pdf" }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(json, {
    ok: false,
    error: "El archivo PDF esta vacio.",
  });
});

test("rejects non-PDF uploads before invoking analysis", async () => {
  const { response, json } = await postAnalyze({
    file: new File(["plain text"], "notes.txt", { type: "text/plain" }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(json, {
    ok: false,
    error: "El archivo debe ser un PDF.",
  });
});

test("rejects requests whose content-length exceeds the upload limit", async () => {
  const { response, json } = await postAnalyze({
    headers: {
      "content-length": String(60 * 1024 * 1024 + 1),
    },
  });

  assert.equal(response.status, 413);
  assert.deepEqual(json, {
    ok: false,
    error: "El PDF supera el limite de 60 MB.",
  });
});
