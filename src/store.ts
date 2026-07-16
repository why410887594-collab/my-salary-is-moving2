import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { computeDerived, standardEndTs, baseHourly, type Derived } from './logic'

export type Status = 'idle' | 'working' | 'slacking' | 'overtime' | 'ended'
export type View = 'home' | 'settings' | 'monthly' | 'calendar'
export type Modal = null | 'detail' | 'comfort' | 'ten' | 'five' | 'milestone' | 'closeConfirm'

export interface Config {
  monthlySalary: number
  workDays: number
  overtimeRate: number
  standardHours: number
  remind10: boolean
  remind5: boolean
  currency: string
  animation: boolean
  countSlacking: boolean
  // 目标储蓄
  goalName: string
  goalAmount: number
  // 里程碑庆祝（金额数组，升序）
  milestones: number[]
}

export interface DayRecord {
  date: string // YYYY-MM-DD
  earned: number
  workSec: number
  slackSec: number
  overtimeSec: number
  overtimeEarned: number
  whitePicked: number
}

export interface EndSummary {
  date: string
  elapsedSec: number
  workSec: number
  slackSec: number
  slackRatio: number
  overtimeSec: number
  overtimeEarned: number
  earned: number
  whitePicked: number
}

const defaultConfig: Config = {
  monthlySalary: 8000,
  workDays: 22,
  overtimeRate: Math.round((8000 / (22 * 8)) * 1.5 * 100) / 100,
  standardHours: 8,
  remind10: true,
  remind5: true,
  currency: '¥',
  animation: true,
  countSlacking: true,
  goalName: '',
  goalAmount: 0,
  milestones: [50, 100, 1000, 3000, 5000, 10000],
}

export interface StoreState {
  config: Config
  status: Status
  view: View
  modal: Modal
  startTimestamp: number | null
  slackSec: number
  agreedOvertime: boolean
  now: number
  reminderShown: { ten: boolean; five: boolean }
  pendingDetail: boolean
  endSummary: EndSummary | null
  history: Record<string, DayRecord>
  // 里程碑
  lastMilestoneIndex: number // 已触发的最高里程碑索引（-1 = 无）
  currentMilestone: number | null // 当前正在展示的里程碑金额（用于 modal）
  // 关闭确认
  showCloseConfirm: boolean

  startWork: () => void
  toggleSlack: () => void
  endWork: () => void
  closeModal: () => void
  continueOvertime: () => void
  clockOut: () => void
  setConfig: (p: Partial<Config>) => void
  setView: (v: View) => void
  tick: () => void
  reset: () => void
  getDerived: () => Derived
  confirmQuit: () => void
  cancelQuit: () => void
  // 关闭前自动保存：将当前工作会话写入 history（防止直接关闭丢失数据）
  emergencySave: () => void
  // 清空所有数据（设置页用）
  clearAllData: () => void
  // 启动时用主进程磁盘备份补全可能丢失的 history（localStorage 未落盘时）
  applyBackup: (data: { config?: Partial<Config>; history?: Record<string, DayRecord> }) => void
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      config: defaultConfig,
      status: 'idle',
      view: 'home',
      modal: null,
      startTimestamp: null,
      slackSec: 0,
      agreedOvertime: false,
      now: Date.now(),
      reminderShown: { ten: false, five: false },
      pendingDetail: false,
      endSummary: null,
      history: {},
      lastMilestoneIndex: -1,
      currentMilestone: null,
      showCloseConfirm: false,

      startWork: () =>
        set({
          status: 'working',
          startTimestamp: Date.now(),
          now: Date.now(),
          slackSec: 0,
          agreedOvertime: false,
          reminderShown: { ten: false, five: false },
          endSummary: null,
          lastMilestoneIndex: -1,
          currentMilestone: null,
        }),

      toggleSlack: () => {
        const { status, now, startTimestamp } = get()
        if (status === 'working') {
          set({ status: 'slacking' })
        } else if (status === 'slacking') {
          set({ status: 'working' })
        } else if (status === 'idle') {
          set({ status: 'slacking', startTimestamp: now, now })
        }
      },

