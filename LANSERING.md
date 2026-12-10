# Lansera UF-Torget på riktigt

I dag körs UF-Torget i **demoläge**: exempelföretag, inga riktiga konton och simulerade kortbetalningar.
Sajten går över till riktig drift av sig själv när Supabase-nycklarna finns på Netlify. Den här guiden tar dig
dit, steg för steg. Räkna med ett par kvällar.

Gör stegen i ordning. Kör allt med Stripes **testnycklar** först (steg 5) och byt till skarpa nycklar sist (steg 7).

> **Supabase och Stripe hör ihop.** Så fort Supabase är kopplat försvinner demoläget: exempelföretagen
> försvinner och sajten blir en riktig, tom marknadsplats. UF-företagen betalar registreringsavgiften via
> UF-Torgets Stripe-konto, så **utan Stripe kan ingen publicera sin butik**. Lägg därför in Supabase- och
> Stripe-nycklarna på Netlify samtidigt (steg 4).

> **Viktigt om ålder:** Stripe-kontot för UF-Torget (plattformen) måste ägas av någon som är minst 18 år,
> till exempel en förälder. Samma regel gäller UF-företagens egna Stripe-konton. Därför finns Swish för
> UF-företag där ingen är 18.

---

## 1. Supabase: databas och inloggning

