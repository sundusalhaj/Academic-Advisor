/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Laravel API base URL, e.g. http://localhost:8000/api */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
