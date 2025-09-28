# Sistema Email UniCircle - Documentazione Completa

## 🎯 Panoramica

Il sistema email di UniCircle è stato completamente ridisegnato per essere robusto, scalabile e rispettoso delle preferenze degli utenti. Include funzionalità avanzate come retry automatici, tracking delle email, soppressione automatica e gestione granulare delle preferenze.

## 🏗️ Architettura

### Database Tables

1. **`email_events`** - Traccia ogni email inviata
   - Status tracking: pending → sent → delivered → opened/clicked
   - Retry logic con backoff esponenziale
   - Template data e metadati

2. **`email_queue`** - Sistema di coda per retry automatici
   - Scheduling intelligente
   - Prevenzione duplicati
   - Processing locks

3. **`email_suppressions`** - Lista email soppresse
   - Bounce e complaint automatici
   - Gestione manuale blocchi
   - Prevenzione spam

4. **`profiles`** - Preferenze email utente
   - `email_notifications_enabled` - Master toggle
   - `email_event_notifications` - Eventi e partecipazioni
   - `email_chat_notifications` - Messaggi e chat
   - `email_official_announcements` - Comunicazioni ufficiali
   - `email_marketing` - Marketing e promozioni

### Edge Functions

1. **`send-email`** - Invio email principale
   - Template engine integrato
   - Validazione e sanificazione
   - Logging completo
   - Gestione errori Resend

2. **`resend-webhook`** - Gestione webhook Resend
   - Aggiornamenti status real-time
   - Soppressione automatica
   - Verifica firma webhook

3. **`process-email-queue`** - Processamento coda
   - Retry con backoff esponenziale
   - Gestione fallimenti
   - Monitoring performance

## 🔧 Configurazione

### 1. Variabili Ambiente (Supabase Secrets)

```bash
RESEND_API_KEY=re_xxxxxxxxxx
RESEND_WEBHOOK_SECRET=whsec_xxxxxxxxxx (opzionale)
```

### 2. Dominio Resend

- Dominio verificato: `unicircle.it`
- Mittente: `noreply@unicircle.it`
- Record DNS: SPF, DKIM, DMARC configurati

### 3. Webhook Resend

URL: `https://hxqzngwzjnfwvarjjtkx.supabase.co/functions/v1/resend-webhook`

Eventi tracciati:
- `email.sent`
- `email.delivered`
- `email.opened`
- `email.clicked`
- `email.bounced`
- `email.complained`

## 📧 Template Email

### Template Base

Il sistema usa un template base responsive con:
- Header UniCircle con gradient
- Contenuto principale personalizzabile
- CTA button automatico
- Footer con link preferenze

### Variabili Template

```typescript
interface EmailTemplateData {
  user_name?: string;
  event_title?: string;
  event_id?: string;
  organizer_name?: string;
  activity_name?: string;
  action_url?: string;
  message?: string;
  title?: string;
}
```

## 🔄 Sistema Retry

### Strategia Backoff

- Retry 1: 5 secondi
- Retry 2: 15 secondi  
- Retry 3: 60 secondi
- Retry 4+: 300 secondi (5 minuti)

### Condizioni Retry

- Errori temporanei Resend
- Rate limiting
- Timeout rete
- Non retry per: email soppresse, errori permanenti

## 🛡️ Sicurezza

### Protezioni Implementate

1. **Soppressione Automatica**
   - Bounce automatici
   - Complaint/spam reports
   - Lista nera manuale

2. **Validazione Input**
   - Sanificazione email addresses
   - Validazione template data
   - Prevenzione injection

3. **Rate Limiting**
   - Rispetto limiti Resend
   - Gestione graceful degli errori
   - Monitoring utilizzo

### RLS Policies

- `email_events`: Solo proprietario può vedere
- `email_queue`: Solo admin
- `email_suppressions`: Solo admin

## 📊 Monitoring & Analytics

### Metriche Tracciabili

