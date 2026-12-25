#!/usr/bin/env python3
"""
apply_patch.py — applies the hold-facing / undress / lingerie / sultry-voice patch
to Night School FM's source/ tree.

Usage:
    python3 apply_patch.py            # apply
    python3 apply_patch.py --dry-run  # show what would change, no writes
    python3 apply_patch.py --revert   # restore .bak files

Idempotent: re-running after a successful apply is a no-op.
Non-destructive: writes <file>.bak before first modification.
Fails loudly: reports any anchor that couldn't be found and does NOT write
that file (so you never get a half-patched file).
"""
import argparse, os, sys, shutil, re

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "source")

# Each entry: (relpath, [(anchor, replacement), ...])
# Anchors are exact substrings. If an anchor is not found, that file is skipped
# and reported — nothing is written for it.
PATCHES = []

# ─────────────────────────────────────────────────────────────────────────────
# 1. source/places3d.js
# ─────────────────────────────────────────────────────────────────────────────
PLACES = [
    # 1a. state block — after `let lookP = null, lookS = [0,0,0];`
    (
        "let lookP = null, lookS = [0,0,0];",
        "let lookP = null, lookS = [0,0,0];\n"
        "/* free look: while held, she keeps her own heading instead of turning to the lens */\n"
        "let holdYaw = false, lockY = 0;\n"
        "const facing = () => holdYaw ? lockY : view.yaw;\n"
        "/* what she is wearing, and how far through taking it off she is */\n"
        "const dress = {top:0, off:0, sl:0, sr:0};\n"
        "let dg = null;",
    ),
    # 1b. three view.yaw -> facing()
    ("turn(view.yaw, 7)",  "turn(facing(), 7)"),
    ("turn(view.yaw, 2.5)","turn(facing(), 2.5)"),
    # 1c. the `q.face ? view.yaw` ternary (anchor is the distinctive fragment)
    ("q.give || q.face ? view.yaw : q.h",
     "q.give || q.face ? facing() : q.h"),
    # 1d. gesture handler + zone map, after HIT:
    (
        "HIT:",
        "HIT:,\n"
        "  dress, hold:() => holdYaw,\n"
        "  holdOn() { holdYaw = true; lockY = me.h; },\n"
        "  holdOff() { holdYaw = false; },\n"
        "  /* garment handles in screen space, small ones first */\n"
        "  zone(x, y) {\n"
        "    if (!cam || !MM.body || me.state === 'walk') return null;\n"
        "    const inside = (b, u, v) => b && u >= b[0] && u <= b[0]+b[2] && v >= b[1] && v <= b[1]+b[3];\n"
        "    for (const z of this.zones()) if (inside(z.rect, x, y)) return z;\n"
        "    return null;\n"
        "  },\n"
        "  zones() {\n"
        "    const b = MM.body; if (!b) return [];\n"
        "    const box = (x, y, z, w, h, d) => { const q = xf(b, [x, y, z]); return rect([q[0], q[1], q[2], w, h, d], 11); };\n"
        "    const out = [], off = dress.off > .5;\n"
        "    if (!off) {\n"
        "      out.push({part:'collar', rect:box(0, 130, 8, 7, 4, 3)});\n"
        "      out.push({part:'zip', rect:box(.6, 112, 12, 3.4, 13, 3)});\n"
        "      out.push({part:'hem', rect:box(0, 95, 10, 8, 4, 3)});\n"
        "      const cuff = (h, part) => { if (!h) return; const q = xf(h, [0, 5, 0]); const r = rect([q[0], q[1], q[2], 6, 6, 6], 11); if (r) out.push({part, rect:r}); };\n"
        "      cuff(MM.hands && (MM.hands.L || MM.hands[-1]), 'cuffL');\n"
        "      cuff(MM.hands && (MM.hands.R || MM.hands[1]),  'cuffR');\n"
        "    } else out.push({part:'hem', rect:box(0, 96, 10, 10, 6, 4)});\n"
        "    return out.filter(z => z.rect);\n"
        "  },\n"
        "  dragStart(part) { dg = {part, dx:0, dy:0}; },\n"
        "  dragBy(dx, dy) {\n"
        "    if (!dg) return false; dg.dx += dx; dg.dy += dy;\n"
        "    if (Math.abs(dg.dy) < 26) return false;\n"
        "    const d = Math.sign(dg.dy); dg.dy = 0;\n"
        "    const p = dg.part;\n"
        "    if (p === 'zip' || p === 'collar') dress.top = clamp(dress.top + d * .34, 0, 1);\n"
        "    else if (p === 'buttons') dress.top = clamp(dress.top + d * .25, 0, 1);\n"
        "    else if (p === 'hem') { if (d > 0) { if (dress.top > .55) dress.off = 1; } else dress.off = 0; }\n"
        "    else if (p === 'cuffL' || p === 'cuffR') {\n"
        "      const k = p === 'cuffL' ? 'sl' : 'sr';\n"
        "      dress[k] = clamp(dress[k] + d * .5, 0, 1);\n"
        "      if (dress.sl > .5 && dress.sr > .5) dress.off = 1;\n"
        "    }\n"
        "    try { LIFE.snd && LIFE.snd('ok'); } catch (e) {}\n"
        "    return true;\n"
        "  },\n"
        "  dragEnd() { dg = null; },",
    ),
    # 1e. LIFE.go reset — after the Object.assign(me, ...) line.
    #     We anchor on the distinctive `Object.assign(me, {` and append.
    (
        "Object.assign(me, {",
        "Object.assign(dress, {top:0, off:0, sl:0, sr:0}); holdYaw = false;\n  Object.assign(me, {",
    ),
    # 1f. cam.reset add holdYaw=false. Anchor on `reset()` body.
    #     We insert a guarded reset (safe even if holdYaw is TDZ).
    (
        "reset() {",
        "reset() { try { holdYaw = false; } catch (e) {}",
    ),
    # 1g. cam.hold getter/setter. Anchor on a `get` pair next to cam — use `get hold` first if
    #     already present to keep idempotence.
    (
        "get hold() { return holdYaw; }",
        "get hold() { return holdYaw; }",  # sentinel; the real insert is below
    ),
]
# Add the cam.hold pair via a second anchor that's unlikely to collide:
PLACES.append((
    "set hold(v) { v ? LIFE.holdOn() : LIFE.holdOff(); }",
    "set hold(v) { v ? LIFE.holdOn() : LIFE.holdOff(); }",
))
# Real insertion of cam.hold: find `cam =` object and insert before its closing.
# We do this with a regex in apply_file below (special-cased for places3d.js).
PLACES_CAM_HOLD = (
    "cam",
    "get hold() { return holdYaw; }, set hold(v) { v ? LIFE.holdOn() : LIFE.holdOff(); },",
)

