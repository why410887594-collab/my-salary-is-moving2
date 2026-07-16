import { useRef } from 'react'
import { toPng } from 'html-to-image'
import { useStore } from '../store'
import { computeDerived, getMonthTotal } from '../logic'
import { money, dur, C } from '../theme'

function savePng(node: HTMLElement | null, filename: string) {
  if (!node) return
  toPng(node, { pixelRatio: 2, backgroundColor: '#14100D' }).then((dataUrl) => {
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = filename
    a.click()
  })
}

function useDerived() {
  const now = useStore((s) => s.now)
  const slackSec = useStore((s) => s.slackSec)
  const agreedOvertime = useStore((s) => s.agreedOvertime)
  const startTimestamp = useStore((s) => s.startTimestamp)
  const config = useStore((s) => s.config)
  return computeDerived(startTimestamp, slackSec, agreedOvertime, now, config)
}

export function ShareCardToday() {
  const ref = useRef<HTMLDivElement>(null)
  const d = useDerived()
  const config = useStore((s) => s.config)
  const history = useStore((s) => s.history)
  const n = new Date()
  const monthlyTotal = getMonthTotal(history, n.getFullYear(), n.getMonth() + 1)
  return (
    <div className="share-card">
      <div className="share-inner" ref={ref}>
        <span className="share-tag">今日战报</span>
        <div className="share-amt">{money(d.earned, config.currency)}</div>
        <div className="share-cap">今天又是为老板打工（并偷偷赚钱）的一天</div>
        <div className="share-quad">
          <div className="sq">
            <div className="l">工作时长</div>
            <div className="v">{dur(d.elapsedSec)}</div>
          </div>
          <div className="sq">
            <div className="l">实时时薪</div>
            <div className="v">{money(d.realtimeRate, config.currency)}</div>
          </div>
          <div className="sq">
            <div className="l">摸鱼白嫖</div>
            <div className="v" style={{ color: C.green }}>
              {money(d.whitePicked, config.currency)}
            </div>
          </div>
          <div className="sq">
            <div className="l">本月累计</div>
            <div className="v">{money(monthlyTotal, config.currency)}</div>
          </div>
        </div>
        <div className="share-foot">我的工资在跳动 · 摸鱼也算钱</div>
      </div>
      <button className="btn btn-gold save-btn" onClick={() => savePng(ref.current, '今日战报.png')}>
        保存图片
      </button>
    </div>
  )
}

export function ShareCardMonth() {
  const ref = useRef<HTMLDivElement>(null)
  const history = useStore((s) => s.history)
  const config = useStore((s) => s.config)
  const n = new Date()
  const monthlyTotal = getMonthTotal(history, n.getFullYear(), n.getMonth() + 1)
  const level = Math.min(99, Math.floor(monthlyTotal / 300) + 1)
  const weeks = [642, 756, 534, 915]
  const max = Math.max(...weeks)
  return (
    <div className="share-card">
      <div className="share-inner" ref={ref}>
        <span className="share-tag">月度报告</span>
        <div className="share-amt sm">{money(monthlyTotal, config.currency)}</div>
        <div className="share-cap">
          <span className="badge" style={{ marginRight: 6 }}>↑ 12.4%</span>
          比上月多赚了，继续保持！
        </div>
        <div className="bars" style={{ marginTop: 16 }}>
          {weeks.map((w, i) => (
            <div className="bar-col" key={i}>
              <div
                className="bar"
                style={{ height: `${(w / max) * 120}px`, background: i === 3 ? C.gold : undefined }}
              />
              <div className="bar-label">第{i + 1}周</div>
            </div>
          ))}
        </div>
        <div className="bottom-row" style={{ marginTop: 16 }}>
          <div className="lv-card" style={{ width: 'auto', flex: 1 }}>
            <div className="lv-icon">LV{level}</div>
            <div>
              <div className="lv-title">熟练工</div>
              <div className="lv-sub">本月工作时长 TOP 5%</div>
            </div>
          </div>
        </div>
        <div className="share-foot">我的工资在跳动 · 越搬越有钱</div>
      </div>
      <button className="btn btn-gold save-btn" onClick={() => savePng(ref.current, '月度报告.png')}>
        保存图片
      </button>
    </div>
  )
}

export function ShareCardFun() {
  const ref = useRef<HTMLDivElement>(null)
  const d = useDerived()
  const config = useStore((s) => s.config)
  return (
    <div className="share-card">
      <div className="share-inner" ref={ref}>
        <span className="share-tag">搞笑版</span>
        <div className="day-free">今天我又白嫖了老板</div>
        <div className="free-big">{money(d.whitePicked, config.currency)}</div>
        <div className="share-cap" style={{ marginTop: 12 }}>
          距离财务自由还差 {money(9999991.76 - d.whitePicked, config.currency)}
        </div>
        <div className="share-foot">我的工资在跳动 · 摸鱼是打工人的浪漫</div>
      </div>
      <button className="btn btn-gold save-btn" onClick={() => savePng(ref.current, '白嫖战报.png')}>
        保存图片
      </button>
    </div>
  )
}
