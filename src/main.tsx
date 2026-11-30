import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Prism } from 'prism-react-renderer'
import './styles.css'

// prism-react-renderer's bundled Prism has no Java grammar; register it before first render.
;(globalThis as unknown as { Prism: typeof Prism }).Prism = Prism

async function start() {
  await import('prismjs/components/prism-java')
  const { default: App } = await import('./App.tsx')
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

start()
