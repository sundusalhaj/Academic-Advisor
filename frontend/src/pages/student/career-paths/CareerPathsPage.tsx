import { Link, useNavigate } from 'react-router'
import type { CareerPath } from '../../../api/types'
import { useAuth } from '../../../auth/auth-context'
import { QueryError } from '../../../components/QueryError'
import { Badge, Card, EmptyState, PageHeader, Skeleton, Table, Td, Th } from '../../../components/ui'
import { useCareerPaths } from '../../../queries/career-paths'

export function CareerPathsPage() {
  const paths = useCareerPaths()
  const { user } = useAuth()
  const currentId = user?.profile?.career_path?.id

  function renderBody() {
    if (paths.isError) {
      return (
        <QueryError
          error={paths.error}
          onRetry={() => void paths.refetch()}
          retrying={paths.isFetching}
          title="تعذّر تحميل المسارات المهنية"
        />
      )
    }
    if (!paths.data) return <ListSkeleton />
    if (paths.data.length === 0) {
      return <EmptyState title="لا توجد مسارات مهنية" description="لم تُضف مسارات مهنية إلى النظام بعد." />
    }
    return <PathsTable paths={paths.data} currentId={currentId} />
  }

  return (
    <>
      <PageHeader
        title="المسارات المهنية"
        description="لكل مسار خارطة تعلّم مرتبة ومقررات مرتبطة به. اختيار مسار يقدّم مقرراته في ترتيب «المقررات التالية»."
      />
      <Card>{renderBody()}</Card>
    </>
  )
}

function PathsTable({ paths, currentId }: { paths: CareerPath[]; currentId: number | undefined }) {
  const navigate = useNavigate()
  return (
    <Table aria-label="المسارات المهنية">
      <thead>
        <tr>
          <Th className="sm:w-64">المسار</Th>
          <Th className="hidden sm:table-cell">الوصف</Th>
          <Th numeric className="w-28">
            اختياري
          </Th>
        </tr>
      </thead>
      <tbody>
        {paths.map((path) => (
          <tr
            key={path.id}
            onClick={() => navigate(`/career-paths/${path.id}`)}
            className="cursor-pointer transition-colors hover:bg-gray-50"
          >
            <Td className="align-top">
              <Link
                to={`/career-paths/${path.id}`}
                onClick={(event) => event.stopPropagation()}
                className="font-medium text-gray-900 hover:text-primary-700 hover:underline"
              >
                {path.name}
              </Link>
              <p className="mt-1 leading-relaxed text-gray-600 sm:hidden">{path.description}</p>
            </Td>
            <Td className="hidden align-top leading-relaxed text-gray-600 sm:table-cell">{path.description}</Td>
            <Td numeric className="align-top">
              {path.id === currentId && <Badge variant="accent">مساري الحالي</Badge>}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

function ListSkeleton() {
  return (
    <div className="divide-y divide-gray-100" aria-busy="true" aria-label="جارٍ تحميل المسارات المهنية">
      <div className="h-9 bg-gray-50" />
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex items-center gap-6 px-4 py-3">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-3 flex-1" />
        </div>
      ))}
    </div>
  )
}
