/* global __BUILD_ID__ */

const BUILD_ID = typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : ''
const RELOAD_KEY = 'sanad-reloaded-build'
const CHECK_INTERVAL_MS = 5 * 60 * 1000
const MIN_CHECK_GAP_MS = 15 * 1000

let checking = false
let lastCheck = 0

function reloadWithFreshUrl(nextBuild) {
  const url = new URL(window.location.href)
  url.searchParams.set('v', `${nextBuild}-${Date.now().toString(36)}`)
  window.location.replace(url)
}

async function checkForUpdate(force = false) {
  if (!BUILD_ID || import.meta.env.DEV || checking || !navigator.onLine) return
  const now = Date.now()
  if (!force && now - lastCheck < MIN_CHECK_GAP_MS) return
  lastCheck = now
  checking = true
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store' })
    if (!response.ok) return
    const data = await response.json()
    const nextBuild = typeof data?.build === 'string' ? data.build : ''
    if (!nextBuild || nextBuild === BUILD_ID) return
    try {
      if (sessionStorage.getItem(RELOAD_KEY) === nextBuild) return
      sessionStorage.setItem(RELOAD_KEY, nextBuild)
    } catch {
      // Storage may be unavailable (private mode); reload once anyway.
    }
    reloadWithFreshUrl(nextBuild)
  } catch {
    // Offline or missing version.json — keep using the current build.
  } finally {
    checking = false
  }
}

// When a new build is published, a cached tab picks it up on focus or on return.
export function startUpdateWatcher() {
  if (!BUILD_ID || import.meta.env.DEV) return
  const onVisibility = () => {
    if (document.visibilityState === 'visible') void checkForUpdate()
  }
  const onFocus = () => {
    void checkForUpdate()
  }
  void checkForUpdate(true)
  window.addEventListener('focus', onFocus)
  document.addEventListener('visibilitychange', onVisibility)
  window.setInterval(() => {
    void checkForUpdate()
  }, CHECK_INTERVAL_MS)
}
