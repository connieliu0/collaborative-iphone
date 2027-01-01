import { supabase } from './supabase'

export interface WorkshopCombo {
  id: string
  workshop_at: string
  image_url: string
  phrase_text: string
}

/** Final photo + phrase combos from published workshops, newest workshop first. */
export async function getWorkshopCombos(): Promise<{ combos: WorkshopCombo[] } | { error: string }> {
  const { data, error } = await supabase.rpc('get_workshop_combos')
  if (error) return { error: error.message }
  return { combos: (data ?? []) as WorkshopCombo[] }
}

/** Whether the signed-in user may create stitched sequences. The database enforces this too. */
export async function canStitch(): Promise<boolean> {
  const { data } = await supabase.rpc('can_stitch')
  return data === true
}

/** Saves the combos in the given order and returns the new /stitched number. */
export async function createStitched(comboIds: string[]): Promise<{ id: number } | { error: string }> {
  const { data, error } = await supabase.rpc('create_stitched', { p_combo_ids: comboIds })
  if (error) return { error: error.message }
  return { id: data as number }
}

/** Combos of one stitched sequence, in order. Empty if that number doesn't exist. */
export async function getStitched(id: number): Promise<{ combos: WorkshopCombo[] } | { error: string }> {
  const { data, error } = await supabase.rpc('get_stitched', { p_id: id })
  if (error) return { error: error.message }
  return { combos: (data ?? []) as WorkshopCombo[] }
}
