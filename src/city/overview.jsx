// Optional map. No data request, canvases or update timer until it opens.
import { useEffect, useRef, useState } from 'preact/hooks'
import { ArrowRight, ChevronLeft, ChevronRight, House, LoaderCircle, RefreshCw, X } from 'lucide-preact'
import { designFrom, districtOf, spotAt } from './blueprint.js'
import { neighborhoodName, plotName } from './model.js'
import { pageOf } from './rules.js'
import { district, drawScene } from './art/scene.js'
import { house, height } from './art/buildings.js'
import { paint } from './art/paint.js'

const number = (n) => n.toLocaleString('en-US')
const label = (n, noun) => number(n) + ' ' + noun + (n === 1 ? '' : 's')

// Draw the published lots in their real positions. The underlying town has
// its own draft, selection and pin. None of those belong in this picture.
function Miniature({ homes }) {
  const canvas = useRef()
  useEffect(() => {
    // Yield between drawings, and leave unchanged districts alone on refresh.
    const timer = setTimeout(() => {
      const lots = homes.map(([address, code]) => ({ ...spotAt(address), building: designFrom(code) }))
      const scene = district({ lots })
      const view = { w: 720, h: 420, x: 0, y: 403, scale: 0.272 }
      drawScene(canvas.current.getContext('2d'), scene, view, 'day')
    }, 0)
    return () => clearTimeout(timer)
  }, [JSON.stringify(homes)])
  return <canvas ref={canvas} width="720" height="420" aria-hidden="true" />
}

function Portrait({ design }) {
  const canvas = useRef()
  useEffect(() => {
    const b = designFrom(design)
    const ctx = canvas.current.getContext('2d')
    ctx.clearRect(0, 0, 144, 144)
    if (!b) return
    const scale = Math.min(0.91, 131 / (height(b) + 54))
    ctx.save()
    ctx.translate(72, 72 + ((height(b) - 42) * scale) / 2)
    ctx.scale(scale, scale)
    house(paint(ctx, 'day'), b)
    ctx.restore()
  }, [design])
  return <canvas ref={canvas} width="144" height="144" aria-hidden="true" />
}

function Block({ block, current, home, visit }) {
  const { district, homes, open, changed } = block
  const here = district === current
  const mine = homes.some(([address]) => address === home)
  return (
    <button class="city-block" aria-current={here ? 'location' : undefined} onClick={() => visit(district)}>
      <span class="city-picture">
        <Miniature homes={homes} />
        {(here || mine) && (
          <span class="city-flag">
            {mine && <House />} {mine ? 'Your building' : 'You’re here'}
          </span>
        )}
      </span>
      <span class="city-caption">
        <strong>
          {neighborhoodName(district)} <ArrowRight />
        </strong>
        <span>
          {label(homes.length, 'building')} · {open ? number(open) + ' open' : 'Full'}
        </span>
        {changed > 0 && <small>{number(changed)} changed in 24h</small>}
      </span>
    </button>
  )
}

