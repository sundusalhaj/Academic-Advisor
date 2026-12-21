import { Card, PageHeader } from './ui'

interface ComingSoonProps {
  title: string
  description?: string
}

/** Honest placeholder for sections that land in a later release. */
export function ComingSoon({ title, description }: ComingSoonProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card className="flex flex-col items-center gap-3 py-12 text-center">
        <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">
          قريباً
        </span>
        <p className="max-w-md text-slate-600">
          هذا القسم قيد التطوير وسيتوفر في تحديث قادم.
        </p>
      </Card>
    </>
  )
}
