import { describe, it, expect } from 'vitest'
import { cn } from '@/lib/utils'

describe('cn utility', () => {
  it('merges class names correctly', () => {
    const result = cn('class1', 'class2')
    expect(result).toContain('class1')
    expect(result).toContain('class2')
  })

  it('handles conditional classes', () => {
    const result = cn('base', true && 'conditional', false && 'skip')
    expect(result).toContain('base')
    expect(result).toContain('conditional')
    expect(result).not.toContain('skip')
  })

  it('handles undefined and null', () => {
    const result = cn('class1', undefined, null, 'class2')
    expect(result).toContain('class1')
    expect(result).toContain('class2')
  })

  it('merges tailwind classes correctly', () => {
    // twMerge should handle conflicting classes
    const result = cn('px-2', 'px-4')
    expect(result).toBe('px-4')
  })

  it('handles arrays of classes', () => {
    const result = cn(['class1', 'class2'], 'class3')
    expect(result).toContain('class1')
    expect(result).toContain('class2')
    expect(result).toContain('class3')
  })

  it('handles objects of conditional classes', () => {
    const result = cn({ active: true, inactive: false }, 'base')
    expect(result).toContain('active')
    expect(result).not.toContain('inactive')
    expect(result).toContain('base')
  })

  it('returns empty string for no arguments', () => {
    const result = cn()
    expect(result).toBe('')
  })
})
