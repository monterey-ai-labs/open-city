import test from 'node:test'
import assert from 'node:assert/strict'
import { spotAt, validate } from '../src/city/blueprint.js'
import { height } from '../src/city/art/buildings.js'
import { lotPoint } from '../src/city/art/coast.js'
import { getSkyline, ownerFrom, publicRepos, skylineFrom } from '../src/skyline/data.js'

const owner = 'example-lab'
const row = (name, other = {}) => ({
  name,
  owner: { login: 'Example-Lab' },
  full_name: 'Example-Lab/' + name,
  private: false,
  visibility: 'public',
  fork: false,
  archived: false,
  stargazers_count: 17,
  size: 512,
  language: 'C++',
  ...other,
})
const example = publicRepos(owner, [row('clock')])[0]
const reply = (body) => async () => Response.json(body)

test('only an exact GitHub handle or profile can specify an account', () => {
  for (const input of [
    'example-lab',
    '  @Example-Lab ',
    'github.com/EXAMPLE-lab/',
    'https://github.com/example-lab',
  ])
    assert.equal(ownerFrom(input), owner)
  for (const input of ['a', 'a-1', '9', 'a'.repeat(39)]) assert.equal(ownerFrom(input), input)
  for (const input of [
    null,
    {},
    [],
    '',
    'a'.repeat(40),
    '-a',
    'a-',
    'a--b',
    'a_b',
    'a b',
    'a#b',
    '@@user',
    'github.com/settings',
    'https://gitlab.com/name',
    'https://github.com@other.test/name',
    'https://other.test/github.com/name',
    'https://github.com/owner/repo',
    'github.com/owner?tab=stars',
    'github.com/a%2fb',
    'github.com/@name',
    'ｔｅｓｔ',
  ])
    assert.equal(ownerFrom(input), null)
})

test('one anonymous public lookup keeps only approved fields and ignores all supplied destinations', async () => {
  const rows = [
    row('.github', {
      description: 'secret',
      url: 'javascript:bad',
      html_url: 'https://elsewhere.invalid',
      archived: true,
    }),
    row('tiny-game', { language: '<script>secret</script>' }),
    row('Tiny-Game'),
    row('notebook', { language: 'Jupyter Notebook' }),
    row('fork', { fork: true }),
    row('foreign', { owner: { login: 'visitor' } }),
    row('other', { full_name: 'Other/other' }),
    row('private', { private: true }),
    row('hidden', { visibility: 'internal' }),
    row('missing', { private: undefined }),
    row('weird', { stargazers_count: -1 }),
    row('large', { size: 1e23 }),
    row('unclear', { fork: 'false' }),
    row('wrong', { archived: 0 }),
    row('bad', { owner: { login: ['Example-Lab'] } }),
    row('not-sure', { size: 2.2 }),
    row('..'),
    row('nested/path'),
    row('x'.repeat(101)),
    row('example%2fsecret'),
    row('javascript:bad'),
    null,
    42,
  ]
  const requests = []
  const { signal } = new AbortController()
  const result = await getSkyline('@Example-Lab', signal, async (url, options) => {
    requests.push({ url, options })
    return Response.json(rows)
  })
  assert.deepEqual(requests, [
    {
      url: 'https://api.github.com/users/example-lab/repos?type=owner&sort=pushed&direction=desc&per_page=100',
      options: {
        signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        mode: 'cors',
        redirect: 'error',
        headers: { Accept: 'application/vnd.github+json' },
      },
    },
  ])
  assert.equal(result.owner, owner)
  assert.equal(result.forksOnly, false)
  assert.equal(result.truncated, false)
  assert.deepEqual(
    result.lots.map(({ address, building, ...rest }) => rest),
    [
      { name: '.github', language: 'C++', stars: 17, sizeKB: 512, fork: false, archived: true },
      { ...example, name: 'tiny-game', language: null },
      { ...example, name: 'notebook', language: 'Jupyter Notebook' },
    ],
  )
  assert.doesNotMatch(JSON.stringify(result), /secret|javascript:|elsewhere|<|>/i)
})

