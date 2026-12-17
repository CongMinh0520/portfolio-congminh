export const DEFAULT_LOCALE = 'en'
export const LOCALES = ['en', 'vi']
export const isLocale = value => LOCALES.includes(value)

export function splitLocale(path) {
  const match = path.match(/^\/(en|vi)(?=\/|[?#]|$)/)
  if (!match) return { lang: null, path }
  const rest = path.slice(match[0].length)
  return { lang: match[1], path: rest.startsWith('/') ? rest : '/' + rest }
}

export function localePath(lang, path = '/') {
  const bare = splitLocale(path).path
  return `/${lang}${bare.replace(/^\/(?=[?#]|$)/, '')}`
}
