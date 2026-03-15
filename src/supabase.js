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

export async function getTopScores(page = 1, pageSize = 5) {
  try {
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    // Get paginated data
    const { data, error } = await supabase
      .from('leaderboard')
      .select('name, layer_reached, score, created_at')
      .order('score', { ascending: false })
      .order('layer_reached', { ascending: false })
      .range(from, to);

    // Get total count for UI to know when to disable "Next"
    const { count, error: countError } = await supabase
      .from('leaderboard')
      .select('*', { count: 'exact', head: true });

    if (error) throw error
    if (countError) throw countError

    return { success: true, data, totalCount: count || 0 }
  } catch (err) {
    console.error('Error fetching scores:', err)
    return { success: false, data: [], totalCount: 0 }
  }
}
