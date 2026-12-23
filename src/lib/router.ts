import { useEffect, useState } from 'react'

export type Route =
  | { name: 'landing' }
  | { name: 'app' }
  | { name: 'projects' }
  | { name: 'templates' }
  | { name: 'discover' }
  | { name: 'automations' }
  | { name: 'analytics' }
  | { name: 'video' }
  | { name: 'game' }
  | { name: 'image' }
  | { name: 'create' }
  | { name: 'project'; id: string }
  | { name: 'published'; id: string }

function parse(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '')
  const [head, param] = clean.split('/')
  switch (head) {
    case 'app':
      return { name: 'app' }
    case 'projects':
      return { name: 'projects' }
    case 'templates':
      return { name: 'templates' }
    case 'discover':
      return { name: 'discover' }
    case 'automations':
      return { name: 'automations' }
    case 'analytics':
      return { name: 'analytics' }
    case 'video':
      return { name: 'video' }
    case 'game':
      return { name: 'game' }
    case 'image':
      return { name: 'image' }
    case 'create':
      return { name: 'create' }
    case 'p':
      return param ? { name: 'published', id: param } : { name: 'published', id: '' }
    case 'project':
      return param ? { name: 'project', id: param } : { name: 'app' }
    default:
      return { name: 'landing' }
  }
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash))

  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = (path: string) => {
    if (window.location.hash === `#${path}`) {
      setRoute(parse(`#${path}`))
      return
    }
    window.location.hash = path
  }

  return { route, navigate }
}
