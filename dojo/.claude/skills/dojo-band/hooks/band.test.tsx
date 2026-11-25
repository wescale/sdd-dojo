import type { On } from 'claude-code'
import { expect, test, type Engine } from 'claude-code/testing'

import { BRIEF, PREFIX, PREFIX_NO_NAME, WELCOME } from './fixtures'

const BAND = {
  plugin: 'dojo-band',
  surface: 'terminal',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 30, bodyColumns: 76, scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

/** A dojo folder whose panel file holds `panel`; counts the tool runs and /dojo calls. */
function dojo(on: On, panel: string, exists: (path: string) => boolean = () => true) {
  const calls = { tool: [] as string[][], dojo: [] as string[] }
  on('fs.exists', (_, e) => ({ value: exists(e.path) }))
  on('fs.read', () => ({ value: panel }))
  on('process.run', (_, e) => {
    calls.tool.push([...e.argv])
    return { value: { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('command.run', (_, e) => {
    calls.dojo.push(e.args)
    return { text: '' }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }))
  return calls
}

const start = ($: Engine) => $.session.start({ cwd: '/clone/dojo', surface: 'terminal', isInteractive: true })

test('the welcome panel draws at session start, after the tool re-rendered it', async ($, on) => {
  const calls = dojo(on, WELCOME)
  await start($)
  expect(calls.tool).toEqual([['npx', 'tsx', 'tools/dojo.ts', 'panel']])
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ type: 'Text', text: /SDD DOJO/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Bienvenue au dojo/ })).toBeDefined()
  expect(await ui.find({ key: 'b-o' })).toBeDefined()
  await ui.unmount()
})

test('keys 1 to 3 switch tabs, menu and last line unchanged', async ($, on) => {
  dojo(on, BRIEF)
  await start($)
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ type: 'Text', text: /^① / })).toBeDefined()
  await ui.press({ key: 'tab-brief' })
  expect(await ui.find({ type: 'Text', text: /Ce que le gate vérifiera/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^① / })).toBeUndefined()
  await ui.press({ key: 'tab-progress' })
  expect(await ui.find({ type: 'Text', text: /au total/ })).toBeDefined()
  expect(await ui.find({ key: 'b-v' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /🥋 dp │/ })).toBeDefined()
  await ui.press({ key: 'tab-flow' })
  expect(await ui.find({ type: 'Text', text: /^① / })).toBeDefined()
  await ui.unmount()
})

test('a hint runs the tool, with no model turn', async ($, on) => {
  const calls = dojo(on, BRIEF)
  await start($)
  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'b-i' })
  expect(calls.tool.at(-1)).toEqual(['npx', 'tsx', 'tools/dojo.ts', 'hint'])
  expect(calls.dojo).toEqual([])
  await ui.unmount()
})

test('the gate goes through /dojo, and a second press while busy runs nothing', async ($, on) => {
  const calls = dojo(on, BRIEF)
  await start($)
  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'b-v' })
  expect(calls.dojo).toEqual(['gate'])
  expect(await ui.find({ type: 'Text', text: /Gate en cours/ })).toBeDefined()
  const before = calls.tool.length
  await ui.press({ key: 'b-v' })
  await ui.press({ key: 'b-i' })
  expect(calls.dojo).toEqual(['gate'])
  expect(calls.tool.length).toBe(before)
  // The turn ends: the band is free again and re-reads the panel.
  await $.turn.complete({ answer: '', durationMs: 1000, isAborted: false, turnId: 't1', reason: 'answer' })
  expect(await ui.find({ type: 'Text', text: /Gate en cours/ })).toBeUndefined()
  await ui.unmount()
})

test('a copy that fails opens the 📋 Prompt view', async ($, on) => {
  dojo(on, BRIEF)
  on('ui.copy', () => ({ value: { isCopied: false, reason: 'no-clipboard' } }))
  on('ui.toast', () => ({ value: undefined }))
  await start($)
  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'b-c' })
  expect(await ui.find({ type: 'Text', text: /Le prompt à coller/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /skill nommé "dp-plan"/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /prompts\/step-1\.txt/ })).toBeDefined()
  await ui.unmount()
})

