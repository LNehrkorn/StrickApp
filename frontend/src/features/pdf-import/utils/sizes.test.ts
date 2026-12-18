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

  it('kennt Größen ohne Klammern, wie sie in vielen Anleitungen stehen', () => {
    const sizes = (...lines: string[]) => findSizeLists(lines)[0]?.sizes
    expect(sizes('Größe: S/M/L/XL')).toEqual(['S', 'M', 'L', 'XL'])
    expect(sizes('Größe: S - M - L - XL - XXL - XXXL')).toEqual(['S', 'M', 'L', 'XL', 'XXL', 'XXXL'])
    expect(sizes('Größen: S, M, L, XL')).toEqual(['S', 'M', 'L', 'XL'])
    expect(sizes('Gr. 36/38 (40/42) 44/46')).toEqual(['36/38', '40/42', '44/46'])
    expect(sizes('Größe 36/38 und 40/42')).toEqual(['36/38', '40/42'])
    expect(sizes('Sizes: S (M, L, 1X, 2X, 3X)')).toEqual(['S', 'M', 'L', '1X', '2X', '3X'])
    expect(sizes('Size: Small (Medium, Large)')).toEqual(['Small', 'Medium', 'Large'])
    expect(sizes('Größen:', 'XS (S) M (L)')).toEqual(['XS', 'S', 'M', 'L'])
  })

  it('nimmt Größennamen aus einer Kopfzeile, wenn das Wort „Größe“ fehlt', () => {
    expect(
      findSizeLists([
        'XS S M L',
        'Schlage 20 (22, 24, 26) M an.',
        'Abnehmen bis 10 (11, 12, 13) M.',
        'Noch 4 (4, 5, 5) Mal.',
      ]),
    ).toEqual([{ label: 'Größe', sizes: ['XS', 'S', 'M', 'L'] }])
  })

  it('setzt Größen mit Bindestrich ein, lässt Spannen aber stehen', () => {
    expect(resolveSizes('Schlage 68-76-84-92-104 M an, 250-300 g Garn.', 5, 2)).toBe(
      'Schlage 84 M an, 250-300 g Garn.',
    )
  })
})
