import { ChoiceGroup } from './ChoiceGroup.jsx'

const TOOLS = [
  { id: 'wall', name: 'Wall', swatch: 'wall' },
  { id: 'mud', name: 'Mud (costs 5)', swatch: 'mud' },
  { id: 'empty', name: 'Eraser' },
]

const SIZES = [
  { id: 'small', name: 'Small, with numbers' },
  { id: 'large', name: 'Large' },
]

// `patterns` is a list of { name, create }, one for each button.
export function BoardTools({
  tool,
  onToolChange,
  size,
  onSizeChange,
  patterns,
  onPatternClick,
}) {
  return (
    <>
      <ChoiceGroup
        label="Board"
        options={SIZES}
        value={size}
        onChange={onSizeChange}
      />

      <ChoiceGroup
        label="Draw"
        options={TOOLS}
        value={tool}
        onChange={onToolChange}
      />

      <div className="choice-group">
        <span className="group-label">Fill</span>
        <div className="pattern-buttons">
          {patterns.map((pattern) => (
            <button
              key={pattern.name}
              onClick={() => onPatternClick(pattern.create)}
            >
              {pattern.name}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
