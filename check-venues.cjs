const assert = require('node:assert/strict')
const { test } = require('node:test')
const { findVenues } = require('./src/server/venues')
const config = { FOURSQUARE_CLIENT_ID: 'test', FOURSQUARE_CLIENT_SECRET: 'test' }
const query = { near: 'East & West', day: '3' }

test('unconfigured and invalid searches do not issue requests', async () => {
  let calls = 0
  const request = () => { calls++ }
  assert.equal((await findVenues(query, {}, request)).status, 503)
  for (const fields of [{ id: '../' }, { ...query, day: '7' }, { ...query, limit: '99' }]) {
    assert.equal((await findVenues(fields, config, request)).status, 400)
  }
  assert.equal(calls, 0)
})

test('a city is one query field and the client sees only venue objects', async () => {
  const response = await findVenues(query, config, async url => {
    assert.equal(url.searchParams.get('near'), query.near)
    const items = [{ venue: { name: 'Park' } }]
    return { ok: true, json: async () => ({ response: { groups: [{ items }] } }) }
  })
  assert.deepEqual(response, { status: 200, data: [{ name: 'Park' }] })
})

test('failures do not echo provider details', async () => {
  const reply = await findVenues(query, config, async () => { throw new Error('upstream') })
  assert.deepEqual(reply, { status: 502 })
})