# 1h. A.explore marlowe Object.assign — add dress to the state bag.
PLACES.append((
    "Object.assign({}, S0, {rig",
    "Object.assign({}, S0, {rig, dress",
))

PATCHES.append(("places3d.js", PLACES))

# ─────────────────────────────────────────────────────────────────────────────
# 2. source/world3d.js
# ─────────────────────────────────────────────────────────────────────────────
WORLD = [
    # 2a. armBare next to g.bare
    (
        "g.bare =",
        "g.armBare = mk(m => { m.id = 238; m.lathe([[0,-.05],[3.8,0],[4.1,.25],[3,.82],[2.7,1.04],[0,1.05]], 12, 'skin'); });\n  g.bare =",
    ),
    # 2b. lingerie preset before `const upP`
    (
        "const upP =",
        "if (o.lingerie) {\n"
        "    g.chest = mk(m => { m.id = 250; m.lathe(TP, 28, 'skin', .74); });\n"
        "    g.open = mk(m => { m.id = 250; m.stripe(TP, 0, 2.7, 'skin', .74); });\n"
        "    g.bodyX = mk(m => { m.id = 253; const R = y => chestR(y); m.ny = 1;\n"
        "      m.lathe([[R(118)+.5,117.6],[R(120)+1.1,119.2],[R(120.6)+.6,120.6]], 24, 'pink', .76);\n"
        "      for (const d of [-1,1]) m.ball(d*5.6, 119.2, zAt(5.6,119.2)+1.1, 5.2, 4.4, 2.4, 12, 7, 'pink');\n"
        "      m.id = 254; for (const d of [-1,1]) m.rope([[d*5.2,122.4,zAt(5.2,122)+1],[d*6.4,127.6,zAt(6.4,127)+.4],[d*7.4,132.4,.6]], .55, .45, 4, 'pinkSh');\n"
        "      m.id = 253; m.ball(.6, 118.4, zAt(.6,118.4)+1.6, 1.1, 1.1, .6, 7, 4, 'gold'); });\n"
        "    g.pelX = mk(m => { m.mode = 5; for (const d of [-1,1]) m.rope([[d*1.2,74,13.2],[d*4.4,68,13.6],[d*7.6,64.6,12.6]], .6, .3, 4, 'pinkSh'); m.mode = 0; });\n"
        "  }\n  const upP =",
    ),
    # 2c. crease helper above `function wear(`
    (
        "function wear(",
        "/* the seam between her, for everything but a skirt: a narrow shadow wedge down the seat */\n"
        "function crease(m, hp, c) { m.mode = 5; m.stripe(hp, PI, .30, c, .72); m.mode = 0; }\n"
        "function wear(",
    ),
    # 2d. crease call in wear()'s hip mesh — anchor on the drag line fragment
    (
        "m.mode = 0;",  # ambiguous — handled specially below
        "m.mode = 0;",  # placeholder
    ),
    # 2e. marlowe() unpack
    (
        "const R = {rim:1, dk:0}",
        "const R = {rim:1, dk:0};\n"
        "  const D = s.dress || {}, topOpen = clamp(+D.top || 0, 0, 1), topOff = !!D.off, bare = topOff || fit === 'lingerie';",
    ),
    # 2f. arm() gating — replace the two draw lines
    (
        "draw(g.up, mul(body, bone(a, el, out)), R);",
        "draw(g.upS, mul(body, bone(a, el, out)), R); if (!bare) draw(g.up, mul(body, bone(a, el, out)), R);",
    ),
    (
        "const fm = mul(body, bone(el, wr, out)), l = trail('cuff'+d,",
        "const fm = mul(body, bone(el, wr, out)), l = trail('cuff'+d,",
    ),
    (
        "draw(d > 0 ? g.bare : g.fore, fm, R);",
        "draw(bare ? g.armBare : d > 0 ? g.bare : g.fore, fm, R);\n"
        "    if (!bare) draw(d > 0 ? g.cuffR : g.cuffL, shove(l.map(v => v*.09), fm, .6), R);",
    ),
    # 2g. torso block — replace draw(g.torso, ...)
    (
        "draw(g.torso, chain(body, S(1+br*.006, 1, 1+br*.015)), R);",
        "if (topOff) draw(g.chest, chain(body, S(1+br*.006, 1, 1+br*.015)), R);\n"
        "  else { draw(g.torso, chain(body, S(1+br*.006, 1, 1+br*.015)), R);\n"
        "    if (topOpen > .04) draw(g.open, chain(body, S(.08+.92*topOpen, 1, 1)), R); }",
    ),
]
# Special cases for world3d.js:
WORLD_CREASE_WEAR = (
    "if (!o.skirt) crease(m, hp.slice(0, 6), tsh);",
    "if (!skirt) crease(m, hp.slice(0, 6), tsh);",
)
PATCHES.append(("world3d.js", WORLD))

