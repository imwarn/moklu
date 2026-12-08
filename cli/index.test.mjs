/**
 * [INPUT]: depends on vitest, node fs/os/path, parseArgs from ./index.mjs, and compliance parsers/server helpers from ./export.mjs
 * [OUTPUT]: unit tests covering CLI flag parsing, format/max-bytes/opaque validation, filename resolution, and static server error/close lifecycle
 * [POS]: unit test suite for cli/index.mjs and cli/export.mjs option parsing and server management
 * [PROTOCOL]: Update this header on change, then check GEMINI.md
 */
import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, describe, expect, it } from 'vitest'
import { parseArgs } from './index.mjs'
import {
  closeServer,
  parseExportFormat,
  parseMaxBytes,
  parseOpaqueFlag,
  resolveExportComplianceOptions,
  resolveOutputFilename,
  runExport,
  startServer,
} from './export.mjs'

describe('CLI parseArgs', () => {
  it('preserves "=" characters inside option values', () => {
    const opts = parseArgs([
      '--project=/tmp/a=b/project=v1.json',
      '--screenshots=/tmp/dir=1/shots=raw',
      '--output=/tmp/out=2026/dir=en',
      '--locale=zh-Hans',
    ])

    expect(opts).toEqual({
      project: '/tmp/a=b/project=v1.json',
      screenshots: '/tmp/dir=1/shots=raw',
      output: '/tmp/out=2026/dir=en',
      locale: 'zh-Hans',
    })
  })

  it('handles boolean flags, empty values, and ignores non-flag arguments', () => {
    const opts = parseArgs([
      'positional',
      '-h',
      '--',
      '--=orphan',
      '--all-locales',
      '--empty=',
      '--port=4321',
    ])

    expect(opts).toEqual({
      'all-locales': 'true',
      empty: '',
      port: '4321',
    })
  })

  it('parses store-compliance export flags (--format, --max-bytes, --opaque)', () => {
    const opts = parseArgs([
      '--format=jpeg',
      '--max-bytes=1mb',
      '--opaque',
    ])
    expect(opts).toEqual({
      format: 'jpeg',
      'max-bytes': '1mb',
      opaque: 'true',
    })

    const explicitFalse = parseArgs(['--format=png', '--max-bytes=unlimited', '--opaque=false'])
    expect(explicitFalse).toEqual({
      format: 'png',
      'max-bytes': 'unlimited',
      opaque: 'false',
    })
  })
})

