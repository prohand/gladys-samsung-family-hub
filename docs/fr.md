# Samsung Family Hub

Voyez l'intérieur de votre réfrigérateur Samsung Family Hub depuis Gladys : les photos de ses caméras intérieures apparaissent comme des caméras Gladys, dans vos tableaux de bord et vos scènes. Tout reste sur votre réseau local : l'intégration lit directement le réfrigérateur, sans le cloud Samsung ni compte Samsung.

## Prérequis

- Un réfrigérateur Samsung Family Hub équipé de caméras intérieures, connecté au même réseau que Gladys.
- Une adresse IP fixe pour le réfrigérateur : réservez-en une dans votre box (bail DHCP statique), pour que l'adresse ne change pas.

Le réfrigérateur prend de nouvelles photos à la fermeture de sa porte ; rien ne permet de forcer une nouvelle photo. Une photo peut donc dater de plusieurs heures, c'est normal.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Samsung Family Hub** et cliquez sur **Installer**.
3. Attendez que le conteneur démarre : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** de l'intégration :

- **Adresse IP du réfrigérateur** : l'adresse du frigo sur votre réseau, par exemple `192.168.1.50`. Vous la trouverez dans la liste des appareils de votre box, ou dans les réglages Wi-Fi de l'écran du frigo.
- **Intervalle de rafraîchissement (s)** : fréquence de lecture des photos, de 60 à 3600 secondes (300 par défaut).

Enregistrez, puis cliquez sur **Tester la connexion** : le message indique combien de caméras intérieures ont répondu. L'état de la connexion est aussi affiché en haut de l'écran.

## Utilisation

Ouvrez l'onglet **Découverte** et ajoutez les caméras : une caméra Gladys par caméra intérieure du frigo (en général trois, une par niveau d'étagère). Chaque caméra affiche la dernière photo, que Gladys met à jour dès que le frigo en prend une nouvelle. Ajoutez-les à un tableau de bord avec le widget **Caméra** standard, ou envoyez une photo avec l'action de scène **Envoyer une image de caméra**.

## Scènes et tableaux de bord

**Déclencheurs de scène**

- **Nouvelle photo du frigo** : une caméra intérieure a pris une nouvelle photo (en général après la fermeture de la porte). Vous pouvez la limiter à une caméra ; la scène reçoit le numéro de la caméra.
- **Frigo injoignable** : le réfrigérateur ne répond plus sur le réseau (avec la raison).
- **Frigo de nouveau joignable** : le réfrigérateur répond de nouveau (avec le nombre de caméras).

**Action de scène**

- **Rafraîchir les photos du frigo** : lit tout de suite toutes les caméras et met à jour les caméras Gladys. Renvoie le nombre de caméras et de nouvelles photos. Pratique avant d'envoyer une photo, par exemple en sortant du supermarché.

**Widget de tableau de bord**

- **Intérieur du frigo** : la dernière photo d'une caméra intérieure (la première, ou celle choisie dans les réglages du widget), la connexion du frigo, l'heure de la dernière nouvelle photo et un bouton **Rafraîchir**.

## Dépannage

- **Le frigo ne répond pas** : vérifiez l'adresse IP, que le frigo est allumé et connecté au Wi-Fi, et que Gladys peut joindre son réseau. L'intégration lit le frigo sur le port 17654.
- **Pas de photo** : ouvrez puis fermez la porte du frigo, puis cliquez sur **Rafraîchir**.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/prohand/gladys-samsung-family-hub/issues).
