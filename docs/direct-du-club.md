# Le direct du club

Comment le match en direct arrive sur le site, ce qui le regle, et ce qui a ete
decouvert en route. Ce document existe parce que l'essentiel de ce dispositif
repose sur une API qui n'est pas documentee publiquement : sans ces notes, la
prochaine panne demanderait de tout retrouver.

## L'accord

La diffusion passe par le cloud XbotGo, avec l'accord de la marque. La
contrepartie est que leur filigrane reste visible : il est incruste dans le flux
lui-meme, le site n'a donc rien a faire pour le respecter, et rien ne doit venir
le recouvrir.

## Ce qui se regle, et ou

Dans **Parametres** de l'administration :

- **Salle de diffusion XbotGo** : le lien de la salle du club, tel qu'il apparait
  dans leur application. Il ne change jamais, il se colle une seule fois et sert
  a toutes les rencontres. Ce qui compte dedans est le parametre `userId`, qui
  est l'identifiant de salle encode en base64.
- **Verifier le direct XbotGo maintenant** : ouvre la verification en dehors de
  la fenetre du match, le temps d'un essai en arrivant sur place. Sans effet sur
  YouTube. A decocher ensuite.
- **Rattrapage automatique des replays** : en pause, voir plus bas.

Sur un **match** precis, le champ **Lien Live** l'emporte sur la salle des
parametres. Il sert a la rencontre exceptionnelle diffusee ailleurs : un lien
YouTube y est lu et joue dans le lecteur du site, un lien vers autre chose
devient un simple bouton sortant.

## La fenetre

Le site n'interroge le diffuseur qu'entre un quart d'heure avant le coup d'envoi
et soixante-dix minutes apres. Hors de la, aucun appel. Le bandeau du direct est
le seul composant a interroger la route, et la route lui dit elle-meme dans
combien de temps revenir : trente secondes pendant la rencontre, cinq minutes a
l'approche, une heure le reste du temps. Dix secondes tant qu'un lecteur est
ouvert, parce que celui qui regarde a le compteur sous les yeux.

Le CDN, lui, ne laisse passer qu'une interrogation toutes les cinq secondes
pendant la rencontre : l'affluence ne change donc rien a ce que ca coute.

**Comment savoir si le direct est detecte**, sans attendre :

    curl -s https://www.udasturiana.be/api/live-status

Elle repond `{"live":false,...}` quand rien ne diffuse, et sinon l'adresse du
flux, l'affiche de la rencontre et le nombre de spectateurs.

**Le lien de la salle ne se publie pas.** Leur API rend, a qui connait
l'identifiant, l'adresse signee par laquelle la camera envoie le flux. La route du
direct ne le donne donc pas au navigateur.

## Leur API

    GET https://cloud.xbotgo.net/api/core/api/live/room/user/task/detail/{roomId}

Avec l'en-tete **`DATA-REGION: EU`**, sans quoi elle repond
`ERR_REGION_NOT_EXIST`. Leur application le derive du parametre `region` de
l'adresse de la salle.

Ce qui en est lu : `playState` valant 1 quand la salle diffuse, et `livePlayUrl`,
une chaine JSON imbriquee qui contient `hlsPlayUrl`.

`liveTitle` est lu mais ne sert a rien : leur application le remplit toute seule
avec l'adresse de courriel du diffuseur, du genre « Transmision en vivo de
xxx@privaterelay.appleid.com ». Le site affiche l'affiche de la rencontre, prise
dans le calendrier, et c'est heureux.

Leur compteur `currentPlayer` n'est pas lu non plus : il compte les gens sur leur
page, pas sur la notre.

Trois choses a savoir :

- **Le flux repond meme quand la salle porte un mot de passe.** Celui-ci protege
  leur page, pas la diffusion.
- **L'adresse HLS est signee et datee.** Elle change a chaque interrogation et
  finit par etre refusee. Le lecteur s'abonne donc a l'adresse fraiche et se
  rebranche tout seul quand la sienne est refusee, sans limite d'essais (voir
  « Les pauses et les coupures »).
- **Leur liste de lecture ne declare que trois segments**, soit douze secondes.
  hls.js garde toutefois ce qu'il a deja telecharge : sur une diffusion reelle,
  la fenetre de retour observee montait a quarante puis soixante secondes au fil
  de la lecture. Trop peu et trop variable pour offrir une barre de progression,
  qui n'est donc pas affichee.

### Le numero de segment, et pourquoi il ne faut pas s'y fier

Leur manifeste ne porte pas `EXT-X-PROGRAM-DATE-TIME`, l'etiquette standard qui
dirait l'heure reelle de chaque segment. Une piste avait ete relevee a la place,
et **elle s'est revelee fausse en general.**

