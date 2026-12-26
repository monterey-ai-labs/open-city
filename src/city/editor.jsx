import { useState } from 'preact/hooks'
import {
  Check,
  Minus,
  Plus,
  Dices,
  Store,
  Trees,
  Building2,
  House,
  Landmark,
  Code2,
  SlidersHorizontal,
  Copy as CopyIcon,
  ArrowUpRight,
} from 'lucide-preact'
import { designRequest, types, roofs, extras } from './blueprint.js'
import { plans, colors, roll, inputPlan, planText, linkForAddress } from './model.js'

const icons = { shop: Store, house: House, tower: Building2, park: Trees, temple: Landmark }
const capitalize = (text) => text[0].toUpperCase() + text.slice(1)
export function Copy({ value, children, done, primary = false, copied }) {
  const [fallback, set] = useState(false)
  const [success, show] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      show(true)
      setTimeout(() => show(false), 2400)
      copied?.()
    } catch {
      set(true)
    }
  }
  return (
    <>
      <button type="button" class={primary ? 'primary' : 'secondary'} onClick={copy}>
        {success ? (
          <>
            <Check />
            {done || 'Copied'}
          </>
        ) : (
          <>
            <CopyIcon />
            {children}
          </>
        )}
      </button>
      {fallback && (
        <textarea
          aria-label="Copy manually"
          class="copyText"
          readOnly
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          ref={(n) => n?.focus()}
        />
      )}
    </>
  )
}
function VisualEditor({ value: v, change }) {
  const update = (fields) => change({ ...v, ...fields })
  return (
    <>
      <div class="kind" role="group" aria-label="Building type">
        {types.map((type) => {
          const Icon = icons[type]
          return (
            <button
              key={type}
              aria-pressed={v.type === type}
              onClick={() => change({ ...plans[type], wall: v.wall, accent: v.accent, roof: v.roof })}
            >
              <Icon />
              {capitalize(type)}
            </button>
          )
        })}
      </div>
      <section class="row">
        <label id="floorLabel">Floors</label>
        <div class="counter" role="group" aria-labelledby="floorLabel">
          <button
            aria-label="One less floor"
            disabled={v.floors <= 1}
            onClick={() => update({ floors: v.floors - 1 })}
          >
            <Minus />
          </button>
          <output>{v.floors}</output>
          <button
            aria-label="One more floor"
            disabled={v.floors >= 6}
            onClick={() => update({ floors: v.floors + 1 })}
          >
            <Plus />
          </button>
        </div>
      </section>
      <div class="selects">
        <label>
          Roof
          <select value={v.style} onChange={(e) => update({ style: e.currentTarget.value })}>
            {roofs.map((s) => (
              <option value={s}>{capitalize(s)}</option>
            ))}
          </select>
        </label>
        <label>
          Extra
          <select value={v.feature} onChange={(e) => update({ feature: e.currentTarget.value })}>
            {extras.map((s) => (
              <option value={s}>{capitalize(s)}</option>
            ))}
          </select>
        </label>
      </div>
      <div class="palette">
        <div class="row">
          <strong>Colors</strong>
          <button class="text" onClick={() => change(roll(v))}>
            <Dices />
            Surprise me
          </button>
        </div>
        <div class="swatches" role="group" aria-label="Color palette">
          {colors.map(([label, wall, roof, accent]) => (
            <button
              key={label}
              title={label}
              aria-label={label}
              aria-pressed={v.wall === wall && v.roof === roof && v.accent === accent}
              onClick={() => update({ wall, roof, accent })}
            >
              <span style={{ background: wall }} />
              <span style={{ background: roof }} />
              <span style={{ background: accent }} />
            </button>
          ))}
        </div>
        <div class="custom">
          {['wall', 'roof', 'accent'].map((k) => (
            <label>
              <input
                aria-label={capitalize(k) + ' color'}
                type="color"
                value={v[k]}
                onInput={(e) => update({ [k]: e.currentTarget.value })}
              />
              {capitalize(k)}
            </label>
          ))}
        </div>
      </div>
    </>
  )
}
function TextEditor({ value, change, problem }) {
  const [code, write] = useState(planText(value))
  const { error } = inputPlan(code)
  const input = (e) => {
    const text = e.currentTarget.value
    write(text)
    const result = inputPlan(text)
    problem(!!result.error)
    if (result.value) change(result.value, 'json')
  }
  return (
    <div class="codeEditor">
      <label for="blueprint">Edit JSON or paste a design</label>
      <textarea
        id="blueprint"
        value={code}
        onInput={input}
        onFocus={(e) => e.currentTarget.select()}
        spellcheck="false"
        autocorrect="off"
        autocapitalize="off"
      />
      {error ? (
        <p role="alert" class="error">
          {error}
        </p>
      ) : (
        <p class="quiet">The map shows your valid changes as you type.</p>
      )}
      <Copy value={code}>Copy JSON</Copy>
      <details>
        <summary>Allowed values</summary>
        <p>
          Choose {types.join(', ')}. Use 1 to 6 floors and a {roofs.join(', ')} roof. Pick one feature from{' '}
          {extras.join(', ')}. Use six-digit hex colors.
        </p>
      </details>
    </div>
  )
}
function DesignInApp({ value, address, apps, count, change, problem, choose }) {
  const [idea, setIdea] = useState('')
  const [opened, setOpened] = useState(false)
  const [text, edit] = useState('')
  const prompt = designRequest(idea, value, linkForAddress(address))
  const start = () => {
    setOpened(true)
    count('start')
  }
  const set = (e) => {
    const text = e.currentTarget.value
    edit(text)
    const result = inputPlan(text)
    problem(!!result.error)
    if (result.value) change(result.value, 'import')
  }
  return (
    <div class="ownApp">
      <label for="describe">What would you build?</label>
      <textarea
        id="describe"
        rows="2"
        maxLength="280"
        value={idea}
        placeholder="A tiny tea shop overlooking the bay"
        onInput={(e) => setIdea(e.currentTarget.value)}
      />
      <p class="quiet">
        Use your own plan. Review the request in your app before sending. It returns a private preview link
        and JSON.
      </p>
      <div class="launch">
        {apps.map(({ name, link, web }) => (
          <a
            class="secondary"
            href={link(prompt)}
            target={web ? '_blank' : undefined}
            rel="noreferrer"
            onClick={start}
          >
            {name}
            <ArrowUpRight />
          </a>
        ))}
      </div>
      <details>
        <summary>Review or copy the request</summary>
        <pre>{prompt}</pre>
        <Copy value={prompt} copied={start}>
          Copy request
        </Copy>
      </details>
      <label for="imported">{opened ? 'Back from your app?' : 'Already have a design?'}</label>
      <textarea
        id="imported"
        value={text}
        rows="2"
        onInput={set}
        placeholder="Paste the JSON or preview link"
        spellcheck="false"
      />
      {text &&
        (inputPlan(text).error ? (
          <p role="alert" class="error">
            {inputPlan(text).error}
          </p>
        ) : (
          <button class="text" onClick={() => choose('design')}>
            <Check />
            Preview ready. Fine-tune it
          </button>
        ))}
    </div>
  )
}
export function Editor({ value, change, apps, count, address, problem, tab, choose }) {
  const props = { value, change, problem, choose }
  return (
    <>
      <div class="tabs" role="group" aria-label="How to design">
        <button aria-pressed={tab === 'design'} onClick={() => choose('design')}>
          <SlidersHorizontal /> Design
        </button>
        <button aria-pressed={tab === 'code'} onClick={() => choose('code')}>
          <Code2 /> Code
        </button>
        <button aria-pressed={tab === 'app'} onClick={() => choose('app')}>
          Codex or Claude
        </button>
      </div>
      {tab === 'design' ? (
        <VisualEditor {...props} />
      ) : tab === 'code' ? (
        <TextEditor {...props} />
      ) : (
        <DesignInApp {...props} apps={apps} count={count} address={address} />
      )}
    </>
  )
}
