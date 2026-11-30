// BLUECORE: tests for the links shown after Post (../utils.js)
import { describe, it, expect } from 'vitest'
import { bluecorePostLinks, isBluecoreRecordUrl } from '../utils.js'

const SEARCH = 'http://localhost/api/search'
const UUID = 'c6dbce49-ad2a-4711-bba5-2cdde653bc8f'

describe('bluecorePostLinks', () => {
  it('keeps links to records opened from Blue Core', () => {
    const links = [
      { type: 'Work', url: `http://localhost/works/${UUID}`, env: 'staging' },
      { type: 'Instance', url: `http://localhost/instances/${UUID}`, env: 'staging' },
    ]
    expect(bluecorePostLinks(links, SEARCH)).toEqual(links)
  })

  it('sends placeholder links (MARC import, new record) to Blue Core Search instead', () => {
    const links = [
      { type: 'Work', url: 'http://example.org/20965281', env: 'staging' },
      { type: 'Instance', url: 'https://preprod-8230.id.loc.gov/resources/instances/e1234567', env: 'staging' },
    ]
    expect(bluecorePostLinks(links, SEARCH)).toEqual([
      { type: 'record', url: SEARCH, env: 'Blue Core Search' },
    ])
  })

  it('changes nothing outside Blue Core (no search page)', () => {
    const links = [{ type: 'Instance', url: 'http://example.org/1', env: 'staging' }]
    expect(bluecorePostLinks(links, undefined)).toEqual(links)
  })
})

describe('isBluecoreRecordUrl', () => {
  it('knows Instance, Work and Hub addresses', () => {
    for (const kind of ['instances', 'works', 'hubs']) {
      expect(isBluecoreRecordUrl(`https://stage.bcld.info/${kind}/${UUID}`)).toBe(true)
    }
    expect(isBluecoreRecordUrl('http://example.org/20965281')).toBe(false)
    expect(isBluecoreRecordUrl(`http://localhost/other/${UUID}`)).toBe(false)
  })
})
