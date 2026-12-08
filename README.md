# Hores V4.0 RC1 — Control laboral i nòmina

Versió candidata web/PWA, en desenvolupament a `develop-v4`. La V3.1 continua a `main` i a `backup/v3.1-stable`. No substituir la publicació de producció abans de validar-la en un mòbil real.

## Novetats
- Conserva el registre d'hores extraordinàries, les tarifes, les pernoctacions, els festius, la conciliació original i les exportacions V3.1.
- Configuració salarial amb vigència mensual, complements addicionals i imputació explícita dels imports del registre d'hores.
- Previsió de brut, bases, retenció, cotització i net; comparació amb els imports reals introduïts manualment i històric anual.
- Agrupació dels registres per país, client i màquina. Els registres no són necessàriament dies indemnitzables.
- Cap dada salarial personal al repositori. No hi ha sincronització ni OCR.
- Motor fiscal orientatiu: no determina exempcions, tipus legals, hores extraordinàries o cotització de solidaritat de forma automàtica. Permet ajustar les bases i la cotització del treballador manualment.

## Prova local
1. Descarrega la branca `develop-v4` (Code > Download ZIP) o clona-la.
2. Descomprimeix-la i executa `python -m http.server 8080` dins de la carpeta.
3. Obre `http://localhost:8080` al navegador. Per a la instal·lació i prova offline en Android, utilitza una adreça HTTPS de proves independent.
4. Si tens dades V3.1, exporta primer la còpia JSON des de la V3.1. Restaura-la a V4 des de Configuració. Si totes dues aplicacions comparteixen origen web, també pots fer servir «Copiar dades locals V3.1».
5. Configura les condicions salarials, revisa la imputació de complements i introdueix els imports reals en la pantalla Nòmina. No pugis fitxers personals al repositori.

## Protecció i retorn
- V3: `hores.nomina.pwa.v1`; V4: `hores.nomina.pwa.v4`. La migració és una còpia unidireccional, no una sincronització.
- Les còpies completes V4 inclouen el mòdul salarial. L'exportació compatible V3.1 exclou el mòdul nou però conserva les dades originals.
- Identitat PWA i memòria cau diferenciades. Publicar la V4 de proves en una URL/àmbit de service worker independent, mai substituint l'arrel estable mentre la candidata estigui pendent de validació.
- Abans de tornar a V3.1 després d'utilitzar V4, exportar totes dues còpies. La restauració V3.1 substitueix els registres que contingui el dispositiu; revisar abans de confirmar.

## Validació
Executa `node tests/salary-v4.test.cjs` per repetir les 21 proves del motor amb dades sintètiques. S'han efectuat també 18 comprovacions amb DOM i emmagatzematge simulats (arrencada, pantalles, còpia de V3, formularis, persistència i exportació compatible). Pendent de prova en Chrome real i Android: instal·lació simultània, mode offline, còpia/restauració amb registres reals, disseny mòbil i verificació de les regles salarials.
