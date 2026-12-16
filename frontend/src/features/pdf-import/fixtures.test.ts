import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { describe, expect, it } from 'vitest'
import { type Item, type Line, toLines } from './utils/lines'
import { findSizeLists } from './utils/sizes'
import { guessTitle, suggest, textLines } from './utils/suggest'
import { chooseVariants, findVariants } from './utils/variants'

// Selbst ausgedachte Test-PDFs in verschiedenen Schreibweisen, erzeugt mit fixtures/make.py.
const pdfs = import.meta.glob<string>('./fixtures/*.pdf', {
  query: '?inline',
  import: 'default',
  eager: true,
})

async function read(name: string) {
  const data = Uint8Array.from(atob(pdfs[`./fixtures/${name}`].split(',')[1]), (c) => c.charCodeAt(0))
  const doc = await getDocument({ data }).promise
  const lines: Line[] = []
  for (let page = 1; page <= doc.numPages; page++) {
    const { items } = await (await doc.getPage(page)).getTextContent()
    lines.push(...toLines(items as Item[], page))
  }
  return lines
}

async function importPdf(name: string, sizeIndex: number) {
  const all = await read(name)
  const lines = textLines(all)
  const sizes = findSizeLists(lines.map((l) => l.text))
  const count = sizes[0]?.sizes.length ?? 0
  const chapters = suggest(
    chooseVariants(
      lines,
      findVariants(lines).map((v) => v.labels[0]),
    ),
    {
      count,
      index: sizeIndex,
    },
  )
  return {
    title: guessTitle(all),
    sizes,
    chapters: chapters
      .filter((c) => c.selected)
      .map((c) => ({
        title: c.title,
        todos: c.sections.flatMap((s) =>
          s.todos.map((t) => (t.counter ? `${t.text} [${t.counter.target} ${t.counter.unit}]` : t.text)),
        ),
      })),
  }
}

describe('PDF-Import mit verschiedenen Anleitungen', () => {
  it('englische Mütze: Größen „XS (S, M, L, XL)“, Runden, „more times“', async () => {
    const hat = await importPdf('cozy-hat-en.pdf', 2)
    expect(hat.title).toBe('Cozy Ribbed Hat')
    expect(hat.sizes.map((s) => s.label)).toEqual(['Größe', 'Head circumference'])
    expect(hat.chapters).toEqual([
      {
        title: 'Brim',
        todos: [
          'Cast on 104 sts and join to work in the round, being careful not to twist.',
          'Repeat Rnd 1 9 more times. [10 Runden]',
        ],
      },
      { title: 'Body', todos: ['Knit 34 rounds in stockinette stitch. [34 Runden]'] },
      {
        title: 'Crown Decreases',
        todos: [
          'Repeat rnds 1-3 twice. [6 Runden]',
          'Kontrolle: You should now have 77 sts.',
          'Cut the yarn, thread it through the remaining stitches and pull tight.',
        ],
      },
    ])
  })

  it('deutsche Socken: Größen „36/37 (38/39) 40/41“, „R 1:“, „noch 14 Mal“', async () => {
    const socks = await importPdf('socken-de.pdf', 1)
    expect(socks.sizes[0].sizes).toEqual(['36/37', '38/39', '40/41'])
    expect(socks.chapters).toEqual([
      {
        title: 'Bündchen',
        todos: [
          'Schlage 60 M an und verteile sie auf 4 Nadeln.',
          'Wiederhole Runde 1 noch 14 Mal. [15 Runden]',
        ],
      },
      { title: 'Schaft', todos: ['Stricke 40 Runden glatt rechts. [40 Runden]'] },
      {
        title: 'Ferse',
        todos: [
          'Wiederhole R 1 und 2 insgesamt 7 Mal. [14 Reihen]',
          'Kontrolle: Nun liegen 30 M auf der Nadel.',
        ],
      },
      { title: 'Fuß', todos: ['Stricke glatt rechts, bis der Fuß 19 cm lang ist.'] },
    ])
  })

  it('zweispaltiger Schal: Größen „S [M, L]“, Kapitel ohne Teil-Überschrift', async () => {
    const scarf = await importPdf('schal-zweispaltig.pdf', 0)
    expect(scarf.title).toBe('Wolkenschal')
    expect(scarf.chapters).toEqual([
      {
        title: 'Anschlag',
        todos: ['Schlage 40 Maschen an.', 'Arbeite Reihen 1 und 2 insgesamt 3 Mal. [6 Reihen]'],
      },
      {
        title: 'Muster',
        todos: [
          'Wiederhole die Reihen 1-5 noch 19 Mal. [100 Reihen]',
          'Kontrolle: Es sollten nun 105 Reihen gestrickt sein.',
        ],
      },
    ])
  })
})
