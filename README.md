# Émulateur Amiga dans le navigateur

**L'Amiga 1200, l'A500, le CD32 et toute la gamme Amiga dans une page web**, sur ordinateur, Android et iPhone, sans rien
installer. Le cœur est **WinUAE 6** (celui d'[Amiberry](https://github.com/BlitterStudio/amiberry)), compilé en
WebAssembly, avec **PUAE** ([libretro-uae](https://github.com/libretro/libretro-uae)) comme second moteur, plus léger.

### ▶ **https://laurent-67370.github.io/amiga1200/**

## La famille Amiga 1200

Quatre versions du même émulateur, toutes sur le **même cœur Amiberry 8.3 (WinUAE 6)**, avec les mêmes bases :
Bibliothèque, jeux WHDLoad en un geste, gros disques durs (AGS), CD32 et CDTV, carte graphique RTG, sauvegardes d'état,
configurations exportables, MIDI, et le **scan d'un dossier** (Kickstart, jeux, disquettes, disques et CD reconnus d'un coup,
Amiga Forever compris).

| Version | Dépôt | Pour | Particularités | Obtenir |
|---|---|---|---|---|
| **Web** (ce dépôt), l'origine du projet | [amiga1200](https://github.com/laurent-67370/amiga1200) | Navigateur : ordinateur, Android, iPhone, iPad | Rien à installer, hors ligne (application PWA), deux moteurs (WinUAE 6 et PUAE) | [Ouvrir la page](https://laurent-67370.github.io/amiga1200/) |
| **Android** | [amiga1200-android](https://github.com/laurent-67370/amiga1200-android) | Téléphones et tablettes 64 bits (Android 9 et plus) | **JIT**, manette et clavier tactiles, raccourcis sur l'écran d'accueil, disques d'un NAS (SMB) lus sur place | [APK (Releases → dev)](https://github.com/laurent-67370/amiga1200-android/releases/tag/dev) |
| **Mac** | [amiga1200-mac](https://github.com/laurent-67370/amiga1200-mac) | Mac Apple Silicon (macOS 13 et plus) | **JIT**, application macOS (menus, CoreMIDI, manettes Game Controller) | [.dmg (Releases → dev)](https://github.com/laurent-67370/amiga1200-mac/releases/tag/dev) |
| **Windows et Linux** | [amiga1200-pc](https://github.com/laurent-67370/amiga1200-pc) | PC x64 : Windows 10/11, Linux (AppImage) | Une seule base pour les deux systèmes, .zip portable et AppImage autonome (sans JIT : 68040 interprété) | [.zip et AppImage (Releases → dev)](https://github.com/laurent-67370/amiga1200-pc/releases/tag/dev) |

Passer de l'une à l'autre : une configuration exportée en **.uae** (machine, mémoire, disques) se relit dans les
quatre versions, et aussi dans WinUAE et Amiberry. Les applications Android, Mac et PC ont un bouton **Web** en haut
de leur accueil qui mène ici, et la page web un bouton **Applications** (barre d'outils) qui mène à elles ; Android et Mac ajoutent le **JIT**, que WebAssembly interdit au navigateur. Les
Kickstart et les disques restent à ajouter dans chaque version : ils ne sont jamais fournis ni envoyés nulle part.

## Apprendre l'assembleur : 68k Trainer (Amiga 500 / 1200)

Le **[68k Trainer](https://laurent-67370.github.io/amiga1200/trainer/)** de Yannick Montfort, porté dans le
navigateur et sur **Android** (APK : [trainer-dev](https://github.com/laurent-67370/amiga1200/releases/tag/trainer-dev)),
apprend l'assembleur 68000 pas à pas sur un Amiga 500 simulé : Exec, Copper, Blitter, sprites, Paula, exécutable
AmigaDOS. Cet émulateur y est intégré : sous l'éditeur, un sélecteur **Simulateur / Amiga 500 / Amiga 1200** lance le
programme sur l'Amiga simulé ou, depuis une disquette amorçable, sur un vrai Amiga 500 ou 1200 émulé, dans la même
page (application Android, hors ligne) ou dans un onglet (web). Détails : [trainer-src/README.md](trainer-src/README.md).

## Points forts

- **Une vraie machine complète** : A500, A600, A1200, A3000, A4000, CD32, CDTV ; chipsets OCS, ECS, AGA ; cartes
  68030/68040/68060, mémoire Fast et Zorro III, **carte graphique RTG** pour un Workbench en haute résolution, MIDI.
- **Jeux WHDLoad en un geste** : une archive `.lha` devient une vignette qui lance le jeu, réglé automatiquement grâce
  à la base d'Amiberry (plus de 11 000 jeux).
- **Gros disques durs lus sur place** : jusqu'à **12 disques de plusieurs Go** branchés sans les importer, lus
  directement dans les fichiers de l'appareil. Une collection comme **AGS (Amiga Game Selector)** tourne même sur un
  téléphone. Les fichiers ne sont jamais modifiés : ce que l'Amiga écrit est gardé dans le navigateur.
- **Pensé pour le téléphone** : plein écran en paysage, joystick et clavier Amiga tactiles, souris au doigt.
- **Application installable et hors ligne** (PWA), interface en français, sauvegardes d'état, configurations
  exportables, tout reste dans le navigateur.

Les ROM Kickstart et les disquettes d'origine ne sont pas fournies : sans ROM, l'Amiga démarre sur **AROS**, un
Kickstart libre. Vos fichiers restent dans le navigateur (IndexedDB) et ne sont envoyés nulle part.

## Démarrer

L'écran du moniteur sert d'accueil tant que l'Amiga est éteint :

1. **Kickstart** : pour retrouver l'A1200 d'origine, **Importer le mien…** et choisissez votre ROM Kickstart 3.1 A1200
   (40.068). Les Kickstart chiffrés d'Amiga Forever sont acceptés avec leur `rom.key`.
2. **Un disque** : **Ouvrir un fichier…** (disquette `.adf`, archive `.zip`, jeu WHDLoad `.lha`, image de CD), ou
   glissez-le sur la page. Il est rangé dans la Bibliothèque pour les fois suivantes.
3. **Allumer**.

Ensuite, l'accueil présente les derniers disques utilisés en vignettes : une touche insère le disque et allume
l'Amiga ; un jeu qui a une sauvegarde d'état montre sa capture et propose **Reprendre la sauvegarde**. La page se
recharge une fois au premier passage pour activer l'isolation nécessaire au WebAssembly multi-fils. La version publiée
s'affiche en bas de la page.

## Installer l'application (hors ligne)

L'émulateur est une application web installable (PWA) : une fois installé, il a son icône, s'ouvre en plein écran
et fonctionne **sans connexion**. Le site est copié sur l'appareil à la première visite ; une nouvelle version publiée
est téléchargée seule et prend effet au lancement suivant.

- **Android, ordinateur (Chrome, Edge)** : bouton **Installer** de la barre d'outils, ou menu du navigateur → « Installer l'application ».
  Ouvrez la page dans Chrome lui-même : le navigateur intégré d'une autre application (lien ouvert depuis une messagerie) ne sait pas installer.
- **iPhone, iPad** : dans Safari, Partager → « Sur l'écran d'accueil ».

La Bibliothèque est propre à chaque navigateur : importez votre Kickstart et vos disquettes une fois dans l'application installée.

## Fonctions

### Machines et moteurs

- **Deux cœurs** (Configuration → Processeur et FPU) : **WinUAE 6** (par défaut, le plus fidèle) ou **PUAE** (base WinUAE 5,
  plus léger pour les appareils anciens) ; émulation dans un fil séparé, pour que l'interface ne la ralentisse pas
- **Modèles** : A1200 (68EC020, AGA, IDE Gayle), A500 (68000, OCS, 512 Ko Chip + 512 Ko Slow, Kickstart 1.3 choisi
  automatiquement), et avec WinUAE 6 : A600, A3000, A4000, CDTV ; chipset au choix
- **Cartes accélératrices** : 68030 + FPU 68882 (28 MHz), 68040 (28 MHz) ou 68060 (42 MHz) ; mémoire Fast, **Zorro III
  jusqu'à 256 Mo** ; horloge sauvegardée (MSM6242B) avec la mémoire Fast
- **Carte graphique RTG** de 16 Mo (WinUAE 6) : Workbench en haute résolution avec Picasso96 ou P96
- **CD32** (Akiko, manette à 7 boutons ; ▶ = Play sur écran tactile) : images `.iso`, ou `.cue` avec ses pistes `.bin`
  (CD audio), lancées depuis leur vignette ; il faut les ROM de la console (Kickstart CD32 40.060 et son extension, ou la ROM d'1 Mo)
- **MIDI** sur le port série (Web MIDI) : synthétiseur ou clavier branché à l'ordinateur ; bruit des lecteurs en option

### Disquettes et disques durs

- Disquettes `.adf`, `.dms`, `.adz`, `.ipf`, archives `.zip`, `.gz` et `.lha` ; DF0: à DF3:, insertion à chaud, disquettes vierges formatées
- **Disques durs importés** `.hdf`/`.hdz` jusqu'à **2 Go** (512 Mo sur téléphone et tablette), avec table de partitions (RDB)
  ou image d'une seule partition FFS/OFS, complétée automatiquement pour démarrer ; rangés par morceaux de 8 Mo, seuls
  ceux que l'Amiga modifie sont réenregistrés. **Nouveau** crée un disque partitionné et formaté, prêt pour le Workbench
- **Disques durs lus sur place**, sans limite de taille, jusqu'à 12 (voir plus bas)
- **Copier des fichiers sur un disque dur** (Amiga éteint, *Fichiers…*) : fichiers, dossiers, archives `.lha`/`.zip`
  décompressées au passage ; copie de vos Kickstart dans `Devs:Kickstarts` sous les noms attendus par WHDLoad.
  Partitions OFS et FFS (DOS\0 à DOS\3)

### Sauvegardes, profils et configurations

- **Sauvegardes d'état** : 4 emplacements par jeu, avec vignette ; Ctrl+Maj+S / Ctrl+Maj+R
- **Profils par disque** : modèle, cycle exact, vitesse, carte accélératrice, mémoire, PAL/NTSC, joystick, lecteurs
- **Configurations** nommées : tous les réglages et les disques branchés, chargés d'un coup ; *Exporter tout…* les range
  dans un fichier `.json` (autre appareil, sauvegarde), *Importer…* le relit, ainsi que les `.uae` de WinUAE et
  d'Amiberry ; *Exporter en .uae*
- **Ajouter sur un disque dur** (bouton *Fichiers…* du disque, Amiga éteint) : fichiers, dossiers, jeux WHDLoad `.lha`
  et archives `.zip` décompressés, contenu des disquettes `.adf` (OFS et FFS, chacune dans un dossier à son nom avec son
  icône) ; *Préparer le disque pour WHDLoad* copie WHDLoad dans C:, ses fichiers `.RTB` et vos Kickstart dans
  Devs:Kickstarts.
- **Scanner un dossier** (Bibliothèque, ou accueil) : un dossier choisi (Amiga Forever, clé USB…) est parcouru avec ses
  sous-dossiers ; Kickstart (reconnus par empreinte, ROM chiffrées d'Amiga Forever comprises), disquettes, jeux WHDLoad,
  disques durs, CD et configurations `.uae` sont reconnus par leur contenu. Un bilan dit ce qui est déjà là et quels
  Kickstart manquent, puis ajoute ce qui est coché. Sur iPhone et iPad, on choisit les fichiers à la place du dossier.
- **Changer d'appareil** : *Exporter tout…* (Bibliothèque) range tout dans un seul fichier `.tar` (disquettes, disques
  durs, Kickstart, jeux WHDLoad, sauvegardes) ; *Importer…* sur l'autre appareil

### Affichage et commandes

- Habillage selon le modèle (Workbench 3.1 pour l'A1200, Workbench 1.3 pour l'A500), effet moniteur, centrage de l'image,
  saut d'images automatique, capture d'écran
- **Plein écran** : sur téléphone, il passe en paysage ; la barre de touches (clavier, joystick, Espace, Entrée, Échap,
  F1, F2) se cache au bout de 4 s ; **Pleine largeur** étire l'image sur toute la largeur. On en sort avec Échap, le
  bouton *Quitter le plein écran* ou le geste retour
- Clavier A1200 à l'écran (AZERTY ou QWERTY), souris tactile, joystick tactile, manette USB, touches Amiga

### Débogueur 68000

Bouton **Débogueur** de la barre d'outils, **Maj+F12** comme dans WinUAE (ou 🐞 dans le mode simple du 68k Trainer), avec le cœur
WinUAE 6. C'est le débogueur de WinUAE, affiché sous l'écran :

- **Arrêter** met l'Amiga en pause sur une instruction ; **Pas** exécute une instruction, **Pas par-dessus** un
  sous-programme (JSR, BSR) d'un coup ; **Continuer** repart jusqu'au prochain point d'arrêt.
- **Registres** (D0-D7, A0-A7, PC, SR), **Code** désassemblé et **Mémoire** à une adresse, **Puces** (CIA, registres
  des puces), liste **Copper** ; **Point d'arrêt** à une adresse.
- La ligne du bas accepte toutes les commandes du débogueur de WinUAE (`h` pour la liste) : points d'arrêt sur la
  mémoire (`w`), recherche, saut jusqu'à un RTS (`fi`)… Adresses en hexadécimal (`40000`, ou `pc`).
- Fermer le panneau (ou Maj+F12) referme le débogueur et l'Amiga repart ; réinitialiser ou éteindre le referme aussi.

### Matériel d'origine / Amiga amélioré

Dans la configuration (F12), panneau **Démarrage rapide**, deux préréglages d'un clic pour comparer un jeu ou une démo
sur la machine d'usine et sur une machine modernisée :

- **Matériel d'origine** : processeur d'origine au cycle près, aucune extension, lecteurs à vitesse réelle ; Kickstart
  1.3 (A500) ou 3.0 / 3.1 (A1200) s'il est dans la Bibliothèque.
- **Amiga amélioré** : Kickstart le plus récent de la Bibliothèque (3.1.4, 3.2…), 68030 + FPU et 8 Mo de Fast sur
  l'A1200 (8 Mo de Fast sur l'A500), processeur rapide, lecteurs turbo.

Le préréglage en cours est indiqué ; toucher un réglage à la main repasse en « personnalisé ».

### Atelier Kickstart

Configuration (F12) → Utilitaires → **Atelier Kickstart** : pour personnaliser sa propre ROM (ou AROS, libre), sans
qu'elle quitte le navigateur.

- Liste des modules résidents (nom, version, type, priorité, taille, adresse), version et somme de contrôle de la ROM,
  espace libre.
- **Désactiver / réactiver** un module, changer sa **priorité**.
- **Ajouter un module** : un exécutable Amiga prévu pour la ROM (étiquette RomTag, sans BSS), relogé dans l'espace
  libre ; à nom égal, exec garde la version la plus récente (scsi.device, FastFileSystem, exec… plus récents).
- **Enregistrer** (somme de contrôle recalculée, nouvelle ROM dans la Bibliothèque), **Enregistrer et démarrer**,
  **exporter** en `.rom` ou en deux moitiés 16 bits pour graver les EPROM d'un A1200 / A4000.

- **Retirer** un module désactivé libère sa place pour d'autres modules.
- **Écran de démarrage personnel** : un module de 830 octets (source : `wasm/app/kickstart/ecran-demarrage.s`, à
  modifier et assembler dans le 68k Trainer) affiche quatre lignes de texte au choix sur un dégradé Copper pendant
  4 secondes, juste avant « insérez une disquette » (bouton gauche : passer).
- **Nom de ma ROM** : par exemple « Kickstart 3.2 bis » à partir de son Kickstart 3.1.

Une ROM Kickstart modifiée reste pour l'usage personnel : le Kickstart d'origine appartient à ses ayants droit.

### Mon AROS

Le bouton **Mon AROS** de l'accueil démarre un Amiga 1200 complet sous AROS, le système libre compatible AmigaOS, personnalisé :
message d'accueil dans la Shell, invite `MonAROS>`, thème « AmigaOS3.x » et tiroir `MonAROS:Perso` pour vos programmes du 68k Trainer.

- La première fois, le disque dur (environ 63 Mo à télécharger, 200 Mo une fois installé) et son Kickstart AROS assorti sont rangés dans la Bibliothèque. Les fois suivantes, il démarre aussitôt, avec vos fichiers.
- Le disque a son propre profil (A1200, 68030, 8 Mo de Fast, cœur WinUAE 6) : la configuration générale n'est pas modifiée.
- Le Workbench graphique d'AROS (Wanderer) plante dans les versions nocturnes 68k actuelles : Mon AROS démarre donc dans la Shell. La commande `WANDERER:Wanderer` permet de l'essayer.
- Il est fabriqué par la compilation GitHub (workflow « Mon AROS », `wasm/monaros/`) à partir de la dernière version nocturne d'AROS pour Amiga 68k publiée sur SourceForge. La personnalisation se trouve dans `wasm/monaros/overlay/`.

## Jeux WHDLoad

**En un geste** : ouvrez l'archive `.lha` du jeu (**Ouvrir un fichier…** sur l'accueil, ou glissez-la sur la page).
Elle rejoint la Bibliothèque (*Jeux WHDLoad*) et sa vignette lance le jeu : l'Amiga 1200 démarre avec 8 Mo de Fast
sur un petit volume qui contient WHDLoad, monte l'archive en lecture seule et lance son `.slave`. Rien à installer.

- Il faut votre **Kickstart 3.1** de l'A1200 (WHDLoad ne fonctionne pas avec AROS). Les Kickstart 1.3 et 3.1 de la
  Bibliothèque sont donnés à WHDLoad sous les noms qu'il attend : beaucoup de jeux en ont besoin.
- Les sauvegardes des jeux (`WHDSaves:`) sont gardées d'une partie à l'autre ; les sauvegardes d'état marchent aussi.
- **Réglages par jeu** : la base de l'émulateur Amiberry (projet Amiberry-XML-Builder, plus de 11 000 jeux) est téléchargée
  par le navigateur au premier jeu et rafraîchie tous les 30 jours. NTSC, processeur plus rapide, cycle exact, blitter
  immédiat, souris ou manette CD32 s'appliquent tout seuls. Le jeu est reconnu par le nom de son archive d'origine,
  sinon par son empreinte SHA-1 ; ce que la base indique s'affiche sous la vignette.
- F10 quitte le jeu (touche habituelle des installations).

**Sur un disque dur**, pour garder vos jeux dans un Workbench :

1. Créez un disque dur (**Nouveau**) ou branchez le vôtre, Amiga éteint.
2. **Fichiers…** → dossier `C` : copiez-y le programme `WHDLoad` (archive de whdload.de).
3. **Copier dans Devs:Kickstarts** : vos Kickstart 1.3 et 3.1 de la Bibliothèque, sous les noms de WHDLoad
   (ajoutez les fichiers `.RTB` fournis avec WHDLoad dans le même dossier).
4. **Fichiers…** → dossier `Jeux` : vos jeux `.lha`, décompressés directement.
5. Réglages : 8 Mo de Fast. Démarrez sur le Workbench, ouvrez Jeux et double-cliquez sur l'icône du jeu. F10 pour quitter.

## Gros disques lus sur place (AGS…)

Avec le cœur WinUAE 6, le bouton **Sur place…** d'un disque dur branche un fichier `.hdf` **sans l'importer** : le cœur en lit
les blocs au fur et à mesure, directement dans le fichier de l'appareil (ordinateur, Android). Pas de limite de taille ni
de copie dans le navigateur : c'est ce qui permet de lancer une collection comme **AGS** (Amiga Game Selector), faite de
disques de 4 Go.

- **12 disques** : DH0: et DH1: (IDE), DH2: et DH3: (disques UAE), et **DH4: et suivants** (jusqu'à 8 disques UAE de plus,
  plusieurs fichiers choisis d'un coup).
- **Tes fichiers ne sont jamais modifiés.** Ce que l'Amiga écrit (favoris, réglages, fichiers créés) est gardé dans le
  navigateur par blocs de 4 Ko et réappliqué à l'allumage suivant ; un fichier modifié ailleurs entre-temps (WinUAE…) ne
  reçoit pas d'anciens blocs. Case pour le désactiver et bouton *Effacer…* dans le panneau « DH4: et suivants ».
- **Fichiers sur l'appareil seulement** : le navigateur n'ouvre pas sur place un dossier réseau ou en ligne (NAS, Drive…).
  Pour jouer depuis un NAS, l'application Android le fait directement (« Serveur / NAS… »), et les versions PC et Mac
  par un partage monté comme dossier.
- **Volume `SHARED:` intégré** (case cochée par défaut) : AGS y range les sauvegardes des jeux (`SHARED:SaveGames`) ;
  il est gardé dans le navigateur d'une séance à l'autre.
- **Éteindre puis Démarrer** ne recharge plus la page avec WinUAE 6 : les disques sur place restent branchés (jusqu'à
  3 rallumages sur téléphone, 5 sur ordinateur ; ensuite la page se recharge une fois pour rendre la mémoire que le
  navigateur garde pour le son).
- **Après un rechargement**, le navigateur ne redonne pas l'accès aux fichiers : leur disposition est mémorisée, et
  **Rebrancher les disques sur place** les remet tous en place en un seul choix de fichiers, chacun reconnu par son nom
  et sa taille. *Réinitialiser* redémarre l'Amiga sans rien rebrancher.
- Pilotes de systèmes de fichiers (PFS3…) lus dans la table de partitions du disque, et prêtés aux disques qui n'en ont pas ;
  partitions en double renommées, partitions « sans montage automatique » montées quand même (en mémoire).
- Un compte rendu des lectures s'affiche 10 s après l'allumage (lectures, Mo lus, erreurs), pour vérifier que l'appareil lit bien le fichier.

**AGS 3.0 (édition UAE) sur téléphone** :

1. Configuration : Amiga 1200, WinUAE 6, Kickstart 3.1, carte 68030, 8 Mo de Fast et 64 Mo de Zorro III, carte RTG au choix.
2. Disques durs/CD : **Workbench.hdf** sur **DH2:** (disque UAE, comme dans la configuration WinUAE d'AGS ; sur l'IDE, son
   démarrage reste sur un écran noir), **Work.hdf** sur DH3:, et AGS_Drive, Games, Extra, Media, WHD_Demos… dans
   **DH4: et suivants** ; laisser DH0: et DH1: vides. Les fichiers doivent être sur l'appareil (pas dans le nuage).
3. **Démarrer**. Puis Configurations → Enregistrer, pour tout retrouver la fois suivante.

## Clavier et souris

Le clavier suit la position physique des touches : choisissez le keymap `f` dans les Préférences Input du Workbench.
Inser = Help, Page préc. / Page suiv. = touches Amiga.

- **Souris** : cliquez dans l'écran pour la capturer, Échap pour la libérer. Bouton gauche pour sélectionner,
  bouton droit maintenu pour la barre de menus, comme sur l'Amiga ; sur un pavé tactile, clic à deux doigts.
- **Sans souris** (fonction du Kickstart) : Amiga gauche + Alt gauche = bouton gauche, + Alt droite = bouton droit.
- **Joystick tactile** : bouton *Joystick* sous l'écran ou dans le plein écran ; manche à gauche, FEU et 2e bouton à droite.
  Dans Réglages : zone morte du manche, disposition gaucher, opacité, vibration au tir et aux changements de direction (pas sur iPhone).
- **Plein écran sur téléphone** : barre en haut à gauche avec le clavier complet, le joystick, Espace, Entrée, Échap, F1, F2.
- **Écran tactile** : un doigt déplace la souris, une touche clique, deux touches puis glisser déplace une fenêtre,
  deux doigts posés = bouton droit (glissez jusqu'à l'option du menu et relevez).

## Construire

Tout est construit par la GitHub Action `.github/workflows/puae-wasm.yml` à chaque modification :
les cœurs WinUAE 6 et PUAE et le convertisseur IPF (Emscripten), la page principale, l'ancienne version, des bancs d'essai,
puis la publication. Chaque branche poussée est publiée dans `/<nom de la branche>/` pour les essais ; la version
publiée s'affiche en bas de la page (date, heure de Paris, et numéro du commit).

| Chemin | Contenu |
|---|---|
| `src/template.html` | Interface commune (écran, boîtier, lecteurs, Bibliothèque, réglages) |
| `wasm/` | Version principale : frontal libretro (`frontend.c`), page (`app/` : moteur, médias, sauvegardes, accueil, copie de fichiers, commandes tactiles), fichiers web (`web/` : frontal JS, disques RDB/FFS, archives LhA, service worker, manifeste, icônes), compilation (`build.sh`) |
| `vendor/puae/` | Cœur PUAE en sous-module, avec `wasm/patches/` |
| `wasm-amiberry/` | Cœur WinUAE 6 (Amiberry, version figée, adaptée par `patches/`), colle libretro (`amb_glue.cpp`), disques lus sur place (`lazy_disk.cpp`, servi par `wasm/web/lazydisk-worker.js`), compilation (`build.sh`) |
| `wasm-ipf/` | Convertisseur de disquettes IPF (module séparé) |
| `vendor/sae/`, `build.py` | Ancienne version : cœur SAE, construit dans `sae/index.html` |
| `vendor/aros/` | ROM AROS libres |
| `index.html`, `puae.*`, `amiberry.*`, `*.js`, `sae/` | Site publié (généré) |

Détails techniques et historique du portage : `wasm/README.md`.

## Crédits

- **68k Trainer** : © Yannick Montfort,
  [github.com/yannickmontfort-rgb/68k-trainer](https://github.com/yannickmontfort-rgb/68k-trainer) (GPL v3 ou ultérieure).
  Les cours, les exercices, le simulateur 68000, l'assembleur et l'interface sont son œuvre. Ils sont repris sans
  modification (sous-module `trainer-src/68k-trainer`) ; ce dépôt n'ajoute que l'adaptation au navigateur et à Android,
  et l'émulateur Amiga intégré.
- **Émulateurs** : WinUAE (Toni Wilen), libretro-uae / PUAE, Amiberry (Dimitris Panokostas), SAE (Rupert Hausberger).
- **AROS** : l'équipe de développement d'AROS, pour le Kickstart libre fourni.

## Licences

- Cœur WinUAE 6 (Amiberry, dérivé de WinUAE) : GNU GPL v3.
- Cœur PUAE (libretro-uae, dérivé de WinUAE) et cœur SAE (R. Hausberger) : GNU GPL v2.
- AROS : AROS Public License.
- L'ensemble est distribué sous GNU GPL v2 (voir `LICENSE`).

Amiga est une marque de ses détenteurs respectifs ; ce projet n'y est pas affilié.
