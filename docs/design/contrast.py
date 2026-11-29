#!/usr/bin/env python3
"""WCAG 2.x contrast check for paper-tokens. Run: python3 docs/design/contrast.py
Values mirror src/styles/paper-tokens.css; alpha fills are composited over their surface.
App dark theme (html[data-theme=dark]) reuses the theater warm near-black palette — covered by D checks."""
import sys

def hx(h):
    h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def mix(fg, bg, a):  # fg at alpha a over bg (sRGB, same as color-mix in srgb)
    f, b = hx(fg), hx(bg); return '#%02x%02x%02x' % tuple(round(f[i]*a + b[i]*(1-a)) for i in range(3))
def lum(h):
    def c(v):
        v /= 255; return v/12.92 if v <= 0.03928 else ((v+0.055)/1.055)**2.4
    r, g, b = (c(v) for v in hx(h)); return 0.2126*r + 0.7152*g + 0.0722*b
def ratio(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True); return (la+0.05)/(lb+0.05)

L = dict(  # light / Precision Silver Studio
    desk='#F2F4F8', sheet='#FFFFFF', raised='#FFFFFF', sunken='#E9EDF3',
    ink_strong='#0F141C', ink_body='#2A3342', ink_muted='#525E71', ink_faint='#768295', ink_placeholder='#626E80',
    rule_hair='#E0E5EE', rule_strong='#C5CDD9', rule_control='#798598', rule_ledger='#0F141C',
    accent='#C42042', accent_hover='#D6284C', accent_press='#A11835', accent_ink='#FFFFFF',
    danger='#C62E24', warning='#965206', success='#1E6B47', info='#1C5C99', focus='#2563EB',
    on_solid='#FFFFFF',
)
D = dict(  # theater (lights-off) + app html[data-theme=dark] (Obsidian Screening Room)
    desk='#0B0D12', sheet='#12151E', raised='#1A1E29', sunken='#080A0E',
    ink_strong='#F3F6FA', ink_body='#CCD4E0', ink_muted='#939FB2', ink_faint='#6C7789', ink_placeholder='#8793A6',
    rule_hair='#222836', rule_strong='#343D50', rule_control='#6D788C',
    accent='#F05675', accent_hover='#F8718C', accent_press='#D94260', accent_ink='#12060A', accent_text='#FF8CA3',
    danger='#F07462', warning='#E6B454', success='#6EC491', info='#7EB2EA', focus='#7EB2EA',
)
rows = []
def chk(name, fg, bg, need):
    r = ratio(fg, bg); rows.append((name, fg, bg, r, need, r >= need))

# --- light text on surfaces
for s in ('desk', 'sheet', 'raised', 'sunken'):
    chk(f'ink-strong on paper-{s}', L['ink_strong'], L[s], 4.5)
    chk(f'ink-body on paper-{s}', L['ink_body'], L[s], 4.5)
    chk(f'ink-muted on paper-{s}', L['ink_muted'], L[s], 4.5)
    chk(f'accent (as text) on paper-{s}', L['accent'], L[s], 4.5)
    chk(f'danger on paper-{s}', L['danger'], L[s], 4.5)
    chk(f'warning on paper-{s}', L['warning'], L[s], 4.5)
    chk(f'success on paper-{s}', L['success'], L[s], 4.5)
    chk(f'info on paper-{s}', L['info'], L[s], 4.5)
chk('ink-placeholder on paper-raised (input)', L['ink_placeholder'], L['raised'], 4.5)
chk('ink-faint on paper-sheet (non-text/disabled; 3:1 UI)', L['ink_faint'], L['sheet'], 3.0)
chk('ink-faint on paper-sunken (disabled label; exempt, info only)', L['ink_faint'], L['sunken'], 0)
# soft fills (alpha) carrying text
asoft = mix(L['accent'], L['sheet'], 0.10)
chk('ink-strong on accent-soft (selected row)', L['ink_strong'], asoft, 4.5)
chk('accent on accent-soft (selected chip)', L['accent'], asoft, 4.5)
for k in ('danger', 'warning', 'success', 'info'):
    soft = mix(L[k], L['sheet'], 0.10)
    chk(f'{k} on {k}-soft', L[k], soft, 4.5)
    chk(f'ink-strong on {k}-soft', L['ink_strong'], soft, 4.5)
