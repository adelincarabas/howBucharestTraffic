import { ThemeButton } from './ThemeButton.jsx'

export function Menu({ pages, currentPage, theme, onSwitchTheme }) {
  return (
    <nav className="menu" aria-label="Pages">
      <span className="site-name">Pathfinding notebook</span>
      <ul>
        {pages.map((page) => (
          <li key={page.id}>
            <a
              href={`#${page.id}`}
              aria-current={page === currentPage ? 'page' : undefined}
            >
              {page.name}
            </a>
          </li>
        ))}
      </ul>
      <ThemeButton theme={theme} onClick={onSwitchTheme} />
    </nav>
  )
}
