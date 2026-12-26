import assert from 'node:assert/strict'
import { test } from 'node:test'
import { skylineResponse } from '../server/skyline-page.js'
import { skylineFrom } from '../src/skyline/data.js'
import { profileCard, viewFrom } from '../src/skyline/links.js'
import example from '../src/skyline/sample.json' with { type: 'json' }

const { owner, repos } = example
const site = 'http://127.0.0.1:4178'
async function request(params, method = 'GET') {
  const headers = {}
  const res = {
    headers,
    setHeader(key, value) {
      headers[key] = value
    },
    end(body) {
      this.body = body
    },
  }
  await skylineResponse({ method }, res, { owner, ...params }, site)
  return res
}

test('shared maps carry the illustration, lighting and optional focus across devices', async () => {
  for (const projects of [
    repos,
    Array.from({ length: 64 }, (_, i) => ({ ...repos[0], name: 'repo-' + i })),
  ]) {
    const scene = skylineFrom(owner, projects)
    const { url, image, markdown } = profileCard(scene, 'night', projects[0].name, site)
    const link = new URL(url, site)
    const code = link.searchParams.get('v')
    assert.equal(code.length, projects.length * 4 + 2)
    assert.deepEqual(viewFrom(link), { owner, name: projects[0].name, time: 'night' })
    assert.ok(markdown.includes('](' + image + ')](' + link.href.split('#')[0] + ')'))
    const page = await request({ code })
    assert.equal(page.statusCode, 200)
    assert.ok(page.body.includes('property="og:image" content="' + image + '"'))
    assert.ok(page.headers['Content-Security-Policy'].includes('https://api.github.com'))
    const head = await request({ code, picture: true }, 'HEAD')
    assert.equal(head.headers['Content-Type'], 'image/png')
    assert.equal(head.body, undefined)
    const png = await request({ code, picture: true })
    assert.equal(png.statusCode, 200)
    assert.equal(png.body.subarray(1, 4).toString(), 'PNG')
    assert.deepEqual([png.body.readUInt32BE(16), png.body.readUInt32BE(20)], [1200, 630])
  }
})

test('invalid cards and owner names never render a page or picture', async () => {
  const card = profileCard(skylineFrom(owner, repos), 'day', undefined, site)
  const code = new URL(card.image).searchParams.get('v')
  for (const params of [
    { owner: '@me' },
    { owner: 'Example' },
    { owner: 'bad/profile' },
    { owner: '<img>' },
    { owner: 'login' },
    { owner: 'repo--name' },
    { owner: 'a'.repeat(40) },
    { code: '1dZZ' },
    { code: code + code },
    { code: ['abc'] },
    { code: '' },
  ]) {
    const response = await request({ code, ...params })
    assert.equal(response.statusCode, 404)
    assert.equal(response.headers['Cache-Control'], 'private,no-store')
  }
  assert.equal((await request({ code }, 'POST')).statusCode, 405)
})
