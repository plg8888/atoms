import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { hydrateFromServer } from './lib/db'
import './index.css'

async function boot() {
  // 有本地 SQLite 服务就先把服务端数据合并进来；没有则直接走 IndexedDB
  try {
    await hydrateFromServer()
  } catch {
    /* 忽略：纯静态部署时没有服务端 */
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void boot()
