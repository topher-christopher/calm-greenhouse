/** Keeps the screen on in Desk Stand mode where the browser supports it; silent otherwise. */
let sentinel: WakeLockSentinel | null = null
let wanted = false

async function acquire() {
  if (!wanted || sentinel || document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
  try {
    const lock = await navigator.wakeLock.request('screen')
    if (!wanted) return void lock.release()
    sentinel = lock
    lock.addEventListener('release', () => (sentinel = null))
  } catch {
    // Low battery or an insecure origin. The room still works, the screen may just dim.
  }
}

export function setWakeLock(on: boolean) {
  wanted = on
  if (on) void acquire()
  else {
    void sentinel?.release().catch(() => {})
    sentinel = null
  }
}

document.addEventListener('visibilitychange', () => void acquire())