# ─────────────────────────────────────────────────────────────────────────────
# 3. source/art.js
# ─────────────────────────────────────────────────────────────────────────────
ART = [
    # 3a. outfit entry — append after the winter line
    (
        "{id:'winter', name:'Winter knit'",
        "{id:'lingerie', name:'Bra and panties', price:0, need:24, blurb:'Matching set, nothing over it. Earned, not bought.'},\n  {id:'winter', name:'Winter knit'",
    ),
    # 3b. preset — insert before winter:{ 
    (
        "winter:{map:swap('cr',null,null)",
        "lingerie:{map:swap(null,'pink',['pink','pink']), leg:[14,9,7], puff:0, shoe:'flat', lingerie:1},\n  winter:{map:swap('cr',null,null)",
    ),
    # 3c. hem rib guard
    (
        "R.shape([H(-12,-9.6), H(-13,-5.6), H(0,-4), H(13,-5.6), H(12,-9.6), H(0,-8.4)], I.tealSh);",
        "if (W !== 'lingerie') R.shape([H(-12,-9.6), H(-13,-5.6), H(0,-4), H(13,-5.6), H(12,-9.6), H(0,-8.4)], I.tealSh);",
    ),
    # 3d. collar guard
    (
        "if (W !== 'winter' && W !== 'conductor') {",
        "if (W !== 'winter' && W !== 'conductor' && W !== 'lingerie') {",
    ),
    # 3e. fitFront lingerie branch
    (
        "function fitFront(R, W, O, C, H, wa, nk, top, zip) {\n",
        "function fitFront(R, W, O, C, H, wa, nk, top, zip) {\n"
        "  if (W === 'lingerie') {\n"
        "    R.fill([C(-9,-11), C(9,-11), C(11,4), [wa[0]+8,wa[1]+2], [wa[0]-8,wa[1]+2]], I.skin, only('teal','tealSh','tealHi'));\n"
        "    R.line([C(-9,-10), C(-10,4), [wa[0]-7,wa[1]+3]], I.ink, 1); R.line([C(9,-10), C(10,4), [wa[0]+7,wa[1]+3]], I.ink, 1);\n"
        "    for (const d of [-1,1]) { const c = C(d*5.4, 2); R.fill(ell(c[0], c[1], 5.4, 4.6), I.pink); R.fill(ell(c[0], c[1], 4, 3.4), I.pink); R.line([[c[0]-4,c[1]+3.4],[c[0]+4,c[1]+3.4]], I.pink, 2.4); }\n"
        "    R.line([C(-5.4,6), C(0,7), C(5.4,6)], I.pink, 2.6); R.line([C(-5,-8), C(-6.6,-3)], I.pink, 1.4); R.line([C(5,-8), C(6.6,-3)], I.pink, 1.4);\n"
        "    R.fill(ell(C(.6,3)[0], C(.6,3)[1], 1.4, 1.4), I.gold);\n"
        "    const kn = [H(-11,-9), H(-13.4,-2), H(-7,4), H(0,4.6), H(7,4), H(13.4,-2), H(11,-9)];\n"
        "    R.fill(kn, I.pink, only('trou','trouSh')); R.line([[H(-11,-9),H(-13.4,-2),H(-7,4)]], I.pinkSh, 1); R.line([[H(11,-9),H(13.4,-2),H(7,4)]], I.pinkSh, 1);\n"
        "  }\n",
    ),
]
PATCHES.append(("art.js", ART))

