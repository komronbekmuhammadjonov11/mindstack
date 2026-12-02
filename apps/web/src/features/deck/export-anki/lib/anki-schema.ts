/* The legacy Anki collection format (schema 11), which every Anki version can still import. */

export const COLLECTION_SQL = `
create table col (id integer primary key, crt integer not null, mod integer not null,
  scm integer not null, ver integer not null, dty integer not null, usn integer not null,
  ls integer not null, conf text not null, models text not null, decks text not null,
  dconf text not null, tags text not null);
create table notes (id integer primary key, guid text not null, mid integer not null,
  mod integer not null, usn integer not null, tags text not null, flds text not null,
  sfld integer not null, csum integer not null, flags integer not null, data text not null);
create table cards (id integer primary key, nid integer not null, did integer not null,
  ord integer not null, mod integer not null, usn integer not null, type integer not null,
  queue integer not null, due integer not null, ivl integer not null, factor integer not null,
  reps integer not null, lapses integer not null, left integer not null, odue integer not null,
  odid integer not null, flags integer not null, data text not null);
create table revlog (id integer primary key, cid integer not null, usn integer not null,
  ease integer not null, ivl integer not null, lastIvl integer not null, factor integer not null,
  time integer not null, type integer not null);
create table graves (usn integer not null, oid integer not null, type integer not null);
create index ix_notes_usn on notes (usn);
create index ix_cards_usn on cards (usn);
create index ix_revlog_usn on revlog (usn);
create index ix_cards_nid on cards (nid);
create index ix_cards_sched on cards (did, queue, due);
create index ix_revlog_cid on revlog (cid);
create index ix_notes_csum on notes (csum);
`;

const FIELD_NAMES = ["Front", "Back", "Description", "Image"];

const BACK_EXTRAS =
  '{{#Image}}<div class="image">{{Image}}</div>{{/Image}}' +
  '{{#Description}}<div class="description">{{Description}}</div>{{/Description}}';

const CSS = `.card { font-family: system-ui, sans-serif; font-size: 24px; text-align: center;
  color: black; background-color: white; }
.image img { max-width: 100%; max-height: 300px; margin-top: 12px; }
.description { margin-top: 12px; font-size: 18px; color: #666; }`;

const LATEX_PRE =
  "\\documentclass[12pt]{article}\n\\special{papersize=3in,5in}\n\\usepackage[utf8]{inputenc}\n" +
  "\\usepackage{amssymb,amsmath}\n\\pagestyle{empty}\n\\setlength{\\parindent}{0in}\n" +
  "\\begin{document}\n";

/** A note type with our four fields; the reversed one adds a back → front card. */
export function noteTypeJson(
  id: number,
  name: string,
  reversed: boolean,
  deckId: number,
  mod: number,
) {
  const template = (ord: number, ask: string, answer: string) => ({
    name: `Card ${ord + 1}`,
    ord,
    qfmt: `{{${ask}}}`,
    afmt: `{{FrontSide}}<hr id="answer">{{${answer}}}${BACK_EXTRAS}`,
    did: null,
    bqfmt: "",
    bafmt: "",
  });
  const tmpls = [template(0, "Front", "Back")];
  if (reversed) tmpls.push(template(1, "Back", "Front"));
  return {
    id,
    name,
    type: 0,
    mod,
    usn: -1,
    sortf: 0,
    did: deckId,
    tmpls,
    flds: FIELD_NAMES.map((field, ord) => ({
      name: field,
      ord,
      sticky: false,
      rtl: false,
      font: "Arial",
      size: 20,
      media: [],
    })),
    css: CSS,
    latexPre: LATEX_PRE,
    latexPost: "\\end{document}",
    tags: [],
    vers: [],
    // Which fields a card needs to be generated: Front for card 1, Back for card 2.
    req: tmpls.map((_, ord) => [ord, "any", [ord]]),
  };
}

export function deckJson(id: number, name: string, mod: number) {
  return {
    id,
    name,
    mod,
    usn: -1,
    lrnToday: [0, 0],
    revToday: [0, 0],
    newToday: [0, 0],
    timeToday: [0, 0],
    collapsed: false,
    browserCollapsed: false,
    desc: "",
    dyn: 0,
    conf: 1,
    extendNew: 0,
    extendRev: 0,
  };
}

export function deckConfigJson(mod: number) {
  return {
    "1": {
      id: 1,
      name: "Default",
      mod,
      usn: 0,
      maxTaken: 60,
      autoplay: true,
      timer: 0,
      replayq: true,
      dyn: false,
      new: {
        delays: [1, 10],
        ints: [1, 4, 0],
        initialFactor: 2500,
        order: 1,
        perDay: 20,
        bury: false,
        separate: true,
      },
      rev: { perDay: 200, ease4: 1.3, ivlFct: 1, maxIvl: 36500, bury: false, hardFactor: 1.2 },
      lapse: { delays: [10], mult: 0, minInt: 1, leechFails: 8, leechAction: 1 },
    },
  };
}

export function collectionConfigJson(noteTypeId: number, nextPos: number) {
  return {
    activeDecks: [1],
    curDeck: 1,
    newSpread: 0,
    collapseTime: 1200,
    timeLim: 0,
    estTimes: true,
    dueCounts: true,
    curModel: noteTypeId,
    nextPos,
    sortType: "noteFld",
    sortBackwards: false,
    addToCur: true,
    schedVer: 2,
  };
}
