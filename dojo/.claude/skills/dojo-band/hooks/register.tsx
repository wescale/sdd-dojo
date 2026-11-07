// The SDD Dojo band (design D2): a thin view of dojo/.dojo/panel.json. The dojo tool decides
// everything shown, including the command each button runs; this module only draws and runs.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderSurface } from 'claude-code'

import type { Busy, Line, Panel, PanelButton, Tab, View } from '../types'

const view = atom({ plugin: 'dojo-band', key: 'view' } as const, null as View | null)
const tab = atom({ plugin: 'dojo-band', key: 'tab' } as const, 'flow' as Tab)
const busy = atom({ plugin: 'dojo-band', key: 'busy' } as const, null as Busy | null)
const note = atom({ plugin: 'dojo-band', key: 'note' } as const, null as string | null)
/** What the panel's field holds, for its ✅ Valider button: a Button cannot read a field. */
const typed = atom({ plugin: 'dojo-band', key: 'typed' } as const, null as string | null)

const TOOL = ['npx', 'tsx', 'tools/dojo.ts']
const PANEL = '.dojo/panel.json'
const TABS: [Exclude<Tab, 'prompt'>, string, string][] = [
  ['flow', '1', '🧭 Déroulement'],
  ['brief', '2', '📖 Brief'],
  ['progress', '3', '📊 Progression'],
]

export const MESSAGES = {
  notDojo: 'Lance claude dans le dossier dojo/ pour voir le dojo.',
  noDeps: 'Lance npm ci dans dojo/, puis relance claude.',
  unreadable: 'Tape /dojo pour afficher le dojo.',
  emptyField: "✗ Tape d'abord ton préfixe dans le champ.",
}

type $ = EngineInterface

/** The band's content from disk: the panel, or the one line saying what to do. */
async function load($: $): Promise<View> {
  if (!(await $.fs.exists('tools/dojo.ts'))) return { kind: 'message', text: MESSAGES.notDojo }
  if (!(await $.fs.exists('node_modules'))) return { kind: 'message', text: MESSAGES.noDeps }
  try {
    const panel = JSON.parse(await $.fs.read(PANEL)) as Panel
    if (typeof panel?.title !== 'string' || !panel.tabs || !Array.isArray(panel.buttons)) throw new Error('not a panel')
    return { kind: 'panel', panel }
  } catch {
    return { kind: 'message', text: MESSAGES.unreadable }
  }
}

/** The band's site, as its last drawing named it: what `$.ui.focus` needs. */
let bandRequest: string | null = null

/** Re-reads the panel; a new screen opens on Déroulement, the focus ring on its tab. */
async function refresh($: $, isNewScreen = false): Promise<void> {
  const next = await load($)
  const before = await read($, view)
  const changed = JSON.stringify(before) !== JSON.stringify(next)
  await update($, view, () => next)
  if (isNewScreen || changed) {
    await update($, tab, () => 'flow' as Tab)
    // A new screen, or the same one after a submit (a refused prefix), starts on an empty field.
    await update($, typed, () => null)
    // Without this, the ring left on a pressed button lands on whatever button now holds its
    // place (📋 Voir le prompt on the step 2 brief after ✅ Vas-y). A band without the keys denies it.
    if (bandRequest) await $.ui.focus({ requestId: bandRequest, key: 'tab-flow' }).catch(() => undefined)
  }
}

/** Takes the busy slot, or answers false when an action already holds it. */
async function claim($: $, b: Busy): Promise<boolean> {
  let took = false
  await update($, busy, current => {
    if (current) return current
    took = true
    return b
  })
  return took
}

const BUSY_LABEL: Record<string, string> = {
  'setup-apply': "⏳ J'installe ton sandbox… (≈ 1 min)",
  'setup-check': '⏳ Je revérifie ton installation…',
  'rescue-apply': "⏳ J'installe la référence…",
  'freeze-apply': '⏳ Je commite ton plan…',
  'replay-apply': '⏳ Je remets le sandbox au commit du plan…',
}

/** Runs the dojo tool without the model, then redraws. */
async function runTool($: $, argv: string[]): Promise<void> {
  const label = BUSY_LABEL[argv[0] ?? ''] ?? '⏳ Un instant…'
  if (!(await claim($, { label, by: 'tool' }))) return
  await update($, note, () => null)
  try {
    const r = await $.process.run([...TOOL, ...argv], { timeoutMs: argv[0] === 'setup-apply' ? 300_000 : 30_000 })
    // A refusal is written on the panel by the tool; anything else is said here.
    if (r.exitCode !== 0 && !/"error"/.test(r.stdout)) {
      const why = (r.stderr || r.stdout).trim().split('\n').pop() ?? ''
      await update($, note, () => `✗ La commande a échoué : ${why.slice(0, 120)}`)
    }
  } catch (err) {
    await update($, note, () => `✗ La commande n'a pas abouti : ${String(err).slice(0, 120)}`)
  } finally {
    await update($, busy, () => null)
    await refresh($, true)
  }
}

const CONDUCTOR_LABEL = { gate: '⚖ Gate en cours… (≈ 1 min)', compare: '🔍 Le tuteur compare…' }

