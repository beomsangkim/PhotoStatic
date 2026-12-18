import { describe, expect, it } from 'vitest'
import { APERTURE_STOPS, SHUTTER_STOPS, FOCAL_BINS, apertureStopIndex, focalBinIndex, shutterStopIndex } from './bins'

describe('focalBinIndex', () => {
  it('puts every value in exactly one contiguous bin', () => {
    expect(focalBinIndex(14)).toBe(0)
    expect(focalBinIndex(24)).toBe(0)
    expect(focalBinIndex(25.4)).toBe(0)
    expect(focalBinIndex(26)).toBe(1)
    expect(focalBinIndex(40)).toBe(1)
    expect(focalBinIndex(60)).toBe(2)
    expect(focalBinIndex(99)).toBe(3)
    expect(focalBinIndex(100)).toBe(4)
    expect(focalBinIndex(600)).toBe(4)
  })
  it('has the spec labels', () => {
    expect(FOCAL_BINS.map((b) => b.label)).toEqual(['~24mm', '28–35mm', '50mm', '70–85mm', '100mm+'])
  })
})

describe('apertureStopIndex', () => {
  it('snaps to the nearest full stop on a log scale', () => {
    expect(apertureStopIndex(1.8)).toBe(1)
    expect(apertureStopIndex(1.2)).toBe(0)
    expect(apertureStopIndex(0.95)).toBe(0)
    expect(apertureStopIndex(3.5)).toBe(3)
    expect(apertureStopIndex(2.8)).toBe(2)
    expect(apertureStopIndex(22)).toBe(7)
  })
  it('has the spec labels', () => {
    expect(APERTURE_STOPS.map((s) => s.label)).toEqual(['f/1.4', 'f/2', 'f/2.8', 'f/4', 'f/5.6', 'f/8', 'f/11', 'f/16+'])
  })
})

describe('shutterStopIndex', () => {
  it('snaps to the nearest stop and clamps the ends', () => {
    expect(shutterStopIndex(1 / 320)).toBe(2)
    expect(shutterStopIndex(1 / 4000)).toBe(0)
    expect(shutterStopIndex(1 / 250)).toBe(2)
    expect(shutterStopIndex(1 / 100)).toBe(3)
    expect(shutterStopIndex(2)).toBe(7)
  })
  it('has the spec labels', () => {
    expect(SHUTTER_STOPS.map((s) => s.label)).toEqual(['1/1000+', '1/500', '1/250', '1/125', '1/60', '1/30', '1/15', '1/8−'])
  })
})
