// Which techniques a style profile's traits stand for, in the words of
// StylePrompts and DescribedPrompts. Nothing a profile holds is copied: its numbers choose between
// sentences written there, and its words are looked up in the tables there, so
// a word that isn't in one (a name, a phrase of a book) goes nowhere.
var Techniques = (function () {
    "use strict";

    const P = StylePrompts, D = DescribedPrompts;

    function own(table, key) { return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : ""; }

    function row(table, value) {
        return typeof value === "number" && isFinite(value) ? table.find(function (one) { return value <= one[0]; }) : undefined;
    }

    function measured(traits) {
        return [[P.SENTENCES, traits.sentence], [null, traits.spread], [P.PARAGRAPHS, traits.paragraph], [P.SPEECH, traits.dialogue],
                [P.SCENE, traits.scene], [P.VARIETY, traits.variety], [P.LEVEL, traits.lix]].map(function (one) {
            if (!one[0])
                return own(P.SPREAD, one[1]);
            const found = row(one[0], one[1]);
            return found ? found[2].replace("{n}", String(Math.round(one[1]))) : "";
        });
    }

    function told(traits) {
        const person = [own(P.POINT_OF_VIEW, traits.view), own(P.TENSE, traits.tense)].filter(Boolean);
        return person.length ? person.concat([P.FIRST]) : [];
    }

    function listed(table, words, lead) {
        const known = Util.list(words).map(function (word) { return own(table, word); }).filter(Boolean);
        return known.length ? lead + known.join(", ") + "." : "";
    }

    function shaped(traits) {
        const turns = Util.list(traits.turns).map(function (turn) {
            const what = own(D.TURNS, turn.turn), where = row(D.WHERE, turn.at);
            return what && where ? "Place " + what + " " + where[1] + ", about " + Math.round(turn.at * 20) * 5 + " percent of the way through." : "";
        });
        return [own(D.SHAPE, traits.shape)].concat(turns);
    }

    // What shapes the prose, and what shapes the plot: {prose: [], plot: []}.
    function lines(traits) {
        const prose = measured(traits).concat(told(traits), [
            listed(D.VOICE, traits.voice, "Let the voice be: "),
            listed(D.TONE, traits.tone, "Let the tone be: "),
            own(D.PACE, traits.pace)
        ], Util.list(traits.devices).map(function (word) { return own(D.DEVICES, word); }));
        return {prose: prose.filter(Boolean), plot: shaped(traits).filter(Boolean)};
    }

    // A name for the list of skills, of what stands out most.
    function title(traits) {
        const labels = [row(P.SENTENCES, traits.sentence), row(P.SPEECH, traits.dialogue)]
            .map(function (found) { return found ? found[1] : ""; }).filter(Boolean);
        return labels.length ? "Manner: " + labels.join(", ") : P.TITLE;
    }

    return {lines: lines, title: title};
})();
