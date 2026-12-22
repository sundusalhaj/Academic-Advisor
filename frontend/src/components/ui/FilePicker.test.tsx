import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { FilePicker } from './FilePicker'
import { Label } from './Label'

function Harness() {
  const [file, setFile] = useState<File | null>(null)
  return (
    <>
      <Label htmlFor="card">صورة البطاقة</Label>
      <FilePicker id="card" name="card" accept="image/png" file={file} onChange={setFile} />
    </>
  )
}

describe('FilePicker', () => {
  it('shows Arabic text and keeps the native input reachable by label', () => {
    render(<Harness />)

    expect(screen.getByText('اختيار ملف')).toBeInTheDocument()
    expect(screen.getByText('لم يتم اختيار ملف')).toBeInTheDocument()
    const input = screen.getByLabelText('صورة البطاقة')
    expect(input).toHaveAttribute('type', 'file')
    expect(input).toHaveClass('sr-only')
    expect(input).not.toHaveAttribute('tabindex')
  })

  it('shows the chosen file with its size, and removes it', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const input = screen.getByLabelText('صورة البطاقة')

    await user.upload(input, new File([new Uint8Array(2048)], 'card.png', { type: 'image/png' }))

    expect(screen.getByText('card.png')).toBeInTheDocument()
    expect(screen.getByText('2 كيلوبايت')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /إزالة/ }))

    expect(screen.getByText('لم يتم اختيار ملف')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /إزالة/ })).not.toBeInTheDocument()
    expect(input).toHaveFocus()
  })
})
