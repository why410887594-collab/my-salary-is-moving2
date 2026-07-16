import { useEffect, useState, useMemo } from 'react'
import { useStore } from '../store'
import { money, dur, C } from '../theme'

export function DetailModal() {
  const endSummary = useStore((s) => s.endSummary)
  const closeModal = useStore((s) => s.closeModal)
  const reset = useStore((s) => s.reset)
  const startWork = useStore((s) => s.startWork)
  if (!endSummary) return null

  const restart = () => {
    reset()
    startWork()
  }

  return (
    <div className="mask">
      <div className="modal">
        <div className="modal-title">今日明细</div>
        <div className="modal-sub">{endSummary.date}</div>

        <div className="m-stats">
          <div className="m-stat">
            <span className="k">工作时长</span>
            <span className="v">{dur(endSummary.elapsedSec)}</span>
          </div>
          <div className="m-stat">
            <span className="k">认真工作</span>
            <span className="v">{dur(endSummary.workSec)}</span>
          </div>
          <div className="m-stat">
            <span className="k">摸鱼时长</span>
            <span className="v">{dur(endSummary.slackSec)}</span>
          </div>
          <div className="m-stat" style={{ background: 'rgba(232,194,104,0.10)' }}>
            <span className="k" style={{ color: C.gold }}>今日赚到</span>
            <span className="v" style={{ color: C.gold }}>{money(endSummary.earned)}</span>
          </div>
          <div className="m-stat" style={{ background: 'rgba(125,217,166,0.10)' }}>
            <span className="k" style={{ color: C.green }}>摸鱼白嫖</span>
            <span className="v" style={{ color: C.green }}>{money(endSummary.whitePicked)}</span>
          </div>
        </div>

        <div className="bar-track">
          <div
            className="bar-fill"
            style={{ width: `${Math.min(100, endSummary.slackRatio * 100)}%` }}
          />
        </div>
        <div className="modal-sub" style={{ marginTop: 4 }}>
          摸鱼占今日 {Math.round(endSummary.slackRatio * 100)}%
        </div>

        <div className="banner">恭喜您薅到了 {money(endSummary.whitePicked)}</div>

        {endSummary.overtimeSec > 0 && (
          <div className="m-stat" style={{ marginTop: 14 }}>
            <span className="k">加班时长</span>
            <span className="v" style={{ color: C.gold }}>
              {dur(endSummary.overtimeSec)} · {money(endSummary.overtimeEarned)}
            </span>
          </div>
        )}

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={restart}>
            重新开始
          </button>
          <button className="btn btn-gold" onClick={closeModal}>
            完成
          </button>
        </div>
      </div>
    </div>
  )
}

