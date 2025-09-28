import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const results = {
    timestamp: new Date().toISOString(),
    openai: { status: 'not_tested', details: {} },
    google_vision: { status: 'not_tested', details: {} }
  };

  console.log('🧪 Starting API moderation tests...');

  // Test 1: OpenAI Moderation API
  try {
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    console.log(`🔑 OpenAI key configured: ${openaiApiKey ? 'YES' : 'NO'}`);
    
    if (!openaiApiKey) {
      results.openai = {
        status: 'failed',
        error: 'OPENAI_API_KEY not configured',
        details: {}
      };
    } else {
      console.log('Testing OpenAI Moderation API...');
      const startTime = Date.now();
      
      const openaiResponse = await fetch('https://api.openai.com/v1/moderations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openaiApiKey.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'omni-moderation-latest',
          input: 'test'
        }),
      });

      const duration = Date.now() - startTime;
      const responseText = await openaiResponse.text();
      
      results.openai = {
        status: openaiResponse.ok ? 'success' : 'failed',
        http_status: openaiResponse.status,
        duration_ms: duration,
        details: {
          provider: 'openai',
          request_id: openaiResponse.headers.get('x-request-id') || 'unknown'
        }
      };

      if (openaiResponse.ok) {
        const data = JSON.parse(responseText);
        results.openai.details.model = data.model;
        results.openai.details.result_flagged = data.results?.[0]?.flagged || false;
        console.log(`✅ OpenAI API: ${openaiResponse.status} (${duration}ms)`);
      } else {
        results.openai.error = `HTTP ${openaiResponse.status}`;
        results.openai.details.error_response = responseText.slice(0, 500);
        console.log(`❌ OpenAI API: ${openaiResponse.status} - ${responseText.slice(0, 200)}`);
        
        // Special handling for rate limits
        if (openaiResponse.status === 429) {
          const retryAfter = openaiResponse.headers.get('retry-after');
          console.log(`⏳ Rate limited. Retry-After: ${retryAfter || 'not specified'}`);
        }
      }
    }
  } catch (error) {
    results.openai = {
      status: 'failed',
      error: error.message,
      details: { provider: 'openai' }
    };
    console.log(`❌ OpenAI API error: ${error.message}`);
  }

  // Test 2: Google Vision API
  try {
    const googleVisionApiKey = Deno.env.get('GOOGLE_VISION_API_KEY');
    console.log(`🔑 Google Vision key configured: ${googleVisionApiKey ? 'YES' : 'NO'}`);
    
    if (!googleVisionApiKey) {
      results.google_vision = {
        status: 'failed',
        error: 'GOOGLE_VISION_API_KEY not configured',
        details: {}
      };
    } else {
      console.log('Testing Google Vision API...');
      const startTime = Date.now();

      const visionResponse = await fetch(
        `https://vision.googleapis.com/v1/images:annotate?key=${googleVisionApiKey.trim()}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            requests: [
              {
                features: [{ type: 'SAFE_SEARCH_DETECTION' }],
                image: {
                  source: {
                    imageUri: 'https://upload.wikimedia.org/wikipedia/commons/3/3f/JPEG_example_flower.jpg'
                  }
                }
              }
            ]
          }),
        }
      );

      const duration = Date.now() - startTime;
      const responseText = await visionResponse.text();

      results.google_vision = {
        status: visionResponse.ok ? 'success' : 'failed',
        http_status: visionResponse.status,
        duration_ms: duration,
        details: {
          provider: 'google_vision',
          request_id: visionResponse.headers.get('x-goog-request-id') || 'unknown'
        }
      };

      if (visionResponse.ok) {
        const data = JSON.parse(responseText);
        const safeSearch = data.responses?.[0]?.safeSearchAnnotation;
        results.google_vision.details.has_safe_search = !!safeSearch;
        results.google_vision.details.safe_search_levels = safeSearch ? {
          adult: safeSearch.adult,
          violence: safeSearch.violence,
          racy: safeSearch.racy
        } : null;
        console.log(`✅ Google Vision API: ${visionResponse.status} (${duration}ms)`);
      } else {
        results.google_vision.error = `HTTP ${visionResponse.status}`;
        results.google_vision.details.error_response = responseText.slice(0, 500);
        console.log(`❌ Google Vision API: ${visionResponse.status} - ${responseText.slice(0, 200)}`);
        
        // Help with Google Vision setup
        if (visionResponse.status === 400) {
          console.log(`🔧 Google Vision 400 troubleshooting:`);
          console.log(`   - Verify API key is correct in Supabase secrets`);
          console.log(`   - Enable Cloud Vision API at: https://console.cloud.google.com/apis/library/vision.googleapis.com`);
          console.log(`   - Ensure billing is enabled on your Google Cloud project`);
          console.log(`   - Check if API key has expired and needs renewal`);
          
          // Check for specific expired key message
          if (responseText.includes('API key expired')) {
            console.log(`   ⚠️  API KEY EXPIRED: Generate a new key in Google Cloud Console`);
          }
        }
      }
    }
  } catch (error) {
    results.google_vision = {
      status: 'failed',
      error: error.message,
      details: { provider: 'google_vision' }
    };
    console.log(`❌ Google Vision API error: ${error.message}`);
  }

  // Summary
  const allSuccessful = results.openai.status === 'success' && results.google_vision.status === 'success';
  const hasResults = results.openai.status !== 'not_tested' && results.google_vision.status !== 'not_tested';
  console.log(`🧪 Test Summary: ${allSuccessful ? 'ALL PASSED' : hasResults ? 'SOME FAILED' : 'NOT COMPLETED'}`);

  return new Response(JSON.stringify(results, null, 2), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status: hasResults ? 200 : 500 // Return 200 if we got test results, even if they failed
  });
});