Sur la diffusion du club, le 2 septembre a 17h28 heure belge, le
`#EXT-X-MEDIA-SEQUENCE` valait `1788362880`, soit exactement
`2026-09-02 15:28:00 UTC`, et aligne sur la grille de quatre secondes. La
coincidence est impossible : sur ce flux-la, le numero de segment etait bien
l'horloge unix.

Sur une seconde diffusion, relevee le 13 septembre, il n'en est rien : le numero
retarde de quarante-trois minutes sur l'horloge et n'est pas aligne sur quatre.
Cette diffusion etait servie par `prod-us-live-pull` quand celle du club l'etait
par `prod-eu-live-pull`, ce qui laisse penser a deux reglages de segmenteur
plutot qu'a une regle commune.

**Consequence pour un tableau de score synchronise :** la formule

    seconde reelle affichee = frag.sn + (currentTime - frag.start)

ne vaut que si le flux du club numerote encore ses segments a l'heure, ce qui
demande un nouveau releve a la prochaine diffusion. Un tableau de score ne doit
donc pas reposer dessus seul. La parade qui marche sans elle reste la plus
simple : l'operateur regarde le flux et non le terrain, et clique quand il voit
l'action a l'ecran.

## Le son

Le lecteur du club demarre avec le son : le clic sur « Regarder » l'autorise dans
la plupart des navigateurs. Quand le navigateur refuse, la lecture part en muet et
le bouton « Activer le son » s'affiche. La « part de son active » du rapport compte
donc aussi ceux qui n'ont rien eu a toucher : elle ne se compare pas aux soirees
d'avant.

## Une connexion lente

La salle ne rend qu'une adresse HLS, dans une seule qualite : 1080p, 30 images par
seconde, 2,5 Mbit/s (releve dans leur API le 24 decembre 2026, champ `extra` de la
salle, pour le match de la veille). Le lecteur n'a donc rien vers quoi descendre
quand le debit manque. Si leur flux proposait plusieurs qualites, hls.js choisirait
seul.

Le lecteur sait en revanche de quel cote vient le probleme : un morceau qui met
plus longtemps a arriver qu'a etre regarde, c'est la connexion de la personne, et
une phrase le lui dit (`src/lib/connexion.ts`). Quand c'est la salle qui n'envoie
plus rien, les morceaux recus arrivent vite, et la phrase ne sort pas. La lecture
native d'Apple ne donne pas cette mesure : rien ne s'y affiche.

## Les pauses et les coupures

La camera du club ne se coupe jamais, mi-temps comprise. Il reste deux facons de
perdre l'image, et le lecteur doit survivre aux deux.

- **Le spectateur met en pause, verrouille son telephone ou change d'onglet.**
  Au-dela de douze secondes, ce qu'il avait en memoire est perime : la reprise se
  rebranche a neuf, sur une adresse fraiche, au bord du direct. Tant qu'il est en
  pause, rien ne repart dans son dos. Si c'est le telephone qui a mis en pause
  (verrouillage, autre application), le match reprend seul au retour.
- **Le reseau de la salle lache.** Le lecteur reste ouvert, dit que la diffusion
  est coupee, et repart seul quand elle revient. Il attend au plus tard jusqu'a
  soixante-cinq minutes apres le coup d'envoi (`ATTENTE_IMAGE_MS` : une heure de
  match, cinq minutes de retard). Passe cette heure, une diffusion qui s'arrete
  est une fin de match et le lecteur se referme aussitot.

Une image immobile douze secondes sans pause declenche aussi un rebranchement :
un flux peut mourir sans qu'aucune erreur ne le dise. Les essais s'espacent
jusqu'a dix secondes et ne s'arretent pas tant que le lecteur est ouvert.

## Le plein ecran

Trois chemins, selon ce que le navigateur accepte, et le bouton fait quelque
chose dans les trois cas.

- **Ordinateur et Android** : le vrai plein ecran du navigateur.
- **iPhone** : le plein ecran d'un element quelconque n'existe pas, seule une
  balise video y a droit. Le lecteur du direct en a une, donc c'est le lecteur
  natif d'Apple qui prend la main, avec ses propres commandes.
- **Navigateurs integres aux applications**, celui de Facebook ou d'Instagram par
  exemple, ou le plein ecran est souvent refuse : le lecteur s'etale alors sur
  tout l'ecran par la mise en page. La barre du navigateur reste visible, mais
  l'image occupe tout le reste. Ce cas n'a rien de theorique, Facebook est une
  des provenances que le rapport compte.

Echap sort de ce dernier mode, en capture et avec `preventDefault` : sans cela
la touche refermerait la surimpression entiere.

## Eprouver le direct sans rencontre