export function ReminderModal({ variant }: { variant: 'ten' | 'five' }) {
  const continueOvertime = useStore((s) => s.continueOvertime)
  const clockOut = useStore((s) => s.clockOut)
  const isFive = variant === 'five'

  return (
    <div className="mask">
      <div className="modal">
        <div className="modal-title" style={{ color: isFive ? C.red : C.gold }}>
          {isFive ? '真的要下班了！' : '还有 10 分钟下班'}
        </div>
        <div className="modal-sub">
          {isFive
            ? '距离标准下班只剩 5 分钟，要不要再撑一会儿？'
            : '距离标准下班还有 10 分钟，是否准备收工？'}
        </div>

        <div className="modal-hero" style={{ color: isFive ? C.red : C.gold }}>
          {isFive ? '5 min' : '10 min'}
        </div>

        <div className="modal-actions">
          {isFive ? (
            <>
              <button className="btn btn-gold" onClick={clockOut}>
                下班！立刻！马上！
              </button>
              <button className="btn btn-outline" onClick={continueOvertime}>
                再撑会儿
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-outline" onClick={clockOut}>
                准时收工
              </button>
              <button className="btn btn-gold" onClick={continueOvertime}>
                继续加班
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function ComfortModal() {
  const closeModal = useStore((s) => s.closeModal)
  return (
    <div className="mask">
      <div className="modal" style={{ borderColor: 'rgba(125,217,166,0.4)' }}>
        <div className="modal-title">加班费 = 0 也没关系</div>
        <div className="comfort-face">(づ｡◕‿‿◕｡)づ</div>
        <div className="modal-sub">辛苦了，你已经很棒了</div>
        <div className="tip">
          今天你摸鱼也顺便「白嫖」了老板一笔 —— 钱没赚到，快乐赚到了。
          下次记得把加班时薪填上，咱不白干。
        </div>
        <div className="modal-actions">
          <button className="btn btn-gold" onClick={closeModal}>
            辛苦了，我懂你
          </button>
        </div>
      </div>
    </div>
  )
}

// ===== 里程碑庆祝弹窗 =====
function CelebrationParticles() {
  const [particles] = useState(() =>
    Array.from({ length: 30 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.8,
      size: 4 + Math.random() * 10,
      emoji: ['✨', '💰', '🎉', '⭐', '🪙'][Math.floor(Math.random() * 5)],
    }))
  )
  return (
    <div className="celebration-layer">
      {particles.map((p) => (
        <span
          key={p.id}
          className="particle"
          style={{
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            fontSize: p.size,
          }}
        >
          {p.emoji}
        </span>
      ))}
    </div>
  )
}

export function MilestoneModal() {
  const currentMilestone = useStore((s) => s.currentMilestone)
  const closeModal = useStore((s) => s.closeModal)
  const earned = useStore((s) => {
    const st = useStore.getState()
    if (st.status === 'ended' && st.endSummary) return st.endSummary.earned
    const d = st.getDerived()
    return d.earned
  })

  // 根据金额选文案和等级
  const { label, sub } = useMemo(() => {
    const amt = currentMilestone ?? 0
    if (amt >= 10000) return { label: '万元俱乐部', sub: '大佬，请收下我的膝盖' }
    if (amt >= 5000) return { label: '半万达成', sub: '离目标又近了一大步' }
    if (amt >= 3000) return { label: '三千大关', sub: '稳扎稳打，继续加油' }
    if (amt >= 1000) return { label: '千元里程碑', sub: '第一个千元，值得庆祝' }
    if (amt >= 100) return { label: '百元小目标', sub: '好的开始，保持节奏' }
    return { label: '首金入袋', sub: '第一桶金到手啦' }
  }, [currentMilestone])

  useEffect(() => {
    // 自动播放音效（可选：后续可接 audio）
  }, [])

  return (
    <div className="mask" style={{ background: 'rgba(0,0,0,0.65)' }}>
      <CelebrationParticles />
      <div className="modal milestone-modal">
        <div className="milestone-badge">{label}</div>
        <div className="milestone-amt">{money(currentMilestone ?? 0)}</div>
        <div className="modal-sub" style={{ fontSize: 15 }}>{sub}</div>
        <div className="modal-sub" style={{ marginTop: 4, color: C.text2 }}>
          今日累计已赚 {money(earned)}
        </div>

        {/* 等级星星 */}
        <div className="milestone-stars">
          {(currentMilestone ?? 0) >= 10000 && <span className="star gold">★★★</span>}
          {(currentMilestone ?? 0) >= 5000 && <span className="star">★★</span>}
          {(currentMilestone ?? 0) >= 1000 && <span className="star">★</span>}
        </div>

        <div className="modal-actions">
          <button className="btn btn-gold" onClick={closeModal}>
            太爽了，继续搬砖
          </button>
        </div>
      </div>
    </div>
  )
}

// ===== 关闭确认弹窗 =====
export function CloseConfirmModal() {
  const cancelQuit = useStore((s) => s.cancelQuit)
  const emergencySave = useStore((s) => s.emergencySave)
  const status = useStore((s) => s.status)
  const config = useStore((s) => s.config)

  const handleBackground = () => {
    window.api?.minimizeToTray?.()
    cancelQuit()
  }

  const handleClose = () => {
    // 关闭前先保存当前工作进度到 history，防止数据丢失
    emergencySave()
    // 把 config + 最新 history 发给主进程，由主进程同步写盘后再真正退出
    // （不依赖 Electron localStorage 在退出时的落盘时机，确保重启后数据还在）
    const s = useStore.getState()
    window.api?.saveAndClose?.({ config: s.config, history: s.history })
  }

  const statusText =
    status === 'slacking' ? '摸鱼中' :
    status === 'overtime' ? '加班中' : '工作中'

  return (
    <div className="mask">
      <div className="modal close-confirm-modal">
        <div className="close-icon">🛑</div>
        <div className="modal-title" style={{ marginTop: 12 }}>确定要关闭吗？</div>
        <div className="modal-sub">
          你当前{statusText}，关闭后今日数据会保留，
          但实时跳动将暂停。
        </div>

        <div className="modal-actions" style={{ flexDirection: 'column', gap: 10, marginTop: 20 }}>
          <button className="btn btn-outline" onClick={handleBackground} style={{ width: '100%' }}>
            后台继续运行（最小化到托盘）
          </button>
          <button className="btn btn-gold" onClick={handleClose} style={{ width: '100%', background: C.red }}>
            直接关闭软件
          </button>
        </div>
      </div>
    </div>
  )
}
