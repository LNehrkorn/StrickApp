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


# Anleitungen im Stil von Designer-PDFs: fette Überschriften in Fließtextgröße, Tabellen
# („1. Reihe (Hin-R):  Stricke …“ mit eingerückter Fortsetzung), Querformat mit zwei Spalten.
def layout(name, pages, size=(W, H), columns=1, body=11):
    c = Canvas(name, pagesize=size)
    pw, ph = size
    width = (pw - 72 - 40 * (columns - 1)) / columns
    lead = body * 1.75

    def wrap(text, font, w):
        line, lines = '', []
        for word in text.split():
            if pdfmetrics.stringWidth(f'{line} {word}'.strip(), font, body) > w:
                lines.append(line)
                line = word
            else:
                line = f'{line} {word}'.strip()
        return lines + [line]

    for page in pages:
        col, y = 0, ph - 50
        for kind, *parts in page:
            x = 36 + col * (width + 40)
            if kind == 'col':  # in Spalte n weiterschreiben (rechts zuerst prüft die Leseordnung)
                col, y = parts[0], ph - 50
            elif kind == 'title':
                c.setFont('Bold', 24)
                c.drawString(x, y, parts[0])
                y -= 3 * lead
            elif kind == 'h':  # fett, gleiche Größe wie der Fließtext
                c.setFont('Bold', body)
                c.drawString(x, y, parts[0])
                y -= lead
            elif kind in ('p', 'small'):
                s = body if kind == 'p' else body - 1
                for l in wrap(parts[0], 'Sans', width):
                    c.setFont('Sans', s)
                    c.drawString(x, y, l)
                    y -= lead
                y -= lead
            elif kind == 'row':  # Beschriftung links, Text rechts, Fortsetzung eingerückt
                label, text = parts
                c.setFont('Sans', body)
                c.drawString(x, y, label)
                for l in wrap(text, 'Sans', width - 110):
                    c.drawString(x + 110, y, l)
                    y -= lead
        c.setFont('Sans', body + 1)
        c.drawString(pw / 2, 20, str(c.getPageNumber()))
        c.showPage()
    c.save()


layout('pullover-fett.pdf', [
    [('title', 'BEISPIEL PULLOVER'),
     ('small', 'Größen: XXS (XS) S (M) L'),
     ('small', 'Oberweite: 90 (96) 102 (108) 114 cm'),
     ('small', 'Garn: 300 (350) 350-400 (400) 450 g Wolle')],
    [('h', 'Größenguide'),
     ('p', 'Wähle die Größe, die etwa 20 cm mehr Weite als Dein Körper hat.'),
     ('h', 'Abkürzungen'),
     ('row', 'Zun-li:', 'Hebe den Querfaden mit der li. Nadel von vorne auf und stricke ihn re verschränkt'),
     ('h', 'Rückenteil'),
     ('p', 'Stricke folgendermaßen: Schlage 80 (86) 92 (98) 104 M an.'),
     ('p', 'Stricke folgendermaßen:'),
     ('row', '1. Reihe (Hin-R):', 'Stricke 2 re, Zun-li, stricke re bis 2 M vor Ende der Reihe, Zun-re, stricke 2 re bis zum Ende.'),
     ('row', '2. Reihe (Rück-R):', 'Stricke alle M li.'),
     ('p', 'Stricke diese 2 Reihen insgesamt 3 (4) 5 (6) 7 Mal (= 86 (94) 102 (110) 118 M).'),
     ('p', 'Stricke 10 Reihen glatt rechts.'),
     ('h', 'Ärmel'),
     ('p', 'Nimm 50 (54) 58 (62) 66 M rund um den Armausschnitt auf.'),
     ('row', '1. Rd:', 'Stricke alle M re.'),
     ('row', '2. Rd:', 'Stricke 1 re, Abn-li, stricke re bis 3 M vor Ende der Runde, Abn-re, 1 re.'),
     ('p', 'Stricke obenstehende 2 Runden 12 (12) 14 (14) 16 Mal.'),
     ('p', 'Stricke glatt rechts, bis der Ärmel in jeder 8. (8.) 6. (6.) 6. Runde abgenommen hat.'),
     ('h', 'Fertigstellung'),
     ('p', 'Vernähe alle Fäden und spanne den Pullover.')],
    [('title', 'BEISPIEL PULLOVER'), ('p', 'Danke fürs Stricken!')],
])

layout('jacke-quer.pdf', [
    [('title', 'Beispieljacke'),
     ('p', 'Größen XS/S (M/L) XL/XXL passend zur Oberweite'),
     ('p', 'Garn 200 (250) 300 g Mohair')],
    [('col', 1),
     ('h', 'START'),
     ('h', 'Rücken'),
     ('p', 'Schlage 50 (56) 62 M an und stricke 20 (22) 24 cm glatt rechts.'),
     ('h', 'Saum'),
     ('row', '1. R (Hin-R):', 'Stricke alle M re.'),
     ('row', '2. R (Rück-R):', 'Stricke alle M li.'),
     ('row', '3. R (Hin-R):', 'Kette alle M ab.'),
     ('h', 'Ärmel'),
     ('p', 'Nimm 40 (44) 48 M auf.'),
     ('row', '1.-4. Rd:', 'Stricke alle M re.'),
     ('row', '5. Rd:', 'Kette alle M ab.'),
     ('col', 0),
     ('h', 'BEGRIFFE'),
     ('row', 'Hin-R', 'Hinreihe, die Maschen rechts stricken'),
     ('row', 'Rück-R', 'Rückreihe, die Maschen links stricken'),
     ('h', 'ABLAUF'),
     ('p', 'Die Jacke wird von oben nach unten in einem Stück gestrickt und die Ärmel werden zum Schluss angestrickt.')],
], size=(H, W), columns=2, body=10)
