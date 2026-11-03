# 🔥 El Fuego - Version Web Standalone (Sans API)

Version Web mobile-first ultra-fluide du jeu de plateau **El Fuego**, conçue pour tourner à 60/120 FPS sur smartphones et hébergeable directement sur un **serveur mutualisé Hostinger** en fichiers statiques.

---

## ⚡ Pourquoi cette version "Sans API" ?

1. **Zéro serveur backend ni base de données à administrer** :
   * Pas besoin de Laravel, de PHP lourd ni de base de données MySQL.
   * Hébergement 100% gratuit en consommation serveur sur Hostinger mutualisé (un simple dossier statique).
2. **Multijoueur en Peer-to-Peer direct (WebRTC / PeerJS)** :
   * Le téléphone de l'hôte crée un salon avec un **Code court à 4 lettres + un QR Code**.
   * Les autres joueurs scannent simplement le QR code avec leur appareil photo mobile.
   * La communication s'effectue en direct de smartphone à smartphone avec une latence quasi-nulle (< 20 ms), idéale pour les mini-jeux de réflexes.
3. **Poids plume & Fluidité maximale** :
   * Poids total du bundle : **~400 Ko** (contre plus de 20 Mo pour Flutter Web).
   * Chargement en moins d'une seconde sur 4G/5G.
   * Conçu en PWA tactile (installable sur l'écran d'accueil du téléphone).
4. **Design & Thème 100% identiques** :
   * Charte graphique exacte de `EpicTheme` (fond sombre `#0A0A0A`, or épique `#FFD700`, vert nature `#5FA573`, feu orange `#D2691E`, braises et effets néon).
   * Les 87 cases du plateau mathématique fidèlement reproduites (Sanctuaire, Île secrète, fragments d'âmes, boutiques, téléporteurs).

---

## 🚀 Comment lancer en local

```bash
cd elfuego-web
npm install
npm run dev
```

Ouvrez l'URL locale sur votre navigateur (ou l'IP locale de votre réseau Wi-Fi sur votre smartphone).

---

## 📦 Comment déployer sur Hostinger mutualisé

1. Dans le dossier `elfuego-web`, lancez la compilation :
   ```bash
   npm run build
   ```
2. Un dossier `dist/` est généré avec tous les fichiers optimisés.
3. Connectez-vous à votre panneau Hostinger (hPanel ou FTP FileZilla).
4. Uploadez **tout le contenu du dossier `dist/`** dans votre répertoire web :
   ```text
   public_html/
   ```
   *(ou dans un sous-dossier comme `public_html/jeu/` selon votre choix)*.
5. C'est prêt ! Vos joueurs peuvent immédiatement se connecter à votre nom de domaine depuis leur smartphone.

---

## 🎮 Contenu du jeu inclus

* **Plateau de 87 cases** avec système d'embranchements tactiles et pions animés.
* **Système de dés** : dé classique (1-6), dé explorateur (1-8), dé maudit (max 3), dé bénit (2 lancers cumulés).
* **Boutique & Cartes** : Piège Pièce, Dé Maudit, Dé Bénit, Vol de Fragment, Téléportations, etc.
* **Rôles avec pouvoirs uniques** : Explorateur, Sorcier des Plumes, Voleur des Ombres, Danseur des Vents, Corbeau Céleste, Voyageur Temporel.
* **Mini-jeux intégrés** :
  * *Calcul Éclair (Quick Math)*
  * *Clic Party (Speed Clicker)*
  * *Perfect Stop (Timing)*
  * *Rituel du Feu (Memory Swipe 4 éléments)*
* **Mode Solo / Bots IA** : pour tester et jouer immédiatement même sans autre joueur connecté.
