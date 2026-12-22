const dateFormatter = new Intl.DateTimeFormat('ar', {
  dateStyle: 'long',
  numberingSystem: 'latn',
})

export function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : dateFormatter.format(date)
}

const yearNames = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة']

export function formatAcademicYear(year: number): string {
  return yearNames[year - 1] ? `السنة ${yearNames[year - 1]}` : `السنة ${year}`
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} كيلوبايت`
  return `${(bytes / (1024 * 1024)).toFixed(1)} ميغابايت`
}

const ordinals = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر']

export function formatSemester(semester: number): string {
  return ordinals[semester - 1] ? `الفصل ${ordinals[semester - 1]}` : `الفصل ${semester}`
}

export const SEMESTERS = Array.from({ length: 10 }, (_, index) => index + 1)

interface CountForms {
  one: string
  two: string
  few: string
  many: string
  other: string
}

export function formatCount(count: number, forms: CountForms): string {
  if (count === 1) return forms.one
  if (count === 2) return forms.two
  const rest = count % 100
  if (rest >= 3 && rest <= 10) return `${count} ${forms.few}`
  if (rest >= 11 && rest <= 99) return `${count} ${forms.many}`
  return `${count} ${forms.other}`
}

export const formatCourseCount = (count: number) =>
  formatCount(count, { one: 'مقرر واحد', two: 'مقرران', few: 'مقررات', many: 'مقرراً', other: 'مقرر' })

export const formatHourCount = (count: number) =>
  formatCount(count, { one: 'ساعة واحدة', two: 'ساعتان', few: 'ساعات', many: 'ساعة', other: 'ساعة' })

export function formatPercent(value: number): string {
  return `${Number(value.toFixed(1))}%`
}
