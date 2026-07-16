import { describe, it, expect } from 'vitest'
import { baseHourly, computeDerived, getMonthTotal, getWeekSums } from './logic'
import type { Config, DayRecord } from './store'

const makeConfig = (over: Partial<Config> = {}): Config => ({
  monthlySalary: 8000,
  workDays: 22,
  standardHours: 8,
  overtimeRate: Math.round((8000 / (22 * 8)) * 1.5 * 100) / 100,
  countSlacking: true,
  remind10: true,
  remind5: true,
  currency: '¥',
  animation: true,
  goalName: '',
  goalAmount: 0,
  milestones: [50, 100, 1000],
  ...over,
})

describe('baseHourly 折合时薪', () => {
  it('月薪 / (每月天数 × 每日标准工时)', () => {
    expect(baseHourly(makeConfig())).toBeCloseTo(8000 / 176, 4)
  })
})

describe('computeDerived 实时计薪', () => {
  const start = 1_000_000_000_000

  it('摸鱼计入：工作 2h 全算', () => {
    const c = makeConfig()
    const d = computeDerived(start, 0, false, start + 2 * 3600 * 1000, c)
    expect(d.earned).toBeCloseTo(baseHourly(c) * 2, 4)
    expect(d.paidSec).toBe(7200)
  })

  it('摸鱼不计入：工作 2h 其中 30m 摸鱼 → 只算 1.5h', () => {
    const c = makeConfig({ countSlacking: false })
    const d = computeDerived(start, 30 * 60, false, start + 2 * 3600 * 1000, c)
    expect(d.earned).toBeCloseTo(baseHourly(c) * 1.5, 4)
    expect(d.paidSec).toBe(5400)
  })

  it('摸鱼白嫖金额 + 占比', () => {
    const c = makeConfig()
    const d = computeDerived(start, 30 * 60, false, start + 2 * 3600 * 1000, c)
    expect(d.whitePicked).toBeCloseTo(baseHourly(c) * 0.5, 4)
    expect(d.slackRatio).toBeCloseTo(0.25, 4)
  })

  it('加班：工作 9h = 8h 基础 + 1h 加班', () => {
    const c = makeConfig()
    const d = computeDerived(start, 0, true, start + 9 * 3600 * 1000, c)
    expect(d.earned).toBeCloseTo(baseHourly(c) * 8 + c.overtimeRate, 4)
    expect(d.overtimeSec).toBe(3600)
    expect(d.realtimeRate).toBe(c.overtimeRate)
  })

  it('未开始（startTimestamp 为 null）不计薪', () => {
    const d = computeDerived(null, 0, false, 123, makeConfig())
    expect(d.earned).toBe(0)
    expect(d.paidSec).toBe(0)
  })
})

describe('月维度聚合（日历 / 月报使用）', () => {
  const mk = (date: string, earned: number): DayRecord => ({
    date,
    earned,
    workSec: 1,
    slackSec: 0,
    overtimeSec: 0,
    overtimeEarned: 0,
    whitePicked: 0,
  })
  const history: Record<string, DayRecord> = {
    '2026-07-01': mk('2026-07-01', 200),
    '2026-07-02': mk('2026-07-02', 300),
    '2026-07-15': mk('2026-07-15', 150),
    '2026-06-30': mk('2026-06-30', 999),
  }

  it('getMonthTotal 按年月过滤求和', () => {
    expect(getMonthTotal(history, 2026, 7)).toBe(650)
    expect(getMonthTotal(history, 2026, 6)).toBe(999)
    expect(getMonthTotal(history, 2025, 7)).toBe(0)
  })

  it('getWeekSums 按每 7 天一桶分桶', () => {
    const w = getWeekSums(history, 2026, 7)
    expect(w[0]).toBe(500) // day1+day2
    expect(w[2]).toBe(150) // day15
    expect(w[1]).toBe(0)
  })
})
