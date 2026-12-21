import { Menu } from './components/Menu.jsx'
import { CityPage } from './pages/CityPage.jsx'
import { ComingSoonPage } from './pages/ComingSoonPage.jsx'
import { LearnPage } from './pages/LearnPage.jsx'
import { useCurrentPage } from './pages/useCurrentPage.js'
import { ThemeContext, useThemeSwitch } from './theme.js'

// To add a page, add one line here. The menu updates by itself.
const PAGES = [
  { id: 'learn', name: 'Learn the algorithms', Page: LearnPage },
  { id: 'city', name: 'How is Google Maps so fast?', Page: CityPage },
  { id: 'soon', name: 'Coming soon', Page: ComingSoonPage },
]

const FIRST_PAGE_ID = 'city' // the page you see when you open the app

export default function App() {
  const currentPage = useCurrentPage(PAGES, FIRST_PAGE_ID)
  const [theme, switchTheme] = useThemeSwitch()

  return (
    <ThemeContext value={theme}>
      {/* React moves <title> to the <head> of the document by itself. */}
      <title>{`${currentPage.name} | Pathfinding notebook`}</title>
      <Menu
        pages={PAGES}
        currentPage={currentPage}
        theme={theme}
        onSwitchTheme={switchTheme}
      />
      <currentPage.Page />
    </ThemeContext>
  )
}