describe('CLI store-compliance option parsing', () => {
  it('normalizes valid formats and rejects unknown ones', () => {
    expect(parseExportFormat(undefined)).toBe('png')
    expect(parseExportFormat('png')).toBe('png')
    expect(parseExportFormat('PNG')).toBe('png')
    expect(parseExportFormat('jpeg')).toBe('jpeg')
    expect(parseExportFormat('jpg')).toBe('jpeg')
    expect(parseExportFormat('JPG')).toBe('jpeg')

    expect(() => parseExportFormat('webp')).toThrow(/invalid format/i)
    expect(() => parseExportFormat('')).toThrow(/invalid format/i)
    expect(() => parseExportFormat(123)).toThrow(/invalid format/i)
  })

  it('parses decimal store byte ceilings and rejects invalid values', () => {
    expect(parseMaxBytes(undefined)).toBeUndefined()
    expect(parseMaxBytes('unlimited')).toBeUndefined()
    expect(parseMaxBytes('UNLIMITED')).toBeUndefined()
    expect(parseMaxBytes('1mb')).toBe(1_000_000)
    expect(parseMaxBytes('2mb')).toBe(2_000_000)
    expect(parseMaxBytes('1.5mb')).toBe(1_500_000)
    expect(parseMaxBytes('500kb')).toBe(500_000)
    expect(parseMaxBytes('1000000')).toBe(1_000_000)
    expect(parseMaxBytes('800000')).toBe(800_000)
    expect(parseMaxBytes('250000b')).toBe(250_000)
    expect(parseMaxBytes(1_000_000)).toBe(1_000_000)

    expect(() => parseMaxBytes('0')).toThrow(/invalid max-bytes/i)
    expect(() => parseMaxBytes(0)).toThrow(/invalid max-bytes/i)
    expect(() => parseMaxBytes('-100')).toThrow(/invalid max-bytes/i)
    expect(() => parseMaxBytes('0mb')).toThrow(/invalid max-bytes/i)
    expect(() => parseMaxBytes('1.5b')).toThrow(/invalid max-bytes/i)
    expect(() => parseMaxBytes('2gb')).toThrow(/invalid max-bytes/i)
    expect(() => parseMaxBytes('abc')).toThrow(/invalid max-bytes/i)
    expect(() => parseMaxBytes('')).toThrow(/invalid max-bytes/i)
    expect(() => parseMaxBytes(true)).toThrow(/invalid max-bytes/i)
  })

  it('parses opaque boolean/string flags and auto-enables opaque for jpeg or maxBytes', () => {
    expect(parseOpaqueFlag(undefined)).toBe(false)
    expect(parseOpaqueFlag(true)).toBe(true)
    expect(parseOpaqueFlag(false)).toBe(false)
    expect(parseOpaqueFlag('true')).toBe(true)
    expect(parseOpaqueFlag('false')).toBe(false)
    expect(() => parseOpaqueFlag('yes')).toThrow(/invalid opaque/i)
    expect(() => parseOpaqueFlag(1)).toThrow(/invalid opaque/i)

    expect(resolveExportComplianceOptions({})).toEqual({
      imageFormat: 'png',
      maxBytes: undefined,
      opaqueBackground: false,
    })
    expect(resolveExportComplianceOptions({ opaque: 'true' })).toEqual({
      imageFormat: 'png',
      maxBytes: undefined,
      opaqueBackground: true,
    })
    expect(resolveExportComplianceOptions({ format: 'jpg', opaque: 'false' })).toEqual({
      imageFormat: 'jpeg',
      maxBytes: undefined,
      opaqueBackground: true,
    })
    expect(resolveExportComplianceOptions({ format: 'png', maxBytes: '1mb', opaque: false })).toEqual({
      imageFormat: 'png',
      maxBytes: 1_000_000,
      opaqueBackground: true,
    })
  })

  it('resolves .png/.jpg output filenames cleanly', () => {
    expect(resolveOutputFilename('iphone__slide-1', 'png')).toBe('iphone__slide-1.png')
    expect(resolveOutputFilename('iphone__slide-1', 'jpg')).toBe('iphone__slide-1.jpg')
    expect(resolveOutputFilename('slide-1.png', 'jpg')).toBe('slide-1.jpg')
    expect(resolveOutputFilename('slide-1.jpeg', 'png')).toBe('slide-1.png')
    expect(resolveOutputFilename('v1.2-hero', 'jpg')).toBe('v1.2-hero.jpg')
  })

  it('rejects invalid compliance flags early in runExport', async () => {
    await expect(runExport({ format: 'webp', project: 'a.json', output: 'out' })).rejects.toThrow(/invalid format/i)
    await expect(runExport({ 'max-bytes': 'not-a-size', project: 'a.json', output: 'out' })).rejects.toThrow(/invalid max-bytes/i)
    await expect(runExport({ opaque: 'maybe', project: 'a.json', output: 'out' })).rejects.toThrow(/invalid opaque/i)
  })
})

describe('CLI static server lifecycle', () => {
  const tempDirs = []
  const servers = []

  afterEach(async () => {
    while (servers.length > 0) {
      const server = servers.pop()
      await closeServer(server)
    }
    while (tempDirs.length > 0) {
      rmSync(tempDirs.pop(), { recursive: true, force: true })
    }
  })

  it('rejects cleanly on EADDRINUSE and releases the port after closeServer resolves', async () => {
    const rootDir = mkdtempSync(join(tmpdir(), 'moklu-cli-test-'))
    tempDirs.push(rootDir)
    writeFileSync(join(rootDir, 'index.html'), '<!doctype html><title>ok</title>')

    const first = await startServer(0, rootDir)
    servers.push(first)
    const address = first.address()
    const port = typeof address === 'object' && address ? address.port : 0
    expect(port).toBeGreaterThan(0)

    await expect(startServer(port, rootDir)).rejects.toMatchObject({ code: 'EADDRINUSE' })

    await closeServer(first)
    servers.pop()

    const rebound = await startServer(port, rootDir)
    servers.push(rebound)
    expect(rebound.listening).toBe(true)
  })
})
