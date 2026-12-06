// Emblem handoff param: `?e=` (alias `emblems`).
//
// This format exists only for the Log Viewer → Record Builder link, and nothing
// else in the app reads or writes it. It is deliberately dumb text, not base64,
// so a wrong link can be read by eye:
//
//   e=<charId>:<emblem1>/<emblem2>/<emblem3>;<charId>:...
//
// Each emblem is up to four CharGemAttrValue entry ids joined by `.`, in the
// order the record logs them (flat stats, percent stats, skill affix, potential
// affix). An empty id means the slot is left blank:
//
//   e=162:1234.1240.1246.1252/1301.1307../1380....;115:...
//
// Ids that are not in CharGemAttrValue are skipped, so a stale link degrades to
// a blank row instead of throwing.

function parseEmblemParam(str) {
    if (!str || typeof emblemAttrData === 'undefined' || !emblemAttrData) return false;
    let touched = false;
    for (const part of String(str).split(';')) {
        const cut = part.indexOf(':');
        if (cut < 0) continue;
        const cId = String(parseInt(part.slice(0, cut), 10));
        if (!cId || cId === 'NaN') continue;
        touched = true;
        const emblems = part.slice(cut + 1).split('/');
        emblems.forEach((emblem, e) => {
            if (e > 2) return;
            emblem.split('.').forEach((idStr, s) => {
                if (s > 3) return;
                const key = `${cId}_${e}_${s}`;
                const entry = emblemAttrData[String(idStr).trim()];
                if (!entry) {
                    emblemStats[key] = '';
                    emblemStatGroups[key] = '';
                    return;
                }
                emblemStats[key] = String(entry.Id);
                emblemStatGroups[key] = String(entry.TypeId);
            });
        });
        if (typeof computeEmblemBonuses === 'function') computeEmblemBonuses(cId);
    }
    return touched;
}

// Melody / sub-note handoff param: `?m=` (alias `melody`).
//
// Same handoff-only rule as `?e=`: nothing else in the app reads or writes it
// (`?n=` / `notes` is already taken by canvas notes). Format:
//
//   m=<noteId>:<count>;<noteId>:<count>;...
//
// Unknown note ids and non-numeric counts are ignored. When at least one valid
// entry is present, every NOTE_IDS entry is zeroed first so absent notes don't
// fall back to stale localStorage values or the default 20.
function parseMelodyNotesParam(str) {
    if (!str || typeof NOTE_IDS === 'undefined' || typeof noteCounts === 'undefined') return false;
    const validIds = new Set(NOTE_IDS);
    const parsed = new Map();
    for (const part of String(str).split(/[;,]/)) {
        const cut = part.indexOf(':');
        if (cut < 0) continue;
        const id = parseInt(part.slice(0, cut), 10);
        const cnt = parseInt(part.slice(cut + 1), 10);
        if (!validIds.has(id) || !Number.isFinite(cnt)) continue;
        parsed.set(id, Math.max(0, Math.min(9999, cnt)));
    }
    if (!parsed.size) return false;
    for (const id of NOTE_IDS) noteCounts[id] = 0;
    for (const [id, cnt] of parsed) noteCounts[id] = cnt;
    return true;
}

// Read once, at script load: the app strips the query string with
// history.replaceState as part of its own import flow, so a later read of
// location.search is already empty.
const EMBLEM_PARAM_RAW = (() => {
    try {
        const params = new URLSearchParams(window.location.search.replace(/\+/g, '%2B'));
        return params.get('e') ?? params.get('emblems');
    } catch { return null; }
})();

const MELODY_NOTES_PARAM_RAW = (() => {
    try {
        const params = new URLSearchParams(window.location.search.replace(/\+/g, '%2B'));
        return params.get('m') ?? params.get('melody');
    } catch { return null; }
})();
