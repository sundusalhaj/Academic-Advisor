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
