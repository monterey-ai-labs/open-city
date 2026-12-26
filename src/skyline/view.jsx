import { render } from 'preact'
import { useLayoutEffect, useEffect, useState, useRef } from 'preact/hooks'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Expand,
  MapPin,
  Minus,
  Moon,
  Plus,
  Search,
  Share2,
  Star,
  Sun,
  Sunset,
  X,
} from 'lucide-preact'
import { getSkyline, ownerFrom, skylineFrom } from './data.js'
import { createSkyline } from './scene.js'
import { viewFrom, viewURL, publishedPath } from './links.js'
import ShareView from './share.jsx'
import sample from './sample.json'
import './view.css'

const demo = () => ({ ...skylineFrom(sample.owner, sample.repos), sample: true })
const gh = 'https://github.com/'
const lights = { day: Sun, sunset: Sunset, night: Moon }
const fmt = (v) => v.toLocaleString('en-US')
const lengthText = (v) => (v > 1024 ? fmt(Math.round(v / 102.4) / 10) + ' MB' : fmt(v) + ' KB')
const noKey = (e) => !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey && e.button === 0

function City({ map, active, pick, time, setTime }) {
  const ref = useRef()
  const view = useRef()
  const latest = useRef()
  latest.current = pick
  const [noCanvas, failed] = useState(false)
  useLayoutEffect(() => {
    try {
      view.current = createSkyline(ref.current, {
        lots: map.lots,
        active: active?.address ?? null,
        time,
        onSelect: (address) => latest.current(address),
      })
      return () => {
        view.current?.destroy()
        view.current = null
      }
    } catch {
      failed(true)
    }
  }, [map])
  useEffect(() => {
    view.current?.update({ time })
  }, [time])
  useEffect(() => {
    view.current?.update({ active: active?.address ?? null })
  }, [active?.address])
  return (
    <section class="land" aria-label="City map">
      {noCanvas ? (
        <p>Can’t draw this map in this browser. Pick a project from the list.</p>
      ) : (
        <>
          <canvas
            ref={ref}
            aria-label={'Public projects for ' + map.owner + '. Choose a building here or from the list.'}
          />
          <div class="light glass" aria-label="Time of day">
            {Object.entries(lights).map(([key, Icon]) => (
              <button
                key={key}
                type="button"
                aria-label={key}
                title={key}
                aria-pressed={time === key}
                onClick={() => setTime(key)}
              >
                <Icon size={18} />
              </button>
            ))}
          </div>
          <div class="zoom glass">
            <button type="button" aria-label="Zoom out" onClick={() => view.current?.zoom(0.78)}>
              <Minus size={17} />
            </button>
            <button
              type="button"
              aria-label="Fit city"
              onClick={() => {
                if (active) pick(null)
                view.current?.home()
              }}
            >
              <Expand size={16} />
            </button>
            <button type="button" aria-label="Zoom in" onClick={() => view.current?.zoom(1.3)}>
              <Plus size={17} />
            </button>
          </div>
        </>
      )}
      {active && (
        <div class="pin glass">
          <MapPin size={16} />
          <b>{active.name}</b>
          <button type="button" aria-label="Clear selection" onClick={() => pick(null)}>
            <X size={16} />
          </button>
        </div>
      )}
    </section>
  )
}

function Building({ active, owner, move }) {
  const full = owner + '/' + active.name
  return (
    <article>
      <div class="row">
        <h3>
          <a href={gh + full} target="_blank" rel="noreferrer">
            {active.name} <ArrowUpRight size={16} />
          </a>
        </h3>
        <div class="step">
          <button aria-label="Previous project" onClick={() => move(-1)}>
            <ChevronUp size={18} />
          </button>
          <button aria-label="Next project" onClick={() => move(1)}>
            <ChevronDown size={18} />
          </button>
        </div>
      </div>
      <p>
        {active.language || 'No primary language'} · {lengthText(active.sizeKB)} · <Star size={13} />{' '}
        {fmt(active.stars)} {active.fork ? '· Fork' : ''} {active.archived ? '· Archived' : ''}
      </p>
      <div class="buttons">
        {!active.archived && (
          <a href={'https://opentoken2.vercel.app/help#' + full} class="primary">
            Find an issue
            <ArrowRight size={16} />
          </a>
        )}
        {!active.archived && (
          <a href={'https://opentoken2.vercel.app/contribute/' + full}>
            <Code2 size={16} />
            Contribute
          </a>
        )}
        {active.archived && (
          <a href={gh + full} rel="noreferrer" target="_blank">
            Read on GitHub ↗
          </a>
        )}
      </div>
    </article>
  )
}

