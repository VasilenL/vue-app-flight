<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Button } from '@/components/ui/button'

interface Note {
  id: number
  title: string
  body: string
}

const notes = ref<Note[]>([])
const title = ref('')
const body = ref('')
const loading = ref(false)
const saving = ref(false)
const error = ref<string | null>(null)

async function loadNotes() {
  loading.value = true
  error.value = null
  try {
    const res = await fetch('/api/notes')
    if (!res.ok) throw new Error(`GET /api/notes -> ${res.status}`)
    notes.value = await res.json()
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

async function addNote() {
  if (!title.value.trim()) return
  saving.value = true
  error.value = null
  try {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: title.value.trim(), body: body.value.trim() }),
    })
    if (!res.ok) throw new Error(`POST /api/notes -> ${res.status}`)
    const created: Note = await res.json()
    notes.value.push(created)
    title.value = ''
    body.value = ''
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    saving.value = false
  }
}

async function deleteNote(id: number) {
  error.value = null
  try {
    const res = await fetch(`/api/notes/${id}`, { method: 'DELETE' })
    if (!res.ok && res.status !== 204) throw new Error(`DELETE /api/notes/${id} -> ${res.status}`)
    notes.value = notes.value.filter((n) => n.id !== id)
  } catch (e) {
    error.value = (e as Error).message
  }
}

onMounted(loadNotes)
</script>

<template>
  <main class="mx-auto max-w-2xl px-6 py-12">
    <header class="mb-8">
      <h1 class="text-3xl font-semibold tracking-tight text-foreground">Notes</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        my-vue-app → Flight <code class="text-xs">/api/notes</code> → Scribe → Postgres
      </p>
    </header>

    <!-- Create form -->
    <form
      class="mb-8 space-y-3 rounded-lg border border-border bg-card p-4 shadow-sm"
      @submit.prevent="addNote"
    >
      <input
        v-model="title"
        type="text"
        placeholder="Title"
        class="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <textarea
        v-model="body"
        placeholder="Body (optional)"
        rows="3"
        class="w-full resize-y rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div class="flex items-center justify-between">
        <span v-if="error" class="text-sm text-destructive">{{ error }}</span>
        <span v-else class="text-sm text-muted-foreground">{{ notes.length }} note(s)</span>
        <Button type="submit" :disabled="saving || !title.trim()">
          {{ saving ? 'Saving…' : 'Add note' }}
        </Button>
      </div>
    </form>

    <!-- List -->
    <p v-if="loading" class="text-sm text-muted-foreground">Loading…</p>
    <p v-else-if="notes.length === 0" class="text-sm text-muted-foreground">
      No notes yet — add one above.
    </p>
    <ul v-else class="space-y-3">
      <li
        v-for="note in notes"
        :key="note.id"
        class="flex items-start justify-between gap-4 rounded-lg border border-border bg-card p-4"
      >
        <div class="min-w-0">
          <p class="font-medium text-foreground">{{ note.title }}</p>
          <p v-if="note.body" class="mt-1 text-sm text-muted-foreground whitespace-pre-wrap">
            {{ note.body }}
          </p>
          <p class="mt-1 text-xs text-muted-foreground/70">#{{ note.id }}</p>
        </div>
        <Button variant="ghost" size="sm" @click="deleteNote(note.id)">Delete</Button>
      </li>
    </ul>
  </main>
</template>
