const ITEMS = [
  { swatch: 'current', name: 'Current' },
  { swatch: 'to-explore', name: 'To explore' },
  { swatch: 'explored', name: 'Explored' },
  { swatch: 'path', name: 'Path' },
]

export function Legend() {
  return (
    <ul className="legend">
      {ITEMS.map(({ swatch, name }) => (
        <li key={name}>
          <span className={`swatch ${swatch}`} /> {name}
        </li>
      ))}
    </ul>
  )
}
