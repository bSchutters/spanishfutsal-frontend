/**
 * Les cas du calcul d'audience.
 *
 *   pnpm test:audience
 *
 * Meme raison que pour le rapprochement des replays : une erreur ici ne
 * provoque aucune panne. Elle produit un nombre plausible et faux, dans un
 * message que personne ne pourra recouper avec quoi que ce soit.
 */

import { compterLesPersonnes, courbeParMinute, pointeSimultanee, resumer, type Trace } from '../src/lib/audienceCalculs'

const MINUTE = 60_000
const DEPART = Date.parse('2026-09-12T20:00:00Z')

/**
 * Un intervalle de presence, exprime en minutes depuis le depart.
 *
 * Le visiteur est unique a chaque trace par defaut ; le passer explicitement
 * decrit quelqu'un qui part et revient, donc deux intervalles pour une personne.
 */
const trace = (arrivee: number, depart: number, mobile = false, visiteur?: string): Trace => ({
  id: `${arrivee}-${depart}-${visiteur ?? ''}`,
  visiteur: visiteur ?? `v${arrivee}-${depart}`,
  debut: new Date(DEPART + arrivee * MINUTE).toISOString(),
  fin: new Date(DEPART + depart * MINUTE).toISOString(),
  mobile,
})

let echecs = 0

function verifie(nom: string, obtenu: unknown, attendu: unknown) {
  const rendu = (v: unknown) => JSON.stringify(v)
  const ok = rendu(obtenu) === rendu(attendu)
  if (!ok) echecs += 1
  console.log(`${ok ? 'ok  ' : 'RATE'}  ${nom}`)
  if (!ok) console.log(`        attendu ${rendu(attendu)}, obtenu ${rendu(obtenu)}`)
}

// --- La pointe simultanee ---

verifie('pointe, personne', pointeSimultanee([]), 0)

verifie('pointe, trois qui se chevauchent', pointeSimultanee([trace(0, 30), trace(5, 25), trace(10, 20)]), 3)

verifie('pointe, trois qui ne se croisent jamais', pointeSimultanee([trace(0, 10), trace(11, 20), trace(21, 30)]), 1)

// Le depart de l'un a l'instant exact de l'arrivee de l'autre ne fait pas deux.
// Il faut pour cela que le depart soit annonce, sinon son heure exacte est inconnue.
verifie('pointe, une releve a la seconde', pointeSimultanee([{ ...trace(0, 10), parti: true }, trace(10, 20)]), 1)

// Une presence d'un seul signe a bien existe : elle compte dans la pointe.
verifie('pointe, un passage eclair compte', pointeSimultanee([trace(0, 10), trace(5, 5)]), 2)

verifie(
  'pointe atteinte au milieu, pas a la fin',
  pointeSimultanee([trace(0, 60), trace(10, 20), trace(12, 18), trace(50, 60)]),
  3
)

// --- La courbe par minute ---

verifie(
  'courbe, un seul spectateur, deux minutes et les deux bornes',
  courbeParMinute([trace(0, 2)], DEPART, DEPART + 2 * MINUTE),
  [1, 1, 1]
)

verifie(
  'courbe, une arrivee en cours de route',
  courbeParMinute([trace(0, 4), trace(2, 4)], DEPART, DEPART + 4 * MINUTE),
  [1, 1, 2, 2, 2]
)

// Le decrochage de la derniere minute doit apparaitre, c'est tout l'interet.
verifie(
  'courbe, le decrochage final est dessine',
  courbeParMinute([trace(0, 3), trace(0, 1)], DEPART, DEPART + 3 * MINUTE),
  [2, 2, 1, 1]
)

// Une diffusion plus courte qu'une minute doit quand meme rendre un point.
verifie("courbe, moins d'une minute", courbeParMinute([trace(0, 0)], DEPART, DEPART), [1])

// Reste quarante secondes entre deux releves : la minute doit le montrer, et le
// sommet de la courbe doit etre la pointe annoncee.
const eclair = [trace(0, 4), { ...trace(2.2, 2.8), parti: true }]
verifie('courbe, un passage entre deux minutes apparait', courbeParMinute(eclair, DEPART, DEPART + 4 * MINUTE), [
  1, 1, 2, 1, 1,
])
verifie('courbe, son sommet est la pointe', pointeSimultanee(eclair), 2)

// --- Le resume complet ---

