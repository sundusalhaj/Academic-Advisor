import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { register } from '../../api/auth'
import type { User } from '../../api/types'
import { httpError } from '../../test/axios'
import { PendingPage } from './PendingPage'
import { RegisterPage } from './RegisterPage'

vi.mock('../../api/auth', () => ({ register: vi.fn() }))
const registerMock = vi.mocked(register)

function renderPage() {
  const router = createMemoryRouter(
    [
      { path: '/register', element: <RegisterPage /> },
      { path: '/pending', element: <PendingPage /> },
    ],
    { initialEntries: ['/register'] },
  )
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { user: userEvent.setup() }
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/الرقم الجامعي/), '202312345')
  await user.selectOptions(screen.getByLabelText(/السنة الدراسية/), '2')
  await user.type(screen.getByLabelText(/الاسم الكامل/), 'سارة أحمد')
  await user.type(screen.getByLabelText(/^كلمة المرور/), 'secret123')
  await user.type(screen.getByLabelText(/تأكيد كلمة المرور/), 'secret123')
  await user.upload(
    screen.getByLabelText(/صورة البطاقة الجامعية/),
    new File(['image'], 'card.png', { type: 'image/png' }),
  )
}

const submit = () => screen.getByRole('button', { name: 'إرسال طلب إنشاء الحساب' })

describe('RegisterPage', () => {
  beforeEach(() => {
    registerMock.mockReset()
  })

  it('shows client-side errors and does not call the API', async () => {
    const { user } = renderPage()

    await user.click(submit())

    const summary = screen.getByRole('alert')
    expect(within(summary).getByRole('link', { name: 'أدخل الرقم الجامعي.' })).toBeInTheDocument()
    expect(within(summary).getByRole('link', { name: 'أرفق صورة البطاقة الجامعية.' })).toBeInTheDocument()
    await waitFor(() => expect(summary).toHaveFocus())

    const field = screen.getByLabelText(/الرقم الجامعي/)
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(document.getElementById(field.getAttribute('aria-describedby')!)).toHaveTextContent(
      'أدخل الرقم الجامعي.',
    )
    expect(registerMock).not.toHaveBeenCalled()
  })

  it('moves focus to the field when its error is chosen in the summary', async () => {
    const { user } = renderPage()

    await user.click(submit())
    await user.click(screen.getByRole('link', { name: 'أدخل الاسم الكامل.' }))

    expect(screen.getByLabelText(/الاسم الكامل/)).toHaveFocus()
  })

  it('shows a preview of the selected card image', async () => {
    const { user } = renderPage()

    await user.upload(
      screen.getByLabelText(/صورة البطاقة الجامعية/),
      new File(['image'], 'card.png', { type: 'image/png' }),
    )

    expect(screen.getByAltText('معاينة صورة البطاقة الجامعية')).toBeInTheDocument()
    expect(screen.getByText('card.png')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /إزالة/ }))
    expect(screen.queryByAltText('معاينة صورة البطاقة الجامعية')).not.toBeInTheDocument()
    expect(screen.getByText('لم يتم اختيار ملف')).toBeInTheDocument()
  })

  it('reports an unsupported card type as soon as it is chosen', async () => {
    renderPage()

    const input = screen.getByLabelText(/صورة البطاقة الجامعية/)
    fireEvent.change(input, {
      target: { files: [new File(['%PDF'], 'card.pdf', { type: 'application/pdf' })] },
    })

    expect(input).toHaveAttribute('aria-invalid', 'true')
    const describedBy = input.getAttribute('aria-describedby')!.split(' ')
    expect(describedBy.map((id) => document.getElementById(id)?.textContent).join(' ')).toContain(
      'يجب أن تكون الصورة بصيغة JPG أو PNG.',
    )
    expect(screen.queryByAltText('معاينة صورة البطاقة الجامعية')).not.toBeInTheDocument()
  })

  it('shows server validation errors next to their fields', async () => {
    registerMock.mockRejectedValue(
      httpError(422, {
        message: 'الرقم الجامعي مسجل مسبقاً',
        errors: { university_id: ['الرقم الجامعي مسجل مسبقاً'] },
      }),
    )
    const { user } = renderPage()

    await fillValidForm(user)
    await user.click(submit())

    const summary = await screen.findByRole('alert')
    expect(within(summary).getByRole('link', { name: 'الرقم الجامعي مسجل مسبقاً' })).toBeInTheDocument()

    const field = screen.getByLabelText(/الرقم الجامعي/)
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(document.getElementById(field.getAttribute('aria-describedby')!)).toHaveTextContent(
      'الرقم الجامعي مسجل مسبقاً',
    )
  })

  it('sends the payload and goes to the pending page on success', async () => {
    registerMock.mockResolvedValue({
      message: 'تم إرسال طلب إنشاء الحساب، بانتظار موافقة المدير',
      data: {} as User,
    })
    const { user } = renderPage()

    await fillValidForm(user)
    await user.click(submit())

    expect(
      await screen.findByRole('heading', { name: 'بانتظار موافقة الإدارة' }),
    ).toBeInTheDocument()
    expect(screen.getByText('تم إرسال طلب إنشاء الحساب، بانتظار موافقة المدير')).toBeInTheDocument()
    expect(registerMock).toHaveBeenCalledWith(
      expect.objectContaining({
        university_id: '202312345',
        full_name: 'سارة أحمد',
        academic_year: 2,
        password: 'secret123',
        password_confirmation: 'secret123',
      }),
    )
    expect(registerMock.mock.calls[0][0]).not.toHaveProperty('email')
  })
})
