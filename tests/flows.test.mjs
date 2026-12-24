import assert from 'node:assert/strict'
import test from 'node:test'
import { bookingProblem, cancelReservation, createAppData, isAppData, reserve } from '../src/model.ts'
import { defaultNavigation, navigationHash, parseNavigation } from '../src/navigation.ts'

test('book, reload saved data, cancel, and book the released slot', () => {
  const request = { id: 'B2-04', start: 780, duration: 60 }
  const booked = reserve(createAppData(), request, 'new-booking')
  const reloaded = JSON.parse(JSON.stringify(booked))
  assert.equal(isAppData(reloaded), true)
  assert.match(bookingProblem(reloaded, request), /Reservation clash/)
  const cancelled = cancelReservation(reloaded, 'new-booking')
  assert.equal(bookingProblem(cancelled, request), '')
  assert.equal(reserve(cancelled, request, 'replacement').reservations.at(-1).key, 'replacement')
})

test('rejects a double click and an overlapping second booking', () => {
  const request = { id: 'B2-04', start: 780, duration: 60 }
  const first = reserve(createAppData(), request, 'first')
  assert.equal(reserve(first, request, 'first'), first)
  assert.equal(reserve(first, { ...request, start: 795 }, 'second'), first)
})

test('a class blocks the room, with adjacent time slots allowed', () => {
  const data = createAppData()
  assert.match(bookingProblem(data, { id: 'B2-04', start: 825, duration: 30 }), /Class clash/)
  assert.equal(bookingProblem(data, { id: 'B2-04', start: 780, duration: 60 }), '')
  assert.equal(bookingProblem(data, { id: 'B2-04', start: 930, duration: 60 }), '')
})

test('past times, closing time, invalid slots, labs, and unknown rooms cannot be booked', () => {
  const data = createAppData()
  for (const request of [
    { id: 'B2-04', start: 765, duration: 30 },
    { id: 'B2-04', start: 1185, duration: 30 },
    { id: 'B2-04', start: 781, duration: 30 },
    { id: 'B2-04', start: 780, duration: 45 },
    { id: 'B2-01', start: 780, duration: 30 },
    { id: 'B2-06', start: 780, duration: 30 },
    { id: 'X9-99', start: 780, duration: 30 },
  ]) assert.notEqual(bookingProblem(data, request), '')
  assert.equal(bookingProblem(data, { id: 'B2-04', start: 1170, duration: 30 }), '')
})

test('admin room updates affect only that floor and immediately affect bookings', () => {
  const data = createAppData()
  data.inventory.B2[3].status = 'locked'
  assert.equal(data.inventory.A1[3].status, 'available')
  assert.match(bookingProblem(data, { id: 'B2-04', start: 780, duration: 60 }), /not available/)
  assert.equal(isAppData(JSON.parse(JSON.stringify(data))), true)
})

test('invalid persisted data is rejected instead of crashing room screens', () => {
  for (const value of [null, {}, { version: 2 }, { ...createAppData(), inventory: {} }]) assert.equal(isAppData(value), false)
  const invalid = createAppData()
  invalid.inventory.B2[0].cap = 0
  assert.equal(isAppData(invalid), false)
  const duplicate = createAppData()
  duplicate.reservations.push({ ...duplicate.reservations[0] })
  assert.equal(isAppData(duplicate), false)
})

test('direct booking links retain floor, room, time, duration, and confirmation on reload', () => {
  const route = { ...defaultNavigation, screen: 'booking', floor: 'A3', room: 5, start: 960, duration: 120, reservation: 'booking-id' }
  const restored = parseNavigation(navigationHash(route))
  for (const key of ['screen', 'floor', 'room', 'start', 'duration', 'reservation']) assert.equal(restored[key], route[key])
})

test('campus selection, admin sections, route steps, and reservation origin have direct URLs', () => {
  for (const route of [
    { ...defaultNavigation, screen: 'campus-map', floor: 'A2', place: 3 },
    { ...defaultNavigation, screen: 'admin', floor: 'A1', room: 5, section: 'Floor Maps' },
    { ...defaultNavigation, screen: 'route', floor: 'A1', room: 5, step: 2 },
    { ...defaultNavigation, screen: 'my-bookings', from: 'map' },
  ]) {
    const restored = parseNavigation(navigationHash(route))
    for (const [key, value] of Object.entries(route)) assert.equal(restored[key], value, `${route.screen}: ${key}`)
  }
})

test('malformed deep links fall back to valid floor, room, time, and duration', () => {
  const route = parseNavigation('#/booking?floor=Z9&room=99&start=NaN&duration=-1&step=99')
  assert.equal(route.floor, 'B2')
  assert.equal(route.room, 4)
  assert.equal(route.start, 780)
  assert.equal(route.duration, 60)
  assert.equal(route.step, 0)
  assert.equal(parseNavigation('#/unknown').screen, 'login')
})
