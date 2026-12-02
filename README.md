# Hores V3.1 — GitHub Pages

Aplicació web estàtica (PWA), sense servidor ni compilació. Codi i fitxers públics; les dades introduïdes es desen al navegador. No hi ha sincronització. Les tarifes inicials són exemples.

## Publicació

1. Crea un repositori públic `hores` a https://github.com/new, amb README inicial.
2. A Code > Add file > Upload files, puja els fitxers d’aquesta carpeta (no el ZIP). Els fitxers `index.html`, `web.js`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png` i `icon-maskable-512.png` han de quedar a l’arrel. `.nojekyll` és opcional si la interfície no permet seleccionar fitxers ocults.
3. Fes Commit changes a main.
4. Settings > Pages > Source: Deploy from a branch > main > /(root) > Save. Quan s'hagi publicat, utilitza Visit site per obrir l’URL real HTTPS.
5. Obre l’URL amb Chrome Android i selecciona Instal·lar Hores des de Configuració o des del menú del navegador. Fes una primera càrrega en línia abans de provar el mode avió.

No pugis còpies JSON amb registres, nòmines, ni fitxers Excel personals al repositori. Exporta una còpia JSON des de la versió anterior i importa-la a la nova adreça si ja tens dades. El web no incorpora biometria, SQLite ni recordatoris natius. PDF via impressió del navegador.
