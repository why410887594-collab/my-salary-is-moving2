import { describe, it, expect, vi, beforeEach } from 'vitest'

// 轻量 localStorage 垫片（无需 jsdom 依赖）
function makeLocalStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => (map.has(k) ? (map.get(k) as string) : null),
    setItem: (k: string, v: string) => {
      map.set(k, v)
    },
    removeItem: (k: string) => {
      map.delete(k)
    },
    clear: () => map.clear(),
  }
}

describe('store 持久化迁移（旧配置兼容）', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { localStorage: unknown }).localStorage =
      makeLocalStorage()
    vi.resetModules()
  })

  it('旧版本 localStorage 缺失 milestones/goal 字段时，rehydrate 后自动补全', async () => {
    // 模拟用户在「5 项新功能」之前的旧配置：只有基础字段，没有 milestones/goalName/goalAmount
    localStorage.setItem(
      'my-salary-config-v2',
      JSON.stringify({
        state: {
          config: { monthlySalary: 9000, workDays: 21, overtimeRate: 75 },
          history: {},
        },
        version: 0,
      })
    )
    const mod = await import('./store')
    const cfg = mod.useStore.getState().config

    // 缺失字段被默认值补全（这是修复崩溃的关键）
    expect(Array.isArray(cfg.milestones)).toBe(true)
    expect(cfg.milestones.length).toBeGreaterThan(0)
    expect(cfg.goalName).toBe('')
    expect(cfg.goalAmount).toBe(0)
    // 用户旧值应被保留
    expect(cfg.monthlySalary).toBe(9000)
    expect(cfg.workDays).toBe(21)
  })

  it('全新安装（无 localStorage）使用 defaultConfig 的完整字段', async () => {
    const mod = await import('./store')
    const cfg = mod.useStore.getState().config
    expect(cfg.milestones).toEqual([50, 100, 1000, 3000, 5000, 10000])
    expect(cfg.goalName).toBe('')
    expect(cfg.goalAmount).toBe(0)
  })
})
