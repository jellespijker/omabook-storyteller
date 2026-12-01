// Everyday words that are also, somewhere in a library, a name: "the Hand"
// as somebody's title, an author called Hand. Inside a longer name ("a hired
// hand", "Hand of Mercy") such a word is nobody's invention, so originality.js
// lets it through; a name that is exactly the word is refused as before. Longer
// names that hold it as the library has them ("Elizabeth Hand") are not
// touched by this, nor is any word that is not listed.
//
// The lists hold the kind of word that serves as an epithet or a surname
// (the body, trades, nature, household things) and are deliberately short:
// animals, virtues, qualities and ranks are left out, since they are too
// often somebody's name (a Raven, a Wolf, a Mercy, a Judge). A word left out
// is refused as a name, as every name was before. Words originality.js
// already lets go altogether (COMMON) need not be repeated.
var Ordinary = (function () {
    "use strict";

    const WORDS = {
        en: "hand head heart eyes face blood bone skin tooth tongue finger fist foot shoulder breath reader writer singer dancer "
            + "weaver mender maker builder rider walker sailor pilot porter butler clerk scribe monk nurse healer teacher student "
            + "servant stranger traveller traveler merchant farmer butcher tailor potter thatcher chandler cooper turner archer mouth "
            + "blade arrow shield hammer needle thread knife spear seal bell lamp candle mirror glass clock wheel stick staff rope "
            + "chain nail anchor sail oar boat ship cart cage coin purse ledger table chair window thorn briar reed willow birch "
            + "alder hazel holly aspen cedar maple flint slate clay sand salt ember cinder frost mist cloud thunder tide wave shore "
            + "cliff cave vale glen moor heath meadow orchard grove spring well",
        nl: "hand hoofd hart oog stem bloed been huid tand tong vinger vuist voet schouder adem knecht lezer schrijver zanger "
            + "danser wever maker bouwer ruiter loper zeeman schipper bode klerk monnik genezer leraar leerling dienaar vreemdeling "
            + "reiziger koopman boer slager bakker smid molenaar timmerman visser herder schutter zwaard schild hamer naald draad mes "
            + "speer zegel klok lamp kaars spiegel glas wiel stok staf touw keten spijker anker zeil boot schip kooi munt tafel stoel "
            + "venster deur poort muur sleutel boek brief doorn riet wilg berk els hazelaar hulst steen klei zand zout vonk vorst "
            + "mist wolk donder getij golf kust rots grot dal heide weide boomgaard bron beek berg meer rivier",
        de: "hand kopf herz auge stimme blut bein haut zahn zunge finger faust fuss fuß schulter atem knecht leser schreiber sanger "
            + "sänger tanzer tänzer weber macher bauer reiter laufer läufer seemann schiffer bote monch mönch heiler lehrer schuler "
            + "schüler diener fremde reisende kaufmann metzger backer bäcker schmied muller müller zimmermann fischer hirte schutze "
            + "schütze schwert schild hammer nadel faden messer speer siegel glocke lampe kerze spiegel glas stab seil kette nagel "
            + "anker segel boot schiff kafig käfig munze münze tisch stuhl fenster tur tür tor mauer schlussel schlüssel dorn schilf "
            + "weide birke erle hasel stein lehm sand salz funke frost nebel wolke donner flut welle ufer fels hohle höhle heide "
            + "wiese garten quelle bach berg fluss see",
        fr: "main tete tête coeur cœur oeil œil voix sang peau dent langue doigt poing pied epaule épaule souffle valet lecteur "
            + "ecrivain écrivain chanteur danseur tisserand batisseur bâtisseur cavalier marin passeur messager clerc moine "
            + "guerisseur guérisseur serviteur etranger étranger voyageur marchand fermier boucher boulanger forgeron meunier "
            + "charpentier pecheur pêcheur berger archer epee épée bouclier marteau aiguille couteau lance sceau cloche lampe bougie "
            + "miroir verre roue baton bâton corde chaine chaîne clou ancre voile bateau navire cage piece pièce table chaise fenetre "
            + "fenêtre porte muraille cle clé epine épine roseau saule bouleau aulne pierre argile sable braise givre brume nuage "
            + "tonnerre maree marée vague rive falaise grotte vallee vallée lande pre pré verger source ruisseau mont fleuve",
        es: "mano cabeza corazon corazón ojos cara sangre hueso piel diente lengua dedo puño hombro aliento criado lector escritor "
            + "cantor bailarin bailarín tejedor jinete marinero barquero mensajero escribano monje curandero sirviente extraño "
            + "viajero mercader granjero carnicero panadero herrero molinero carpintero pescador pastor arquero espada escudo "
            + "martillo aguja hilo cuchillo lanza sello campana lampara lámpara vela espejo vidrio rueda baston bastón cuerda cadena "
            + "clavo ancla barco nave jaula moneda mesa silla ventana puerta muro llave libro carta espina caña sauce abedul piedra "
            + "arcilla arena brasa escarcha niebla nube trueno marea orilla roca cueva valle prado huerto fuente arroyo monte"
    };

    // A book's language ("en-GB", "dut", "es-MX") as the key of a list.
    const CODES = {
        en: "en", eng: "en", nl: "nl", nld: "nl", dut: "nl", de: "de", deu: "de", ger: "de",
        fr: "fr", fra: "fr", fre: "fr", es: "es", spa: "es"
    };

    // The everyday words of English (what a story is written in unless told
    // otherwise) and of the languages these books say they are in, by their
    // compared form.
    function words(books) {
        const languages = {en: true}, found = {};
        books.forEach(function (book) {
            const code = CODES[Util.text(book.language).toLowerCase().split(/[-_]/)[0]];
            if (code)
                languages[code] = true;
        });
        Object.keys(languages).forEach(function (language) {
            WORDS[language].split(" ").forEach(function (word) { found[Util.norm(word)] = true; });
        });
        return found;
    }

    return {words: words};
})();
