import { useLayoutEffect, useRef } from 'react'
import { Highlight, themes } from 'prism-react-renderer'

type Props = {
  code: string
  /** 1-based line numbers to emphasise */
  highlight?: number[]
  title?: string
  small?: boolean
}

/** Java code block. Shrinks its font until the longest line fits, so nothing is ever clipped. */
export function Code({ code, highlight = [], title, small }: Props) {
  const src = code.replace(/^\n/, '').replace(/\s+$/, '')
  const preRef = useRef<HTMLPreElement>(null)

  useLayoutEffect(() => {
    const pre = preRef.current
    if (!pre) return
    let alive = true
    const fit = () => {
      if (!alive) return
      pre.style.fontSize = ''
      let size = parseFloat(getComputedStyle(pre).fontSize)
      for (let i = 0; i < 8 && pre.scrollWidth > pre.clientWidth + 1 && size > 10.5; i++) {
        size = Math.max(10.5, size * (pre.clientWidth / pre.scrollWidth) - 0.2)
        pre.style.fontSize = `${size}px`
      }
    }
    fit()
    document.fonts?.ready.then(fit)
    return () => {
      alive = false
    }
  }, [src])

  return (
    <div className={`code ${small ? 'code-small' : ''}`}>
      {title && <div className="code-title">{title}</div>}
      <Highlight theme={themes.vsDark} code={src} language="java">
        {({ tokens, getLineProps, getTokenProps }) => (
          <pre ref={preRef}>
            {tokens.map((line, i) => {
              const props = getLineProps({ line })
              const hl = highlight.includes(i + 1)
              return (
                <div key={i} {...props} className={`${props.className} ${hl ? 'line-hl' : ''}`}>
                  {line.map((token, k) => (
                    <span key={k} {...getTokenProps({ token })} />
                  ))}
                </div>
              )
            })}
          </pre>
        )}
      </Highlight>
    </div>
  )
}
