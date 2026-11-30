// BLUECORE: tests for the MARC import (../marc-import.js)
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { convertMarcFile, getConvertedMarc, isMarcImport, MARC_IMPORT_URL } from '../marc-import.js'

const CBD = '<rdf:RDF><bf:Instance/><bf:Work/></rdf:RDF>'
const file = new File(['<record/>'], 'record.xml')

function mockFetch(status, body) {
  globalThis.fetch = vi.fn().mockResolvedValue({ ok: status < 400, status, text: async () => body })
}

describe('convertMarcFile', () => {
  beforeEach(() => window.localStorage.setItem('marva_jwt', 'token123'))

  it('asks the API for a CBD, with the login token', async () => {
    mockFetch(200, CBD)
    await convertMarcFile('/api/marc2bibframe', file)
    const [url, options] = fetch.mock.calls[0]
    expect(url).toBe('/api/marc2bibframe')
    expect(options.headers.Accept).toBe('application/cbd+xml')
    expect(options.headers.Authorization).toBe('Bearer token123')
    expect(options.body.get('file').name).toBe('record.xml')
  })

  it('keeps the record for the Load page to open', async () => {
    mockFetch(200, CBD)
    const url = await convertMarcFile('/api/marc2bibframe', file)
    expect(url).toBe(MARC_IMPORT_URL + 'record.xml')
    expect(getConvertedMarc(url)).toBe(CBD)
  })

  it("shows the API's reason when conversion fails, and keeps nothing", async () => {
    mockFetch(413, JSON.stringify({ detail: 'Received 2 records; this endpoint converts one.' }))
    await expect(convertMarcFile('/api/marc2bibframe', file)).rejects.toThrow('Received 2 records')
    expect(getConvertedMarc(MARC_IMPORT_URL)).toBeNull()
  })
})

describe('file types', () => {
  it('sends a binary .mrc file to the API too', async () => {
    mockFetch(200, CBD)
    const url = await convertMarcFile('/api/marc2bibframe', new File(['01788cam'], 'record.mrc'))
    expect(fetch.mock.calls[0][1].body.get('file').name).toBe('record.mrc')
    expect(getConvertedMarc(url)).toBe(CBD)
  })

  it('turns away other files without calling the API', async () => {
    globalThis.fetch = vi.fn()
    const pdf = new File(['%PDF'], 'record.pdf')
    await expect(convertMarcFile('/api/marc2bibframe', pdf)).rejects.toThrow('Only MARC (.mrc) or MARCXML (.xml)')
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('getConvertedMarc', () => {
  it('leaves every other URL to the normal loader', async () => {
    mockFetch(200, CBD)
    await convertMarcFile('/api/marc2bibframe', file)
    expect(getConvertedMarc('http://localhost/api/instances/abc')).toBeNull()
    expect(getConvertedMarc(undefined)).toBeNull()
  })
})

describe('isMarcImport', () => {
  const record = (...uris) => ({ rt: Object.fromEntries(uris.map((URI, i) => [`rt${i}`, { URI }])) })

  it('is true for a record from a MARC import (placeholder URIs)', () => {
    expect(isMarcImport(record('urn:x-marc-bibframe:20965281#Work', 'urn:x-marc-bibframe:20965281#Instance'))).toBe(true)
    expect(isMarcImport(record('http://example.org/20965281#Work', 'http://example.org/20965281#Instance'))).toBe(true)
  })

  it('is false for every other record', () => {
    expect(isMarcImport(record('http://localhost/works/c6dbce49-ad2a-4711-bba5-2cdde653bc8f'))).toBe(false)
    expect(isMarcImport(record('http://id.loc.gov/resources/works/23960506'))).toBe(false)
    expect(isMarcImport(null)).toBe(false)
  })
})
