import { BATTEMENT_S } from "./battement";

/**
 * Les chiffres d'une audience, calcules depuis ses traces.
 *
 * Sans base ni reseau, pour la meme raison que le rapprochement des replays :
 * une erreur ici ne provoque aucune panne. Elle produit un nombre plausible et
 * faux, dans un message que personne ne pourra recouper. Les cas s'executent par
 * `pnpm test:audience`.
 */

/**
 * L'instant ou une presence s'arrete vraiment.
 *
 * Un depart annonce est date a la seconde : rien a ajouter. Sans annonce, le
 * dernier signe couvre le battement qui le suit, et sans cette addition une
 * presence d'un seul signe durerait zero.
 */
export const finReelle = (trace: Trace) =>
  Date.parse(trace.fin) + (trace.parti ? 0 : BATTEMENT_S * 1000);

const dureeDe = (trace: Trace) => finReelle(trace) - Date.parse(trace.debut);

export type Trace = {
  id: number | string;
  /** Identifiant de session, tire au hasard. Plusieurs traces peuvent le porter. */
  visiteur: string;
  debut: string;
  fin: string;
  /** Le depart a ete annonce : `fin` est alors l'heure exacte du depart. */
  parti?: boolean | null;
  mobile?: boolean | null;
  /** Largeur d'ecran arrondie a la centaine. */
  largeur?: number | null;
  son?: boolean | null;
  plein_ecran?: boolean | null;
  source?: string | null;
  coupures?: number | null;
  /** Identite qui survit a la fermeture du navigateur, si elle a ete acceptee. */
  durable?: string | null;
};

/**
 * Une personne, reconstituee depuis ses presences.
 *
 * Tout ce qui decrit une audience se compte par personne et non par presence :
 * quelqu'un qui revient trois fois reste un spectateur, et sa duree est la somme
 * de ce qu'il a regarde.
 */
type Personne = {
  visionne: number;
  arrivee: number;
  depart: number;
  mobile: boolean;
  son: boolean;
  pleinEcran: boolean;
  largeur: number | null;
  source: string;
  coupures: number;
  durable: string | null;
};

/**
 * Rend, pour une trace, la cle de la personne derriere elle.
 *
 * L'identifiant de session change a chaque nouvel onglet : quelqu'un qui ferme
 * le site et revient par le lien d'Instagram comptait pour deux. Quand la
 * personne a accepte d'etre reconnue, son identite durable les reunit. Les
 * autres restent comptees par onglet, faute de pouvoir faire mieux sans leur
 * accord.
 *
 * L'identite peut arriver en cours de match : elle vaut alors pour toutes les
 * presences du meme onglet, y compris celles d'avant.
 */
export function cleDePersonne(
  traces: Pick<Trace, "visiteur" | "durable">[],
): (trace: Pick<Trace, "visiteur">) => string {
  const identites = new Map<string, string>();

  for (const { visiteur, durable } of traces) {
    if (durable) identites.set(visiteur, `durable:${durable}`);
  }

  return ({ visiteur }) => identites.get(visiteur) ?? `onglet:${visiteur}`;
}

/** Combien de personnes differentes derriere ces traces. */
export function compterLesPersonnes(
  traces: Pick<Trace, "visiteur" | "durable">[],
): number {
  return new Set(traces.map(cleDePersonne(traces))).size;
}

/** Regroupe les presences par personne. */
function parPersonne(traces: Trace[]): Personne[] {
  const gens = new Map<string, Personne>();
  const cle = cleDePersonne(traces);

  for (const trace of traces) {
    const debut = Date.parse(trace.debut);
    const fin = finReelle(trace);
    const deja = gens.get(cle(trace));

    if (!deja) {
      gens.set(cle(trace), {
        visionne: dureeDe(trace),
        arrivee: debut,
        depart: fin,
        mobile: Boolean(trace.mobile),
        son: Boolean(trace.son),
        pleinEcran: Boolean(trace.plein_ecran),
        largeur: trace.largeur ?? null,
        source: trace.source ?? "direct",
        coupures: trace.coupures ?? 0,
        durable: trace.durable ?? null,
      });
      continue;
    }

    deja.visionne += dureeDe(trace);
    deja.arrivee = Math.min(deja.arrivee, debut);
    deja.depart = Math.max(deja.depart, fin);
    // Ces quatre-la s'enclenchent : une seule presence suffit a les etablir.
    deja.mobile = deja.mobile || Boolean(trace.mobile);
    deja.son = deja.son || Boolean(trace.son);
    deja.pleinEcran = deja.pleinEcran || Boolean(trace.plein_ecran);
    deja.coupures = Math.max(deja.coupures, trace.coupures ?? 0);
    deja.largeur = trace.largeur ?? deja.largeur;
    // Le bandeau de mesure peut etre ferme en cours de match : l'identite
    // arrive alors sur une presence et pas sur les precedentes.
    deja.durable = deja.durable ?? trace.durable ?? null;
  }

  return [...gens.values()];
}

