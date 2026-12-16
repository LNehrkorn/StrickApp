import { useEffect } from 'react'

// Hält den Bildschirm an, solange die Komponente sichtbar ist (z. B. beim Zählen).
export function useWakeLock(active = true) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    const request = () =>
      navigator.wakeLock.request('screen').then(
        (l) => {
          lock = l
        },
        () => {}, // abgelehnt, z. B. im Stromsparmodus: dann eben ohne
      )
    // iOS gibt die Sperre beim Wechsel in den Hintergrund frei, also beim Zurückkommen neu holen.
    const onVisible = () => document.visibilityState === 'visible' && request()
    request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      lock?.release()
    }
  }, [active])
}
