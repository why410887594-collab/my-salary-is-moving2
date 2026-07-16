import { useState } from 'react'
import { useStore, type Config } from '../store'
import { baseHourly } from '../logic'
import { money, C } from '../theme'

function Pill({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button className={`pill ${on ? 'on' : ''}`} onClick={onClick}>
      {on ? '开' : '关'}
    </button>
  )
}

export default function Settings() {
  const config = useStore((s) => s.config)
  const setConfig = useStore((s) => s.setConfig)
  const setView = useStore((s) => s.setView)
  const clearAllData = useStore((s) => s.clearAllData)
  const [draft, setDraft] = useState<Config>(config)
  // 清空数据二次确认
  const [showResetConfirm, setShowResetConfirm] = useState(false)

  const set = (p: Partial<Config>) => setDraft((d) => ({ ...d, ...p }))
  const save = () => {
    setConfig(draft)
    setView('home')
  }

  const hourEquiv = baseHourly(draft)

  // 里程碑编辑辅助（兜底为空数组，避免极端情况下 undefined 崩溃）
  const msList = draft.milestones ?? []
  const updateMilestone = (index: number, value: number) => {
    const ms = [...msList]
    ms[index] = value
    ms.sort((a, b) => a - b)
    set({ milestones: ms })
  }
  const addMilestone = () => {
    const ms = [...msList, 1000].sort((a, b) => a - b)
    set({ milestones: ms })
  }
  const removeMilestone = (index: number) => {
    const ms = msList.filter((_, i) => i !== index)
    set({ milestones: ms })
  }

  return (
    <div className="setting-wrap">
      <div className="setting-title">设置</div>

      <div className="group">
        <div className="group-title">工资计算</div>
        <div className="group-hint">
          按「月薪 ÷ (每月工作天数 × 每日标准工时)」自动折算时薪，加班时薪可单独设置
        </div>
        <div className="row">
          <span className="row-label">月薪（元/月）</span>
          <input
            className="num"
            type="number"
            value={draft.monthlySalary}
            onChange={(e) => set({ monthlySalary: Number(e.target.value) })}
          />
        </div>
        <div className="row">
          <span className="row-label">每月工作天数（天）</span>
          <input
            className="num"
            type="number"
            value={draft.workDays}
            onChange={(e) => set({ workDays: Number(e.target.value) })}
          />
        </div>
        <div className="row">
          <span className="row-label">加班时薪（元/小时）</span>
          <input
            className="num"
            type="number"
            value={draft.overtimeRate}
            onChange={(e) => set({ overtimeRate: Number(e.target.value) })}
          />
        </div>
        <div className="group-hint" style={{ marginTop: 2 }}>
          折合时薪 ≈ <b style={{ color: C.gold }}>{money(hourEquiv)}/h</b>
        </div>
      </div>

      <div className="group">
        <div className="group-title">工作时间</div>
        <div className="row">
          <span className="row-label">每日标准工时（小时）</span>
          <input
            className="num"
            type="number"
            step="0.5"
            value={draft.standardHours}
            onChange={(e) => set({ standardHours: Number(e.target.value) })}
          />
        </div>
        <div className="row">
          <span className="row-label">下班前提醒</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className={`pill ${draft.remind10 ? 'on' : ''}`}
              onClick={() => set({ remind10: !draft.remind10 })}
            >
              提前 10 分钟
            </button>
            <button
              className={`pill ${draft.remind5 ? 'on' : ''}`}
              onClick={() => set({ remind5: !draft.remind5 })}
            >
              提前 5 分钟
            </button>
          </div>
        </div>
      </div>

      {/* ===== 目标储蓄 ===== */}
      <div className="group">
        <div className="group-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          🎯 目标储蓄
        </div>
        <div className="group-hint">
          设置一个攒钱目标（比如买 iPhone、Switch），主页会显示进度和预计时间
        </div>
        <div className="row">
          <span className="row-label">目标名称</span>
          <input
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: C.text,
              fontSize: 15,
              width: 160,
              textAlign: 'right',
              fontFamily: 'inherit',
            }}
            placeholder="例：iPhone 17 Pro Max"
            value={draft.goalName}
            onChange={(e) => set({ goalName: e.target.value })}
          />
        </div>
        <div className="row">
          <span className="row-label">目标金额（元）</span>
          <input
            className="num"
            type="number"
            placeholder="0 = 不显示目标卡"
            value={draft.goalAmount || ''}
            onChange={(e) => set({ goalAmount: Number(e.target.value) || 0 })}
          />
        </div>
        {draft.goalName && draft.goalAmount > 0 && (
          <div className="group-hint" style={{ color: C.green }}>
            已开启！首页将显示「{draft.goalName}」的进度卡片
          </div>
        )}
      </div>

      {/* ===== 里程碑庆祝 ===== */}
      <div className="group">
        <div className="group-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          🎉 里程碑庆祝
        </div>
        <div className="group-hint">
          当今日赚到以下金额时，会弹出特效庆祝弹窗。可自定义金额，按升序排列。
        </div>
        {msList.map((m, i) => (
          <div key={i} className="row">
            <span className="row-label">里程碑 #{i + 1}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                className="num"
                type="number"
                value={m}
                onChange={(e) => updateMilestone(i, Number(e.target.value) || 0)}
              />
              <span style={{ color: C.text2, fontSize: 13 }}>元</span>
              <button
                className="milestone-rm"
                onClick={() => removeMilestone(i)}
                title="删除此里程碑"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
        <button className="btn btn-ghost" style={{ marginTop: 4 }} onClick={addMilestone}>
          + 添加里程碑
        </button>
      </div>

      <div className="group">
        <div className="group-title">显示偏好</div>
        <div className="row">
          <span className="row-label">货币符号</span>
          <input
            className="num"
            style={{ width: 60 }}
            value={draft.currency}
            onChange={(e) => set({ currency: e.target.value || '¥' })}
          />
        </div>
        <div className="row">
          <span className="row-label">数字跳动动画</span>
          <Pill on={draft.animation} onClick={() => set({ animation: !draft.animation })} />
        </div>
        <div className="row">
          <span className="row-label">摸鱼计入工资</span>
          <Pill
            on={draft.countSlacking}
            onClick={() => set({ countSlacking: !draft.countSlacking })}
          />
        </div>
        <div className="group-hint">
          摸鱼也算钱，状态栏会显示「摸鱼中 · 已白嫖 {money(hourEquiv * 30 * 60 / 3600, draft.currency)}」示例
        </div>
      </div>

      {/* ===== 危险操作 ===== */}
      <div className="group">
        <div className="group-title" style={{ color: C.red }}>危险操作</div>
        <div className="group-hint" style={{ color: C.text2 }}>
          以下操作不可恢复，请谨慎操作
        </div>
        {!showResetConfirm ? (
          <button
            className="btn"
            style={{
              width: '100%',
              background: 'transparent',
              border: `1px solid ${C.red}`,
              color: C.red,
              marginTop: 6,
            }}
            onClick={() => setShowResetConfirm(true)}
          >
            🗑 清空所有数据
          </button>
        ) : (
          <div style={{ marginTop: 8, textAlign: 'center' }}>
            <div style={{ color: C.red, fontSize: 14, marginBottom: 8 }}>
              确定要清空所有数据吗？包括设置、历史记录、目标等全部重置，此操作不可恢复！
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              <button
                className="btn btn-ghost"
                onClick={() => setShowResetConfirm(false)}
              >
                取消
              </button>
              <button
                className="btn"
                style={{ background: C.red, border: 'none', color: '#fff' }}
                onClick={() => { clearAllData(); setShowResetConfirm(false) }}
              >
                确认清空
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="btn-row">
        <button className="btn btn-ghost" onClick={() => setView('home')}>
          取消
        </button>
        <button className="btn btn-gold" onClick={save}>
          保存设置
        </button>
      </div>
    </div>
  )
}
