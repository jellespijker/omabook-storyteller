// For tests/mannermix.py only, copied into the scratch copy of the plugin with
// fake_style.js: it answers the forms a window would show, which a run from
// the command line has nowhere to draw.

// Sends the form of a new story as the window does, answering each form that
// follows with the next of `answers` (null: left). Every one is put to Omabook
// too, which refuses a form it can't draw.
function sentForm(values, answers) {
    const shown = [];
    function ask(form) {
        shown.push(form);
        return omabook.ui.form(form).then(function () { return answers.length ? answers.shift() : null; });
    }
    return Starting.fromForm(values, doors(), ask).then(function (made) { return {forms: shown, made: made}; });
}

// The form shown before a story starts, with every note, in `language`.
function reviewWords(language, seed) {
    const notes = [{kind: "unread", source: "A"}, {kind: "few", count: 1}, {kind: "differ"}].concat(Blend.PARTS.map(function (part) {
        return {kind: "untold", source: "B", part: part};
    }));
    const found = {books: [{title: "A", authors: ["B"]}, {title: "C", authors: []}], notes: notes};
    return Words.inLanguage(language, function () {
        const form = MannerFields.review({found: found, seed: seed});
        MannerFields.made({name: "N"}, {found: found, surprise: false});
        MannerFields.made({name: "N"}, {found: found, surprise: true});
        return form;
    });
}
