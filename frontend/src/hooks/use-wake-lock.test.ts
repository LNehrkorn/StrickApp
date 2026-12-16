import { renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { useWakeLock } from './use-wake-lock'

afterEach(() => vi.unstubAllGlobals())

test('holt die Sperre und gibt sie beim Verlassen frei', async () => {
  const release = vi.fn()
  const request = vi.fn().mockResolvedValue({ release })
  vi.stubGlobal('navigator', { wakeLock: { request } })
  const { unmount } = renderHook(() => useWakeLock())
  await vi.waitFor(() => expect(request).toHaveBeenCalledWith('screen'))
  unmount()
  expect(release).toHaveBeenCalled()
})

test('tut nichts, wenn der Browser es nicht kann', () => {
  vi.stubGlobal('navigator', {})
  expect(() => renderHook(() => useWakeLock()).unmount()).not.toThrow()
})