test('📋 Voir le prompt toggles the prompt in place of the tab', async ($, on) => {
  dojo(on, BRIEF)
  await start($)
  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'b-w' })
  expect(await ui.find({ type: 'Text', text: /Le prompt à coller/ })).toBeDefined()
  expect((await ui.find({ key: 'b-w' }))?.text).toMatch(/Masquer le prompt/)
  await ui.press({ key: 'b-w' })
  expect((await ui.find({ key: 'b-w' }))?.text).toMatch(/Voir le prompt/)
  expect(await ui.find({ type: 'Text', text: /Le prompt à coller/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /^① / })).toBeDefined()
  await ui.unmount()
})

test('a typed prefix runs setup-plan with it', async ($, on) => {
  const calls = dojo(on, PREFIX)
  await start($)
  const ui = await $.ui.mount(BAND)
  await ui.input({ key: 'input', text: 'DP-1' })
  expect(calls.tool.at(-1)).toEqual(['npx', 'tsx', 'tools/dojo.ts', 'setup-plan', '--prefix', 'DP-1'])
  await ui.unmount()
})

test('without a git name: the field, ✅ Valider and ↩️ Retour, and no initials button', async ($, on) => {
  dojo(on, PREFIX_NO_NAME)
  await start($)
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ key: 'input' })).toBeDefined()
  expect((await ui.find({ key: 'submit' }))?.text).toMatch(/✅ Valider/)
  expect(await ui.find({ key: 'b-r' })).toBeDefined()
  expect(await ui.find({ key: 'b-i' })).toBeUndefined()
  await ui.unmount()
})

test('✅ Valider sends what the field holds, trimmed', async ($, on) => {
  const calls = dojo(on, PREFIX_NO_NAME)
  await start($)
  const ui = await $.ui.mount(BAND)
  await ui.input({ key: 'input', text: ' dmy ', kind: 'change' })
  expect(calls.tool.at(-1)).toEqual(['npx', 'tsx', 'tools/dojo.ts', 'panel'])
  await ui.press({ key: 'submit' })
  expect(calls.tool.at(-1)).toEqual(['npx', 'tsx', 'tools/dojo.ts', 'setup-plan', '--prefix', 'dmy'])
  await ui.unmount()
})

test('✅ Valider on an empty field runs nothing and says to type first', async ($, on) => {
  const calls = dojo(on, PREFIX_NO_NAME)
  await start($)
  const ui = await $.ui.mount(BAND)
  const before = calls.tool.length
  await ui.press({ key: 'submit' })
  expect(calls.tool.length).toBe(before)
  expect(await ui.find({ type: 'Text', text: /Tape d'abord ton préfixe/ })).toBeDefined()
  await ui.input({ key: 'input', text: 'd', kind: 'change' })
  expect(await ui.find({ type: 'Text', text: /Tape d'abord ton préfixe/ })).toBeUndefined()
  await ui.unmount()
})

test('with a git name: the initials button and ✅ Valider', async ($, on) => {
  dojo(on, PREFIX)
  await start($)
  const ui = await $.ui.mount(BAND)
  expect((await ui.find({ key: 'b-i' }))?.text).toMatch(/dp \(tes initiales\)/)
  expect(await ui.find({ key: 'submit' })).toBeDefined()
  await ui.unmount()
})

test('an unreadable panel shows « Tape /dojo »', async ($, on) => {
  dojo(on, '{ not json')
  await start($)
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ type: 'Text', text: /Tape \/dojo/ })).toBeDefined()
  await ui.unmount()
})

test('no node_modules: the band says to run npm ci', async ($, on) => {
  dojo(on, WELCOME, path => !path.endsWith('node_modules'))
  await start($)
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ type: 'Text', text: /npm ci/ })).toBeDefined()
  await ui.unmount()
})

test('a long line wraps once at the terminal width, under its marker', async ($, on) => {
  const panel = JSON.parse(BRIEF)
  panel.tabs.flow = [{ text: '✗ Ton skill fait la revue lui-même dans son propre contexte au lieu de la confier à un subagent indépendant.', tone: 'ko' }]
  dojo(on, JSON.stringify(panel))
  await start($)
  const ui = await $.ui.mount({ ...BAND, props: { ...BAND.props, bodyColumns: 50 } })
  expect(await ui.find({ type: 'Text', text: /^✗ Ton skill fait la revue lui-même dans son$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^  propre contexte au lieu de la confier à un$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^  subagent indépendant\.$/ })).toBeDefined()
  await ui.unmount()
})
