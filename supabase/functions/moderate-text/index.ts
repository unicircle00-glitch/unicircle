import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ModerationRequest {
  content: string;
  context: string; // 'event', 'profile_bio', 'activity_description', 'chat_message', 'official_announcement'
  userId?: string;
}

interface OpenAIModerationResponse {
  id: string;
  model: string;
  results: Array<{
    flagged: boolean;
    categories: {
      sexual: boolean;
      hate: boolean;
      harassment: boolean;
      'self-harm': boolean;
      'sexual/minors': boolean;
      'hate/threatening': boolean;
      'violence/graphic': boolean;
      'self-harm/intent': boolean;
      'self-harm/instructions': boolean;
      'harassment/threatening': boolean;
      violence: boolean;
    };
    category_scores: {
      sexual: number;
      hate: number;
      harassment: number;
      'self-harm': number;
      'sexual/minors': number;
      'hate/threatening': number;
      'violence/graphic': number;
      'self-harm/intent': number;
      'self-harm/instructions': number;
      'harassment/threatening': number;
      violence: number;
    };
  }>;
}

// Lista di parole inappropriate categorizzata per il controllo contenuti italiani
const ITALIAN_INAPPROPRIATE_CATEGORIES = {
  'insulti_generici': [
    'stupido', 'idiota', 'scemo', 'cretino', 'imbecille', 'deficiente', 'coglione', 'scemotto', 
    'stupida', 'idiota del cazzo', 'ritardato', 'ignorante', 'babbeo', 'fesso', 'mongoloide'
  ],
  'volgarita_comuni': [
    'cazzo', 'merda', 'vaffanculo', 'fanculo', 'stronza', 'stronzo', 'pezzo di merda', 
    'testa di cazzo', 'culo', 'troia', 'puttana', 'bastardo', 'bastarda', 'fottiti', 
    'fanculo te', 'schifo', 'schifoso', 'lurido'
  ],
  'body_shaming': [
    'ciccione', 'grassone', 'balena', 'maiale', 'obeso di merda', 'secco di merda', 
    'anoressica', 'rachitico', 'deforme', 'mostro', 'handicappato', 'gobbo', 'storpio'
  ],
  'minacce_violenza': [
    'ti uccido', 'ti ammazzo', 'muori', 'spero che muori', 'ti spacco', 'ti picchio', 
    'ti vengo a prendere', 'sparo', 'coltello', 'ti faccio a pezzi', 'ammazzati', 
    'fatti male', 'ti spezzo le gambe', 'attentato'
  ],
  'discriminazione': [
    'frocio', 'gay di merda', 'lesbica di merda', 'checca', 'trans di merda', 
    'transessuale schifoso', 'culattone', 'donna troia', 'femmina di merda', 
    'puttanella', 'maschio fallito'
  ],
  'odio_razziale': [
    'sporco negro', 'negro di merda', 'ebreo di merda', 'zingaro', 'rom di merda', 
    'musulmano di merda', 'cristiano di merda', 'islamico terrorista', 'cinese di merda', 
    'terrone', 'albanese di merda', 'marocchino di merda', 'extracomunitario di merda'
  ],
  'autolesionismo': [
    'voglio morire', 'mi ammazzo', 'mi uccido', 'mi butto', 'non voglio vivere', 
    'vita di merda', 'sono inutile', 'sparisco', 'voglio farla finita', 'mi taglio', 'farmi del male'
  ],
  'sostanze_illegali': [
    'cocaina', 'eroina', 'crack', 'spinello', 'fumo', 'droga', 'sballo', 'ketamina', 
    'mdma', 'ecstasy', 'pasticche', 'amfetamina', 'shottino di acido'
  ],
  'contenuto_sessuale': [
    'scopare', 'pompino', 'sega', 'scopata', 'leccata', 'penetrare', 'succhiami', 
    'inculata', 'sesso', 'porno', 'gangbang', 'nudo', 'video porno', 'fottimi', 
    'cazzo duro', 'fica', 'vagina', 'pene', 'tettona', 'tettone', 'succhia cazzo'
  ]
};

