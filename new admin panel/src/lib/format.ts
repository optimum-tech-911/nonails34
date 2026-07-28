export const formatCurrency = (value: number, maximumFractionDigits = 0) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits }).format(value)

export const formatNumber = (value: number) => new Intl.NumberFormat('fr-FR').format(value)

export const formatDateLong = (date = new Date()) =>
  new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(date)

export const fromISODate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day, 12, 0, 0, 0)
}

export const formatDateLongFromISO = (value: string) => formatDateLong(fromISODate(value))

export const formatDateShort = (date = new Date()) =>
  new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date)

export const formatDateShortFromISO = (value: string) => formatDateShort(fromISODate(value))

export const formatWeekRange = (dates: string[]) => {
  if (!dates.length) return ''
  const start = fromISODate(dates[0])
  const end = fromISODate(dates[dates.length - 1])
  const startDay = start.getDate()
  const endLabel = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(end)
  return `${startDay} – ${endLabel}`
}

export const getGreeting = (hour = new Date().getHours()) => {
  if (hour < 12) return 'Bonjour'
  if (hour < 18) return 'Bon après-midi'
  return 'Bonsoir'
}

export const minutesFromTime = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export const timeFromMinutes = (value: number) => {
  const hours = Math.floor(value / 60)
  const minutes = value % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export const percentageChange = (current: number, previous: number) => {
  if (!previous) return 0
  return ((current - previous) / previous) * 100
}
