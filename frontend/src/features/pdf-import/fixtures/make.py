# Erzeugt die Test-PDFs (selbst ausgedachte Anleitungen, frei von Rechten): python3 make.py
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

pdfmetrics.registerFont(TTFont('Sans', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('Bold', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
W, H = A4


def write(name, pages, columns=1):
    c = Canvas(name, pagesize=A4)
    width = (W - 120 - 30 * (columns - 1)) / columns
    for page in pages:
        col, y = 0, H - 60
        for size, text in page:
            if text == '|':  # nächste Spalte
                col, y = col + 1, H - 60
                continue
            font = 'Bold' if size > 10 else 'Sans'
            words, line, lines = text.split(), '', []
            for w in words:
                if pdfmetrics.stringWidth(f'{line} {w}'.strip(), font, size) > width:
                    lines.append(line)
                    line = w
                else:
                    line = f'{line} {w}'.strip()
            lines.append(line)
            for l in lines:
                c.setFont(font, size)
                c.drawString(60 + col * (width + 30), y, l)
                y -= size * 1.35
            y -= size * 1.35
        c.drawString(W / 2, 30, str(c.getPageNumber()))
        c.showPage()
    c.save()


B, S, T, X = 10, 13, 20, 26  # Fließtext, Kapitel, Teil, Titel

write('cozy-hat-en.pdf', [
    [(X, 'Cozy Ribbed Hat'), (B, 'A knitting pattern by Example Studio')],
    [(T, 'Materials'),
     (B, 'Sizes: XS (S, M, L, XL)'),
     (B, 'Head circumference: 48 (51, 54, 57, 60) cm'),
     (B, 'Yarn: 80 (90, 100, 110, 120) g of worsted weight wool.'),
     (T, 'Pattern'),
     (S, 'Brim'),
     (B, 'Cast on 88 (96, 104, 112, 120) sts and join to work in the round, being careful not to twist.'),
     (B, 'Rnd 1: *K2, p2; rep from * to end.'),
     (B, 'Repeat Rnd 1 9 more times.'),
     (S, 'Body'),
     (B, 'Knit 30 (32, 34, 36, 38) rounds in stockinette stitch.'),
     (S, 'Crown Decreases'),
     (B, 'Rnd 1: *K6, k2tog; rep from * to end.'),
     (B, 'Rnds 2-3: Knit.'),
     (B, 'Repeat rnds 1-3 twice. You should now have 63 (70, 77, 84, 91) sts.'),
     (B, 'Cut the yarn, thread it through the remaining stitches and pull tight.')],
])

write('socken-de.pdf', [
    [(X, 'Gemütliche Ringelsocken'), (B, 'Eine Anleitung zum Ausprobieren')],
    [(T, 'Material'),
     (B, 'Größe: 36/37 (38/39) 40/41'),
     (B, 'Garn: 100 (100) 150 g Sockengarn.'),
     (T, 'Anleitung'),
     (S, 'Bündchen'),
     (B, 'Schlage 56 (60) 64 M an und verteile sie auf 4 Nadeln.'),
     (B, 'Runde 1: 2 M re, 2 M li im Wechsel.'),
     (B, 'Wiederhole Runde 1 noch 14 Mal.'),
     (S, 'Schaft'),
     (B, 'Stricke 40 Runden glatt rechts.'),
     (S, 'Ferse'),
     (B, 'R 1: 1 M abheben, re bis zum Ende.'),
     (B, 'R 2: 1 M abheben, li bis zum Ende.'),
     (B, 'Wiederhole R 1 und 2 insgesamt 7 Mal.'),
     (B, 'Nun liegen 28 (30) 32 M auf der Nadel.'),
     (S, 'Fuß'),
     (B, 'Stricke glatt rechts, bis der Fuß 18 (19) 20 cm lang ist.')],
])

write('schal-zweispaltig.pdf', [
    [(X, 'Wolkenschal'), (B, 'Größen: S [M, L]')],
    [(S, 'Anschlag'),
     (B, 'Schlage 40 [44, 48] Maschen an.'),
     (B, 'Reihe 1 (Hinreihe): alle M rechts.'),
     (B, 'Reihe 2 (Rückreihe): alle M links.'),
     (B, 'Arbeite Reihen 1 und 2 insgesamt 3 Mal.'),
     (B, '|'),
     (S, 'Muster'),
     (B, 'Reihen 1-4: kraus rechts.'),
     (B, 'Reihe 5: *2 M re zusammen, 1 Umschlag*, wiederholen.'),
     (B, 'Wiederhole die Reihen 1-5 noch 19 Mal.'),
     (B, 'Es sollten nun 105 Reihen gestrickt sein.')],
], columns=2)
