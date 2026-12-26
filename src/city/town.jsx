import { render } from 'preact'
import { useState, useRef, useLayoutEffect, useEffect } from 'preact/hooks'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  Expand,
  House,
  Info,
  LoaderCircle,
  Map,
  MapPin,
  MapPinned,
  Minus,
  Moon,
  Plus,
  Share2,
  Sun,
  Sunset,
  Trash2,
  X,
} from 'lucide-preact'
import { createCity } from './art/index.js'
import {
  districtOf,
  spotAt,
  addressAt,
  designFragment,
  designFrom,
  emptySpace,
  capacity,
  publicPath,
  fields,
} from './blueprint.js'
import {
  newOwner,
  keep,
  owner,
  saveDraft,
  savedDraft,
  plans,
  linkForAddress,
  route,
  plotName,
  neighborhoodName,
  fetchStreet,
  changeLot,
  planText,
} from './model.js'
import { Overview } from './overview.jsx'
import { Editor, Copy } from './editor.jsx'
import './town.css'

export const source = 'https://github.com/monterey-ai-labs/open-city'
const clock = { day: Sun, sunset: Sunset, night: Moon }
const outside = { target: '_blank', rel: 'noopener noreferrer' }
const districtUrl = (n) => '/city?district=' + n

function View({ street, focus, preview, select, go, busy, openMap, browsing }) {
  const [time, setTime] = useState('day')
  const scene = useRef()
  const canvas = useRef()
  const selectCallback = useRef(select)
  selectCallback.current = select
  const { district, latest, plots } = street
  const highlight = focus ? spotAt(focus) : null
  useEffect(() => {
    scene.current?.update({ paused: browsing })
  }, [browsing])
  const homes = plots.filter((p) => p.building)
  const lots = homes.map((p) => ({ ...spotAt(p.address), building: p.building }))
  useLayoutEffect(() => {
    const game = createCity(canvas.current, {
      lots,
      focus: highlight || { x: 5, y: 5 },
      selected: highlight,
      time,
      preview,
      onSelect: (spot) => selectCallback.current(spot),
    })
    scene.current = game
    return () => game.destroy()
  }, [])
  useEffect(() => {
    scene.current?.update({ lots })
  }, [plots])
  useEffect(() => {
    scene.current?.update({ time })
  }, [time])
  useEffect(() => {
    scene.current?.update({ selected: highlight, focus: highlight || { x: 5, y: 5 }, preview })
  }, [focus, district])
  useEffect(() => {
    scene.current?.update({ preview })
  }, [preview])
  return (
    <section class="map" aria-label="Your neighborhood">
      <canvas
        ref={canvas}
        aria-label={
          neighborhoodName(district) +
          ' with ' +
          homes.length +
          ' public buildings. Choose an address with the lot selector.'
        }
      />
      <div class="district glass">
        {latest > 1 && (
          <button
            title="Previous district"
            aria-label="Previous district"
            disabled={busy || district <= 1}
            onClick={() => go(district - 1)}
          >
            <ChevronLeft />
          </button>
        )}
        <button
          class="city-trigger"
          disabled={busy}
          onClick={openMap}
          aria-label="City map"
          title="Explore the city map"
          aria-haspopup="dialog"
        >
          <Map />
          <span>
            <strong>{neighborhoodName(district)}</strong>
            <small>{capacity - plots.length} open · City map</small>
          </span>
        </button>
        {latest > 1 && (
          <button
            title="Next district"
            aria-label="Next district"
            disabled={busy || district >= latest}
            onClick={() => go(district + 1)}
          >
            <ChevronRight />
          </button>
        )}
      </div>
      <div class="times glass" role="group" aria-label="Time of day">
        {Object.keys(clock).map((name) => {
          const Icon = clock[name]
          return (
            <button
              key={name}
              title={name}
              aria-label={name}
              aria-pressed={time === name}
              onClick={() => setTime(name)}
            >
              <Icon />
            </button>
          )
        })}
      </div>
      <div class="scale glass">
        <button aria-label="Zoom out" title="Zoom out" onClick={() => scene.current?.zoom(0.8)}>
          <Minus />
        </button>
        <button title="Fit district" aria-label="Fit district" onClick={() => scene.current?.fit()}>
          <Expand />
        </button>
        <button aria-label="Zoom in" title="Zoom in" onClick={() => scene.current?.zoom(1.25)}>
          <Plus />
        </button>
      </div>
      {focus && (
        <button class="locate glass" onClick={() => scene.current?.update({ focus: spotAt(focus) })}>
          <MapPin />
          {plotName(focus)}
        </button>
      )}
    </section>
  )
}