      endWork: () => {
        const s = get()
        const now = Date.now()
        const d = computeDerived(
          s.startTimestamp,
          s.slackSec,
          s.agreedOvertime,
          now,
          s.config
        )
        const dateKey = new Date().toISOString().slice(0, 10)
        const summary: EndSummary = {
          date: new Date().toLocaleDateString('zh-CN'),
          elapsedSec: d.elapsedSec,
          workSec: d.paidSec,
          slackSec: d.slackSec,
          slackRatio: d.slackRatio,
          overtimeSec: d.overtimeSec,
          overtimeEarned: d.overtimeEarned,
          earned: d.earned,
          whitePicked: d.whitePicked,
        }
        const record: DayRecord = {
          date: dateKey,
          earned: d.earned,
          workSec: d.paidSec,
          slackSec: d.slackSec,
          overtimeSec: d.overtimeSec,
          overtimeEarned: d.overtimeEarned,
          whitePicked: d.whitePicked,
        }
        const triggerComfort =
          s.agreedOvertime && s.config.overtimeRate === 0 && d.overtimeSec > 0
        set({
          status: 'ended',
          now,
          endSummary: summary,
          history: { ...s.history, [dateKey]: record },
          modal: triggerComfort ? 'comfort' : 'detail',
          pendingDetail: triggerComfort,
        })
      },

      closeModal: () => {
        const { pendingDetail } = get()
        set({ modal: pendingDetail ? 'detail' : null, pendingDetail: false })
      },

      continueOvertime: () => {
        set({
          agreedOvertime: true,
          status: 'overtime',
          modal: null,
          reminderShown: { ten: true, five: true },
        })
      },

      clockOut: () => {
        get().endWork()
      },

      setConfig: (p) => set((st) => ({ config: { ...st.config, ...p } })),

      setView: (v) => set({ view: v }),

      tick: () => {
        const s = get()
        // 未开始 / 已结算时无需计时，避免金额在结束后仍跳动
        if (s.status === 'idle' || s.status === 'ended') return

        const now = Date.now()
        const patch: Partial<StoreState> = { now }

        // 摸鱼段计时：处于 slacking 时把流逝时间累加进 slackSec
        if (s.status === 'slacking' && s.startTimestamp) {
          const delta = (now - s.now) / 1000
          if (delta > 0) patch.slackSec = s.slackSec + delta
        }

        // 下班提醒（仅工作/摸鱼中且未同意加班时触发）
        if (
          (s.status === 'working' || s.status === 'slacking') &&
          s.startTimestamp &&
          !s.agreedOvertime
        ) {
          const endTs = standardEndTs(s.startTimestamp, s.config)
          const fiveBefore = endTs - 5 * 60 * 1000
          const tenBefore = endTs - 10 * 60 * 1000
          if (s.config.remind5 && !s.reminderShown.five && now >= fiveBefore) {
            patch.reminderShown = { ...s.reminderShown, five: true }
            if (!s.modal) patch.modal = 'five'
          } else if (
            s.config.remind10 &&
            !s.reminderShown.ten &&
            now >= tenBefore
          ) {
            patch.reminderShown = { ...s.reminderShown, ten: true }
            if (!s.modal) patch.modal = 'ten'
          }
        }

        // 里程碑检测：检查 earned 是否跨越了新的里程碑
        if (s.startTimestamp && s.config.milestones.length > 0 && !s.modal) {
          const d = computeDerived(
            s.startTimestamp,
            s.slackSec + (s.status === 'slacking' ? (now - s.now) / 1000 : 0),
            s.agreedOvertime,
            now,
            s.config
          )
          const ms = [...s.config.milestones].sort((a, b) => a - b)
          for (let i = ms.length - 1; i >= 0; i--) {
            if (d.earned >= ms[i] && i > s.lastMilestoneIndex) {
              patch.lastMilestoneIndex = i
              patch.currentMilestone = ms[i]
              patch.modal = 'milestone'
              break
            }
          }
        }

        set(patch)
      },

      reset: () =>
        set({
          status: 'idle',
          view: 'home',
          modal: null,
          startTimestamp: null,
          slackSec: 0,
          agreedOvertime: false,
          now: Date.now(),
          reminderShown: { ten: false, five: false },
          pendingDetail: false,
          endSummary: null,
          lastMilestoneIndex: -1,
          currentMilestone: null,
        }),

