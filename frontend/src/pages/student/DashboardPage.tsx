import { Link } from 'react-router'
import { useAuth } from '../../auth/auth-context'
import { Card, PageHeader } from '../../components/ui'

const sections = [
  { to: '/profile', title: 'ملفي الأكاديمي', text: 'المعدل والتخصص والمقررات المنجزة.' },
  { to: '/courses', title: 'المقررات', text: 'شجرة المقررات والمتطلبات السابقة.' },
  { to: '/plans', title: 'التوصيات والخطط', text: 'مقررات مقترحة وخطة للفصل القادم.' },
  { to: '/career-paths', title: 'المسارات المهنية', text: 'خارطة المهارات ومصادر التعلّم.' },
]

export function DashboardPage() {
  const { user } = useAuth()
  const profile = user?.profile

  return (
    <>
      <PageHeader
        title={profile ? `أهلاً، ${profile.full_name}` : 'أهلاً بك'}
        description="هذه لوحتك الرئيسية في المرشد الأكاديمي."
      />

      {profile && (
        <Card className="mb-8">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">بياناتي</h2>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Info label="الرقم الجامعي" value={profile.university_id} />
            <Info label="السنة الدراسية" value={String(profile.academic_year)} />
            <Info label="التخصص" value={profile.specialization?.name ?? 'لم يُحدَّد بعد'} />
            <Info label="المسار المهني" value={profile.career_path?.name ?? 'لم يُحدَّد بعد'} />
          </dl>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map((s) => (
          <Link
            key={s.to}
            to={s.to}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300 hover:shadow"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold text-slate-900 group-hover:text-brand-700">{s.title}</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                قريباً
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">{s.text}</p>
          </Link>
        ))}
      </div>
    </>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{value}</dd>
    </div>
  )
}
