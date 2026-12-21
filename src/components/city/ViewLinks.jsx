// The three big buttons at the top of the city page. They are links, because
// every view has its own address.
export function ViewLinks({ views, currentView }) {
  return (
    <nav className="view-links" aria-label="Views">
      {views.map((view) => (
        <a
          key={view.id}
          href={`#city/${view.id}`}
          aria-current={view === currentView ? 'page' : undefined}
        >
          <view.Picture />
          <span>
            <strong>{view.name}</strong>
            <span className="view-text">{view.text}</span>
          </span>
        </a>
      ))}
    </nav>
  )
}

// At the end of a view: a question that the next view answers.
export function NextView({ question, view, children }) {
  return (
    <p className="next-view">
      {question}
      <a href={`#city/${view}`} onClick={() => window.scrollTo(0, 0)}>
        {children}
      </a>
    </p>
  )
}

// Small previews of what you will see, in the same colors as the real thing.

export function RushHourPicture() {
  const bars = ['flows', 'slow', 'jam', 'slow', 'slow', 'jam', 'jam', 'flows']
  const heights = [6, 14, 24, 15, 16, 28, 25, 9]
  return (
    <Picture>
      {bars.map((color, index) => (
        <rect
          key={index}
          x={5 + index * 5}
          y={33 - heights[index]}
          width="4"
          height={heights[index]}
          fill={`var(--${color})`}
        />
      ))}
    </Picture>
  )
}

export function OneAlgorithmPicture() {
  return (
    <Picture>
      <circle cx="19" cy="18" r="14" fill="var(--explored)" />
      <path
        d="M19 18 L25 11 L32 20 L40 15"
        fill="none"
        stroke="var(--path)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="19" cy="18" r="4" fill="var(--ink)" />
      <circle cx="41" cy="15" r="4" fill="var(--ink)" />
    </Picture>
  )
}

export function RacePicture() {
  return (
    <Picture>
      <rect x="6" y="6" width="37" height="6" fill="var(--explored)" />
      <rect x="6" y="15" width="25" height="6" fill="var(--explored)" />
      <rect x="6" y="24" width="3" height="6" fill="var(--explored)" />
      <path d="M5 3 V33" stroke="var(--ink)" strokeWidth="2" />
    </Picture>
  )
}

function Picture({ children }) {
  return (
    <svg className="view-picture" viewBox="0 0 48 36" aria-hidden="true">
      {children}
    </svg>
  )
}
