import { useEffect } from 'react'
import { useStore } from './store'
import Home from './components/Home'
import Settings from './components/Settings'
import MonthlyReport from './components/MonthlyReport'
import Calendar from './components/Calendar'
import { DetailModal, ReminderModal, ComfortModal, MilestoneModal, CloseConfirmModal } from './components/modals'

declare global {
  interface Window {
    api?: {
      min?: () => void
      close?: () => void
      toggleTop?: () => void
      confirmClose?: () => void
      minimizeToTray?: () => void
      saveAndClose?: (data: { config: unknown; history: unknown }) => void
      loadBackup?: () => Promise<{ config?: unknown; history?: unknown } | null>
      clearBackup?: () => void
      onTopChange?: (cb: (v: boolean) => void) => void
      onBeforeClose?: (cb: () => void) => void
    }
  }
}

const TABS: { key: 'home' | 'settings' | 'monthly' | 'calendar'; label: string }[] = [
  { key: 'home', label: '首页' },
  { key: 'calendar', label: '日历' },
  { key: 'monthly', label: '月报' },
  { key: 'settings', label: '设置' },
]

export default function App() {
  const view = useStore((s) => s.view)
  const modal = useStore((s) => s.modal)
  const tick = useStore((s) => s.tick)
  const setModal = (m: typeof modal) => useStore.setState({ modal: m })

  useEffect(() => {
    const id = setInterval(() => tick(), 1000)
    return () => clearInterval(id)
  }, [tick])

  // 启动时用主进程磁盘备份补全可能丢失的 history（localStorage 在退出时可能未及时落盘）
  useEffect(() => {
    window.api?.loadBackup?.().then((data) => {
      if (data && data.history) useStore.getState().applyBackup(data as { history: Record<string, never> })
    })
  }, [])

  // 监听主进程发来的关闭请求（用户按了 X）
  useEffect(() => {
    window.api?.onBeforeClose?.(() => {
      // 如果正在工作中，弹出确认；否则直接后台隐藏
      const status = useStore.getState().status
      if (status === 'working' || status === 'slacking' || status === 'overtime') {
        useStore.setState({ showCloseConfirm: true, modal: 'closeConfirm' })
      } else {
        window.api?.minimizeToTray?.()
      }
    })
  }, [])

  return (
    <div className="app">
      <div className="titlebar">
        <div className="app-name">我的工资在跳动</div>
        <div className="right">
          <div className="tabs">
            {TABS.map((t) => (
              <button
                key={t.key}
                className={`tab ${view === t.key ? 'active' : ''}`}
                onClick={() => useStore.getState().setView(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="win-btns">
            <button className="win-btn" onClick={() => window.api?.min?.()}>
              —
            </button>
            <button className="win-btn close" onClick={() => window.api?.close?.()}>
              ×
            </button>
          </div>
        </div>
      </div>

      <div className="content">
        {view === 'home' && <Home />}
        {view === 'calendar' && <Calendar />}
        {view === 'monthly' && <MonthlyReport />}
        {view === 'settings' && <Settings />}
      </div>

      {modal === 'detail' && <DetailModal />}
      {modal === 'ten' && <ReminderModal variant="ten" />}
      {modal === 'five' && <ReminderModal variant="five" />}
      {modal === 'comfort' && <ComfortModal />}
      {modal === 'milestone' && <MilestoneModal />}
      {modal === 'closeConfirm' && <CloseConfirmModal />}
    </div>
  )
}
