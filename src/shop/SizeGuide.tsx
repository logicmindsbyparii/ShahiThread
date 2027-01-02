import { useState } from 'react'
import { charts } from '../data/sizes'

const quarter = (n: number) => `${Math.floor(n)}${{ 0.25: '¼', 0.5: '½', 0.75: '¾' }[n % 1] ?? ''}`

/** Measurements for one product, with the chosen size marked. */
export function SizeGuide({ product, size }: { product: string; size?: string }) {
  const [cm, setCm] = useState(false)
  return (
    <div id="size-guide" className="size-guide">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-shahi">Measured on the garment</p>
        <div role="group" aria-label="Units" className="units">
          <button type="button" aria-pressed={!cm} onClick={() => setCm(false)}>Inches</button>
          <button type="button" aria-pressed={cm} onClick={() => setCm(true)}>cm</button>
        </div>
      </div>
      {charts[product]!.map((c) => (
        <table key={c.title}>
          <caption>{c.title}</caption>
          <thead><tr><th scope="col">Size</th>{c.columns.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>
            {Object.entries(c.rows).map(([name, row]) => (
              <tr key={name} aria-current={name === size || undefined}>
                <th scope="row">{name}</th>
                {row.map((n, i) => <td key={i}>{cm ? Math.round(n * 2.54) : quarter(n)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      ))}
      <p className="mt-4">Chest, waist and hip are all the way round. To choose, measure a piece that fits you well and pick the closest size. Between two sizes, take the larger one.</p>
    </div>
  )
}