function Share({ url, title, text, count, preview = false, disabled, children }) {
  const [result, set] = useState('')
  const field = useRef()
  const copied = result === 'copied'
  useLayoutEffect(() => {
    if (result === 'manual') field.current?.focus()
    if (!copied) return
    const timer = setTimeout(() => set(''), 2500)
    return () => clearTimeout(timer)
  }, [result])
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ url, title, text })
        count('share')
        return
      } catch (error) {
        if (error.name === 'AbortError' || error.name === 'InvalidStateError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      count('share')
      set('copied')
    } catch {
      set('manual')
    }
  }
  return (
    <>
      <button
        class={preview ? 'secondary' : 'primary'}
        disabled={disabled || !url}
        onClick={share}
        aria-live="polite"
      >
        {copied ? <Check /> : <Share2 />}
        {copied ? (preview ? 'Link copied' : 'Address copied') : children}
      </button>
      {result === 'manual' && !disabled && (
        <input
          class="copyText"
          aria-label={preview ? 'Copy preview link' : 'Share link'}
          value={url}
          readOnly
          onFocus={(e) => e.currentTarget.select()}
          ref={field}
        />
      )}
    </>
  )
}

function Invitation({
  plot,
  mine,
  ready,
  person,
  space,
  design,
  edit,
  count,
  goHome,
  latest,
  go,
  remove,
  busy,
  retire,
  setRetire,
}) {
  const url = linkForAddress(plot.address)
  const card = location.origin + '/city/card/' + plot.address + '.png?v=' + plot.revision
  const invite = '[![Visit building ' + plot.address + ' in Open City](' + card + ')](' + url + ')'
  const [show, set] = useState(false)
  const isLive = !!plot.building
  const full = !space
  const text = full ? 'Visit my district in Open City.' : 'Come build next door in Open City.'
  function next(copy = false) {
    if (full) return go(latest)
    design(space, copy ? plot.building : plans.house, plot.address)
  }
  return (
    <>
      <div class="address">
        <MapPin />
        {plotName(plot.address)} · {neighborhoodName(districtOf(plot.address))}
      </div>
      <h1>
        {mine
          ? ready
            ? 'You built it.'
            : 'Welcome back.'
          : isLive
            ? 'Meet your neighbor.'
            : 'This lot has retired.'}
      </h1>
      <p class="lede">
        {mine
          ? full
            ? 'Your building is part of a full district. Share the view or update it whenever you like.'
            : 'Your building is public. Send a friend this address so they can build next door.'
          : !isLive
            ? 'This building was removed by its owner. Choose another lot to start.'
            : person?.address
              ? 'Explore the district, or go back to your own building.'
              : full
                ? 'This district is full. Head to the newest one to design your own building.'
                : 'Someone built this ' +
                  plot.building.type +
                  '. Give it a neighbor, or start with a copy of the design.'}
      </p>
      {mine ? (
        <>
          <Share url={url} title={'Open City · ' + plotName(plot.address)} text={text} count={count}>
            {full ? 'Share your district' : 'Invite a neighbor'}
          </Share>
          <button class="secondary" onClick={edit}>
            Edit your building
          </button>
          <a
            class="secondary"
            href={'/city/card/' + plot.address + '.png?v=' + plot.revision}
            download={'OpenCity-' + plot.address + '.png'}
          >
            <Download />
            Save a postcard
          </a>
          <details>
            <summary>Put it on your GitHub profile</summary>
            <p>Paste this into your profile README. People can click the picture to visit your building.</p>
            <Copy value={invite} copied={() => count('share')}>
              Copy Markdown
            </Copy>
          </details>
        </>
      ) : person?.address ? (
        <button class="primary" onClick={goHome}>
          <House />
          My building
        </button>
      ) : (
        <>
          <button class="primary" disabled={busy} onClick={() => next()}>
            {full ? 'Go to the newest district' : isLive ? 'Build next door' : 'Choose a new lot'}
            <ArrowRight />
          </button>
          {isLive && !full && (
            <button class="secondary" onClick={() => next(true)}>
              Remix this design
            </button>
          )}
        </>
      )}
      {isLive && (
        <details open={show} onToggle={(e) => set(e.currentTarget.open)}>
          <summary>View the building code</summary>
          <pre>{planText(plot.building)}</pre>
          <Copy value={planText(plot.building)}>Copy design</Copy>
        </details>
      )}
      <div class="more">
        <strong>Want to change the city itself?</strong>
        <p>Design a new roof, add a ferry, or make an entire building type.</p>
        <a {...outside} href={source + '#contribute'}>
          Build on the project <ArrowUpRight />
        </a>
      </div>
      {mine && (
        <div class="retire">
          {retire ? (
            <>
              <p>
                Remove this building for good? The old address will stay empty. You can start again on a
                different lot.
              </p>
              <div class="row">
                <button disabled={busy} class="secondary" onClick={() => setRetire(false)}>
                  Cancel
                </button>
                <button disabled={busy} class="danger" onClick={remove}>
                  Remove it
                </button>
              </div>
            </>
          ) : (
            <button class="text mute" onClick={() => setRetire(true)}>
              <Trash2 />
              Remove building
            </button>
          )}
        </div>
      )}
    </>
  )
}
function About({ close }) {
  const ref = useRef()
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) ref.current.close()
      }}
    >
      <article>
        <div class="row">
          <strong>Open City</strong>
          <button aria-label="Close" onClick={() => ref.current.close()}>
            <X />
          </button>
        </div>
        <h2>One building each.</h2>
        <p>
          Each district has 64 lots. The railway, waterfront and public landmarks are part of the map.
          People make the buildings on the lots.
        </p>
        <p>
          Pick an empty lot and design a building. You can change the code directly or use your own Codex or
          Claude plan. Nothing costs tokens here unless you choose to send a request in your app.
        </p>
        <p>
          Share preview creates a link with just the seven design settings. Anyone with the link can edit
          and publish their own copy.
        </p>
        <p>
          When you publish, anyone can visit, view your building’s settings and remix them. There are no
          public names. A private key stored in this browser lets you edit or remove your building. Clearing
          site data loses that access.
        </p>
        <p>
          <a href={source} {...outside}>
            Source on GitHub ↗
          </a>{' '}
          ·{' '}
          <a href="/privacy" {...outside}>
            Privacy
          </a>
        </p>
      </article>
    </dialog>
  )
}