Un direct ne se presente pas sur commande. En developpement seulement, des liens
jouent une diffusion sur le site entier, bandeau, lecteur, plein ecran, compteur,
traces d'audience et rapport compris :

    /api/salle-essai?flux=1                       le flux public d'essai
    /api/salle-essai?lien=<adresse de la salle>   une salle XbotGo en cours
    /api/salle-essai?fin=1                        fin de l'essai : le rapport
                                                  est ecrit, le cookie retire
    /api/salle-essai?lien=                        retirer le cookie sans rapport

Le flux public (une video de dix minutes chez Mux, `FLUX_ESSAI` dans `.env.local`
pour en mettre un autre) suffit a tout ce qui ne depend pas du bord du direct.
Une salle allumee, celle d'un autre club fait l'affaire, est le vrai chemin :
meme API, memes adresses signees, memes caprices du lecteur. C'est elle qu'il
faut prendre pour eprouver la fenetre glissante et la reprise apres une pause.

Un essai se deroule comme un soir de match : ouvrir le premier lien, regarder
le bandeau apparaitre, ouvrir le lecteur dans deux ou trois onglets ou
appareils pour voir le compteur bouger, fermer un onglet pour voir la place se
liberer, puis ouvrir le lien de fin. Il mene droit sur la fiche ecrite dans
Rapports de diffusion.

Les traces et le rapport vont a un **match d'essai**, un document Matchs coche
« essai » que le site cree au premier essai, date de l'instant a chacun, et
n'affiche jamais : ni page, ni API publique. Ses traces d'audience se relisent
dans l'administration et s'effacent quand on veut. Le rapport d'un essai reste
dans l'administration comme les autres, mais le Hub ne le montre pas : c'est un
essai, pas une audience.

Tout passe par un cookie que les routes lisent, et elles repondent 404 en
production : ce detour ne peut rien y faire, quoi qu'on mette dans le cookie.

## Le replay

**En pause.** Le mecanisme est en place mais sa case n'est pas cochee : rien ne
s'ecrit dans les fiches de match. Pour l'activer, cocher **Rattrapage
automatique des replays** dans les Parametres.

Le flux ne survit pas a la rencontre, son adresse expire. Le replay vient donc de
la mise en ligne de l'enregistrement sur la chaine YouTube du club, et le champ
**Lien Replay** peut se remplir tout seul : un rattrapage quotidien lit les
dernieres mises en ligne et les rapproche des rencontres jouees.

Deux signaux sont exiges ensemble, le nom de l'adversaire et soit la date ecrite
dans le titre, soit une mise en ligne dans les trois semaines. Une date dans le
titre leve toute ambiguite, y compris entre l'aller et le retour. Les cas du
rapprochement s'executent par `pnpm test:replays`.

## Le comptage des spectateurs

Le compteur est le notre. Celui du diffuseur compte les gens sur leur page, qui
est vide depuis que le match se regarde ici.

Le lecteur envoie un signe de vie toutes les trente secondes, tant que la lecture
tourne. Un spectateur compte comme present tant que son dernier signe a moins
d'une minute, et son depart est annonce des qu'il ferme l'onglet ou le lecteur :
la place se libere alors tout de suite, sans attendre l'expiration.

Un onglet passe a l'arriere-plan continue de compter : le son continue, et
ecouter le match en travaillant, c'est le regarder. Passe cinq minutes sans
revenir, en revanche, c'est un onglet oublie et il cesse de compter.

Le comptage commence a la premiere image et non a l'ouverture du lecteur. Une
image figee, un flux en panne ou un telephone qui refuse la lecture automatique
ne comptent pas : le lecteur verifie que l'image a avance avant chaque signe.

Le nombre s'affiche des le premier spectateur. Seul zero reste tu.

Rien de personnel n'est conserve : l'identifiant du visiteur est tire au hasard
par son navigateur, vit le temps de l'onglet, et n'est relie a aucun compte, a
aucune adresse IP et a aucun cookie. Deux visites de la meme personne sont deux
inconnus, sauf si elle a accepte le bandeau de mesure : ses onglets sont alors
reunis et elle ne compte qu'une fois. Le nombre de spectateurs differents reste
donc un maximum, gonfle par ceux qui rouvrent le site sans avoir accepte.
C'est suffisant pour compter une audience, et cela evite d'avoir a
demander un consentement pour la regarder.

A la fin de la diffusion, un rapport est ecrit dans **Rapports de diffusion**. Il
n'apparait nulle part sur le site public : il se lit dans le Hub, module
**Direct**, ou chaque soiree se compare a la precedente.

Il etait aussi pousse vers un salon Discord. Ce salon a ete supprime le
17 septembre 2026, le Hub faisant mieux, et tout ce qui redigeait et envoyait le
message est parti avec lui : le champ des parametres, la commande d'essai et la
case « rapport envoye » (migration `sans_discord`).

