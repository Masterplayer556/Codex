import { beforeEach, describe, expect, it } from 'vitest'
import { _resetRecipes, deleteRecipe, mergeRecipes, recipeStore, saveRecipe, type Recipe } from './recipes'

beforeEach(() => _resetRecipes())

const r = (id: string, updatedAt: number, synced = true, name = id): Recipe => ({ id, name, steps: [], updatedAt, synced })

describe('Rezepte', () => {
  it('speichern, gleichnamig überschreiben, löschen', () => {
    saveRecipe('ROT13 + Base64', [{ op: 'caesar-encrypt', p: { shift: '13' } }])
    saveRecipe('rot13 + base64', [{ op: 'text-upper', p: {} }])
    expect(recipeStore.getSnapshot()).toHaveLength(1)
    expect(recipeStore.getSnapshot()[0].steps[0].op).toBe('text-upper')
    deleteRecipe(recipeStore.getSnapshot()[0].id)
    expect(recipeStore.getSnapshot()).toEqual([])
  })

  it('Zusammenführen: neuerer Stand gewinnt, Gelöschtes bleibt weg', () => {
    const local = [r('a', 200, false), r('b', 100), r('c', 100, false)]
    const remote = [r('a', 100), r('b', 300), r('d', 100), r('x', 100)]
    const merged = mergeRecipes(local, remote, ['x'])
    expect(merged.map((m) => `${m.id}:${m.updatedAt}`).sort()).toEqual(['a:200', 'b:300', 'c:100', 'd:100'])
  })
})
