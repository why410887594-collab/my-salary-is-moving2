import type { Config, DayRecord } from './store'

export interface Derived {
  elapsedSec: number
  paidSec: number
  slackSec: number
  overtimeSec: number
  earned: number
  overtimeEarned: number
  whitePicked: number
  slackRatio: number
  realtimeRate: number
}

// 折合时薪 = 月薪 / (每月工作天数 × 每日标准工时)
export function baseHourly(config: Config): number {
  const denom = config.workDays * config.standardHours
  return denom > 0 ? config.monthlySalary / denom : 0
}

export function standardEndTs(startTimestamp: number | null, config: Config): number {
  if (!startTimestamp) return 0
  return startTimestamp + config.standardHours * 3600 * 1000
}

export function computeDerived(
  startTimestamp: number | null,
  slackSec: number,
  agreedOvertime: boolean,
  now: number,
  config: Config
): Derived {
  const elapsedSec = startTimestamp ? Math.max(0, (now - startTimestamp) / 1000) : 0
  const standardSec = config.standardHours * 3600
  const rate = baseHourly(config)

  // 摸鱼是否计入工资：不计入时，计时扣掉摸鱼那段时间
  const paidSec = config.countSlacking
    ? elapsedSec
    : Math.max(0, elapsedSec - slackSec)

  let baseSec: number
  let otSec: number
  if (agreedOvertime) {
    baseSec = Math.min(paidSec, standardSec)
    otSec = Math.max(0, paidSec - standardSec)
  } else {
    baseSec = Math.min(paidSec, standardSec)
    otSec = 0
  }

  const earned =
    (rate * baseSec) / 3600 + (config.overtimeRate * otSec) / 3600
  const overtimeEarned = (config.overtimeRate * otSec) / 3600
  // 摸鱼白嫖的钱：按正常时薪算摸鱼时段收益
  const whitePicked = config.countSlacking ? (rate * slackSec) / 3600 : 0
  const slackRatio = elapsedSec > 0 ? slackSec / elapsedSec : 0
  const realtimeRate = agreedOvertime ? config.overtimeRate : rate

  return {
    elapsedSec,
    paidSec,
    slackSec,
    overtimeSec: otSec,
    earned,
    overtimeEarned,
    whitePicked,
    slackRatio,
    realtimeRate,
  }
}

// ===== 月维度聚合（供日历 / 月报使用） =====

export function getMonthRecords(
  history: Record<string, DayRecord>,
  year: number,
  month: number
): DayRecord[] {
  return Object.values(history).filter((r) => {
    const [y, m] = r.date.split('-').map(Number)
    return y === year && m === month
  })
}

// 全部时间的累计收入（目标储蓄用，跨月不重置）
export function getAllTimeTotal(history: Record<string, DayRecord>): number {
  return Object.values(history).reduce((a, r) => a + r.earned, 0)
}

export function getMonthTotal(
  history: Record<string, DayRecord>,
  year: number,
  month: number
): number {
  return getMonthRecords(history, year, month).reduce((a, r) => a + r.earned, 0)
}

// 当月按周（每 7 天一桶）汇总收入
export function getWeekSums(
  history: Record<string, DayRecord>,
  year: number,
  month: number
): number[] {
  const sums = [0, 0, 0, 0, 0]
  getMonthRecords(history, year, month).forEach((r) => {
    const day = Number(r.date.split('-')[2])
    const wi = Math.min(4, Math.floor((day - 1) / 7))
    sums[wi] += r.earned
  })
  return sums
}
