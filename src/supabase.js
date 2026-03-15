import { createClient } from '@supabase/supabase-js'

const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID || 'YOUR_PROJECT_ID_HERE'
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'YOUR_PUBLISHABLE_KEY_HERE'
const supabaseUrl = `https://${projectId}.supabase.co`

export const supabase = createClient(supabaseUrl, publishableKey)

// Setup Leaderboard functions
export async function submitScore(name, layerReached, score) {
  try {
    // 1. Client-Side Sanitization & Validation
    const cleanName = String(name).trim().substring(0, 15);
    if (!cleanName) return { success: false, error: 'Name is empty' };
    
    // 2. Client-Side Rate Limiter (60 seconds cooldown)
    const LAST_SUBMIT_KEY = 'pastel_enigma_last_submit';
    const now = Date.now();
    const lastSubmitStr = localStorage.getItem(LAST_SUBMIT_KEY);
    
    if (lastSubmitStr) {
      const lastSubmit = parseInt(lastSubmitStr, 10);
      const diff = now - lastSubmit;
      if (diff < 60000) { // 60,000 ms = 60 seconds
        const waitTime = Math.ceil((60000 - diff) / 1000);
        return { 
          success: false, 
          error: `Terlalu banyak permintaan. Mohon tunggu ${waitTime} detik.` 
        };
      }
    }

    // 3. Database Insertion
    const { data, error } = await supabase
      .from('leaderboard')
      .insert([{ name: cleanName, layer_reached: layerReached, score }])
    
    if (error) throw error
    
    // 4. Record successful submission timestamp
    localStorage.setItem(LAST_SUBMIT_KEY, now.toString());
    
    return { success: true, data }
  } catch (err) {
    console.error('Error submitting score:', err)
    return { success: false, error: 'Terjadi kesalahan jaringan atau server.' }
  }
}

export async function getTopScores(limit = 10) {
  try {
    const { data, error } = await supabase
      .from('leaderboard')
      .select('name, layer_reached, score, created_at')
      .order('score', { ascending: false })
      .order('layer_reached', { ascending: false })
      .limit(limit)

    if (error) throw error
    return { success: true, data }
  } catch (err) {
    console.error('Error fetching scores:', err)
    return { success: false, data: [] }
  }
}
