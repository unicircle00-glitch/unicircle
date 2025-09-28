import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ModerationRequest {
  imageUrl: string;
  context: string; // 'profile_image', 'event_image', 'activity_logo', 'announcement_image'
  userId?: string;
}

interface GoogleVisionResponse {
  responses: Array<{
    safeSearchAnnotation: {
      adult: string;
      spoof: string;
      medical: string;
      violence: string;
      racy: string;
    };
  }>;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const googleVisionApiKey = Deno.env.get('GOOGLE_VISION_API_KEY');
    if (!googleVisionApiKey) {
      console.error('Google Vision API key not configured');
      return new Response(
        JSON.stringify({ error: 'Configurazione moderazione non valida, riprovare più tardi.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let requestBody;
    try {
      requestBody = await req.json();
    } catch (parseError) {
      console.error('Failed to parse request body:', parseError);
      return new Response(
        JSON.stringify({ error: 'Richiesta non valida' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { imageUrl, context, userId }: ModerationRequest = requestBody;

    if (!imageUrl || !context) {
      return new Response(
        JSON.stringify({ error: 'URL immagine e contesto obbligatori' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Moderating image for context: ${context}`);

    let visionResponse;
    let retryCount = 0;
    const maxRetries = 4; // Enhanced retry attempts for better reliability

    // Download and validate image
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout for download
    
    let imageResponse;
    try {
      imageResponse = await fetch(imageUrl, { signal: controller.signal });
      clearTimeout(timeoutId);
    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError.name === 'AbortError') {
        return new Response(
          JSON.stringify({ error: 'Timeout durante il download dell\'immagine' }),
          { status: 408, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error('Impossibile scaricare l\'immagine');
    }

    if (!imageResponse.ok) {
      return new Response(
        JSON.stringify({ error: 'Immagine non accessibile o non valida' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const contentType = imageResponse.headers.get('content-type');
    const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    
    if (!contentType || !supportedTypes.includes(contentType)) {
      return new Response(
        JSON.stringify({ error: 'Formato immagine non supportato. Usa JPEG, PNG o WebP.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const imageBuffer = await imageResponse.arrayBuffer();
    
    // Check file size (max 15MB)
    if (imageBuffer.byteLength > 15 * 1024 * 1024) {
      return new Response(
        JSON.stringify({ error: 'Immagine troppo grande. Massimo 15MB consentiti.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const base64Image = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)));

    // Generate content hash for caching
    const encoder = new TextEncoder();
    const data = encoder.encode(imageUrl + ':' + context);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const contentHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    // Check cache first
    const { data: cachedResult } = await supabase
      .from('moderation_cache')
      .select('is_blocked, block_reason, block_categories')
      .eq('content_hash', contentHash)
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();

    if (cachedResult) {
      console.log(`✅ Image cache hit for hash: ${contentHash.substring(0, 8)}`);
      return new Response(JSON.stringify({
        isBlocked: cachedResult.is_blocked,
        reason: cachedResult.block_reason || '',
        safeSearch: cachedResult.block_categories || {}
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Call Google Vision SafeSearch API with enhanced retry logic
    const clientIP = req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'unknown';
    
    while (retryCount <= maxRetries) {
      const visionController = new AbortController();
      const visionTimeoutId = setTimeout(() => visionController.abort(), 15000); // 15s timeout

      try {
        visionResponse = await fetch(
          `https://vision.googleapis.com/v1/images:annotate?key=${googleVisionApiKey.trim()}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              requests: [
                {
                  image: {
                    content: base64Image
                  },
                  features: [
                    {
                      type: 'SAFE_SEARCH_DETECTION',
                      maxResults: 1
                    }
                  ]
                }
              ]
            }),
            signal: visionController.signal
          }
        );

        clearTimeout(visionTimeoutId);

        if (visionResponse.ok) {
          break;
        }

        const statusCode = visionResponse.status;
        const responseText = await visionResponse.text();
        
        console.error(`❌ Google Vision API error: ${statusCode} - ${responseText}`);

        if (statusCode === 401 || statusCode === 403) {
          // Log rate limiting for monitoring
          await supabase.from('rate_limit_logs').insert({
            user_id: userId,
            ip_address: clientIP,
            endpoint: 'moderate-image',
            status_code: statusCode,
            retry_attempt: retryCount
          });
          
          return new Response(
            JSON.stringify({ error: 'Configurazione moderazione non valida, riprovare più tardi.' }),
            { status: statusCode, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (statusCode === 400) {
          return new Response(
            JSON.stringify({ error: 'Immagine non valida o danneggiata.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (statusCode === 429 && retryCount < maxRetries) {
          // Enhanced exponential backoff with jitter
          const baseWait = Math.min(500 * Math.pow(1.5, retryCount), 6000);
          const jitter = Math.random() * 1000;
          const waitTime = baseWait + jitter;
          
          // Check Retry-After header
          const retryAfter = visionResponse.headers.get('Retry-After');
          const finalWait = retryAfter ? parseInt(retryAfter) * 1000 : waitTime;
          
          console.log(`⏳ Vision API rate limited, retrying in ${Math.round(finalWait)}ms (attempt ${retryCount + 1}/${maxRetries + 1})`);
          
          // Log rate limiting
          await supabase.from('rate_limit_logs').insert({
            user_id: userId,
            ip_address: clientIP,
            endpoint: 'moderate-image',
            status_code: statusCode,
            retry_attempt: retryCount,
            wait_time_ms: Math.round(finalWait)
          });
          
          await new Promise(resolve => setTimeout(resolve, finalWait));
          retryCount++;
          continue;
        }

        if (statusCode >= 500) {
          console.error(`🚫 Server error ${statusCode}: ${responseText}`);
          return new Response(
            JSON.stringify({ error: 'Servizio di moderazione non disponibile, riprova.' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        throw new Error(`Google Vision API error: ${statusCode}`);
      } catch (fetchError) {
        clearTimeout(visionTimeoutId);
        if (fetchError.name === 'AbortError') {
          console.error('⏰ Vision API request timeout');
          return new Response(
            JSON.stringify({ error: 'Timeout durante la verifica, riprova.' }),
            { status: 408, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        throw fetchError;
      }
    }

    // If all retries failed
    if (retryCount > maxRetries) {
      console.error(`💥 Max retries exceeded for image moderation`);
      return new Response(
        JSON.stringify({ error: 'Troppe richieste, riprova tra qualche secondo.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const visionResult: GoogleVisionResponse = await visionResponse!.json();
    const safeSearch = visionResult.responses[0]?.safeSearchAnnotation;

    if (!safeSearch) {
      console.error('No SafeSearch annotation in Vision response');
      return new Response(
        JSON.stringify({ error: 'Impossibile analizzare l\'immagine' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if content should be blocked
    const blockingLevels = ['LIKELY', 'VERY_LIKELY'];
    const isBlocked = blockingLevels.includes(safeSearch.adult) ||
                     blockingLevels.includes(safeSearch.violence) ||
                     blockingLevels.includes(safeSearch.racy);

    let blockReason = '';
    if (isBlocked) {
      const flaggedCategories = [];
      if (blockingLevels.includes(safeSearch.adult)) flaggedCategories.push('contenuto per adulti');
      if (blockingLevels.includes(safeSearch.violence)) flaggedCategories.push('violenza');
      if (blockingLevels.includes(safeSearch.racy)) flaggedCategories.push('contenuto sessuale');
      
      blockReason = `Immagine non consentita. Caricane un'altra.`;
    }

    const duration = Date.now() - startTime;
    console.log(`✅ Image moderation completed in ${duration}ms - Status: ${isBlocked ? 'BLOCKED' : 'APPROVED'}`);

    // Cache the result (24h expiry)
    await supabase.from('moderation_cache').insert({
      content_hash: contentHash,
      content_type: 'image',
      context: context,
      is_blocked: isBlocked,
      block_reason: blockReason || null,
      block_categories: safeSearch
    });

    // Log moderation result (NO sensitive URLs)
    if (userId) {
      const { error: logError } = await supabase
        .from('moderation_logs')
        .insert({
          content_type: 'image',
          content_context: context,
          user_id: userId,
          moderation_result: { 
            blocked: isBlocked, 
            categories: Object.entries(safeSearch).filter(([_, level]) => blockingLevels.includes(level as string)).map(([cat]) => cat)
          },
          is_blocked: isBlocked,
          block_reason: blockReason || null
        });

      if (logError) {
        console.error('Error logging moderation result:', logError);
      }
    }

    return new Response(JSON.stringify({
      isBlocked,
      reason: blockReason,
      safeSearch: safeSearch
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`Error in moderate-image function (${duration}ms):`, error.message);
    
    return new Response(JSON.stringify({ 
      error: 'Impossibile verificare l\'immagine. Riprova tra poco.',
      details: 'Servizio temporaneamente non disponibile'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});