export function Overview({ current, home, fresh, visit, close }) {
  const modal = useRef()
  const [query, request] = useState({ page: pageOf(current), fresh })
  const [map, setMap] = useState()
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const latest = map?.latest
  const first = map?.districts[0].district
  const page = pageOf(first || current)
  const lastPage = pageOf(latest || current)
  const setPage = (page) => request({ page })
  const refresh = () => request({ page: query.page, fresh: true })
  useEffect(() => {
    modal.current.showModal()
  }, [])
  useEffect(() => {
    let controller, timer
    function stop() {
      clearTimeout(timer)
      controller?.abort()
    }
    async function load(bypass) {
      stop()
      if (document.hidden) return
      controller = new AbortController()
      const { signal } = controller
      setLoading(true)
      setFailed(false)
      try {
        const res = await fetch('/api/city?overview=' + query.page + (bypass ? '&fresh=1' : ''), {
          signal,
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
        })
        if (!res.ok) throw Error()
        const next = await res.json()
        if (!next.districts?.length) throw Error()
        if (!signal.aborted) setMap(next)
      } catch {
        if (!signal.aborted) setFailed(true)
      } finally {
        if (!signal.aborted) {
          setLoading(false)
          timer = setTimeout(() => load(false), 30000)
        }
      }
    }
    const visible = () => load(false)
    load(query.fresh)
    document.addEventListener('visibilitychange', visible)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', visible)
    }
  }, [query])
  return (
    <dialog
      ref={modal}
      class="city-map"
      aria-labelledby="map-title"
      onClose={close}
      onClick={(e) => {
        if (e.target === modal.current) modal.current.close()
      }}
    >
      <article>
        <div class="city-bar">
          <h2 id="map-title">City map</h2>
          {home && (
            <button class="city-home" onClick={() => visit(districtOf(home), home)}>
              <House /> My building
            </button>
          )}
          <button onClick={refresh} disabled={loading} aria-label="Refresh city map" title="Refresh">
            <RefreshCw class={loading ? 'spin' : ''} />
          </button>
          <button aria-label="Close city map" onClick={() => modal.current.close()}>
            <X />
          </button>
        </div>
        {failed && (
          <p role="alert">
            Couldn’t update the map. <button onClick={refresh}>Try again</button>
          </p>
        )}
        {!map && !failed && (
          <div class="city-wait" role="status">
            <LoaderCircle class="spin" /> Loading districts…
          </div>
        )}
        {map && (
          <>
            <div class="city-totals" role="status">
              <strong>{label(map.buildings, 'building')}</strong> in {label(latest, 'district')}
              {map.added > 0 && <span>+{number(map.added)} in 24h</span>}
            </div>
            <div class={'city-atlas' + (latest === 1 ? ' one' : '')}>
              <section aria-label="Districts">
                {latest > 1 && (
                  <div class="city-pager">
                    <strong>
                      {map.districts.length === 1
                        ? neighborhoodName(first)
                        : 'Districts ' + number(first) + '–' + number(map.districts.at(-1).district)}
                    </strong>
                    {page < lastPage && (
                      <button class="city-newest" disabled={loading} onClick={() => setPage(lastPage)}>
                        Newest
                      </button>
                    )}
                    {lastPage > 1 && (
                      <>
                        <button
                          aria-label="Earlier districts"
                          disabled={loading || page === 1}
                          onClick={() => setPage(page - 1)}
                        >
                          <ChevronLeft />
                        </button>
                        <button
                          aria-label="Later districts"
                          disabled={loading || page === lastPage}
                          onClick={() => setPage(page + 1)}
                        >
                          <ChevronRight />
                        </button>
                      </>
                    )}
                  </div>
                )}
                <div class="city-grid">
                  {map.districts.map((block) => (
                    <Block key={block.district} {...{ block, current, home, visit }} />
                  ))}
                </div>
              </section>
              <section class="city-changes" aria-label="Recent buildings">
                {latest > 1 && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const n = e.currentTarget.elements.number.valueAsNumber
                      if (Number.isInteger(n) && n >= 1 && n <= latest) visit(n)
                    }}
                  >
                    <input
                      type="number"
                      inputMode="numeric"
                      name="number"
                      aria-label="District number"
                      placeholder={'District 1–' + number(latest)}
                      min="1"
                      max={latest}
                      required
                    />
                    <button>
                      Go <ArrowRight />
                    </button>
                  </form>
                )}
                {map.changes.length ? (
                  <>
                    <h3>Latest changes</h3>
                    {map.changes.map(({ address, design, edited }) => (
                      <button
                        key={address}
                        class="city-change"
                        onClick={() => visit(districtOf(address), address)}
                      >
                        <Portrait design={design} />
                        <span>
                          <strong>{plotName(address)}</strong>
                          <small>
                            {neighborhoodName(districtOf(address))} · {edited ? 'Edited' : 'Built'}
                          </small>
                        </span>
                        <ChevronRight />
                      </button>
                    ))}
                    <p>
                      {home
                        ? 'Visit your building to invite a neighbor.'
                        : 'Visit a building to see its design or build next door.'}
                    </p>
                  </>
                ) : (
                  <>
                    <h3>Make a home here.</h3>
                    <p>
                      The waterfront and town square are landmarks. Pick a lot, publish your design and
                      invite a friend next door.
                    </p>
                    <button class="city-start" onClick={() => visit(latest)}>
                      Choose a lot <ArrowRight />
                    </button>
                  </>
                )}
              </section>
            </div>
          </>
        )}
      </article>
    </dialog>
  )
}
