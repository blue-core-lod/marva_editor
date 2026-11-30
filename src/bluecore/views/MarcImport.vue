<!-- BLUECORE: "Import a MARC record" card on the Load page -->
<template>
  <div :class="['bluecore-marc-import', 'is-' + status]">
    <div class="bc-marc-divider"><span>or</span></div>

    <!-- Drop a file here, or click to browse -->
    <label v-if="status === 'idle' || status === 'error'" :class="['bc-marc-drop', { 'is-dragging': dragging }]"
      @dragover.prevent="dragging = true" @dragleave.prevent="dragging = false" @drop.prevent="dropped">
      <span class="material-icons bc-marc-icon">upload_file</span>
      <span class="bc-marc-text">
        <span class="bc-marc-title">Import a MARC record</span>
        <span>Drop a file here or <span class="bc-marc-browse">browse</span></span>
        <small>MARC (.mrc) or MARCXML (.xml), one record</small>
      </span>
      <input type="file" accept=".mrc,.marc,.xml" @change="picked">
    </label>

    <div v-if="status === 'error'" class="bc-marc-message is-error">
      <span class="material-icons">error_outline</span>
      <span>Couldn't convert <b>{{ fileName }}</b>: {{ error }}</span>
    </div>

    <div v-if="status === 'converting'" class="bc-marc-message">
      <span class="material-icons bc-marc-spin">autorenew</span>
      <span>Converting <b>{{ fileName }}</b>...</span>
    </div>

    <div v-if="status === 'ready'" class="bc-marc-message is-ready">
      <span class="material-icons">check_circle</span>
      <span><b>{{ fileName }}</b> is ready. Pick a profile below to open it.</span>
      <button type="button" class="bc-marc-clear" title="Remove this file" @click="clear">
        <span class="material-icons">close</span>
      </button>
    </div>
  </div>
</template>

<script>
import { useConfigStore } from '@/stores/config'
import { convertMarcFile, MARC_IMPORT_URL } from '@/bluecore/marc-import'

export default {
  name: 'MarcImport',
  props: {
    urlToLoad: { type: String, default: '' } // the Load page's search box
  },
  emits: ['converted'],
  data() {
    return {
      status: 'idle', // 'idle', 'converting', 'ready' or 'error'
      fileName: '',
      error: '',
      dragging: false
    }
  },
  watch: {
    // Typing in the search box cancels the import
    urlToLoad(value) {
      if (this.status === 'ready' && !value.startsWith(MARC_IMPORT_URL)) this.status = 'idle'
    }
  },
  methods: {
    picked(event) {
      this.convert(event.target.files[0])
      event.target.value = '' // lets the same file be picked again
    },
    dropped(event) {
      this.dragging = false
      this.convert(event.dataTransfer.files[0])
    },
    async convert(file) {
      if (!file) return
      this.fileName = file.name
      this.status = 'converting'
      try {
        const url = await convertMarcFile(useConfigStore().returnUrls.marc2bibframe, file)
        this.status = 'ready'
        this.$emit('converted', url) // turns on the profile buttons
      } catch (err) {
        this.error = err.message
        this.status = 'error'
      }
    },
    clear() {
      this.status = 'idle'
      this.$emit('converted', '') // empties the search box
    }
  }
}
</script>

<style>
/* Grey out the search box while it holds the placeholder */
.load-test-data-column:has(.bluecore-marc-import.is-ready) .url-to-load {
  color: #6b7280;
  font-style: italic;
  background: #f3f4f6;
}
</style>

<style scoped>
.bluecore-marc-import {
  width: 80%; /* same as the search box */
  margin: 0.75em 0 1.5em;
  font-size: 0.95em;
}

.bc-marc-divider {
  display: flex;
  align-items: center;
  gap: 0.75em;
  margin-bottom: 0.75em;
  color: #6b7280;
  font-size: 0.85em;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.bc-marc-divider::before,
.bc-marc-divider::after {
  content: '';
  flex: 1;
  border-top: 1px solid #e5e7eb;
}

.bc-marc-drop {
  display: flex;
  align-items: center;
  gap: 0.9em;
  padding: 0.9em 1.1em;
  border: 2px dashed #cbd5e1;
  border-radius: 10px;
  background: #f8fafc;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}
.bc-marc-drop:hover,
.bc-marc-drop.is-dragging {
  border-color: #2563eb;
  background: #eff6ff;
}
.bc-marc-drop input {
  display: none; /* the whole card is the button */
}
.bc-marc-icon {
  font-size: 2.2em;
  color: #2563eb;
}
.bc-marc-text {
  display: flex;
  flex-direction: column;
  gap: 0.15em;
  color: #374151;
}
.bc-marc-title {
  font-weight: 600;
  color: #111827;
}
.bc-marc-text small {
  color: #6b7280;
}
.bc-marc-browse {
  color: #2563eb;
  text-decoration: underline;
}

.bc-marc-message {
  display: flex;
  align-items: center;
  gap: 0.6em;
  margin-top: 0.6em;
  padding: 0.7em 0.9em;
  border-radius: 10px;
  background: #f1f5f9;
  color: #374151;
}
.bc-marc-message b {
  font-weight: 600;
}
.bc-marc-message.is-ready {
  margin-top: 0;
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
}
.bc-marc-message.is-error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
}
.bc-marc-clear {
  margin-left: auto;
  display: flex;
  padding: 0.15em;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.bc-marc-clear:hover {
  background: rgba(0, 0, 0, 0.08);
}
.bc-marc-spin {
  animation: bc-marc-spin 1s linear infinite;
}
@keyframes bc-marc-spin {
  to { transform: rotate(360deg); }
}
</style>
