export function ThemeButton({ theme, onClick }) {
  const isDark = theme === 'dark'
  const label = isDark ? 'Light theme' : 'Dark theme'
  return (
    <button className="theme-button" aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {isDark ? <Sun /> : <Moon />}
      </svg>
      <span>{label}</span>
    </button>
  )
}

function Moon() {
  return <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
}

function Sun() {
  return (
    <>
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
    </>
  )
}