// Funzione per controllare parole inappropriate italiane con categorizzazione
function checkItalianContent(text: string): { flagged: boolean; reason?: string; category?: string } {
  const normalizedText = text.toLowerCase()
    .replace(/[^\w\s'/]/g, ' ') // Mantiene apostrofi ma rimuove altra punteggiatura
    .replace(/\s+/g, ' ') // Normalizza spazi
    .trim();
    
  const words = normalizedText.split(' ');
  
  // Controlla ogni categoria
  for (const [categoryKey, categoryWords] of Object.entries(ITALIAN_INAPPROPRIATE_CATEGORIES)) {
    for (const word of categoryWords) {
      // Controlla parola esatta, nelle parole separate e nel testo completo
      const wordFound = words.includes(word) || 
                       normalizedText.includes(word) ||
                       normalizedText.includes(word.replace(/[aeiou]/g, '*')) ||
                       normalizedText.includes(word.replace(/[aeiou]/g, '@')) ||
                       normalizedText.includes(word.replace(/[aeiou]/g, '0'));
                       
      if (wordFound) {
        const reasons = {
          'insulti_generici': 'Linguaggio offensivo e insulti non sono consentiti',
          'volgarita_comuni': 'Linguaggio volgare non appropriato per la piattaforma',
          'body_shaming': 'Commenti offensivi sull\'aspetto fisico non sono tollerati',
          'minacce_violenza': 'Minacce e incitamento alla violenza sono severamente vietati',
          'discriminazione': 'Contenuto discriminatorio e omofobo non è accettabile',
          'odio_razziale': 'Hate speech e contenuti razzisti sono vietati',
          'autolesionismo': 'Contenuti che incoraggiano l\'autolesionismo non sono permessi',
          'sostanze_illegali': 'Riferimenti a sostanze illegali non sono consentiti',
          'contenuto_sessuale': 'Contenuto sessualmente esplicito non è appropriato'
        };
        
        return {
          flagged: true,
          reason: reasons[categoryKey as keyof typeof reasons] || 'Contenuto inappropriato rilevato',
          category: categoryKey
        };
      }
    }
  }
  
  return { flagged: false };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();
  const clientIP = req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'unknown';
  
  try {
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiApiKey) {
      console.error('OpenAI API key not configured');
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

    // Support both single content and batch moderation
    const isBatch = Array.isArray(requestBody);
    const requests = isBatch ? requestBody : [requestBody];
    
    // Process each request
    const results = [];
    for (const { content, context, userId } of requests) {

      if (!content || !context) {
        results.push({
          isBlocked: true,
          reason: 'Contenuto e contesto obbligatori',
          categories: {}
        });
        continue;
      }

      // Generate content hash for caching
      const encoder = new TextEncoder();
      const data = encoder.encode(content + ':' + context);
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
        console.log(`✅ Cache hit for hash: ${contentHash.substring(0, 8)}`);
        results.push({
          isBlocked: cachedResult.is_blocked,
          reason: cachedResult.block_reason || '',
          categories: cachedResult.block_categories || {}
        });
        continue;
      }

      // Chunking for long content (max 32000 chars for omni-moderation-latest)
      const maxChunkSize = 30000;
      let chunks = [content];
      
      if (content.length > maxChunkSize) {
        chunks = [];
        for (let i = 0; i < content.length; i += maxChunkSize) {
          chunks.push(content.slice(i, i + maxChunkSize));
        }
      }

      console.log(`🛡️ Moderating ${chunks.length} text chunk(s) for context: ${context}`);

      // Prima controlla le parole inappropriate italiane
      const italianCheck = checkItalianContent(content);
      
      let finalBlocked = italianCheck.flagged;
      let finalReason = italianCheck.reason || '';
      let finalCategories = {};
      
      // Se già bloccato dalle parole italiane, salta OpenAI
      if (finalBlocked) {
        console.log(`🚫 Content blocked by Italian filter: ${finalReason} (Category: ${italianCheck.category})`);
        finalCategories = { [italianCheck.category || 'inappropriate_language']: true };
      } else {

      // Check each chunk
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        let moderationResponse;
        let retryCount = 0;
        const maxRetries = 4; // Increased retry attempts

        while (retryCount <= maxRetries) {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

          try {
            moderationResponse = await fetch('https://api.openai.com/v1/moderations', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${openaiApiKey.trim()}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                input: chunk,
                model: 'omni-moderation-latest'
              }),
              signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (moderationResponse.ok) {
              break;
            }

            const statusCode = moderationResponse.status;
            const responseText = await moderationResponse.text();
            
            console.error(`❌ OpenAI API error: ${statusCode} - ${responseText}`);

            if (statusCode === 401 || statusCode === 403) {
              // Log rate limiting for monitoring
              await supabase.from('rate_limit_logs').insert({
                user_id: userId,
                ip_address: clientIP,
                endpoint: 'moderate-text',
                status_code: statusCode,
                retry_attempt: retryCount
              });
              
              return new Response(
                JSON.stringify({ error: 'Configurazione moderazione non valida, riprovare più tardi.' }),
                { status: statusCode, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
              );
            }

            if (statusCode === 429 && retryCount < maxRetries) {
              // Enhanced exponential backoff with jitter
              const baseWait = Math.min(500 * Math.pow(1.5, retryCount), 6000);
              const jitter = Math.random() * 1000;
              const waitTime = baseWait + jitter;
              
              // Check Retry-After header
              const retryAfter = moderationResponse.headers.get('Retry-After');
              const finalWait = retryAfter ? parseInt(retryAfter) * 1000 : waitTime;
              
              console.log(`⏳ Rate limited, retrying in ${Math.round(finalWait)}ms (attempt ${retryCount + 1}/${maxRetries + 1})`);
              
              // Log rate limiting
              await supabase.from('rate_limit_logs').insert({
                user_id: userId,
                ip_address: clientIP,
                endpoint: 'moderate-text',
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

            throw new Error(`OpenAI API error: ${statusCode}`);
          } catch (fetchError) {
            clearTimeout(timeoutId);
            if (fetchError.name === 'AbortError') {
              console.error('⏰ Request timeout');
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
          console.error(`💥 Max retries exceeded for moderation`);
          return new Response(
            JSON.stringify({ error: 'Troppe richieste, riprova tra qualche secondo.' }),
            { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const moderationResult: OpenAIModerationResponse = await moderationResponse!.json();
        const result = moderationResult.results[0];
        
        if (result.flagged) {
          finalBlocked = true;
          const flaggedCategories = Object.entries(result.categories)
            .filter(([_, flagged]) => flagged)
            .map(([category, _]) => {
              // Translate categories to Italian
              const translations: Record<string, string> = {
                'sexual': 'contenuto sessuale',
                'hate': 'incitamento all\'odio',
                'harassment': 'molestie',
                'self-harm': 'autolesionismo',
                'sexual/minors': 'contenuto sessuale con minori',
                'hate/threatening': 'minacce d\'odio',
                'violence/graphic': 'violenza esplicita',
                'self-harm/intent': 'intenzione autolesiva',
                'self-harm/instructions': 'istruzioni autolesive',
                'harassment/threatening': 'molestie minacciose',
                'violence': 'violenza'
              };
              return translations[category] || category;
            });
          
          finalReason = `Contenuto non consentito: ${flaggedCategories.join(', ')}`;
          finalCategories = result.categories;
          break; // Stop at first flagged chunk
        }
      }
      } // Chiude l'if-else per il controllo italiano

      const resultDuration = Date.now() - startTime;
      console.log(`✅ Moderation completed in ${resultDuration}ms - Status: ${finalBlocked ? 'BLOCKED' : 'APPROVED'}`);

      // Cache the result (24h expiry)
      await supabase.from('moderation_cache').insert({
        content_hash: contentHash,
        content_type: 'text',
        context: context,
        is_blocked: finalBlocked,
        block_reason: finalReason || null,
        block_categories: finalCategories
      });

      // Log moderation result (NO sensitive content)
      if (userId) {
        const { error: logError } = await supabase
          .from('moderation_logs')
          .insert({
            content_type: 'text',
            content_context: context,
            user_id: userId,
            moderation_result: { blocked: finalBlocked, categories: Object.keys(finalCategories || {}) },
            is_blocked: finalBlocked,
            block_reason: finalReason || null
          });

        if (logError) {
          console.error('Error logging moderation result:', logError);
        }
      }

      results.push({
        isBlocked: finalBlocked,
        reason: finalReason,
        categories: finalCategories
      });
    }

    const totalDuration = Date.now() - startTime;
    console.log(`📊 Total moderation completed in ${totalDuration}ms - Processed ${results.length} requests`);

    // Return single result or batch results
    const responseData = isBatch ? results : results[0];
    return new Response(JSON.stringify(responseData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`Error in moderate-text function (${duration}ms):`, error.message);
    
    return new Response(JSON.stringify({ 
      error: 'Impossibile verificare il contenuto. Riprova tra poco.',
      details: 'Servizio temporaneamente non disponibile'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});