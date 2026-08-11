import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  const { data, error } = await supabase.from('xp_history').insert({
    user_id: '123e4567-e89b-12d3-a456-426614174000', // dummy uuid
    xp_change: 10,
    reason: 'test',
    related_task_id: 1, // dummy task id
  });
  console.log("Insert result:");
  console.log("Data:", data);
  console.log("Error:", error);
}
test();
