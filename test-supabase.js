const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://gffuekbpubygirovofmg.supabase.co/';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdmZnVla2JwdWJ5Z2lyb3ZvZm1nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM1MzE5NjQsImV4cCI6MjA5OTEwNzk2NH0.9DjIlBSpVTDObHgjENrB_eIxPu2YdRpNmwpdNFj04u0';

const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  const { data, error } = await supabase.from('call_analytics_summary').select('*').limit(1);
  console.log(JSON.stringify({ error, data }, null, 2));
}

test();
