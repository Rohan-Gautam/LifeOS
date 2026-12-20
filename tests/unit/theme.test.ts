import {test,expect} from 'vitest'
import {guard,contrastRatio,ink,palette} from '../../src/lib/contrast'
import {presets,variables,schema} from '../../src/lib/theme'
import {dayKey} from '../../src/lib/time'
test('WCAG extremes and strict floors',()=>{
expect(contrastRatio('#ffffff','#000000')).toBe(21)
expect(guard('#000000',.1,'#ffffff','#ffffff','strict').opacity).toBeGreaterThan(.1)
for(const p of presets){
const g=variables(p).effective
expect(g.opacity).toBeGreaterThanOrEqual(p.glass.opacity)
expect(g.ratio).toBeGreaterThanOrEqual(4.5)
for(const c of Object.values(palette(p.colors.accent)))expect(contrastRatio(c,ink(c))).toBeGreaterThanOrEqual(4.5)
}
expect(schema.safeParse({version:2}).success).toBe(false)
})
test('local midnight',()=>expect(dayKey(new Date('2026-01-01T18:30:00Z'))).toBe('2026-01-02'))