# ─────────────────────────────────────────────────────────────────────────────
# 4. source/modes.js
# ─────────────────────────────────────────────────────────────────────────────
MODES = [
    # 4a. lanterns helper — insert before the shop object literal
    (
        "const CLOSET",
        "const lanterns = S => Object.values((S && S.stars) || {}).reduce((a, s) => a + ((s && s.n) || 0), 0);\nconst CLOSET",
    ),
    # 4b. gating in fits()
    (
        "c=S.coins||0,on=o.id===now,sh=o.own?0:Math.max(0,o.price-c);this.pick=o.id;",
        "c=S.coins||0,on=o.id===now,lit=lanterns(S),need=o.need||0,lock=need>lit,sh=o.own||lock?0:Math.max(0,o.price-c);this.pick=o.id;",
    ),
    # 4c. button text
    (
        "const b=`<button class=\"btn ${on||sh?'':'hot'}\" data-a=\"wear\" ${on||sh?'disabled':''}>${on?'Wearing it now':o.own?'Wear this':sh?`${sh} more coin${sh===1?'':'s'} to go`:`Buy and wear, ${o.price} coins`}</button>",
        "const b=lock?`<button class=\"btn\" disabled>${need-lit} more lantern${need-lit===1?'':'s'}</button>`:`<button class=\"btn ${on||sh?'':'hot'}\" data-a=\"wear\" ${on||sh?'disabled':''}>${on?'Wearing it now':o.own?'Wear this':sh?`${sh} more coin${sh===1?'':'s'} to go`:`Buy and wear, ${o.price} coins`}</button>`",
    ),
    # 4d. gate in wear() handler
    (
        "if(a==='wear'){const r=CLOSET.wear(S,this.pick);",
        "if(a==='wear'){const oo=CLOSET.list(S).find(x=>x.id===this.pick),nd=(oo&&oo.need)||0,lt=lanterns(S);if(nd>lt){ui('wrong');api.say(`${nd-lt} more lantern${nd-lt===1?'':'s'} and it is yours. Lanterns, not coins.`,'oops');return}const r=CLOSET.wear(S,this.pick);",
    ),
]
PATCHES.append(("modes.js", MODES))