function Index({ map, active, pick, share }) {
  const [filter, search] = useState('')
  const list = useRef()
  const items = map.lots.filter((l) => l.name.toLowerCase().includes(filter.trim().toLowerCase()))
  function move(offset) {
    const i = map.lots.indexOf(active)
    pick(map.lots[(i + offset + map.lots.length) % map.lots.length].address)
    search('')
  }
  useLayoutEffect(() => {
    const el = list.current?.querySelector('[aria-current]')
    if (el) list.current.scrollTop = el.offsetTop - list.current.clientHeight / 2 + el.offsetHeight / 2
  }, [active])
  return (
    <aside aria-label="Repositories">
      <div class="heading">
        <div>
          <h2>
            <a href={gh + map.owner} target="_blank" rel="noreferrer">
              @{map.owner}
            </a>
          </h2>
          <p>
            {map.lots.length} {map.lots.length === 1 ? 'repository' : 'repositories'}
            {map.forksOnly ? ' · Forks' : ''}
            {map.sample ? ' · Sample' : map.truncated ? ' · Recent' : ''}
          </p>
        </div>
        <button type="button" class="share" onClick={share}>
          <Share2 size={16} />
          Share
        </button>
      </div>
      {active ? (
        <Building active={active} owner={map.owner} move={move} />
      ) : (
        <div class="guide">
          <h3>Pick a building to help out</h3>
          <p>
            Height reflects repository size. Roof color reflects language. Choose a project to see where you
            can contribute.
          </p>
        </div>
      )}
      <label class="filter">
        <Search size={16} />
        <input
          type="search"
          aria-label="Filter by project name"
          value={filter}
          onInput={(e) => search(e.currentTarget.value)}
          placeholder="Find a project"
        />
      </label>
      <div class="projects" ref={list}>
        {items.map((l) => (
          <a
            key={l.name}
            aria-current={active === l ? 'true' : undefined}
            href={viewURL(map.owner, l.name)}
            onClick={(e) => {
              if (noKey(e)) {
                e.preventDefault()
                pick(l.address, true)
              }
            }}
          >
            <span class="swatch" style={{ backgroundColor: l.building.roof }}></span>
            <span>
              <b>{l.name}</b>
              <small>
                {l.language || 'Unclassified'} · {lengthText(l.sizeKB)}
              </small>
            </span>
            {active === l ? (
              <Check size={16} />
            ) : (
              <span class="stars">
                <Star size={13} />
                {fmt(l.stars)}
              </span>
            )}
          </a>
        ))}
        {!items.length && <p>No matching projects.</p>}
      </div>
    </aside>
  )
}

