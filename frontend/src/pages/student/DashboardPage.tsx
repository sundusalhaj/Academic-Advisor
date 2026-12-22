import { useAuth } from '../../auth/auth-context'
import { Alert, Badge, Card, CardHeader, PageHeader } from '../../components/ui'
import { cn } from '../../lib/cn'
import { formatAcademicYear, formatDate } from '../../lib/format'

const NOT_SET = 'غير محدد'

export function DashboardPage() {
  const { user } = useAuth()
  const profile = user?.profile
  if (!user || !profile) return null

  const missing = [
    profile.gpa === null && 'المعدل التراكمي',
    profile.specialization === null && 'التخصص',
  ].filter(Boolean)

  const rows: { label: string; value: string; numeric?: boolean; ltr?: boolean }[] = [
    { label: 'الرقم الجامعي', value: profile.university_id, numeric: true, ltr: true },
    { label: 'الاسم الكامل', value: profile.full_name },
    { label: 'السنة الدراسية', value: formatAcademicYear(profile.academic_year) },
    { label: 'المعدل التراكمي', value: profile.gpa !== null ? profile.gpa.toFixed(2) : NOT_SET, numeric: true },
    { label: 'التخصص', value: profile.specialization?.name ?? NOT_SET },
    { label: 'المسار المهني', value: profile.career_path?.name ?? NOT_SET },
    { label: 'البريد الإلكتروني', value: user.email ?? NOT_SET, ltr: user.email !== null },
    { label: 'تاريخ إنشاء الحساب', value: formatDate(user.created_at), numeric: true },
  ]

  return (
    <>
      <PageHeader title="الرئيسية" description={`مرحباً ${profile.full_name}.`} />

      {missing.length > 0 && (
        <Alert variant="warning" title="الملف الأكاديمي غير مكتمل" className="mb-5">
          تتطلب توصيات المقررات إدخال: {missing.join('، ')}، إضافة إلى المقررات المنجزة. ستُتاح
          صفحة الملف الأكاديمي في إصدار لاحق.
        </Alert>
      )}

      <Card>
        <CardHeader
          title="بيانات الطالب"
          description="البيانات المسجلة في النظام."
          actions={<Badge variant="success">حساب مفعّل</Badge>}
        />
        <dl className="divide-y divide-gray-100">
          {rows.map((row) => (
            <div key={row.label} className="grid gap-1 px-5 py-2.5 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-4">
              <dt className="text-[13px] text-gray-500">{row.label}</dt>
              <dd
                className={cn(
                  'text-[13px] font-medium',
                  row.value === NOT_SET ? 'text-gray-400' : 'text-gray-900',
                  row.numeric && 'tabular-nums',
                )}
              >
                {row.ltr ? <span dir="ltr">{row.value}</span> : row.value}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  )
}
