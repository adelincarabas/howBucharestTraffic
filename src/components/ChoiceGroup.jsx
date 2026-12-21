// A row of options where exactly one is selected.
// Used for the algorithm, the drawing tool, the board size and the speed.
//
// These are normal radio inputs, so keyboard arrows and screen readers work.
export function ChoiceGroup({ label, options, value, onChange }) {
  return (
    <div className="choice-group" role="radiogroup" aria-label={label}>
      <span className="group-label">{label}</span>
      <div className="choices">
        {options.map((option) => (
          <label key={option.id} className="choice">
            <input
              type="radio"
              name={label}
              checked={option.id === value}
              onChange={() => onChange(option.id)}
            />
            {option.swatch && <span className={`swatch ${option.swatch}`} />}
            {option.name}
          </label>
        ))}
      </div>
    </div>
  )
}
