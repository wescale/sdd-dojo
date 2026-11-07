// The panel the dojo tool writes to .dojo/panel.json (dojo/tools/panel.ts): keep the two in step.
export type Tone = 'ok' | 'ko' | 'warn' | 'dim' | 'accent'
export type Line = string | { text: string; tone: Tone }
export type Run =
  | { tool: string[] }
  | { conductor: 'gate' | 'compare' }
  | { local: 'copy' | 'show-prompt' }
export type PanelButton = { label: string; hotkey: string; run: Run }
export type Panel = {
  title: string
  tabs: { flow: Line[]; brief: Line[]; progress: Line[] }
  buttons: PanelButton[]
  input?: { placeholder: string; tool: string[]; submit?: string }
  prompt?: { text: string; file: string }
  note?: Line
  status: string
}

/** What the band shows: a panel, or one line when there is none to show. */
export type View = { kind: 'panel'; panel: Panel } | { kind: 'message'; text: string }
/** The three tabs, and the 📋 Prompt view. */
export type Tab = 'flow' | 'brief' | 'progress' | 'prompt'
/** An action running: its label for the last line, and who ends it. */
export type Busy = { label: string; by: 'tool' | 'conductor' }

declare module 'claude-code' {
  interface PluginState {
    'dojo-band': { view: View | null; tab: Tab; busy: Busy | null; note: string | null; typed: string | null }
  }
}