verifie('resume, aucune trace', resumer([]), null)

const rapport = resumer([trace(0, 60, true), trace(10, 40, true), trace(30, 35, false)])

verifie('resume, spectateurs differents', rapport?.uniques, 3)
verifie('resume, pointe', rapport?.pointe, 3)
// Soixante, trente et cinq minutes regardees, plus un battement chacune, pour
// trois personnes : 60,5 + 30,5 + 5,5 sur trois.
verifie('resume, duree moyenne par personne', rapport?.dureeMoyenneMinutes, 32.2)
verifie('resume, part de telephones', rapport?.partMobile, 67)
verifie('resume, premiere arrivee', rapport?.debut, new Date(DEPART).toISOString())
verifie('resume, dernier depart', rapport?.fin, new Date(DEPART + 60 * MINUTE).toISOString())
verifie('resume, longueur de la courbe', rapport?.courbe.length, 61)

// Un spectateur qui n'a envoye qu'un seul signe ne dure pas zero minute : il
// est credite d'un battement, sinon la moyenne serait tiree vers le bas par
// tous ceux qui ouvrent et referment.
verifie('resume, un seul battement credite un battement', resumer([trace(0, 0)])?.dureeMoyenneMinutes, 0.5)

// Un depart annonce est date a la seconde : aucun battement n'est ajoute.
verifie('resume, un depart annonce est exact', resumer([{ ...trace(0, 3), parti: true }])?.dureeMoyenneMinutes, 3)

// --- Le spectateur qui part et revient ---

// Deux intervalles pour une seule personne : c'est ce qui separe le comptage des
// gens de celui des presences.
const allerRetour = [trace(0, 5, false, 'meme'), trace(20, 25, false, 'meme')]

verifie('aller-retour, une seule personne', resumer(allerRetour)?.uniques, 1)
verifie('aller-retour, jamais deux en meme temps', pointeSimultanee(allerRetour), 1)
verifie('aller-retour, absent pendant son absence', courbeParMinute(allerRetour, DEPART, DEPART + 25 * MINUTE)[10], 0)
// Deux fois cinq minutes et demie : la pause entre les deux n'est pas comptee.
verifie('aller-retour, seul le temps regarde compte', resumer(allerRetour)?.dureeMoyenneMinutes, 11)

// --- Les presences en double ---

// Deux battements partis ensemble creent deux presences pour une seule
// personne : c'est arrive des le premier essai sur un vrai direct. Elles sont
// fusionnees avant tout calcul.
const doublon = [trace(0, 5, false, 'meme'), trace(0, 6, false, 'meme')]

verifie('doublon, une seule personne', resumer(doublon)?.uniques, 1)
verifie('doublon, jamais deux en meme temps', resumer(doublon)?.pointe, 1)
// Une seule presence de six minutes, plus un battement de trente secondes.
verifie('doublon, duree non doublee', resumer(doublon)?.dureeMoyenneMinutes, 6.5)

// --- Une soiree complete, toutes mesures ---

/** Ajoute a une presence ce que le battement rapporte du confort de la seance. */
const avec = (t: Trace, extra: Partial<Trace>): Trace => ({ ...t, ...extra })

// Trois personnes : une qui reste tout le match, une la moitie, une cinq
// minutes. Durees regardees, un battement compris : 60,75 | 30,75 | 5,75.
const soiree: Trace[] = [
  avec(trace(0, 60, true, 'a'), {
    son: true,
    plein_ecran: true,
    source: 'facebook',
    largeur: 400,
    coupures: 0,
  }),
  avec(trace(10, 40, false, 'b'), {
    son: true,
    source: 'direct',
    largeur: 1200,
    coupures: 2,
  }),
  avec(trace(30, 35, false, 'c'), {
    source: 'direct',
    largeur: 800,
    coupures: 4,
  }),
]

const bilan = resumer(soiree)

