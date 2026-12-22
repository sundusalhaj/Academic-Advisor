import { Link } from 'react-router'
import { useAuth } from '../auth/auth-context'
import { homePathFor } from '../auth/home'
import { Badge, buttonClasses, Card, EmptyState, PageHeader } from './ui'

interface ComingSoonProps {
  title: string
  description?: string
}

export function ComingSoon({ title, description }: ComingSoonProps) {
  const { user } = useAuth()
  const home = user ? homePathFor(user.role) : '/'

  return (
    <>
      <PageHeader title={title} description={description} actions={<Badge>قيد التطوير</Badge>} />
      <Card>
        <EmptyState
          title="هذا القسم غير متاح حالياً"
          description="يجري تطوير هذا القسم وسيُتاح في إصدار لاحق من النظام."
          action={
            <Link to={home} className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
              العودة إلى الرئيسية
            </Link>
          }
        />
      </Card>
    </>
  )
}