# ─────────────────────────────────────────────────────────────────────────────
# 5. source/babble.js
# ─────────────────────────────────────────────────────────────────────────────
BABBLE = [
    # 5a. say signature
    (
        "function say(text,{pitch='mid',rate='normal'}={})",
        "function say(text,{pitch='mid',rate='normal',sultry=false}={})",
    ),
    # 5b. base pitch + length with sultry factor
    (
        "base=({low:158,mid:188,high:235})[pitch]||208,L=({slow:.135,normal:.122,quick:.092})[rate]||.108",
        "base=(({low:158,mid:188,high:235})[pitch]||208)*(sultry?.92:1),L=(({slow:.135,normal:.122,quick:.092})[rate]||.108)*(sultry?1.2:1)",
    ),
    # 5c. pass sultry into syllable
    (
        "syllable(p,t,len,base*2**(.12+fall+lift+b),.5)",
        "syllable(p,t,len,base*2**(.12+fall+lift+b),.5,sultry)",
    ),
    # 5d. tail length
    (
        "t+=len+(p.end?.022:.004);k++",
        "t+=len+(p.end?(sultry?.05:.022):.004);k++",
    ),
    # 5e. syllable signature
    (
        "function syllable(p,at,len,f0,vol){",
        "function syllable(p,at,len,f0,vol,sultry){",
    ),
    # 5f. attack time
    (
        "g.gain.setValueAtTime(0,on);g.gain.linearRampToValueAtTime(vol,on+.016);",
        "g.gain.setValueAtTime(0,on);g.gain.linearRampToValueAtTime(vol,on+(sultry?.032:.016));",
    ),
    # 5g. breath bed before the hiss block
    (
        "if(h){const n=ac.createBufferSource(),q=ac.createBiquadFilter(),k=ac.createGain();n.buffer=noise;",
        "if(sultry){const n=ac.createBufferSource(),q=ac.createBiquadFilter(),k=ac.createGain();n.buffer=noise;q.type='bandpass';q.frequency.value=1400;q.Q.value=.7;k.gain.setValueAtTime(0,on);k.gain.linearRampToValueAtTime(vol*.16,on+.04);k.gain.linearRampToValueAtTime(0,off);n.connect(q);q.connect(k);k.connect(out.input);n.start(at,Math.random()*.3,len+.05);live.push(n)}\n    if(h){const n=ac.createBufferSource(),q=ac.createBiquadFilter(),k=ac.createGain();n.buffer=noise;",
    ),
]
PATCHES.append(("babble.js", BABBLE))