verifie('soiree, trois personnes', bilan?.uniques, 3)
verifie('soiree, heures visionnees', bilan?.heuresVisionnees, 1.6)
// La mediane est la valeur du milieu, pas la moyenne : trente minutes et non
// trente-deux, la personne restee une heure ne la tire pas vers le haut.
verifie('soiree, duree mediane', bilan?.dureeMedianeMinutes, 30.5)
verifie('soiree, minute de la pointe', bilan?.minutePointe, 30)
verifie('soiree, part de son active', bilan?.partSon, 67)
verifie('soiree, part de plein ecran', bilan?.partPleinEcran, 33)
verifie('soiree, familles d ecran', bilan?.ecrans, {
  telephone: 1,
  ordinateur: 1,
  tablette: 1,
})
verifie('soiree, provenances', bilan?.provenances, { facebook: 1, direct: 2 })
verifie('soiree, coupures moyennes', bilan?.coupuresMoyennes, 2)
verifie('soiree, part sans coupure', bilan?.partSansCoupure, 33)

// Celui qui tient cinq minutes compte dans le premier palier et pas les
// suivants ; seul celui qui est encore la a la derniere minute va au bout.
verifie('soiree, retention', bilan?.retention, {
  cinq: 3,
  quinze: 2,
  trente: 2,
  quarantecinq: 1,
  jusquauBout: 1,
})

// Les arrivees disent quand la salle se remplit : une a l'ouverture, une a la
// dixieme minute, une a la trentieme.
verifie('soiree, arrivees', bilan?.arrivees[0], 1)
verifie('soiree, arrivee a la dixieme minute', bilan?.arrivees[10], 1)
verifie('soiree, aucune arrivee a la vingtieme', bilan?.arrivees[20], 0)

// --- L identite durable ---

// Seuls ceux qui ont ferme le bandeau de mesure sont reconnaissables. Les autres
// sont comptes, jamais reconnus, et c'est le fonctionnement voulu.
const melange = resumer([
  avec(trace(0, 30, false, 'a'), { durable: 'aaa' }),
  avec(trace(0, 30, false, 'b'), { durable: 'bbb' }),
  trace(0, 30, false, 'c'),
])

verifie('identite, trois personnes comptees', melange?.uniques, 3)
verifie('identite, deux reconnaissables', melange?.avecIdentite, 2)
// Le calcul pur ne peut pas savoir qui etait la au match precedent : il ne dit
// pas zero, il dit qu'il ne sait pas.
verifie('identite, habitues inconnus du calcul pur', melange?.habitues, null)

// L'identite peut arriver en cours de match, si le bandeau est ferme a ce
// moment-la : elle vaut alors pour toute la personne.
const tardive = resumer([trace(0, 10, false, 'd'), avec(trace(20, 30, false, 'd'), { durable: 'ddd' })])

verifie('identite, acceptee en cours de match', tardive?.avecIdentite, 1)

// Le site ferme puis rouvert donne un nouvel onglet, donc un nouvel identifiant.
// Reconnue, la personne ne compte qu'une fois et sa duree s'additionne.
const deuxOnglets = [
  { ...avec(trace(0, 20, false, 'onglet1'), { durable: 'eee' }), parti: true },
  { ...avec(trace(40, 60, false, 'onglet2'), { durable: 'eee' }), parti: true },
]
verifie('identite, deux onglets, une personne', resumer(deuxOnglets)?.uniques, 1)
verifie('identite, deux onglets, durees additionnees', resumer(deuxOnglets)?.dureeMoyenneMinutes, 40)
verifie('identite, sans accord, deux inconnus', compterLesPersonnes([trace(0, 1), trace(2, 3)]), 2)

// Deux presences reunies gardent ce que chacune a etabli.
const reunies = resumer([
  trace(0, 5, false, 'f'),
  avec(trace(5, 10, false, 'f'), { son: true, coupures: 3, durable: 'fff' }),
])
verifie('reunion, le son est garde', reunies?.partSon, 100)
verifie('reunion, les coupures sont gardees', reunies?.coupuresMoyennes, 3)
verifie('reunion, l identite est gardee', reunies?.avecIdentite, 1)

// --- La fin de la salle ---

// Quatre personnes jusqu'au coup de sifflet, puis une qui rouvre le lecteur
// cinq minutes plus tard : les quatre ont quand meme tenu jusqu'au bout.
const retardataire = [
  ...['g', 'h', 'i', 'j', 'k'].map((v) => trace(0, 50, false, v)),
  trace(10, 20, false, 'l'),
  trace(55, 55, false, 'm'),
]
verifie('fin, un retardataire ne la deplace pas', resumer(retardataire)?.retention.jusquauBout, 6)

console.log(echecs ? `\n${echecs} cas en echec` : '\nTous les cas passent')
process.exit(echecs ? 1 : 0)
