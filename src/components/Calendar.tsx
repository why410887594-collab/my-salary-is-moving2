import { useState } from 'react'
import { useStore } from '../store'
import { money, dur, C } from '../theme'

const WEEK = ['日', '一', '二', '三', '四', '五', '六']
const pad = (n: number) => String(n).padStart(2, '0')

export default function Calendar() {
  const history = useStore((s) => s.history)
  const config = useStore((s) => s.config)

  const today = new Date()
  const [yr, setYr] = useState(today.getFullYear())
  const [mo, setMo] = useState(today.getMonth() + 1) // 1-12
  const [sel, setSel] = useState<string | null>(null)

  const first = new Date(yr, mo - 1, 1)
  const startWeekday = first.getDay()
  const daysInMonth = new Date(yr, mo, 0).getDate()

  const cells: (number | null)[] = []
  for (let i = 0; i < startWeekday; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)

  const keyOf = (d: number) => `${yr}-${pad(mo)}-${pad(d)}`
  const todayKey = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`

  const prev = () => {
    if (mo === 1) {
      setYr(yr - 1)
      setMo(12)
    } else setMo(mo - 1)
  }
  const next = () => {
    if (mo === 12) {
      setYr(yr + 1)
      setMo(1)
    } else setMo(mo + 1)
  }

  const selRec = sel ? history[sel] : null

  return (
    <div className="cal">
      <div className="cal-head">
        <button className="cal-nav" onClick={prev}>
          ‹
        </button>
        <div className="cal-title">
          {yr} 年 {mo} 月
        </div>
        <button className="cal-nav" onClick={next}>
          ›
        </button>
      </div>

      <div className="cal-grid cal-week">
        {WEEK.map((w) => (
          <div key={w} className="cal-wd">
            {w}
          </div>
        ))}
      </div>

      <div className="cal-grid">
        {cells.map((d, i) => {
          if (d == null) return <div key={i} className="cal-cell empty" />
          const k = keyOf(d)
          const rec = history[k]
          const isToday = k === todayKey
          const isSel = k === sel
          return (
            <button
              key={i}
              className={`cal-cell ${rec ? 'has' : ''} ${isToday ? 'today' : ''} ${
                isSel ? 'sel' : ''
              }`}
              onClick={() => setSel(rec ? k : null)}
            >
              <div className="cal-d">{d}</div>
              {rec && <div className="cal-amt">{money(rec.earned, config.currency)}</div>}
            </button>
          )
        })}
      </div>

      {selRec ? (
        <div className="cal-detail glass">
          <div className="cal-detail-date">{selRec.date}</div>
          <div className="cal-detail-row">
            <span>当日赚取</span>
            <b style={{ color: C.gold }}>{money(selRec.earned, config.currency)}</b>
          </div>
          <div className="cal-detail-row">
            <span>工作工时</span>
            <b>{dur(selRec.workSec)}</b>
          </div>
          <div className="cal-detail-row">
            <span>摸鱼时长</span>
            <b>{dur(selRec.slackSec)}</b>
          </div>
          <div className="cal-detail-row">
            <span>摸鱼白嫖</span>
            <b style={{ color: C.green }}>{money(selRec.whitePicked, config.currency)}</b>
          </div>
          {selRec.overtimeSec > 0 && (
            <div className="cal-detail-row">
              <span>加班</span>
              <b style={{ color: C.gold }}>
                {dur(selRec.overtimeSec)} · {money(selRec.overtimeEarned, config.currency)}
              </b>
            </div>
          )}
        </div>
      ) : (
        <div className="cal-empty glass">点击有数据的日期，查看当天明细</div>
      )}
    </div>
  )
}