function Town({ apps, count }) {
  const [street, setStreet] = useState()
  const [selected, setSelected] = useState(null)
  const [draft, setDraft] = useState(null)
  const [person, identify] = useState(owner)
  const [error, warn] = useState('')
  const [message, say] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, issue] = useState(false)
  const [tab, setTab] = useState('design')
  const [info, more] = useState(false)
  const [browsing, browse] = useState(false)
  const [success, celebrate] = useState(false)
  const [retire, setRetire] = useState(false)
  const [offline, disconnect] = useState(false)
  const request = useRef()
  const panel = useRef()
  const current = useRef()
  const scroll = () => {
    if (panel.current) panel.current.scrollTop = 0
  }
  const target = street?.plots.find((p) => p.address === selected)
  const mine = person?.address === selected && target?.building
  const focus = draft?.address || selected
  const district = street?.district
  const latest = street?.latest
  const space = street && emptySpace(district, street.plots, selected)
  const reset = () => {
    warn('')
    say('')
    issue(false)
    setTab('design')
    celebrate(false)
    setRetire(false)
    scroll()
  }
  function design(address, building, neighbor = null, revision = 0, method = 'editor') {
    reset()
    const d = {
      address,
      building,
      revision,
      method,
      neighbor: neighbor === address ? null : neighbor,
      changed: method === 'import',
    }
    setDraft(d)
    setSelected(address)
  }
  function choose(tab) {
    issue(false)
    setTab(tab)
    warn('')
  }
  function change(building, method) {
    if (fields.every((field) => draft.building[field] === building[field])) return
    const updated = { ...draft, building, method: method || draft.method, changed: true }
    setDraft(updated)
    if (history.state?.preview) history.replaceState(null, '')
    saveDraft(updated)
    say('')
    warn('')
    count('remix')
  }
  function visit(address, replace = false) {
    reset()
    setDraft(null)
    setSelected(address)
    history[replace ? 'replaceState' : 'pushState'](
      null,
      '',
      address ? publicPath(address) : districtUrl(district),
    )
  }
  function select(spot) {
    if (busy || !street) return
    const address = addressAt(district, spot)
    if (address === focus) return
    const taken = street.plots.find((p) => p.address === address)
    if (taken) return visit(address)
    if (person?.address) return say('You have a building already. Choose My building to edit it.')
    if (draft) {
      const next = { ...draft, address }
      setDraft(next)
      setSelected(address)
      if (next.changed && !history.state?.preview) saveDraft(next)
      warn('')
      say('')
    } else design(address, plans.house, target?.building ? selected : null)
  }
  function applyStreet(s, addr, imported, remembered, who, explicit) {
    setStreet(s)
    const plot = s.plots.find((p) => p.address === addr)
    const vacant = emptySpace(s.district, s.plots, addr)
    if (imported) {
      const isOwn = who?.address && plot?.address === who.address && plot.building
      const spot = isOwn || (!plot && addr) ? addr : vacant
      if (spot && (!who?.address || isOwn)) {
        design(spot, imported, plot?.building && !isOwn ? addr : null, isOwn ? plot.revision : 0, 'import')
        return
      }
    }
    if (plot) {
      setSelected(addr)
      setDraft(null)
      return
    }
    if (!explicit && remembered && !who?.address) {
      const savedPlot = s.plots.some((p) => p.address === remembered.address)
      const address = savedPlot ? vacant : remembered.address
      if (address && districtOf(address) === s.district) {
        setSelected(address)
        setDraft({ ...remembered, address })
        say('Your unpublished design is back.')
        return
      }
    }
    if (who?.address || !vacant) {
      const fallback = s.plots.find((p) => p.building) || s.plots[0]
      setSelected(fallback?.address || null)
      setDraft(null)
      if (addr && !plot) say('This address is empty.')
      return
    }
    design(addr || vacant, plans.house)
    if (addr && !plot) say('This lot is open. You can build here.')
  }
  async function load({
    district: which,
    addr = null,
    imported = null,
    remembered = null,
    explicit = false,
    fresh = false,
    who = owner(),
  } = {}) {
    request.current?.abort()
    const ctrl = new AbortController()
    request.current = ctrl
    reset()
    setBusy(true)
    const n = which || (addr ? districtOf(addr) : 0)
    identify(who)
    try {
      let s = await fetchStreet(n, fresh, ctrl.signal)
      if (!fresh && addr && (!s.plots.some((p) => p.address === addr) || who?.address === addr))
        s = await fetchStreet(n, true, ctrl.signal)
      if (ctrl.signal.aborted) return
      disconnect(false)
      applyStreet(s, addr, imported, remembered, who, explicit)
    } catch (e) {
      if (!ctrl.signal.aborted) {
        warn(e.message)
        disconnect(true)
      }
    } finally {
      if (!ctrl.signal.aborted) setBusy(false)
    }
  }
  function landing() {
    browse(false)
    const who = owner()
    const fragment = location.hash || history.state?.preview
    const imported = typeof fragment === 'string' && designFrom(fragment)
    const addr = route(location.pathname)
    const n = Number(new URLSearchParams(location.search).get('district'))
    const remembered = savedDraft()
    let which = addr ? districtOf(addr) : n > 0 && n < 100001 && Number.isInteger(n) ? n : 0
    const aim = imported && who?.address ? who.address : addr || (!which && who?.address) || null
    if (!imported && !which && remembered && !aim) which = districtOf(remembered.address)
    // Refresh can restore a preview without overwriting a saved draft on arrival.
    if (imported) history.replaceState({ preview: designFragment(imported) }, '', publicPath(aim))
    load({
      district: aim ? districtOf(aim) : which,
      addr: aim,
      imported,
      remembered,
      who,
      explicit: !!(addr || n),
    })
  }
  function go(n) {
    history.pushState(null, '', districtUrl(n))
    load({ district: n, explicit: true })
  }
  function visitFromMap(number, address) {
    browse(false)
    if (!address && number === district) return
    const url = address ? publicPath(address) : districtUrl(number)
    if (url !== location.pathname + location.search) history.pushState(null, '', url)
    // A portrait may show a newer revision than the cached street.
    load({ district: number, addr: address, explicit: true, fresh: true })
  }
  function goHome() {
    const addr = owner()?.address
    history.pushState(null, '', publicPath(addr))
    load({ addr })
  }
  useEffect(() => {
    landing()
    window.addEventListener('popstate', landing)
    return () => {
      window.removeEventListener('popstate', landing)
      request.current?.abort()
    }
  }, [])
  current.current = { street, busy }
  useEffect(() => {
    if (!district || browsing) return
    const controller = new AbortController()
    const { signal } = controller
    const update = async () => {
      if (signal.aborted || document.hidden || current.current.busy || !navigator.onLine) return
      const before = current.current.street
      try {
        const s = await fetchStreet(district, false, signal)
        if (signal.aborted || current.current.busy || current.current.street !== before) return
        if (JSON.stringify(s) !== JSON.stringify(before)) setStreet(s)
        disconnect(false)
      } catch {
        if (!signal.aborted) disconnect(true)
      }
    }
    const interval = setInterval(update, 27000 + Math.random() * 5000)
    document.addEventListener('visibilitychange', update)
    return () => {
      controller.abort()
      clearInterval(interval)
      document.removeEventListener('visibilitychange', update)
    }
  }, [district, browsing])
  async function submit(remove = false) {
    if (busy || (!remove && (!draft || problem))) return
    warn('')
    say('')
    const previous = owner()
    const address = remove ? selected : draft.address
    if (previous?.address && previous.address !== address)
      return warn('Another tab already placed your building. Refresh to see it.')
    if ((remove || draft?.revision) && !previous?.address)
      return warn('Use the browser you published from to change this building.')
    const who = previous || { key: newOwner(), address: null }
    if (!keep(who)) return warn('Enable storage to keep the key you need to edit this building.')
    setBusy(true)
    const body = remove
      ? { op: 'remove', address, key: who.key, revision: target.revision }
      : {
          op: 'put',
          key: who.key,
          address,
          revision: draft.revision,
          method: draft.method,
          neighbor: draft.neighbor || null,
          building: draft.building,
        }
    try {
      const result = await changeLot(body)
      if (remove) {
        keep(null)
        identify(null)
        saveDraft(null)
        setRetire(false)
        history.replaceState(null, '', '/city')
        await load({ who: null })
        say('Your building was removed.')
        return
      }
      const next = { key: who.key, address: result.address }
      const stored = keep(next)
      identify(next)
      saveDraft(null)
      if (!result.existing) count('publish')
      if (result.existing) {
        history.replaceState(null, '', publicPath(result.address))
        await load({ addr: result.address, who: next })
        say('Found your published building.')
        return
      }
      const plots = street.plots.filter((p) => p.address !== address).concat(result)
      setStreet({ ...street, plots })
      visit(address, true)
      celebrate(true)
      if (!stored) warn('Your browser could not save your edit access. Keep this tab open.')
    } catch (e) {
      if (e.code === 409 && !remove && !draft.revision) {
        try {
          const s = await fetchStreet(district, true)
          setStreet(s)
          let address = emptySpace(district, s.plots, draft.neighbor || draft.address)
          if (!address && s.latest !== district) {
            const open = await fetchStreet(s.latest, true)
            address = emptySpace(s.latest, open.plots, null)
            if (address) setStreet(open)
          }
          if (address) {
            const next = {
              ...draft,
              address,
              neighbor: districtOf(address) === district ? draft.neighbor : null,
            }
            setDraft(next)
            setSelected(address)
            saveDraft(next)
            return warn('Someone got there first. Review your design on the next open lot.')
          }
        } catch {}
      }
      warn(e.code ? e.message : 'Could not save the change. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }
  const openPlots = street && Array.from({ length: 64 }, (_, i) => 64 * (district - 1) + 1 + i)
  const pick = (address) => select(spotAt(address))
  const entry = !!draft && !draft.revision
  const imported = draft?.method === 'import'
  // Only send validated settings. A lot, neighbor or editing key never goes in this link.
  const preview = draft && designFragment(draft.building)
  return (
    <>
      <header class="top">
        <a class="brand" href="/">
          <img src="/assets/opentoken-favicon.svg?v=2" width="24" height="24" alt="" />
          opentoken
        </a>
        <div class="name">Open City</div>
        <nav>
          {person?.address && (
            <button class="home" disabled={busy} onClick={goHome}>
              <House />
              <span>My building</span>
            </button>
          )}
          <a href={source} {...outside} aria-label="Open City source on GitHub">
            <Code2 />
            <span>Source</span>
          </a>
          <button aria-label="How it works" onClick={() => more(true)}>
            <Info />
            <span>How it works</span>
          </button>
        </nav>
      </header>
      {street ? (
        <main>
          <View
            {...{ street, focus, select, go, busy, browsing }}
            openMap={() => browse(true)}
            preview={draft?.building || null}
          />
          <aside aria-label="Building details" class={draft ? 'designing' : 'visiting'}>
            <div ref={panel} class="contents">
              {draft ? (
                <div class="inside">
                  <div class="address">
                    <MapPin />
                    <select
                      aria-label="Choose a lot"
                      value={focus}
                      disabled={busy || !entry}
                      onChange={(e) => pick(+e.currentTarget.value)}
                    >
                      {openPlots.map((n) => (
                        <option
                          key={n}
                          value={n}
                          disabled={n !== focus && street.plots.some((p) => p.address === n)}
                        >
                          {plotName(n)} · {neighborhoodName(district)}
                        </option>
                      ))}
                    </select>
                    <span class="preview">Preview</span>
                  </div>
                  <h1>
                    {!entry ? 'Edit your building.' : imported ? 'Make it your own.' : 'Build your place.'}
                  </h1>
                  <p class="lede">
                    {!entry
                      ? 'Save changes to replace your building at this address.'
                      : imported
                        ? 'Your copy stays off the map until you publish.'
                        : 'We’re building one open-source city together. Add a building and invite a neighbor.'}
                  </p>
                  <Editor
                    key={draft.revision + '-' + draft.neighbor}
                    {...{ apps, tab, change, choose, count }}
                    value={draft.building}
                    address={focus}
                    problem={issue}
                  />
                </div>
              ) : target ? (
                <Invitation
                  key={selected}
                  plot={target}
                  {...{ mine, person, space, design, count, goHome, latest, go, busy, retire, setRetire }}
                  ready={success}
                  edit={() => design(selected, target.building, null, target.revision)}
                  remove={() => submit(true)}
                />
              ) : (
                <div>
                  <h1>Open City</h1>
                  <p>Welcome to a new district.</p>
                  <button class="primary" onClick={goHome}>
                    Go to my building
                  </button>
                </div>
              )}
              {!draft && (
                <div role="status" class={error ? 'error' : 'status'}>
                  {error || message}
                </div>
              )}
            </div>
            {draft && (
              <footer>
                <div role="status" class={error ? 'error' : 'status'}>
                  {error || message || (offline ? 'Reconnecting…' : '')}
                </div>
                <div class={entry ? 'actions' : 'actions editing'}>
                  {!entry && (
                    <button
                      class="cancel"
                      aria-label="Cancel"
                      title="Cancel"
                      onClick={() => visit(selected, true)}
                      disabled={busy}
                    >
                      <X />
                    </button>
                  )}
                  <Share
                    key={preview}
                    preview
                    url={preview && location.origin + '/city' + preview}
                    title="Open City · Design preview"
                    text="Try my design in Open City and make it your own."
                    disabled={busy || !!problem}
                    count={count}
                  >
                    Share preview
                  </Share>
                  <button
                    class="primary"
                    onClick={() => submit()}
                    disabled={busy || !!problem || !draft.changed}
                  >
                    {busy ? <LoaderCircle class="spin" /> : entry ? <MapPinned /> : <Check />}
                    {entry ? 'Publish my building' : 'Save changes'}
                  </button>
                </div>
                <small>
                  {!draft.changed
                    ? tab === 'app'
                      ? 'Bring your design back here to review.'
                      : 'Share a copy or change a detail to make it yours.'
                    : entry
                      ? 'Share a copy or publish for everyone on the map.'
                      : 'Share a copy or save changes to your building.'}
                </small>
              </footer>
            )}
          </aside>
        </main>
      ) : (
        <div class="opening" role="status">
          {error ? (
            <>
              <p>{error}</p>
              <button class="secondary" onClick={() => load()}>
                Open the latest district
              </button>
            </>
          ) : (
            <>
              <LoaderCircle class="spin" />
              Opening the city…
            </>
          )}
        </div>
      )}
      {browsing && (
        <Overview
          current={district}
          home={person?.address}
          fresh={success}
          visit={visitFromMap}
          close={() => browse(false)}
        />
      )}
      {info && <About close={() => more(false)} />}
    </>
  )
}
export function startCity(root, options) {
  render(<Town {...options} />, root)
}