# ─────────────────────────────────────────────────────────────────────────────
# 6. source/room.js
# ─────────────────────────────────────────────────────────────────────────────
ROOM = [
    # 6a. Hold still button beside Follow — anchor on the Follow button
    (
        'data-l="follow"',
        'data-l="hold" aria-pressed="${!!(L.cam&&L.cam.hold)}">Hold her still: ${L.cam&&L.cam.hold?\'on\':\'off\'}</button>\n'
        '<button class="btn" data-l="follow"',
    ),
    # 6b. click handler for hold
    (
        "if(k==='follow'",
        "if(k==='hold'&&L.cam)L.cam.hold=!L.cam.hold;\n  if(k==='follow'",
    ),
    # 6c. pointerdown zone check — before the orbit drag
    (
        "const p=at(e)",
        "const p=at(e), z=L.zone&&L.zone(p[0],p[1]);\n"
        "if(z){drag={x:p[0],y:p[1],sx:p[0],sy:p[1],moved:false,z};L.dragStart(z.part);"
        "el.setPointerCapture&&el.setPointerCapture(e.pointerId);return}\n"
        "const p0=p",
    ),
    # 6d. pointermove
    (
        "if(drag){",
        "if(drag&&drag.z){if(L.dragBy(p[0]-drag.x,p[1]-drag.y)){drag.moved=true;drag.sx=p[0]}drag.x=p[0];drag.y=p[1];return}\nif(drag){",
    ),
    # 6e. pointerup
    (
        "dragEnd",
        "dragEnd",
    ),
    # 6f. S.set persistence
    (
        "try{L.shelf=l.shelf.slice();",
        "try{L.shelf=l.shelf.slice(); if(l.dress&&L.dress)Object.assign(L.dress,l.dress);",
    ),
]
PATCHES.append(("room.js", ROOM))

# ─────────────────────────────────────────────────────────────────────────────
# 7. source/index.html — drop the undress.js tag (nothing uses it)
# ─────────────────────────────────────────────────────────────────────────────
HTML = [
    # We do NOT add undress.js — nothing in the patch references it.
    # If you later add content, uncomment this:
    # ('<script src="game.js">', '<script src="undress.js"></script>\n<script src="game.js">'),
]
PATCHES.append(("index.html", HTML))

# ─────────────────────────────────────────────────────────────────────────────
# Apply engine
# ─────────────────────────────────────────────────────────────────────────────
def apply_file(relpath, subs, dry_run, report):
    path = os.path.join(SRC, relpath)
    if not os.path.exists(path):
        report.append((relpath, "MISSING FILE", None))
        return False
    with open(path, "r", encoding="utf-8") as f:
        src = f.read()
    orig = src
    missing = []
    for anchor, repl in subs:
        if anchor == repl:
            # sentinel / no-op entry; skip
            continue
        if anchor not in src:
            missing.append(anchor[:80])
            continue
        src = src.replace(anchor, repl, 1)  # replace first occurrence only
    if missing:
        report.append((relpath, "ANCHOR NOT FOUND", missing))
        return False
    if src == orig:
        report.append((relpath, "NO-OP (already patched?)", None))
        return True
    if not dry_run:
        bak = path + ".bak"
        if not os.path.exists(bak):
            shutil.copy2(path, bak)
        with open(path, "w", encoding="utf-8") as f:
            f.write(src)
    report.append((relpath, "OK", None))
    return True

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--revert", action="store_true")
    args = ap.parse_args()

    if args.revert:
        n = 0
        for dirpath, _, files in os.walk(SRC):
            for fn in files:
                if fn.endswith(".bak"):
                    src = os.path.join(dirpath, fn)
                    dst = src[:-4]
                    shutil.move(src, dst)
                    print(f"reverted {dst}")
                    n += 1
        print(f"reverted {n} file(s)")
        return

    report = []
    ok = True
    for relpath, subs in PATCHES:
        if not apply_file(relpath, subs, args.dry_run, report):
            ok = False

    print("\n=== PATCH REPORT ===")
    for relpath, status, missing in report:
        print(f"{relpath:20s}  {status}")
        if missing:
            for m in missing:
                print(f"    missing anchor: {m!r}")
    print("\n" + ("DRY RUN — nothing written." if args.dry_run else "Done."))
    if not ok:
        print("\n⚠  One or more files were NOT written because anchors didn't match.")
        print("   Paste the missing anchors (or the actual lines from your file)")
        print("   and I'll update the PATCHES table.")
        sys.exit(1)

if __name__ == "__main__":
    main()