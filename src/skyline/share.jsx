import { useState, useRef, useEffect } from 'preact/hooks'
import { Copy, Check, Share2, Download, X } from 'lucide-preact'
import { skylineCard } from './scene.js'
import { profileCard } from './links.js'

function CopyText({ text, children, markdown = false }) {
  const [msg, set] = useState('')
  const input = useRef()
  useEffect(() => {
    if (msg === 'manual') input.current?.select()
    if (msg === 'copied') {
      const timer = setTimeout(() => set(''), 2000)
      return () => clearTimeout(timer)
    }
  }, [msg])
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      set('copied')
    } catch {
      set('manual')
    }
  }
  return (
    <>
      <button type="button" onClick={copy}>
        {msg === 'copied' ? (
          <>
            <Check size={16} />
            Copied
          </>
        ) : (
          <>
            <Copy size={16} />
            {children}
          </>
        )}
      </button>
      {msg === 'manual' && (
        <textarea
          readOnly
          rows={markdown ? 4 : 2}
          ref={input}
          value={text}
          aria-label={markdown ? 'README Markdown' : 'Public link'}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </>
  )
}

export default function ShareView({ map, active, time, close }) {
  const ref = useRef()
  const { owner, lots } = map
  const [image, set] = useState()
  const [error, warn] = useState('')
  const { file, markdown, url } = profileCard(map, time, active?.name)
  const link = location.origin + url
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    let url,
      alive = true
    document.fonts.ready
      .then(() => skylineCard({ owner, lots, time }))
      .then((blob) => {
        if (!alive) return
        if (!blob) throw Error()
        url = URL.createObjectURL(blob)
        set({ url, blob })
      })
      .catch(() => {
        if (alive) warn('Couldn’t draw the postcard. You can still copy the link.')
      })
    return () => {
      alive = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [])
  async function share() {
    const data = { url: link, title: '@' + owner + ' on OpenToken' }
    try {
      const files = image ? [new File([image.blob], file, { type: 'image/png' })] : []
      if (files.length && navigator.canShare?.({ ...data, files })) data.files = files
      await navigator.share(data)
    } catch (e) {
      if (e.name !== 'AbortError') warn('Sharing isn’t available here. Try Copy link.')
    }
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="postcard-title"
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) ref.current.close()
      }}
    >
      <div class="postcard">
        <div class="row">
          <h2 id="postcard-title">Share this city</h2>
          <button class="close" aria-label="Close" onClick={() => ref.current.close()}>
            <X size={20} />
          </button>
        </div>
        {image ? (
          <img alt={'@' + owner + '’s city'} src={image.url} width="1200" height="630" />
        ) : (
          !error && <p role="status">Drawing the postcard…</p>
        )}
        {error && <p role="alert">{error}</p>}
        <p>
          {active
            ? 'The link opens ' + owner + '/' + active.name + '.'
            : 'The link includes the GitHub handle @' + owner + '.'}{' '}
          It includes the skyline for the preview. The live map can change as projects update.
        </p>
        <div class="buttons">
          {navigator.share && (
            <button type="button" class="primary" onClick={share}>
              <Share2 size={16} />
              Share
            </button>
          )}
          <CopyText text={link}>Copy link</CopyText>
          {image && (
            <a href={image.url} download={file}>
              <Download size={16} />
              Save PNG
            </a>
          )}
        </div>
        {markdown && (
          <details>
            <summary>Put the city on a GitHub profile</summary>
            <p>
              Paste this line into your profile README. The picture keeps this view. Clicking it opens your
              current public projects.
            </p>
            <pre>{markdown}</pre>
            <div class="buttons">
              <CopyText text={markdown} markdown>
                Copy Markdown
              </CopyText>
            </div>
          </details>
        )}
      </div>
    </dialog>
  )
}
