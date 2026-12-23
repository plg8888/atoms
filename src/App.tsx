import { lazy, Suspense, useEffect, useState } from 'react'
import ChatPanel from './components/ChatPanel'
import { IssueToast, PublishDialog, SettingsDialog, ShareDialog } from './components/Dialogs'
import PreviewPanel from './components/PreviewPanel'
import Sidebar from './components/Sidebar'
import { useWorkspace } from './hooks/useWorkspace'
import { useRoute } from './lib/router'
import { ACCENTS } from './types'
import {
  AnalyticsView,
  AutomationsView,
  DiscoverView,
  HomeView,
  ProjectsView,
  PublishedView,
  TemplatesView,
} from './views'
import Landing from './views/landing'

const VideoStudio = lazy(() => import('./studio/video'))
const GameStudio = lazy(() => import('./studio/game'))
const ImageStudio = lazy(() => import('./studio/image'))
const CreateStudio = lazy(() => import('./studio/create'))

type DialogKind = 'publish' | 'share' | null

export default function App() {
  const ws = useWorkspace()
  const { route, navigate } = useRoute()
  const [dialog, setDialog] = useState<DialogKind>(null)

  /* 主题色 */
  useEffect(() => {
    const a = ACCENTS[ws.settings.accent] ?? ACCENTS.atoms
    document.documentElement.style.setProperty('--primary-rgb', a.rgb)
  }, [ws.settings.accent])

  /* 路由 ↔ 当前项目 */
  useEffect(() => {
    if (route.name === 'project') {
      if (ws.activeId !== route.id) ws.openProject(route.id)
    } else if (route.name === 'app') {
      // 回首页即结束当前项目，避免下一次发送续写上一个项目
      if (ws.activeId) ws.goHome()
    } else if (route.name === 'projects') {
      if (ws.activeId) ws.goHome()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.name, route.name === 'project' ? route.id : ''])

  const currentNav =
    route.name === 'project' ? `project:${route.id}` : route.name

  if (route.name === 'landing') {
    return (
      <Landing
        onNavigate={navigate}
        onStart={(text) => {
          ws.goHome()
          if (!text) {
            navigate('/app')
            return
          }
          void ws.send(text).then((id) => {
            if (id) navigate(`/project/${id}`)
            else navigate('/app')
          })
        }}
      />
    )
  }

  if (
    route.name === 'video' ||
    route.name === 'game' ||
    route.name === 'image' ||
    route.name === 'create'
  ) {
    return (
      <Suspense
        fallback={
          <div className="grid h-full place-items-center bg-[#0d0d10] text-[12.5px] text-white/40">
            正在加载演示引擎…
          </div>
        }
      >
        {route.name === 'video' ? (
          <VideoStudio onExit={() => navigate('/')} />
        ) : route.name === 'game' ? (
          <GameStudio onExit={() => navigate('/')} />
        ) : route.name === 'image' ? (
          <ImageStudio onExit={() => navigate('/')} />
        ) : (
          <CreateStudio onExit={() => navigate('/')} />
        )}
      </Suspense>
    )
  }

  if (route.name === 'published') {
    return <PublishedView ws={ws} projectId={route.id} />
  }

  if (!ws.ready) {
    return (
      <div className="grid h-full place-items-center bg-canvas text-[12.5px] text-ink3">
        正在加载工作区…
      </div>
    )
  }

  const newProject = () => {
    ws.goHome()
    navigate('/app')
  }

  return (
    <div className="flex h-full overflow-hidden bg-canvas">
      <Sidebar ws={ws} current={currentNav} onNew={newProject} />

      <main className="flex min-w-0 flex-1">
        {route.name === 'project' ? (
          ws.activeId === route.id ? (
            <>
              <ChatPanel ws={ws} onPublish={() => setDialog('publish')} onShare={() => setDialog('share')} />
              <PreviewPanel ws={ws} onPublish={() => setDialog('publish')} onShare={() => setDialog('share')} />
            </>
          ) : (
            <div className="grid h-full w-full place-items-center text-[12.5px] text-ink3">
              正在打开项目…
            </div>
          )
        ) : route.name === 'projects' ? (
          <ProjectsView ws={ws} />
        ) : route.name === 'templates' ? (
          <TemplatesView ws={ws} />
        ) : route.name === 'discover' ? (
          <DiscoverView ws={ws} />
        ) : route.name === 'automations' ? (
          <AutomationsView ws={ws} />
        ) : route.name === 'analytics' ? (
          <AnalyticsView ws={ws} />
        ) : (
          <HomeView ws={ws} />
        )}
      </main>

      {ws.settingsOpen && <SettingsDialog ws={ws} onClose={() => ws.setSettingsOpen(false)} />}
      {dialog === 'publish' && <PublishDialog ws={ws} onClose={() => setDialog(null)} />}
      {dialog === 'share' && <ShareDialog ws={ws} onClose={() => setDialog(null)} />}
      {ws.issue && (
        <IssueToast
          issue={ws.issue}
          onResolve={() => {
            const title = ws.issue!.title
            ws.dismissIssue()
            void ws.send(`请排查并修复这个问题：${title}`)
          }}
          onDismiss={ws.dismissIssue}
          onDetails={() => {
            const id = ws.issue!.messageId
            ws.dismissIssue()
            navigate(`/project/${ws.activeId ?? ''}`)
            void id
          }}
        />
      )}
    </div>
  )
}