/** La valeur du milieu, moins sensible aux extremes que la moyenne. */
function mediane(valeurs: number[]): number {
  if (!valeurs.length) return 0;

  const triees = [...valeurs].sort((a, b) => a - b);
  const milieu = Math.floor(triees.length / 2);

  return triees.length % 2
    ? triees[milieu]
    : (triees[milieu - 1] + triees[milieu]) / 2;
}

/** Les arrivees minute par minute, pour voir quand la salle se remplit. */
function arriveesParMinute(
  gens: Personne[],
  debut: number,
  fin: number,
): number[] {
  const points = Math.floor((fin - debut) / 60_000) + 1;
  const arrivees = new Array<number>(points).fill(0);

  for (const personne of gens) {
    const minute = Math.min(
      points - 1,
      Math.max(0, Math.floor((personne.arrivee - debut) / 60_000)),
    );
    arrivees[minute] += 1;
  }

  return arrivees;
}

/**
 * La famille d'ecran, par sa largeur. Trois familles suffisent a savoir pour qui
 * on developpe, et aucune ne designe un appareil precis.
 */
function familleDEcran(largeur: number | null, mobile: boolean) {
  if (largeur === null) return mobile ? "telephone" : "ordinateur";
  if (largeur < 600) return "telephone";
  if (largeur < 1000) return "tablette";
  return "ordinateur";
}

const arrondi = (valeur: number, decimales = 1) => {
  const facteur = 10 ** decimales;
  return Math.round(valeur * facteur) / facteur;
};

const pourcentage = (part: number, total: number) =>
  total ? Math.round((part / total) * 100) : 0;

export type Rapport = {
  /** Personnes differentes, et non presences. */
  uniques: number;
  /** Le plus grand nombre de personnes presentes en meme temps. */
  pointe: number;
  /** Minute ou la pointe a eu lieu, comptee depuis le debut de la diffusion. */
  minutePointe: number;
  /** Temps regarde par personne, pauses et absences exclues. */
  dureeMoyenneMinutes: number;
  /** La valeur du milieu, qu'une poignee de fideles ne tire pas vers le haut. */
  dureeMedianeMinutes: number;
  /** Somme de tout ce qui a ete regarde. */
  heuresVisionnees: number;
  partMobile: number;
  /** Part de personnes ayant active le son au moins une fois. */
  partSon: number;
  partPleinEcran: number;
  /** Nombre de personnes ayant tenu au moins tant de minutes. */
  retention: {
    cinq: number;
    quinze: number;
    trente: number;
    quarantecinq: number;
    /** Encore presentes quand la salle s'est videe, voir finDeLaSalle. */
    jusquauBout: number;
  };
  /** Personnes par provenance. */
  provenances: Record<string, number>;
  /** Personnes par famille d'ecran. */
  ecrans: Record<string, number>;
  /** Personnes ayant ferme le bandeau, donc reconnaissables d'un match a l'autre. */
  avecIdentite: number;
  /**
   * Parmi elles, celles deja vues a une diffusion precedente. Vaut null quand la
   * question n'a pas ete posee a la base, le calcul pur ne pouvant pas y repondre.
   */
  habitues: number | null;
  /** Coupures subies par personne, en moyenne. */
  coupuresMoyennes: number;
  /** Part de personnes qui n'ont subi aucune coupure. */
  partSansCoupure: number;
  debut: string | null;
  fin: string | null;
  /** Presents minute par minute. */
  courbe: number[];
  /** Arrivees minute par minute. */
  arrivees: number[];
};

/**
 * Fusionne, pour chaque personne, les presences qui se chevauchent ou se
 * touchent.
 *
 * Deux battements partis en meme temps peuvent creer deux lignes pour la meme
 * personne au meme instant : chacun cherche une presence en cours, aucun ne voit
 * celle que l'autre est en train d'ecrire. C'est arrive des le premier essai sur
 * un vrai direct, et cela comptait deux spectateurs la ou il y en avait un.
 *
 * Le comptage se defend donc ici, plutot que d'esperer que l'ecriture ne se
 * croise jamais : une meme personne ne peut pas etre presente deux fois.
 */
