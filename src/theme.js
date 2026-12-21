import { createContext, useContext, useState } from 'react'

// The colors of both themes are in index.css and city-page.css. The theme is
// written on the <html> element: <html data-theme="dark">.

export const ThemeContext = createContext('light')

// Returns 'light' or 'dark'. Only needed for things that CSS cannot reach, like
// the drawings on the map.
export function useTheme() {
  return useContext(ThemeContext)
}

// Used once, in App.jsx. The script in index.html has already set the theme you
// chose last time, before the page was visible.
export function useThemeSwitch() {
  const html = document.documentElement
  const [theme, setTheme] = useState(html.dataset.theme)

  function switchTheme() {
    const newTheme = theme === 'dark' ? 'light' : 'dark'
    html.dataset.theme = newTheme
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
  }

  return [theme, switchTheme]
}
