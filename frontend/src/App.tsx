import { Card } from './components/ui'

function App() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-md text-center">
        <h1 className="text-2xl font-bold text-slate-900">المرشد الأكاديمي التفاعلي</h1>
        <p className="mt-2 text-slate-600">خطّط مقرراتك، واكتشف مسارك المهني.</p>
      </Card>
    </main>
  )
}

export default App