function fusionner(traces: Trace[]): Trace[] {
  const parCle = new Map<string, Trace[]>();
  const cle = cleDePersonne(traces);

  for (const trace of traces) {
    const siennes = parCle.get(cle(trace)) ?? [];
    siennes.push(trace);
    parCle.set(cle(trace), siennes);
  }

  const fusionnees: Trace[] = [];

  for (const siennes of parCle.values()) {
    const triees = [...siennes].sort(
      (a, b) => Date.parse(a.debut) - Date.parse(b.debut),
    );
    let courante = triees[0];

    for (const suivante of triees.slice(1)) {
      // Le chevauchement se juge a un battement pres : deux presences qui se
      // touchent decrivent une seule presence continue.
      if (
        Date.parse(suivante.debut) <=
        Date.parse(courante.fin) + BATTEMENT_S * 1000
      ) {
        courante = reunir(courante, suivante);
        continue;
      }

      fusionnees.push(courante);
      courante = suivante;
    }

    fusionnees.push(courante);
  }

  return fusionnees;
}

/**
 * Deux presences qui n'en font qu'une. Ce que l'une ou l'autre a etabli est
 * garde : ne reprendre que la premiere perdait le son, le plein ecran et les
 * coupures notes sur la seconde.
 */
function reunir(a: Trace, b: Trace): Trace {
  const derniere = finReelle(b) >= finReelle(a) ? b : a;

  return {
    ...a,
    fin: derniere.fin,
    parti: derniere.parti,
    mobile: Boolean(a.mobile) || Boolean(b.mobile),
    son: Boolean(a.son) || Boolean(b.son),
    plein_ecran: Boolean(a.plein_ecran) || Boolean(b.plein_ecran),
    coupures: Math.max(a.coupures ?? 0, b.coupures ?? 0),
    largeur: b.largeur ?? a.largeur,
    durable: a.durable ?? b.durable,
  };
}

/**
 * Le nombre de presents apres chaque arrivee et chaque depart, dans l'ordre.
 */
function paliers(traces: Trace[]): { instant: number; presents: number }[] {
  const mouvements: { instant: number; delta: number }[] = [];

  for (const trace of traces) {
    const debut = Date.parse(trace.debut);
    mouvements.push({ instant: debut, delta: 1 });
    // Jamais avant d'etre arrive : une presence de duree nulle sortirait sinon
    // du compte avant d'y entrer.
    mouvements.push({ instant: Math.max(finReelle(trace), debut + 1), delta: -1 });
  }

  // A instant egal, les departs d'abord : deux spectateurs qui se croisent a la
  // seconde pres ne font pas une pointe de deux.
  mouvements.sort((a, b) => a.instant - b.instant || a.delta - b.delta);

  let presents = 0;
  return mouvements.map(({ instant, delta }) => {
    presents += delta;
    return { instant, presents };
  });
}

/**
 * La pointe simultanee, par balayage des arrivees et des departs.
 *
 * C'est le chiffre qui decrit une audience : le total des visiteurs melange
 * ceux qui sont restes une heure et ceux qui ont ouvert par curiosite.
 */
export function pointeSimultanee(traces: Trace[]): number {
  return paliers(traces).reduce((max, p) => Math.max(max, p.presents), 0);
}

/**
 * Le nombre de presents a chaque minute, du premier arrive au dernier parti,
 * bornes comprises.
 *
 * Chaque point est le plus grand nombre atteint pendant sa minute, et non un
 * releve a la seconde zero : sans cela, quelqu'un reste quarante secondes
 * n'apparaissait nulle part, et le sommet de la courbe pouvait etre plus bas
 * que la pointe annoncee juste au-dessus.
 *
 * Les deux bornes, donc un point de plus que la duree en minutes : sans le
 * dernier, la courbe s'arretait juste avant la fin et coupait le decrochage du
 * coup de sifflet, qui est precisement ce qu'on veut voir.
 */
export function courbeParMinute(
  traces: Trace[],
  debut: number,
  fin: number,
): number[] {
  const points = Math.floor((fin - debut) / 60_000) + 1;
  const marches = paliers(traces);
  const courbe: number[] = [];

  let rang = 0;
  let presents = 0;

  for (let minute = 0; minute < points; minute += 1) {
    const ouverture = debut + minute * 60_000;

    // Ceux qui sont deja la quand la minute s'ouvre.
    while (rang < marches.length && marches[rang].instant <= ouverture) {
      presents = marches[rang].presents;
      rang += 1;
    }

    let sommet = presents;

    while (rang < marches.length && marches[rang].instant < ouverture + 60_000) {
      presents = marches[rang].presents;
      sommet = Math.max(sommet, presents);
      rang += 1;
    }

    courbe.push(sommet);
  }

  return courbe;
}