Ce qu'il contient : pointe simultanee et la minute ou elle a eu lieu, spectateurs
differents, temps regarde en moyenne et en mediane, total d'heures visionnees,
retention par paliers (cinq, quinze, trente, quarante-cinq minutes, jusqu'au
bout), familles d'ecran, part de son active, part de plein ecran, provenance par
familles, coupures subies par personne, courbe des presents et courbe des
arrivees minute par minute. Et, pour ceux qui ont ferme le bandeau de mesure,
combien avaient deja regarde une diffusion precedente.

La courbe donne, pour chaque minute, le plus grand nombre atteint pendant cette
minute : son sommet est toujours la pointe annoncee. « Jusqu'au bout » se mesure
au dernier moment ou il restait un quart de la pointe, pour qu'une personne qui
rouvre le lecteur apres le coup de sifflet ne fausse pas le compte.

Une coupure est une attente de plus d'une seconde, alors que l'image avait deja
demarre. Avant le 24 decembre 2026, le premier chargement et chaque retour de
pause comptaient aussi : les coupures des rapports plus anciens sont gonflees et
ne se comparent pas aux nouvelles.

Les chiffres sont calcules par personne et non par presence : quelqu'un qui met
en pause et revient reste un spectateur, et sa duree est la somme de ce qu'il a
regarde. Les cas s'executent par `pnpm test:audience`.

Cette fin est constatee par le dernier visiteur encore present. Si tout le monde
ferme son onglet au coup de sifflet, personne ne la constate : le rattrapage
quotidien (`/api/live-catchup`, a 9h) sert alors de filet.

Une camera eteinte a la mi-temps ressemble a une fin de match. Le rapport peut
donc s'ecrire trop tot : il est refait tant que des spectateurs ont regarde
apres le dernier signe qu'il connait, pendant la fenetre puis par le rattrapage
du matin, qui remonte sur trois jours. C'est arrive le 18 decembre 2026, ou le
rapport s'est ecrit a la quarante-cinquieme minute.

Depuis que le direct demarre avec le son (PR 51), la part de « son active » ne se
compare plus a celle des soirees precedentes.

### Reconnaitre quelqu'un d'un match a l'autre

Le bandeau informe, sans demander : un numero tire au hasard est cree a la
premiere visite, sauf refus sur /confidentialite. Il est garde deux fois : dans le navigateur, et dans un cookie pose par le serveur
(`/api/mesure`). Le second est la raison pour laquelle ca marche : Safari efface
au bout de sept jours sans visite ce qu'un script a ecrit, et la plupart des
matchs sont plus espaces que cela.

Limites qui restent : un telephone et un ordinateur sont deux personnes, le
navigateur d'Instagram et Safari aussi, et la navigation privee oublie tout.

### Le parcours jusqu'au direct

La collection `live-parcours` garde une fiche par onglet et par match : bandeau
vu, chaque clic sur Regarder et l'image qui a suivi ou non, temps de coupure,
retard du lecteur sur le bord du flux. Ce retard ne comprend pas celui de la
camera et du diffuseur, que rien ne permet de mesurer.

Le systeme, le navigateur, le type de connexion, la ville et le lien suivi sont
notes pour tous, par grandes familles : un refus ne retire que le numero qui
relie deux visites, donc la fidelite, pas ces repartitions. La ville vient de l'en-tete
`x-vercel-ip-city` ; l'adresse IP n'est pas enregistree dans la fiche. Le lien est le mot place
apres `?de=` dans les adresses partagees (`/?de=story`) : le Hub en propose, tout
autre mot marche aussi.

### Les moments du match

Buts, mi-temps, reprise et fin se notent dans le Hub, module Direct, d'un geste
pendant le match ou avec une heure apres coup (`live-moments`). Ils se posent sur
la courbe. La mi-temps et la reprise ensemble donnent ceux qui sont revenus, ceux
qui sont partis, et ceux qui ont clique sans jamais revoir l'image.

Ces lectures se calculent a l'ouverture de la page, dans
`src/hub/direct/analyses.ts` : corriger une heure corrige tout de suite le
resultat.

## Le quota YouTube

Il ne se consomme plus du tout. La recherche, qui coute cent unites, ne s'execute
que si aucun lien de diffusion n'est connu ; comme la salle du club est reglee
dans les parametres, elle ne part plus jamais. Le rattrapage des replays, deux
unites par jour sur dix mille, est en pause.

La cle d'API YouTube devient donc facultative pour le direct. Elle redeviendra
necessaire le jour ou le rattrapage des replays sera active.

## Ce qui n'est pas fait

- Pas de retour arriere pendant le direct, faute de memoire tampon chez eux.
  A leur demander s'ils peuvent elargir cette fenetre.
- Le rapport d'audience ne couvre que les diffusions par leur flux. Une rencontre
  diffusee sur YouTube garde le compteur de YouTube, qui est juste et gratuit.
