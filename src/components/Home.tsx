import { useMemo } from 'react'
import { useStore } from '../store'
import { computeDerived, getMonthTotal, getAllTimeTotal, baseHourly, type Derived } from '../logic'
import { money, dur, C } from '../theme'
import AnimatedMoney from './AnimatedMoney'

function GoalCard({ goalSaved, monthlyTotal, goalName, goalAmount, hourlyRate, currency }: {
  goalSaved: number; monthlyTotal: number; goalName: string; goalAmount: number; hourlyRate: number; currency: string
}) {
  const remaining = Math.max(0, goalAmount - goalSaved)
  const pct = Math.min(100, (goalAmount > 0 ? (goalSaved / goalAmount) * 100 : 0))
  // 预计还需工作时长（按实时时薪估算）
  const estHours = hourlyRate > 0 ? remaining / hourlyRate : Infinity
  const estDays = hourlyRate > 0 ? Math.ceil(estHours / 8) : null

  return (
    <div className="goal-card">
      <div className="goal-head">
        <span className="goal-icon">🎯</span>
        <div>
          <div className="goal-name">{goalName}</div>
          <div className="goal-target">目标 {money(goalAmount, currency)}</div>
        </div>
      </div>

      <div className="goal-bar-track">
        <div className="goal-bar-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className="goal-row">
        <div className="goal-stat">
          <span className="goal-k">已攒</span>
          <span className="goal-v gold">{money(goalSaved, currency)}</span>
        </div>
        <div className="goal-stat">
          <span className="goal-k">还差</span>
          <span className="goal-v">{remaining > 0 ? money(remaining, currency) : '达成！'}</span>
        </div>
        {estDays !== null && remaining > 0 && (
          <div className="goal-stat">
            <span className="goal-k">预计</span>
            <span className="goal-v">约 {estDays} 天</span>
          </div>
        )}
      </div>
    </div>
  )
}

const STATUS_STYLE: Record<
  string,
  { bg: string; fg: string; dot: string; text: (d: Derived, cfg: any) => string }
> = {
  idle: {
    bg: 'rgba(154,143,130,0.15)',
    fg: C.text2,
    dot: C.text2,
    text: () => '未开始',
  },
  working: {
    bg: 'rgba(232,194,104,0.15)',
    fg: C.gold,
    dot: C.gold,
    text: () => '工作中',
  },
  slacking: {
    bg: 'rgba(125,217,166,0.15)',
    fg: C.green,
    dot: C.green,
    text: (d) => `摸鱼中 · 已白嫖 ${money(d.whitePicked)}`,
  },
  overtime: {
    bg: 'rgba(232,194,104,0.18)',
    fg: C.gold,
    dot: C.gold,
    text: (_, cfg) => `加班中 · 加班时薪 ${money(cfg.overtimeRate)}/h`,
  },
  ended: {
    bg: 'rgba(255,255,255,0.10)',
    fg: C.text,
    dot: C.text2,
    text: () => '今日已结算',
  },
}

export default function Home() {
  const status = useStore((s) => s.status)
  const now = useStore((s) => s.now)
  const slackSec = useStore((s) => s.slackSec)
  const agreedOvertime = useStore((s) => s.agreedOvertime)
  const startTimestamp = useStore((s) => s.startTimestamp)
  const config = useStore((s) => s.config)
  const history = useStore((s) => s.history)
  const endSummary = useStore((s) => s.endSummary)

  const startWork = useStore((s) => s.startWork)
  const toggleSlack = useStore((s) => s.toggleSlack)
  const endWork = useStore((s) => s.endWork)
  const reset = useStore((s) => s.reset)

  // 已结算时直接用 endSummary 冻结数据，不再用实时 now 重算（修复金额继续跳）
  const d = useMemo<Derived>(() => {
    if (status === 'ended' && endSummary) {
      return {
        elapsedSec: endSummary.elapsedSec,
        paidSec: endSummary.workSec,
        slackSec: endSummary.slackSec,
        overtimeSec: endSummary.overtimeSec,
        earned: endSummary.earned,
        overtimeEarned: endSummary.overtimeEarned,
        whitePicked: endSummary.whitePicked,
        slackRatio: endSummary.slackRatio,
        realtimeRate: baseHourly(config),
      }
    }
    return computeDerived(startTimestamp, slackSec, agreedOvertime, now, config)
  }, [status, endSummary, agreedOvertime, startTimestamp, slackSec, now, config])

  // 本月累计由历史记录实时派生
  const monthlyTotal = useMemo(() => {
    const n = new Date()
    return getMonthTotal(history, n.getFullYear(), n.getMonth() + 1)
  }, [history])

  // 全部时间累计（目标储蓄用，跨月不重置）
  const allTimeTotal = useMemo(() => getAllTimeTotal(history), [history])

  const st = STATUS_STYLE[status]
  const today = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })

  return (
    <div className="home">
      <div className="home-head">
        <div className="date">{today}</div>
        <div className="status-chip" style={{ background: st.bg, color: st.fg }}>
          <span className="status-dot" style={{ background: st.dot }} />
          {st.text(d, config)}
        </div>
      </div>

      <div className="hero">
        <AnimatedMoney className="hero-num" value={d.earned} currency={config.currency} />
        <div className="hero-sub">
          {status === 'ended'
            ? '今日已结算，数字已冻结'
            : (
              <>
                实时时薪 <b>{money(d.realtimeRate, config.currency)}</b> / 小时
              </>
            )}
        </div>
      </div>

      <div className="controls">
        {status === 'idle' && (
          <button className="btn btn-gold" onClick={startWork}>
            开始今日工作
          </button>
        )}
        {status !== 'idle' && status !== 'ended' && (
          <>
            <button className="btn btn-outline" onClick={toggleSlack}>
              {status === 'slacking' ? '回来搬砖' : '摸鱼一下'}
            </button>
            <button className="btn btn-white" onClick={endWork}>
              结束今日工作
            </button>
          </>
        )}
        {status === 'ended' && (
          <>
            <button
              className="btn btn-outline"
              onClick={() => useStore.setState({ modal: 'detail' })}
            >
              查看今日明细
            </button>
            <button
              className="btn btn-gold"
              onClick={() => {
                reset()
                startWork()
              }}
            >
              再干一天
            </button>
          </>
        )}
      </div>

      <div className="cards">
        <div className="card">
          <div className="card-label">本月累计</div>
          <div className="card-val gold">{money(monthlyTotal, config.currency)}</div>
        </div>
        <div className="card">
          <div className="card-label">今日工时</div>
          <div className="card-val">{dur(d.elapsedSec)}</div>
        </div>
        <div className="card">
          <div className="card-label">实时时薪</div>
          <div className="card-val">{money(d.realtimeRate, config.currency)}</div>
        </div>
        <div className="card">
          <div className="card-label">摸鱼福利</div>
          <div className="card-val gold">{money(d.whitePicked, config.currency)}</div>
        </div>
      </div>

      {/* 目标进度卡 — 已攒 = 历史累计 + 当前实时收入（ended 时已写入 history 不重复加） */}
      {config.goalName && config.goalAmount > 0 && (() => {
        // 目标进度 = 全部历史累计 + 当前实时收入（ended 时已写入 history 不重复加）
        const goalSaved = status === 'ended' ? allTimeTotal : allTimeTotal + d.earned
        return (
          <GoalCard
            goalSaved={goalSaved}
            monthlyTotal={monthlyTotal}
            goalName={config.goalName}
            goalAmount={config.goalAmount}
            hourlyRate={baseHourly(config)}
            currency={config.currency}
          />
        )
      })()}
    </div>
  )
}