/**
 * Le moment ou la diffusion s'est terminee, vu de la salle.
 *
 * Pas le dernier signe recu : une seule personne qui rouvre le lecteur cinq
 * minutes apres le coup de sifflet suffisait a faire croire que tous les
 * autres etaient partis avant la fin. C'est donc le dernier instant ou il
 * restait au moins un quart de la pointe.
 */
function finDeLaSalle(traces: Trace[]): number {
  const seuil = Math.max(1, Math.ceil(pointeSimultanee(traces) / 4));
  const marches = paliers(traces);

  for (let rang = marches.length - 1; rang > 0; rang -= 1) {
    if (marches[rang - 1].presents >= seuil) return marches[rang].instant;
  }

  return marches[0]?.instant ?? 0;
}

/**
 * Le resume d'une liste de traces, ou null si personne n'a regarde.
 */
export function resumer(brutes: Trace[]): Rapport | null {
  if (!brutes.length) return null;

  const traces = fusionner(brutes);
  const gens = parPersonne(traces);

  const debut = Math.min(...gens.map((p) => p.arrivee));
  // Le dernier signe tel qu'il est en base, sans le battement credite : c'est a
  // cette valeur que la cloture compare les traces arrivees depuis.
  const fin = Math.max(...traces.map((trace) => Date.parse(trace.fin)));

  const visionne = gens.reduce((total, p) => total + p.visionne, 0);
  const minutes = gens.map((p) => p.visionne / 60_000);

  const compte = (filtre: (p: Personne) => boolean) =>
    gens.filter(filtre).length;
  const aTenu = (m: number) => compte((p) => p.visionne >= m * 60_000);

  // Encore la a la derniere minute : c'est ce qui distingue celui qui a suivi le
  // match de celui qui est parti a la mi-temps.
  const terme = finDeLaSalle(traces);
  const jusquauBout = compte((p) => terme - p.depart < 60_000);

  const provenances: Record<string, number> = {};
  const ecrans: Record<string, number> = {};

  for (const personne of gens) {
    provenances[personne.source] = (provenances[personne.source] ?? 0) + 1;
    const famille = familleDEcran(personne.largeur, personne.mobile);
    ecrans[famille] = (ecrans[famille] ?? 0) + 1;
  }

  const courbe = courbeParMinute(traces, debut, fin);
  const coupures = gens.reduce((total, p) => total + p.coupures, 0);

  return {
    uniques: gens.length,
    pointe: pointeSimultanee(traces),
    minutePointe: courbe.indexOf(Math.max(...courbe)),
    dureeMoyenneMinutes: arrondi(visionne / gens.length / 60_000),
    dureeMedianeMinutes: arrondi(mediane(minutes)),
    heuresVisionnees: arrondi(visionne / 3_600_000),
    partMobile: pourcentage(
      compte((p) => p.mobile),
      gens.length,
    ),
    partSon: pourcentage(
      compte((p) => p.son),
      gens.length,
    ),
    partPleinEcran: pourcentage(
      compte((p) => p.pleinEcran),
      gens.length,
    ),
    retention: {
      cinq: aTenu(5),
      quinze: aTenu(15),
      trente: aTenu(30),
      quarantecinq: aTenu(45),
      jusquauBout,
    },
    provenances,
    ecrans,
    avecIdentite: compte((p) => Boolean(p.durable)),
    habitues: null,
    coupuresMoyennes: arrondi(coupures / gens.length),
    partSansCoupure: pourcentage(
      compte((p) => p.coupures === 0),
      gens.length,
    ),
    debut: new Date(debut).toISOString(),
    fin: new Date(fin).toISOString(),
    courbe,
    arrivees: arriveesParMinute(gens, debut, fin),
  };
}

/**
 * Les identites durables presentes dans ces traces.
 *
 * Rendues a part et jamais dans le rapport : celui-ci est enregistre en base et
 * pousse vers un webhook, et des identifiants n'ont rien a faire dans un message
 * qui sort du site.
 */
export function identitesDurables(traces: Trace[]): string[] {
  return [
    ...new Set(
      traces
        .map((trace) => trace.durable)
        .filter((durable): durable is string => Boolean(durable)),
    ),
  ];
}
