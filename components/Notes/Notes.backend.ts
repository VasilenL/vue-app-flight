/*
 * flight-bun business-logic tier for the demo "Notes" feature.
 *
 * New contract (raw Bun.serve): default-export a route fragment mapping
 *   path -> handler   OR   path -> { METHOD: handler }
 * Handlers are Web-standard: (req: Request) => Response | Promise<Response>.
 * flight-bun (Bun.Glob) discovers this file, imports it (native TS), and merges
 * the fragment into Bun.serve's `routes`. No Koa, no router lib, no runtime deps.
 */
const SCRIBE = process.env.SCRIBE_BASE_URL || "http://127.0.0.1:1337"
const COMPONENT = "notes"

// Minimal schema: everything lives in one `data` (jsonb) column (dodges Scribe's
// typed-column double-encode bug). Scribe fetches this to validate /notes writes.
const NOTES_SCHEMA = {
  $schema: "http://json-schema.org/draft-07/schema",
  type: "object",
  additionalProperties: false,
  required: ["data"],
  properties: { data: { type: "object" } },
}

function flatten(row: any) {
  const data = (row && row.data) || {}
  return { id: row && row.id, title: data.title || "", body: data.body || "" }
}

async function listNotes(): Promise<Response> {
  const res = await fetch(`${SCRIBE}/${COMPONENT}/all`)
  const rows = await res.json()
  return Response.json(Array.isArray(rows) ? rows.map(flatten) : [])
}

async function createNote(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => ({}))) as { title?: string; body?: string }
  const res = await fetch(`${SCRIBE}/${COMPONENT}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ data: { title: body.title, body: body.body } }),
  })
  const rows = await res.json()
  if (!Array.isArray(rows) || rows.length === 0) {
    return Response.json({ error: "Scribe did not persist the note", detail: rows }, { status: 502 })
  }
  return Response.json(flatten(rows[0]), { status: 201 })
}

async function deleteNote(req: Request & { params: { id: string } }): Promise<Response> {
  await fetch(`${SCRIBE}/${COMPONENT}/${req.params.id}`, { method: "DELETE" })
  return new Response(null, { status: 204 })
}

export default {
  "/notes/schema": { GET: () => Response.json(NOTES_SCHEMA) },
  "/api/notes": { GET: listNotes, POST: createNote },
  "/api/notes/:id": { DELETE: deleteNote },
}
