import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getCareerPaths } from '../../../api/career-paths'
import { getSpecializations } from '../../../api/catalog'
import { getProfile, updateProfile } from '../../../api/student'
import { makeUser, renderRoutes } from '../../../test/render'
import { ProfilePage } from './ProfilePage'

vi.mock('../../../api/career-paths')
vi.mock('../../../api/student')
vi.mock('../../../api/catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api/catalog')>()),
  getSpecializations: vi.fn(),
}))

const withPath = makeUser({ career_path: { id: 4, name: 'مطوّر تطبيقات خلفية' } })

beforeEach(() => {
  vi.mocked(getSpecializations).mockResolvedValue([{ id: 2, name: 'الذكاء الصنعي', description: null }])
  vi.mocked(getCareerPaths).mockResolvedValue([
    { id: 4, name: 'مطوّر تطبيقات خلفية', description: '' },
    { id: 5, name: 'محلل بيانات', description: '' },
  ])
  vi.mocked(updateProfile).mockReset()
})

const renderPage = () => renderRoutes([{ path: '/profile', element: <ProfilePage /> }], { path: '/profile' })

describe('ProfilePage career path', () => {
  it('saves a chosen path', async () => {
    vi.mocked(getProfile).mockResolvedValue(makeUser())
    vi.mocked(updateProfile).mockResolvedValue(withPath)
    const { user } = renderPage()

    await screen.findByRole('option', { name: 'محلل بيانات' })
    const select = screen.getByLabelText(/المسار المهني/)
    expect(select).toHaveValue('')
    await user.selectOptions(select, '4')
    await user.click(screen.getByRole('button', { name: 'حفظ التغييرات' }))

    expect(vi.mocked(updateProfile).mock.calls[0][0]).toMatchObject({ career_path_id: 4 })
    expect(await screen.findByText('تم حفظ التغييرات')).toBeInTheDocument()
  })

  it('clears the current path', async () => {
    vi.mocked(getProfile).mockResolvedValue(withPath)
    vi.mocked(updateProfile).mockResolvedValue(makeUser())
    const { user } = renderPage()

    await screen.findByRole('option', { name: 'محلل بيانات' })
    const select = screen.getByLabelText(/المسار المهني/)
    expect(select).toHaveValue('4')
    await user.selectOptions(select, '')
    await user.click(screen.getByRole('button', { name: 'حفظ التغييرات' }))

    expect(vi.mocked(updateProfile).mock.calls[0][0]).toMatchObject({ career_path_id: null })
  })
})
