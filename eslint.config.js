import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['design/', 'infra/', 'db/migrations/']),
  js.configs.recommended,
  tseslint.configs.recommended,
])