hover = L['sunken']
chk('ink-strong on row hover (paper-sunken)', L['ink_strong'], hover, 4.5)
# buttons
chk('accent-ink on accent (primary btn)', L['accent_ink'], L['accent'], 4.5)
chk('accent-ink on accent-hover', L['accent_ink'], L['accent_hover'], 4.5)
chk('accent-ink on accent-press', L['accent_ink'], L['accent_press'], 4.5)
chk('accent-ink on danger (confirm danger btn)', L['accent_ink'], L['danger'], 4.5)
chk('ink-faint on paper-sunken (disabled btn label)', L['ink_faint'], L['sunken'], 0)
# non-text UI (3:1)
chk('rule-control vs paper-raised (input/btn border, 1.4.11)', L['rule_control'], L['raised'], 3.0)
chk('rule-control vs paper-sheet', L['rule_control'], L['sheet'], 3.0)
chk('rule-strong vs paper-sheet (group divider, decorative)', L['rule_strong'], L['sheet'], 0)
chk('focus ring vs paper-sheet', L['focus'], L['sheet'], 3.0)
chk('focus ring vs accent fill (adjacent, 1.4.11)', L['focus'], L['accent'], 1.0)
chk('rule-hair vs paper-sheet (decorative divider, no req)', L['rule_hair'], L['sheet'], 0)
chk('accent vs paper-sheet (primary btn boundary)', L['accent'], L['sheet'], 3.0)
# --- paper trays (top/bottom): default light tokens on paper-sunken, no separate scope
chk('[tray] ink-strong on tray (paper-sunken)', L['ink_strong'], L['sunken'], 4.5)
chk('[tray] ink-body on tray (step label)', L['ink_body'], L['sunken'], 4.5)
chk('[tray] ink-muted on tray (仅本地处理 / disabled step)', L['ink_muted'], L['sunken'], 4.5)
chk('[tray] accent icon on tray ctrl (paper-raised)', L['accent'], L['raised'], 3.0)
chk('[tray] ink-body on tray ctrl (paper-raised)', L['ink_body'], L['raised'], 4.5)
chk('[tray] current step ink-strong on paper-raised chip', L['ink_strong'], L['raised'], 4.5)
chk('[tray] current step accent underline vs paper-raised (3:1 UI)', L['accent'], L['raised'], 3.0)
chk('[tray] tray-line-control = ink-placeholder (ctrl border) vs tray', L['ink_placeholder'], L['sunken'], 3.0)
chk('[tray] tray-line-control vs ctrl fill (paper-raised)', L['ink_placeholder'], L['raised'], 3.0)
chk('[tray] accent on accent-soft badge (over raised)', L['accent'], mix(L['accent'], L['raised'], 0.10), 4.5)
chk('[tray] focus ring vs tray', L['focus'], L['sunken'], 3.0)
chk('[tray] rule-hair tray/page divider (decorative)', L['rule_hair'], L['desk'], 0)
# --- neutral progress / score (no green)
chk('[score] ring high = ink-strong vs paper-sheet (3:1 UI)', L['ink_strong'], L['sheet'], 3.0)
chk('[score] ring mid = accent vs paper-sheet (3:1 UI)', L['accent'], L['sheet'], 3.0)
chk('[score] ring low = danger vs paper-sheet (3:1 UI)', L['danger'], L['sheet'], 3.0)
chk('[progress] bar ink-strong vs track paper-sunken (3:1 UI)', L['ink_strong'], L['sunken'], 3.0)
# --- the only green left: small success marks
chk('[success] check glyph on-solid on success dot', L['on_solid'], L['success'], 4.5)
chk('[success] success dot vs paper-raised (3:1 UI)', L['success'], L['raised'], 3.0)
# --- theater / app dark theme (same token values)
for s in ('desk', 'sheet', 'raised'):
    for k in ('ink_strong', 'ink_body', 'ink_muted', 'accent_text', 'danger', 'warning', 'success', 'info'):
        chk(f'[theater] {k.replace("_","-")} on paper-{s}', D[k], D[s], 4.5)
chk('[theater] ink-placeholder on raised', D['ink_placeholder'], D['raised'], 4.5)
chk('[theater] accent-ink on accent (btn)', D['accent_ink'], D['accent'], 4.5)
chk('[theater] accent-ink on accent-hover', D['accent_ink'], D['accent_hover'], 4.5)
chk('[theater] rule-strong vs raised (decorative)', D['rule_strong'], D['raised'], 0)
chk('[theater] rule-control vs raised', D['rule_control'], D['raised'], 3.0)
chk('[theater] accent-ink on accent-press', D['accent_ink'], D['accent_press'], 4.5)
chk('[theater] focus vs sheet', D['focus'], D['sheet'], 3.0)
dsoft = mix(D['accent'], D['sheet'], 0.18)
chk('[theater] ink-strong on accent-soft', D['ink_strong'], dsoft, 4.5)

bad = [r for r in rows if not r[5]]
w = max(len(r[0]) for r in rows)
print(f"{'pair'.ljust(w)}  fg       bg       ratio  need  ok")
for n, f, b, r, need, ok in rows:
    print(f"{n.ljust(w)}  {f}  {b}  {r:5.2f}  {need:>4}  {'PASS' if ok else 'FAIL'}")
print(f"\n{len(rows)} pairs, {len(bad)} fail")
sys.exit(1 if bad else 0)
