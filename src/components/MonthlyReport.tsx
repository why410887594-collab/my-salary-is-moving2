import { useMemo } from 'react'
import { useStore } from '../store'
import { getMonthTotal, getMonthRecords, getWeekSums } from '../logic'
import { money, dur, C } from '../theme'
import { ShareCardToday, ShareCardMonth, ShareCardFun } from './ShareCards'

export default function MonthlyReport() {
  const history = useStore((s) => s.history)
  const config = useStore((s) => s.config)
  const endSummary = useStore((s) => s.endSummary)
  const status = useStore((s) => s.status)

  const n = new Date()
  const yr = n.getFullYear()
  const mo = n.getMonth() + 1

  const monthTotal = useMemo(() => getMonthTotal(history, yr, mo), [history, yr, mo])
  const monthRecs = useMemo(() => getMonthRecords(history, yr, mo), [history, yr, mo])
  const weeks = useMemo(() => getWeekSums(history, yr, mo), [history, yr, mo])
  const max = Math.max(1, ...weeks)

  const workDays = monthRecs.length
  const totalSec = monthRecs.reduce((a, r) => a + r.workSec, 0)
  const slackSec = monthRecs.reduce((a, r) => a + r.slackSec, 0)
  const whiteTotal = monthRecs.reduce((a, r) => a + r.whitePicked, 0)

  // 今日实时：已结算用 endSummary，未结算用 0（月报侧重月度累计）
  const todayEarned =
    status === 'ended' && endSummary ? endSummary.earned : 0

  const level = Math.min(99, Math.floor(monthTotal / 300) + 1)

  return (
    <div className="monthly">
      <div className="m-head">
        <div className="m-title">月度报告</div>
        <div className="m-sel">
          {n.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' })}
        </div>
      </div>

      <div className="m-hero">
        <div className="m-num">{money(monthTotal, config.currency)}</div>
        <div className="badge">↑ 本月累计</div>
      </div>
      <div className="m-sub">已记录 {workDays} 个工作日，继续保持！</div>

      <div className="m-cards">
        <div className="card">
          <div className="card-label">工作天数</div>
          <div className="card-val">{workDays} 天</div>
        </div>
        <div className="card">
          <div className="card-label">总工时</div>
          <div className="card-val">{dur(totalSec)}</div>
        </div>
        <div className="card">
          <div className="card-label">摸鱼白嫖</div>
          <div className="card-val gold">{money(whiteTotal, config.currency)}</div>
        </div>
        <div className="card">
          <div className="card-label">今日已赚</div>
          <div className="card-val">{money(todayEarned, config.currency)}</div>
        </div>
      </div>

      <div className="m-chart">
        <div className="m-chart-title">周收入趋势</div>
        <div className="bars">
          {weeks.map((w, i) => (
            <div className="bar-col" key={i}>
              <div
                className="bar"
                style={{
                  height: `${(w / max) * 140}px`,
                  background: i === weeks.length - 1 ? `linear-gradient(180deg, ${C.gold}, ${C.goldDark})` : undefined,
                }}
              />
              <div className="bar-label">第{i + 1}周 ¥{Math.round(w)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="bottom-row">
        <div className="lv-card">
          <div className="lv-icon">LV{level}</div>
          <div>
            <div className="lv-title">熟练工</div>
            <div className="lv-sub">本月累计 {money(monthTotal, config.currency)}</div>
          </div>
        </div>
        <div className="ach">
          <div className="ach-item green">🐟 摸鱼达人</div>
          <div className="ach-item red">⚡ 加班战士</div>
          <div className="ach-item gold">⭐ 全勤之星</div>
        </div>
      </div>

      <div className="share-section">
        <div className="m-chart-title">小红书分享卡（点击保存图片）</div>
        <div className="share-grid">
          <ShareCardToday />
          <ShareCardMonth />
          <ShareCardFun />
        </div>
      </div>
    </div>
  )
}
