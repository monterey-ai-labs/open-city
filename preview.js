// This checkout serves a separate, temporary local city. No live account,
// analytics or database connection. The links open only on a visitor's click.
import { startCity } from './src/city/town.jsx'

const web = !matchMedia('(any-pointer: fine)').matches
startCity(document.querySelector('#town'), {
  count: () => {},
  apps: [
    {
      name: web ? 'ChatGPT' : 'Codex',
      web,
      link: (message) =>
        (web ? 'https://chatgpt.com/?prompt=' : 'codex://new?mode=codex&prompt=') +
        encodeURIComponent(message),
    },
    {
      name: 'Claude',
      web,
      link: (message) =>
        (web ? 'https://claude.ai/code?prompt=' : 'claude://code/new?q=') + encodeURIComponent(message),
    },
  ],
})