1. Skapa ett konto på [supabase.com](https://supabase.com) och ett nytt projekt.
   - Välj regionen **North EU (Stockholm)** så att datan ligger i Sverige.
   - Spara databaslösenordet på ett säkert ställe.
2. Skapa databasen: öppna filen [`supabase/install.sql`](supabase/install.sql) på GitHub, klicka på
   kopieringsknappen (**Copy raw file**), gå till **SQL Editor → New query** i Supabase, klistra in allt och
   klicka **Run**. Den innehåller alla migrationerna och körs som en enda transaktion: går något fel skapas
   ingenting och du kan köra den igen. Kör den bara en gång, i ett tomt projekt.
   - **Körde du `install.sql` före 8 december 2026?** Då saknas Swish-avgiften. Kör bara
     [`supabase/migrations/006_swish_listing_fee.sql`](supabase/migrations/006_swish_listing_fee.sql) på samma
     sätt (**New query**, klistra in, **Run**). Kör inte `install.sql` igen.
3. Hämta adressen och nycklarna: klicka **Connect** högst upp i projektet (eller **Project Settings → API Keys**)
   och kopiera:
   - Project URL (`https://….supabase.co`) → `NEXT_PUBLIC_SUPABASE_URL`
   - Publishable key (`sb_publishable_…`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - Secret key (`sb_secret_…`, under **API Keys**) → `SUPABASE_SECRET_KEY`. **Hemlig!** Den får aldrig synas
     för någon.
4. Kör **inte** `npm run seed` mot den riktiga databasen. Den lägger in exempelföretagen.

## 2. E-post: bekräftelse och glömt lösenord

Supabases inbyggda e-post skickar bara till adresser i ditt eget Supabase-team, och bara några få mejl i
timmen. Riktiga UF-företag får alltså inget bekräftelsemejl förrän du kopplar en egen e-posttjänst.

> **Snabbstart utan e-posttjänst:** i **Authentication → Sign In / Providers → Email** kan du stänga av
> **Confirm email**. Då kommer UF-företagen in direkt när de registrerar sig, utan mejl. Nackdelen är att vem som
> helst kan registrera sig med en adress som inte är deras, och att **Glömt lösenordet?** fortfarande behöver
> e-post. Slå på det igen när punkterna nedan är klara.

1. Skapa ett konto hos en e-posttjänst med SMTP, till exempel [Resend](https://resend.com) eller
   [Brevo](https://www.brevo.com). Båda har gratisnivåer.
2. Lägg till och verifiera din domän där (kräver en egen domän, se steg 6). Utan egen domän hamnar mejlen
   ofta i skräpposten.
3. I Supabase: **Authentication → Emails → SMTP Settings**. Slå på **Custom SMTP** och fyll i uppgifterna
   från e-posttjänsten. Avsändare till exempel `UF-Torget <hej@din-domän.se>`.
4. **Authentication → URL Configuration:**
   - Site URL: `https://uftorget.com`
   - Redirect URLs: lägg till `https://uftorget.com/**` och `https://uftorget.netlify.app/**`
5. **Authentication → Emails → Templates.** Byt länken i två mallar så att de fungerar även när mejlet öppnas
   på en annan enhet än den man registrerade sig på:
   - **Confirm signup:** byt `{{ .ConfirmationURL }}` mot
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard/skapa`
   - **Reset password:** byt `{{ .ConfirmationURL }}` mot
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/nytt-losenord`
   - Översätt gärna texten i mallarna till svenska.
   - Samma **Confirm signup**-mall används även för kundkonton. Du behöver inte göra en egen: den som
     registrerat sig som kund hamnar automatiskt på **Mitt konto** (`/konto`) i stället för på `/dashboard/skapa`.

## 3. Stripe: kort och Klarna

1. Skapa ett konto på [stripe.com](https://stripe.com) och aktivera det. Det här är UF-Torgets eget konto: hit
   går registreringsavgiften, Plus och era 5 % / 2 %.
2. Aktivera **Connect** (Dashboard → Connect → Get started) och fyll i plattformsprofilen. Hur
   UF-företagens konton ska fungera ställer koden in själv: de får en egen full Stripe-dashboard och betalar
   sina egna Stripe-avgifter.
3. **Settings → Payment methods:**
   - Under ditt eget konto: slå på **Swish** om UF-företagen ska kunna betala registreringsavgiften med Swish.
   - Under **Connected accounts**: se till att **Klarna** och kort är på. Då får alla UF-företag Klarna
     automatiskt när de kopplar sitt konto.
4. Börja i **testläge** (Test mode-knappen uppe till höger). Kopiera **Developers → API keys → Secret key**
   (`sk_test_…`) → `STRIPE_SECRET_KEY`.
5. **Developers → Webhooks → Add destination.** Skapa två, båda med adressen
   `https://uftorget.com/api/stripe/webhook`:
   - **Your account** med händelserna `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
     `checkout.session.async_payment_failed`, `checkout.session.expired`, `customer.subscription.created`,
     `customer.subscription.updated`, `customer.subscription.deleted` och `invoice.paid`.
     Signing secret (`whsec_…`) → `STRIPE_WEBHOOK_SECRET`.
   - **Connected accounts** med händelserna `account.updated` och de fyra `checkout.session.*`-händelserna ovan.
     Signing secret → `STRIPE_CONNECT_WEBHOOK_SECRET`.

## 3b. Registreringsavgift med Swish till dig (valfritt)

UF-företagen kan swisha avgiften direkt till ditt Swish-nummer i stället för att betala med kort. Du godkänner
varje betalning själv, och först då publiceras butiken.

1. **Registrera ditt eget konto på sajten först** (Registrera UF med din e-post). En e-postadress kan bara höra
   till ett konto, så då kan ingen annan ta den.
2. Lägg in de tre variablerna `FEE_SWISH_NUMBER`, `FEE_SWISH_NAME` och `ADMIN_EMAILS` i steg 4.
3. Så fungerar det:
   - UF-företaget ser ditt nummer, beloppet och en kod som `UFT-1A2B3C` under **Abonnemang**. De swishar med
     koden som meddelande och trycker **Vi har swishat**.
   - Du ser en **Admin**-knapp med en siffra uppe till höger. Där finns det som väntar (`/admin`).
   - Öppna Swish-appen. Ser du betalningen med rätt kod och belopp: tryck **Godkänn**. Butiken publiceras direkt.
     Hittar du den inte: tryck **Avvisa** och skriv varför. Då ser UF-företaget ditt meddelande och kan försöka igen.
4. Utan Stripe-nycklar visas bara Swish. Med Stripe kan UF-företagen välja mellan kort (publiceras direkt) och
   Swish. Plus och kortköp hos UF-företagen kräver fortfarande Stripe.

Swish privat är egentligen till för privata betalningar. Kommer det in många avgifter kan banken vilja att du
byter till Swish Företag. Fråga din bank vad som gäller.

## 4. Netlify: lägg in inställningarna

**Site configuration → Environment variables → Add a variable.** Lägg in:

| Variabel | Vad |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://uftorget.com`, utan `/` på slutet |
| `NEXT_PUBLIC_SUPABASE_URL` | från steg 1 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | från steg 1 |
| `SUPABASE_SECRET_KEY` | från steg 1, markera som **secret** |
| `STRIPE_SECRET_KEY` | från steg 3, markera som **secret** |
| `STRIPE_WEBHOOK_SECRET` | från steg 3, markera som **secret** |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | från steg 3, markera som **secret** |
| `NEXT_PUBLIC_OPERATOR_NAME` | vem som driver UF-Torget, till exempel ditt namn eller UF-företagets namn |
| `NEXT_PUBLIC_CONTACT_EMAIL` | adressen kunder och UF-företag kan mejla |
| `NEXT_PUBLIC_OPERATOR_ORG_NUMBER` | valfritt: organisationsnummer om ni har ett |
| `NEXT_PUBLIC_OPERATOR_ADDRESS` | valfritt: postadress |
| `NEXT_PUBLIC_SCHOOL_YEAR` | `2026/27` |
| `FEE_SWISH_NUMBER` | valfritt (steg 3b): ditt Swish-nummer, till exempel `070-123 45 67` |
| `FEE_SWISH_NAME` | valfritt (steg 3b): namnet som Swish-appen visar för numret |
| `ADMIN_EMAILS` | e-postadressen till ditt konto på sajten. Flera adresser skiljs med komma |

Gå sedan till **Deploys → Trigger deploy → Clear cache and deploy site**. Variabler som börjar med
`NEXT_PUBLIC_` läses in när sajten byggs, så sajten måste byggas om varje gång du ändrar dem.

När bygget är klart ska demorutan i sidfoten vara borta och **Logga in** visa ett vanligt inloggningsformulär.

## 5. Provkör allt i testläge

Gör hela resan själv innan någon annan får länken. Stripes testkort: `4242 4242 4242 4242`, valfritt
framtida datum och valfri CVC.

- [ ] Registrera ett UF-företag med din egen e-post. Kommer bekräftelsemejlet? Fungerar länken på mobilen?
- [ ] Skapa butiken och betala registreringsavgiften med testkortet. Blir butiken publicerad?
- [ ] Har du slagit på Swish-avgiften (steg 3b)? Skapa ett till testföretag, swisha 19 kr till dig själv med
      koden och godkänn under **Admin**. Blir butiken publicerad?
- [ ] **Betalningar → Koppla Stripe-konto.** Gå igenom Stripes formulär (i testläge kan du hoppa över det mesta).
- [ ] Aktivera Swish med ett påhittat nummer.
- [ ] Köp något i butiken från en annan webbläsare: en gång med kort, en gång med Klarna (testläge) och en gång
      med Swish. Bekräfta Swish-ordern i **Beställningar**.
- [ ] Uppgradera till Plus och avsluta Plus.
- [ ] Logga ut och testa **Glömt lösenordet?**.
- [ ] Skapa ett kundkonto under **Skapa konto** med en annan e-post och köp något. Syns ordern under
      **Mitt konto**? Byt lösenord och testa mörkt läge under **Inställningar**.
- [ ] Skicka ett meddelande via kontaktformuläret i butiken.
- [ ] Läs igenom `/villkor` och `/integritet`. Står ditt namn och din e-post där?

Hittar du fel: hör av dig innan du går vidare. Ta sedan bort testföretaget i Supabase
(**Table Editor → uf_companies**).

## 6. Egen domän

UF-Torget har domänen `uftorget.com`. `www.uftorget.com` och `uftorget.netlify.app` skickar besökarna vidare
dit. Netlify-adressen skickas vidare av sajten själv (`src/proxy.ts`) till adressen i `NEXT_PUBLIC_SITE_URL`.
Undantag: `/api/…`, så att Stripe-webhooks som fortfarande pekar på netlify-adressen fungerar, och förhandsversioner
som `deploy-preview-3--uftorget.netlify.app`.

Byter du domän igen:

1. Netlify: **Domain management → Add a domain** och följ instruktionerna. HTTPS ordnas automatiskt.
2. Byt adressen i `NEXT_PUBLIC_SITE_URL`, i Supabases Site URL och Redirect URLs (steg 2) och i båda
   webhooks i Stripe (steg 3). En webhook ändrar du under **Developers → Webhooks**: öppna den, välj
   **Edit destination** och byt adressen. Signing secret är densamma, så inget behöver ändras i Netlify.
3. Bygg om sajten (steg 4).
4. Gör en ny affisch om QR-koden pekar på den gamla adressen.

## 7. Gå live

1. I Stripe: stäng av testläget. Hämta de **skarpa** nycklarna (`sk_live_…`) och skapa de två webhooks igen
   i live-läge. De har egna `whsec_…`.
2. Byt `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` och `STRIPE_CONNECT_WEBHOOK_SECRET` på Netlify och bygg om.
3. UF-företag som kopplade Stripe i testläget måste koppla igen. Testkonton fungerar inte med skarpa nycklar.
4. Gör ett riktigt köp för några kronor (kortbetalning kräver minst 3 kr) och återbetala det sedan i Stripe.

## Innan du delar länken

- **Juridiken:** texterna i `/villkor` och `/integritet` är en bra grund, men inte juridisk rådgivning. Låt
  gärna en vuxen med koll, er UF-rådgivare eller en jurist läsa dem. Texterna finns i `src/lib/legal.ts`.
- **Ung Företagsamhet:** UF-Torget är inte anslutet till Ung Företagsamhet och får inte se ut att vara det.
  Prata gärna med UF i din region innan ni marknadsför sajten mot UF-företag.
- **Pengar och skatt:** avgifterna som kommer in på UF-Torgets Stripe-konto är inkomster för den som äger
  kontot och ska bokföras och deklareras.
- **Säkerhetskopior:** Supabases gratisnivå pausar projekt som inte används på en vecka och har inga
  automatiska säkerhetskopior. Med riktiga kunder är Pro-planen (cirka 25 USD i månaden) värd pengarna.

## Det här är redan klart i koden

- Inloggning, registrering och **glömt lösenord** (`/glomt-losenord`).
- **Villkor** (`/villkor`) och **integritet & cookies** (`/integritet`), länkade från sidfoten, registreringen
  och kassan. Sajten använder bara nödvändiga cookies, så ingen cookie-banner behövs.
- **Registreringsavgift med Swish** till ditt eget nummer, som du godkänner under **Admin** (steg 3b).
- **Spärr mot spam:** högst 20 beställningar och 5 meddelanden per uppkoppling och tio minuter.
- **Sökmotorer:** `robots.txt` och `sitemap.xml` med alla publicerade butiker. I demoläget ber sajten
  sökmotorerna att inte indexera den.
- **Säkerhetshuvuden** (HTTPS-krav, skydd mot inbäddning med mera).
- Kortbetalningar simuleras **aldrig** när en riktig databas är kopplad: saknas Stripe-nycklar är
  kortbetalning avstängd i stället.
