import { expect, test } from 'vitest'
import { yarnForecast } from './yarn'

const yarn = { name: '', color: '', skeins: 5, used: 3 }

test('rechnet den Verbrauch auf das ganze Projekt hoch', () => {
  expect(yarnForecast(yarn, 60)).toEqual({ left: 2, needed: 5, enough: true })
  expect(yarnForecast(yarn, 50)).toEqual({ left: 2, needed: 6, enough: false })
  expect(yarnForecast({ ...yarn, used: 1 }, 30)).toEqual({ left: 4, needed: 3.5, enough: true })
})

test('schätzt erst ab 10 % Fortschritt und mit Verbrauch', () => {
  expect(yarnForecast(yarn, 5)).toEqual({ left: 2 })
  expect(yarnForecast({ ...yarn, used: 0 }, 50)).toEqual({ left: 5 })
})
