export const C = {
  gold: '#E8C268',
  goldDark: '#B08E3A',
  green: '#7DD9A6',
  red: '#E87866',
  text: '#F5EFE6',
  text2: '#9A8F82',
  deep: '#14100D',
}

export function money(amt: number, currency = '¥'): string {
  const n = Math.max(0, amt)
  const s = n.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${currency}${s}`
}

export function dur(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return `${h}h ${m}m`
}