- **Sent Rate**: % email inviate con successo
- **Delivery Rate**: % email consegnate
- **Open Rate**: % email aperte
- **Click Rate**: % link cliccati
- **Bounce Rate**: % email rimbalzate
- **Complaint Rate**: % segnalazioni spam

### Dashboard Test

Accedi a `/test-email` per:
- Inviare email di test
- Visualizzare statistiche real-time
- Gestire preferenze utente
- Monitorare coda di invio
- Vedere eventi recenti

## 🎮 Utilizzo Pratico

### Invio Email Programmatico

```typescript
import { useEmailSender } from "@/hooks/useEmailSender";

const { sendTemplateEmail } = useEmailSender();

// Email con template
await sendTemplateEmail(
  "user@example.com",
  "Evento Approvato",
  "notification",
  {
    user_name: "Mario",
    title: "Il tuo evento è stato approvato",
    message: "L'evento 'Gruppo Studio' è ora pubblico",
    action_url: "https://unicircle.it/evento/123"
  },
  "event_notification"
);
```

### Gestione Preferenze

```typescript
import { EmailNotificationSettings } from "@/components/EmailNotificationSettings";

// Componente completo con tutti i toggle
<EmailNotificationSettings />
```

### Monitoraggio Status

```typescript
import { useEmailStatus } from "@/hooks/useEmailStatus";

const { emailEvents, stats, getStatusLabel } = useEmailStatus();

// Mostra statistiche e eventi recenti
```

## 🔧 Troubleshooting

### Problemi Comuni

1. **Email non arrivano**
   - Verifica preferenze utente
   - Controlla email_suppressions
   - Verifica logs edge functions

2. **Rate limiting**
   - Sistema retry automatico attivo
   - Monitora queue processing

3. **Bounce/Complaint**
   - Soppressione automatica attiva
   - Pulisci lista contatti

### Debug

1. **Console Logs**
   ```bash
   # Edge function logs
   supabase functions logs send-email
   supabase functions logs resend-webhook
   ```

2. **Database Query**
   ```sql
   -- Email fallite recenti
   SELECT * FROM email_events 
   WHERE status = 'failed' 
   ORDER BY created_at DESC;
   
   -- Coda email
   SELECT * FROM email_queue 
   WHERE processing = false;
   ```

## 🚀 Performance

### Ottimizzazioni

- **Batch Processing**: Coda processa max 10 email/volta
- **Index Database**: Ottimizzati per query frequenti
- **Template Caching**: Template compilati una volta
- **Connection Pooling**: Riuso connessioni Supabase

### Scaling

- **Queue Horizontal**: Più istanze process-email-queue
- **Rate Limiting**: Rispetta limiti Resend (100 email/sec)
- **Monitoring**: CloudWatch/Grafana per metriche

## 📋 Checklist Produzione

### Pre-Deploy

- [ ] RESEND_API_KEY configurata
- [ ] Dominio unicircle.it verificato su Resend
- [ ] DNS records (SPF/DKIM/DMARC) configurati
- [ ] Webhook URL configurato su Resend
- [ ] Test invio email funzionante
- [ ] RLS policies verificate

### Post-Deploy

- [ ] Monitoring attivo
- [ ] Email di test inviate e ricevute
- [ ] Webhook ricevuti correttamente
- [ ] Queue processing funzionante
- [ ] Statistiche accurate

### Sicurezza

- [ ] Lista soppressioni popolata se necessario
- [ ] Rate limiting testato
- [ ] Preferenze utente rispettate
- [ ] Logs security events attivi

---

## 🎉 Funzionalità Implementate

✅ **Completato** - Sistema Email completo e pronto per produzione!

- ✅ Invio email robusto con Resend
- ✅ Template system modulare
- ✅ Queue + retry automatici  
- ✅ Webhook tracking real-time
- ✅ Preferenze utente granulari
- ✅ Soppressione automatica bounce/spam
- ✅ Dashboard monitoring completa
- ✅ Error handling & logging
- ✅ Security best practices
- ✅ Performance optimizations

Il sistema è ora pronto per gestire email in produzione con affidabilità enterprise! 🚀