import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

URL.createObjectURL = () => 'blob:preview'
URL.revokeObjectURL = () => {}
