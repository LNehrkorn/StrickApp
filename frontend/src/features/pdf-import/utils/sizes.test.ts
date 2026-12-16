import { describe, expect, it } from 'vitest'
import { findSizeLists, resolveSizes } from './sizes'

describe('Größen', () => {
  const info = ['Größen: UK: 1 (2) 3 (4)', 'EU: 30 (31) 32 (33)', 'Nadeln: 8mm', 'Garn: 50 (60) 70 (80) g']

  it('findet die Größenlisten und hört nach der Liste auf', () => {
    expect(findSizeLists(info)).toEqual([
      { label: 'UK', sizes: ['1', '2', '3', '4'] },
      { label: 'EU', sizes: ['30', '31', '32', '33'] },
    ])
  })

  it('erkennt Größen aus Buchstaben', () => {
    expect(findSizeLists(['Größe: XS (S) M (L) XL', 'Brustumfang 80 (88) 96 (104) 112 cm'])).toEqual([
      { label: 'Größe 1', sizes: ['XS', 'S', 'M', 'L', 'XL'] },
      { label: 'Brustumfang', sizes: ['80', '88', '96', '104', '112'] },
    ])
  })

  it('setzt die gewählte Größe ein, auch über Zeilenumbrüche', () => {
    expect(resolveSizes('Schlage 20 (20) 22\n(24) M an. Stricke 4 Reihen.', 4, 2)).toBe(
      'Schlage 22 M an. Stricke 4 Reihen.',
    )
  })

  it('lässt Zahlenreihen mit anderer Länge stehen', () => {
    expect(resolveSizes('Reihe 1 (Rück-R) und 3 (4) 5', 4, 1)).toBe('Reihe 1 (Rück-R) und 3 (4) 5')
  })
})
