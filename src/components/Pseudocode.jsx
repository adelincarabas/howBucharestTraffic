// Shows an algorithm in a few lines that are almost normal English.
//
// Every line is { text }, and can also have:
//   isKeyLine  the line that makes this algorithm special
//   isComment  not a step, but an explanation
//   colors     class names of small dots, to connect a line with the map
export function Pseudocode({ lines }) {
  return (
    <pre className="pseudocode">
      {lines.map(({ text, isKeyLine, isComment, colors = [] }, index) => (
        <code
          key={index}
          className={isKeyLine ? 'key-line' : isComment ? 'code-comment' : ''}
        >
          {text}
          {colors.map((color) => (
            <span key={color} className={`code-dot ${color}`} />
          ))}
        </code>
      ))}
    </pre>
  )
}