/** Gate and compare dispatch agents: they go through /dojo, and end with the turn. */
async function runConductor($: $, what: 'gate' | 'compare'): Promise<void> {
  if (!(await claim($, { label: CONDUCTOR_LABEL[what], by: 'conductor' }))) return
  await update($, note, () => null)
  try {
    await $.command.run({ command: 'dojo', args: what })
  } catch (err) {
    await update($, busy, () => null)
    await update($, note, () => `✗ /dojo ${what} n'a pas pu partir : ${String(err).slice(0, 120)}`)
  }
}

async function copyPrompt($: $, panel: Panel, surface: RenderSurface): Promise<void> {
  if (!panel.prompt) return
  const r = await $.ui.copy({ text: panel.prompt.text, surface })
  if (r.isCopied) {
    $.ui.toast(`📋 Prompt copié. Rien à coller ? Il est aussi dans ${panel.prompt.file}`)
  } else {
    await update($, tab, () => 'prompt' as Tab)
    $.ui.toast('📋 Copie impossible ici : sélectionne le prompt dans le bandeau')
  }
}

/** Enter in the field and its ✅ Valider button: the trimmed text, or one line when there is none. */
async function submit($: $, tool: string[], value: string): Promise<void> {
  const v = value.trim()
  if (v) return runTool($, [...tool, v])
  if ((await read($, busy)) === null) await update($, note, () => MESSAGES.emptyField)
}

async function press($: $, b: PanelButton, panel: Panel, surface: RenderSurface): Promise<void> {
  const run = b.run
  if ('tool' in run) return runTool($, run.tool)
  if ('conductor' in run) return runConductor($, run.conductor)
  if ((await read($, busy)) !== null) return
  if (run.local === 'copy') {
    await copyPrompt($, panel, surface)
  } else {
    // 📋 Voir le prompt is a toggle: the prompt in place of the tab, then back.
    await update($, tab, t => (t === 'prompt' ? 'flow' : 'prompt') as Tab)
  }
}

const textOf = (l: Line) => (typeof l === 'string' ? l : l.text)

/** Terminal columns: emoji and a few symbols take two (as dojo/tools/panel.ts counts them). */
const columns = (text: string) =>
  [...text].reduce((n, ch) => {
    const cp = ch.codePointAt(0) ?? 0
    if (cp === 0xfe0f || cp === 0x200d) return n
    return n + (cp >= 0x1f000 || '⚪⚫⭐⏱✅❓⚖✨⏳☕'.includes(ch) ? 2 : 1)
  }, 0)

/** The rule under the tabs, thick under the open one (as dojo/tools/panel.ts draws it). */
function tabRule(current: Tab, width: number): string {
  let rule = ''
  TABS.forEach(([id, key, label], i) => {
    const gap = i ? 4 : 0
    rule += '─'.repeat(gap) + (id === current ? '━' : '─').repeat(columns(`${key}: ${label}`))
  })
  return rule + '─'.repeat(Math.max(0, width - columns(rule)))
}
/**
 * Wraps one line at `width`, the next ones under its first word (as dojo/tools/panel.ts wraps the
 * gallery). The tool sends lines unwrapped: only the band knows the terminal's width.
 */
function wrap(line: string, width: number): string[] {
  if (columns(line) <= width) return [line]
  // A deep indent (a check's second line) shrinks to 4 before anything wraps.
  const indent = /^ */.exec(line)![0].length
  if (indent > 4) return wrap(`    ${line.trimStart()}`, width)
  // The next lines go under the text after a marker (✗, ①, -, 💡, 1.), never after a word.
  const lead = /^\s*(?:[^\p{L}\s]+\s+)?/u.exec(line)?.[0] ?? ''
  const pad = ' '.repeat(Math.min(columns(lead), 12, Math.floor(width / 3)))
  const out: string[] = []
  let current = ''
  for (const word of line.split(/(?<=\s)(?=\S)/)) {
    if (current && columns(current + word.trimEnd()) > width) {
      out.push(current.trimEnd())
      // A long word (a command, a path) goes flush left rather than being cut.
      current = (columns(pad + word.trim()) > width ? '' : pad) + word.trimStart()
    } else current += word
    // A single word longer than the width: cut it.
    while (columns(current) > width) {
      let cut = ''
      for (const ch of current) {
        if (columns(cut + ch) > width) break
        cut += ch
      }
      out.push(cut)
      current = pad + current.slice(cut.length)
    }
  }
  if (current.trim()) out.push(current.trimEnd())
  return out
}