function Skyline() {
  const [first] = useState(() => viewFrom(location))
  const [text, change] = useState(first?.owner || '')
  const [map, show] = useState(() => (first?.owner ? null : demo()))
  const [active, focus] = useState(null)
  const [time, light] = useState(first?.time || 'day')
  const [busy, wait] = useState(false)
  const [error, warn] = useState('')
  const [preview, previewOnly] = useState('')
  const [modal, open] = useState(false)
  const request = useRef()
  const area = useRef()

  function cancel() {
    request.current?.abort()
    request.current = null
    wait(false)
  }
  function pick(address, viaList = false) {
    const lot = map.lots.find((l) => l.address === address)
    if (address != null && !lot) return
    if (request.current) {
      cancel()
      change(map.owner)
    }
    focus(lot || null)
    history.replaceState(null, '', lot || !map.sample ? viewURL(map.owner, lot?.name) : '/skyline')
    if (viaList && matchMedia('(max-width:785px)').matches) area.current.scrollIntoView({ block: 'start' })
  }
  async function lookup(view, explicit = false) {
    cancel()
    open(false)
    warn('')
    previewOnly('')
    if (!view) {
      warn('Use a public GitHub username, organization or profile link.')
      return
    }
    if (view.demo) {
      document.title = 'Turn your GitHub repos into a city · OpenToken'
      show(demo())
      change('')
      focus(null)
      return
    }
    const { owner, name } = view
    if (view.time) light(view.time)
    change(owner)
    if (!explicit) {
      show(null)
      focus(null)
    }
    wait(true)
    const next = new AbortController()
    request.current = next
    try {
      const data = await getSkyline(owner, next.signal)
      if (next.signal.aborted) return
      const selected = name ? data.lots.find((l) => l.name.toLowerCase() === name.toLowerCase()) : null
      if (name && !selected) warn('That project is no longer on this map. Showing the whole city.')
      show(data)
      focus(selected || null)
      document.title = '@' + owner + ' · GitHub city · OpenToken'
      if (explicit) {
        history.pushState(null, '', viewURL(owner))
      }
    } catch (e) {
      if (!next.signal.aborted) {
        warn(e.message || 'Couldn’t load that profile.')
        if (view.time && !explicit)
          previewOnly(publishedPath(owner, new URLSearchParams(location.search).get('v'), true))
      }
    } finally {
      if (request.current === next) cancel()
    }
  }
  useEffect(() => {
    let here = location.href
    const changed = (event) => {
      if (event?.type === 'hashchange' && here === location.href) return
      here = location.href
      lookup(viewFrom(location))
    }
    window.addEventListener('popstate', changed)
    window.addEventListener('hashchange', changed)
    if (!first?.demo) changed()
    return () => {
      request.current?.abort()
      window.removeEventListener('hashchange', changed)
      window.removeEventListener('popstate', changed)
    }
  }, [])
  function submit(e) {
    e.preventDefault()
    const owner = ownerFrom(text.trim())
    lookup(owner ? { owner } : null, true)
  }
  return (
    <>
      <div class="lead">
        <div>
          <h1>Turn your GitHub repos into a city</h1>
          <p>One building per public project. No sign-in.</p>
        </div>
        <form onSubmit={submit}>
          <div class="lookup">
            <input
              type="text"
              value={text}
              placeholder="GitHub username or profile URL"
              aria-label="GitHub username or profile URL"
              maxLength={130}
              spellcheck={false}
              autoComplete="off"
              autoCapitalize="none"
              onFocus={(e) => e.currentTarget.select()}
              onInput={(e) => {
                cancel()
                change(e.currentTarget.value)
                warn('')
              }}
            />
            <button type="submit" class="primary" disabled={busy}>
              {busy ? 'Loading…' : 'Map it'}
              {!busy && <ArrowRight size={16} />}
            </button>
          </div>
          <small>Looks up public repositories directly on GitHub.</small>
        </form>
      </div>
      {error && (
        <div class="notice" role="alert">
          {error}{' '}
          <button
            onClick={() => {
              history.pushState(null, '', '/skyline')
              lookup({ demo: true })
            }}
          >
            Show example
          </button>
        </div>
      )}
      {preview && !map && !busy && (
        <figure class="fallback">
          <img src={preview} alt="Shared city illustration" />
          <figcaption>Shared picture only. Load the profile to explore the projects.</figcaption>
        </figure>
      )}
      {map ? (
        <div class="layout" ref={area}>
          <City map={map} active={active} pick={pick} time={time} setTime={light} />
          <Index key={map.owner} map={map} active={active} pick={pick} share={() => open(true)} />
        </div>
      ) : (
        busy && (
          <div role="status" class="loading">
            Loading public projects from GitHub…
          </div>
        )
      )}
      {map && (
        <div class="after">
          <details>
            <summary>How is this city built?</summary>
            <p>
              We use up to 64 of the most recently pushed original repositories in the first 100 public
              results from GitHub. If all of them are forks, we show forks. Each map is a snapshot. Reopen a
              shared link to check for updates.
            </p>
            <p>
              Floors use GitHub’s reported repository size. Projects with the same language share colors.
              Unclassified projects can have different roof colors. The waterfront, streets and landmarks
              are scenery.
            </p>
            <p>
              The starting example shows 15 public projects with a primary language at{' '}
              <a href={gh + sample.owner}>@{sample.owner}</a>. Other lookups go directly from this browser
              to GitHub. Your link includes the public handle and any selected project.
            </p>
          </details>
          <a href="/city">
            Build a home in Open City <ArrowRight size={15} />
          </a>
        </div>
      )}
      {modal && map && <ShareView map={map} active={active} time={time} close={() => open(false)} />}
    </>
  )
}
render(<Skyline />, document.getElementById('skyline'))
