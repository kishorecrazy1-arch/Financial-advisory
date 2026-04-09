import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <header className="site-header">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden />
          <div>
            <div className="brand-title">Advisory Intelligence</div>
            <div className="brand-sub">Your firm name · CFO advisory</div>
          </div>
        </Link>
      </header>
      <main className="site-main">{children}</main>
    </div>
  )
}