      getDerived: () => {
        const s = get()
        if (s.status === 'ended' && s.endSummary) {
          return {
            elapsedSec: s.endSummary.elapsedSec,
            paidSec: s.endSummary.workSec,
            slackSec: s.endSummary.slackSec,
            overtimeSec: s.endSummary.overtimeSec,
            earned: s.endSummary.earned,
            overtimeEarned: s.endSummary.overtimeEarned,
            whitePicked: s.endSummary.whitePicked,
            slackRatio: s.endSummary.slackRatio,
            realtimeRate: s.agreedOvertime
              ? s.config.overtimeRate
              : baseHourly(s.config),
          }
        }
        return computeDerived(
          s.startTimestamp,
          s.slackSec,
          s.agreedOvertime,
          s.now,
          s.config
        )
      },

      confirmQuit: () => set({ showCloseConfirm: false, modal: null }),
      cancelQuit: () => set({ showCloseConfirm: false, modal: null }),

      // 关闭前自动保存：如果正在工作中（working/slacking/overtime），将当前进度快照写入 history
      emergencySave: () => {
        const s = get()
        // 只有活跃工作状态才需要保存；idle 和 ended 已经在 history 里了
        if (s.status !== 'working' && s.status !== 'slacking' && s.status !== 'overtime') return

        const now = Date.now()
        const d = computeDerived(s.startTimestamp, s.slackSec, s.agreedOvertime, now, s.config)
        const dateKey = new Date().toISOString().slice(0, 10)

        const record: DayRecord = {
          date: dateKey,
          earned: d.earned,
          workSec: d.paidSec,
          slackSec: d.slackSec,
          overtimeSec: d.overtimeSec,
          overtimeEarned: d.overtimeEarned,
          whitePicked: d.whitePicked,
        }

        // 同一天多次保存：合并或覆盖（取 earned 更高的）
        const existing = s.history[dateKey]
        if (existing && existing.earned >= d.earned) return // 已有更高记录不覆盖

        set({
          history: { ...s.history, [dateKey]: record },
          status: 'ended',
          endSummary: {
            date: new Date().toLocaleDateString('zh-CN'),
            elapsedSec: d.elapsedSec,
            workSec: d.paidSec,
            slackSec: d.slackSec,
            slackRatio: d.slackRatio,
            overtimeSec: d.overtimeSec,
            overtimeEarned: d.overtimeEarned,
            earned: d.earned,
            whitePicked: d.whitePicked,
          },
          startTimestamp: null,
          slackSec: 0,
        })
      },

      // 清空所有数据：配置恢复默认 + history 清空 + localStorage 清除 + 删除磁盘备份
      clearAllData: () => {
        try { localStorage.removeItem('my-salary-config-v2') } catch {}
        try { window.api?.clearBackup?.() } catch {}
        set({
          config: defaultConfig,
          status: 'idle',
          view: 'home',
          modal: null,
          startTimestamp: null,
          slackSec: 0,
          agreedOvertime: false,
          now: Date.now(),
          reminderShown: { ten: false, five: false },
          pendingDetail: false,
          endSummary: null,
          history: {},
          lastMilestoneIndex: -1,
          currentMilestone: null,
          showCloseConfirm: false,
        })
      },

      // 启动时用主进程磁盘备份补全可能丢失的 history（localStorage 在退出时未落盘）
      applyBackup: (data) => {
        if (!data) return
        set((s) => {
          const incoming = data.history ?? {}
          // 仅在备份里有而当前 localStorage 没有的日期，才补回（取并集，不覆盖已有）
          const merged: Record<string, DayRecord> = { ...incoming }
          for (const [k, v] of Object.entries(s.history)) merged[k] = v
          return { history: merged }
        })
      },
    }),
    {
      name: 'my-salary-config-v2',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ config: s.config, history: s.history }),
      // 深合并：旧版本 localStorage 可能缺失新增字段（milestones/goalName/goalAmount），
      // 必须回退到默认值补全，否则访问 config.milestones 会 undefined 崩溃。
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<{
          config: Partial<Config>
          history: Record<string, DayRecord>
        }>
        return {
          ...current,
          config: { ...defaultConfig, ...(p.config ?? {}) },
          history: p.history ?? {},
        }
      },
    }
  )
)