const COLOR = { ok: 'success', ko: 'error', warn: 'warning', accent: 'claude' } as const

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    // Re-render the current screen, so a resumed journey shows where it was left.
    if ((await $.fs.exists('tools/dojo.ts')) && (await $.fs.exists('node_modules'))) {
      try {
        await $.process.run([...TOOL, 'panel'], { timeoutMs: 30_000 })
      } catch {
        // The panel on disk, or the one-line message, is shown instead.
      }
    }
    await update($, busy, () => null)
    await refresh($, true)
    return result
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    const b = await read($, busy)
    if (b?.by === 'conductor') await update($, busy, () => null)
    await refresh($)
    return result
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const v = await read($, view)
    if (e.props.hasSurvey || v === null) return next(e)
    bandRequest = e.requestId
    const elements = $.ui.resolve(e)
    const { Box, Button, Text } = elements
    // Not every surface has a text field; the terminal and the desktop do.
    const Input = 'Input' in elements ? elements.Input : null

    if (v.kind === 'message') {
      return (
        <Box flexDirection="column" borderStyle="round" borderColor="warning" paddingX={1}>
          <Text color="warning">🥋 {v.text}</Text>
        </Box>
      )
    }

    const panel = v.panel
    const current = await read($, tab)
    const b = await read($, busy)
    const local = await read($, note)
    const field = await read($, typed)
    // Inside the frame: the band's width less the border and the padding.
    const inner = Math.max(20, e.props.bodyColumns - 4)
    const body: Line[] =
      current === 'prompt'
        ? panel.prompt
          ? ['📋 Le prompt à coller (sélectionne-le à la souris) :', ' ', ...panel.prompt.text.split('\n'), ' ', `Il est aussi dans ${panel.prompt.file}`]
          : ['Pas de prompt à coller sur cet écran.']
        : panel.tabs[current].flatMap(line =>
            wrap(textOf(line), inner).map((text): Line => (typeof line === 'string' ? text : { ...line, text })),
          )
    const shownNote = local ?? (panel.note ? textOf(panel.note) : null)
    const menu = panel.buttons.filter(btn => !('local' in btn.run))
    const promptRow = panel.buttons.filter(btn => 'local' in btn.run)
    const cta = (btn: PanelButton) => (
      <Button
        key={`b-${btn.hotkey}`}
        hotkey={btn.hotkey}
        label={current === 'prompt' && 'local' in btn.run && btn.run.local === 'show-prompt' ? '📋 Masquer le prompt' : btn.label}
        dimColor={b !== null}
        onPress={() => press($, btn, panel, e.surface)}
      />
    )

    return (
      <Box flexDirection="column" borderStyle="round" borderColor="claude" paddingX={1}>
        <Text bold color="claude">
          {panel.title}
        </Text>
        <Box flexDirection="column" marginTop={1}>
          <Box flexDirection="row" columnGap={4}>
            {TABS.map(([id, key, label]) => (
              <Button
                key={`tab-${id}`}
                plain
                hotkey={key}
                label={label}
                // The focus ring starts on the open tab, never on a call to action.
                autoFocus={id === current ? true : undefined}
                onPress={async () => {
                  await update($, tab, () => id)
                  // The focus ring follows the tab, or it stays drawn on the one it was on.
                  await $.ui.focus({ requestId: e.requestId, key: `tab-${id}` }).catch(() => undefined)
                }}
              >
                {id === current ? (
                  <Text bold color="claude">
                    {label}
                  </Text>
                ) : (
                  <Text dimColor>{label}</Text>
                )}
              </Button>
            ))}
          </Box>
          <Text color="claude" wrap="truncate">
            {tabRule(current, inner)}
          </Text>
        </Box>
        <Box flexDirection="column" marginTop={1}>
          {body.map((line, i) => {
            const text = textOf(line) || ' '
            const tone = typeof line === 'string' ? undefined : line.tone
            return tone === 'dim' ? (
              <Text key={`l${i}`} dimColor>
                {text}
              </Text>
            ) : (
              <Text key={`l${i}`} color={tone ? COLOR[tone] : undefined}>
                {text}
              </Text>
            )
          })}
        </Box>
        {Input && panel.input && current === 'flow' ? (
          <Box flexDirection="row" columnGap={2} marginTop={1}>
            <Box flexGrow={1}>
              <Input
                key="input"
                label="› "
                placeholder={panel.input.placeholder}
                value={field ?? ''}
                submitLabel="valider"
                onInput={async (value: string) => {
                  await update($, typed, () => value)
                  if ((await read($, note)) === MESSAGES.emptyField) await update($, note, () => null)
                }}
                onSubmit={(value: string) => submit($, panel.input!.tool, value)}
              />
            </Box>
            {panel.input.submit ? (
              <Button
                key="submit"
                label={panel.input.submit}
                dimColor={b !== null}
                onPress={async () => submit($, panel.input!.tool, (await read($, typed)) ?? '')}
              />
            ) : null}
          </Box>
        ) : null}
        {promptRow.length ? (
          <Box flexDirection="row" flexWrap="wrap" columnGap={2} marginTop={1}>
            {promptRow.map(cta)}
          </Box>
        ) : null}
        {menu.length ? (
          <Box flexDirection="row" flexWrap="wrap" columnGap={2} marginTop={1}>
            {menu.map(cta)}
          </Box>
        ) : null}
        <Box flexDirection="column" marginTop={1}>
          {shownNote ? <Text color={shownNote.startsWith('✗') ? 'error' : undefined}>{shownNote}</Text> : null}
          <Text dimColor={b === null} color={b ? 'claude' : undefined}>
            {b ? b.label : panel.status}
          </Text>
        </Box>
      </Box>
    )
  })
}
