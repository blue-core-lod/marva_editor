// #############################################################################
// #########################  Blue Core MARC Import  ###########################
// ##                                                                         ##
// ## Converts a MARC or MARCXML file to BIBFRAME for the Load page to open.  ##
// #############################################################################

// Placeholder put in the search box; Load.vue opens the converted record instead.
export const MARC_IMPORT_URL = '/marc-import/'

let convertedXml = null // the last converted record

// Converts the file with the API and returns the placeholder URL.
export async function convertMarcFile(convertUrl, file) {
  convertedXml = null
  // MARC or MARCXML only (a dropped file skips the picker's filter)
  if (!/\.(mrc|marc|xml)$/i.test(file.name)) throw new Error('Only MARC (.mrc) or MARCXML (.xml) files can be imported.')

  const token = window.localStorage.getItem('marva_jwt')
  const body = new FormData()
  body.append('file', file)

  const response = await fetch(convertUrl, {
    method: 'POST',
    headers: {
      'Accept': 'application/cbd+xml', // the record format Marva opens
      ...(token ? { 'Authorization': 'Bearer ' + token } : {})
    },
    body
  })
  const text = await response.text()

  if (!response.ok) {
    // show the API's reason (e.g. "Received 2 records")
    let detail = text || `HTTP ${response.status}`
    try { detail = JSON.parse(text).detail || detail } catch { /* not JSON */ }
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail))
  }

  convertedXml = text
  return MARC_IMPORT_URL + file.name
}

// The converted record for the placeholder URL, otherwise null
export function getConvertedMarc(url) {
  return typeof url === 'string' && url.startsWith(MARC_IMPORT_URL) ? convertedXml : null
}

// Placeholder URIs the conversion makes up (urn:x-marc-bibframe: since marc-bibframe 0.5.0,
// example.org before); Blue Core replaces them on Post
const MARC_IMPORT_URI = /^(urn:x-marc-bibframe:|https?:\/\/example\.org\/)/

// True when the open record came from a MARC import (still has placeholder URIs)
export function isMarcImport(activeProfile) {
  const resources = Object.values((activeProfile && activeProfile.rt) || {})
  return resources.some((rt) => typeof rt.URI === 'string' && MARC_IMPORT_URI.test(rt.URI))
}

// Lets EditPanel.vue call $isMarcImport(); installed in main.js
export const marcImportPlugin = {
  install(app) {
    app.config.globalProperties.$isMarcImport = isMarcImport
  }
}
