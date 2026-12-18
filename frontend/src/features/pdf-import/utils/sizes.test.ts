import { describe, expect, it } from 'vitest'
import { findSizeLists, resolveSizes } from './sizes'

describe('Größen', () => {
  it('findet Größenlisten und passende Maßzeilen, aber keine Garnmengen', () => {
    const info = ['Größen: UK: 1 (2) 3 (4)', 'EU: 30 (31) 32 (33)', 'Garn: 50 (60) 70 (80) g Wolle']
    expect(findSizeLists(info)).toEqual([
      { label: 'UK', sizes: ['1', '2', '3', '4'] },
      { label: 'EU', sizes: ['30', '31', '32', '33'] },
    ])
  })

  it('kennt Buchstaben, Kommalisten, eckige Klammern und Sockengrößen', () => {
    expect(findSizeLists(['Sizes: XS (S, M, L, XL)', 'Chest: 80 (88, 96, 104, 112) cm'])).toEqual([
      { label: 'Größe', sizes: ['XS', 'S', 'M', 'L', 'XL'] },
      { label: 'Chest', sizes: ['80', '88', '96', '104', '112'] },
    ])
    expect(findSizeLists(['Größen: S [M, L]'])).toEqual([{ label: 'Größe', sizes: ['S', 'M', 'L'] }])
    expect(findSizeLists(['Größe: 36/37 (38/39) 40/41'])[0].sizes).toEqual(['36/37', '38/39', '40/41'])
  })

  it('errät die Anzahl der Größen, wenn keine Größenzeile da ist', () => {
    expect(
      findSizeLists(['Schlage 20 (22, 24) M an.', 'Abnehmen bis 10 (11, 12) M.', 'Noch 4 (4, 5) Mal.']),
    ).toEqual([{ label: 'Größe', sizes: ['1', '2', '3'] }])
  })

  it('setzt die gewählte Größe ein, in jeder Schreibweise und über Zeilenumbrüche', () => {
    expect(resolveSizes('Schlage 20 (20) 22\n(24) M an.', 4, 2)).toBe('Schlage 22 M an.')
    expect(resolveSizes('Cast on 88 (96, 104) sts.', 3, 1)).toBe('Cast on 96 sts.')
    expect(resolveSizes('Schlage 40 [44, 48] M an, dann 52/56/60 R.', 3, 2)).toBe(
      'Schlage 48 M an, dann 60 R.',
    )
  })

  it('lässt Zahlenreihen mit anderer Länge stehen', () => {
    expect(resolveSizes('Reihe 1 (Rück-R) und 3 (4) 5', 4, 1)).toBe('Reihe 1 (Rück-R) und 3 (4) 5')
  })

  it('kennt Doppelgrößen, Spannen, Doppelpunkte und Ordnungszahlen', () => {
    expect(findSizeLists(['Größen XS/S (M/L) XL/XXL passend zum Brustumfang'])[0].sizes).toEqual([
      'XS/S',
      'M/L',
      'XL/XXL',
    ])
    expect(findSizeLists(['Größen: XXS (XS) S (M) 2XL'])[0].sizes).toEqual(['XXS', 'XS', 'S', 'M', '2XL'])
    expect(resolveSizes('Garn: 250-300 (300) 350 g', 3, 0)).toBe('Garn: 250-300 g')
    expect(resolveSizes('Schlage 40 [44: 48] M an.', 3, 1)).toBe('Schlage 44 M an.')
    expect(resolveSizes('in jeder 14. (12.) 10. Runde', 3, 1)).toBe('in jeder 12. Runde')
  })
})