test('the newest 64 originals on the first page win, with a fallback for fork-only accounts', async () => {
  const page = Array.from({ length: 110 }, (_, n) => row('repo-' + n, { fork: n < 8 }))
  const result = await getSkyline(owner, null, reply(page))
  assert.equal(result.lots.length, 64)
  assert.equal(result.lots[0].name, 'repo-8')
  assert.equal(result.lots.at(-1).name, 'repo-71')
  assert.equal(result.truncated, true)
  const forks = Array.from({ length: 100 }, (_, n) => row('fork-' + n, { fork: true }))
  const fallback = await getSkyline(owner, null, reply([...forks, row('on-second-page')]))
  assert.ok(fallback.forksOnly)
  assert.ok(fallback.lots.every((l) => l.fork))
  assert.equal(fallback.lots.length, 64)
  const linked = await getSkyline(owner, null, async () =>
    Response.json([row('here')], { headers: { link: '<https://other.invalid>; rel="next"' } }),
  )
  assert.ok(linked.truncated)
  assert.equal(linked.lots.length, 1)
})

test('1 to 64 unique lots form a repeatable district with room to see the buildings behind', () => {
  const sample = Array.from({ length: 64 }, (_, i) => ({
    ...example,
    name: 'local-' + i,
    language: i % 2 ? 'JavaScript' : null,
    sizeKB: [1, 4, 64, 1024, 8192, 32768][i % 6],
  }))
  for (let n = 1; n <= 64; n++) {
    const repos = sample.slice(0, n)
    const { lots } = skylineFrom(owner, repos)
    assert.equal(lots.length, n)
    assert.equal(new Set(lots.map((l) => l.address)).size, n)
    if (n === 1) assert.equal(lots[0].address, 46)
    if (n === 5) assert.deepEqual(new Set(lots.map((l) => l.address)), new Set([46, 45, 38, 54, 47]))
    const sites = lots.map(({ address, building }, i) => {
      assert.ok(Number.isInteger(address) && address >= 1 && address <= 64)
      assert.equal(validate(building), null)
      assert.equal(building.floors, 1 + (i % 6))
      const { x, y } = spotAt(address)
      const [u, v] = lotPoint(x, y)
      return { u, v, roof: v - height(building) }
    })
    for (const back of sites)
      for (const front of sites)
        if (front.v > back.v && Math.abs(front.u - back.u) < 70) assert.ok(front.roof - back.roof >= 60)
    assert.deepEqual(skylineFrom(owner, repos.reverse()).lots.reverse(), lots)
  }
  const mono = skylineFrom(
    owner,
    sample.map((r) => ({ ...r, language: 'JavaScript', sizeKB: 2, stars: 0 })),
  ).lots
  for (const field of ['roof', 'wall', 'type'])
    assert.ok(new Set(mono.map((l) => l.building[field])).size >= 3)
})

test('invalid, empty, rate-limited, unavailable and canceled lookups fail safely without a retry', async () => {
  let calls = 0
  const unreachable = async () => {
    calls++
    throw Error('secret response')
  }
  await assert.rejects(getSkyline('../bad', null, unreachable), /username/)
  const c = new AbortController()
  c.abort()
  await assert.rejects(getSkyline(owner, c.signal, unreachable), { name: 'AbortError' })
  assert.equal(calls, 0)
  await assert.rejects(getSkyline(owner, null, unreachable), /Check your connection/)
  assert.equal(calls, 1)
  await assert.rejects(getSkyline(owner, null, reply([])), /No public repositories/)
  await assert.rejects(getSkyline(owner, null, reply({ message: 'secret' })), /Try again later/)
  for (const [status, message] of [
    [404, /find that account/],
    [403, /limiting/],
    [429, /limiting/],
    [503, /Try again later/],
  ])
    await assert.rejects(
      getSkyline(owner, null, async () => new Response('secret response', { status })),
      message,
    )
  const active = new AbortController()
  await assert.rejects(
    getSkyline(owner, active.signal, async () => {
      active.abort()
      return Response.json([row('too-late')])
    }),
    { name: 'AbortError' },
  )
})
