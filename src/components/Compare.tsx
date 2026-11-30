import type { ReactNode } from 'react'

type Props = {
  head: ReactNode[]
  rows: ReactNode[][]
  dense?: boolean
}

/** Simple comparison table: first column is the row label. */
export function Compare({ head, rows, dense }: Props) {
  return (
    <table className={`compare ${dense ? 'dense' : ''}`}>
      <thead>
        <tr>
          {head.map((h, i) => (
            <th key={i}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (j === 0 ? <th key={j}>{c}</th> : <td key={j}>{c}</td>))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
