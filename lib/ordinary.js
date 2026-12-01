// Everyday words that are also, somewhere in a library, a name: "the Hand"
// as somebody's title, an author called Hand. Used alone, such a word is
// nobody's invention, so originality.js asks for another name but never
// throws work away over it. Longer names that hold one ("Elizabeth Hand")
// are not touched by this, nor is any word that is not listed.
//
// The lists hold the kind of word that serves as an epithet, a title or a
// surname (the body, trades and ranks, nature, household things, qualities),
// and are deliberately short: a word left out is refused as a name, as every
// name was before. Words originality.js already lets go altogether (COMMON)
// need not be repeated.
var Ordinary = (function () {
    "use strict";

    const WORDS = {
        en: "hand head heart eyes face voice blood bone skin tooth tongue finger fist foot shoulder breath mind soul "
            + "warden keeper judge marshal steward herald hunter reader writer singer dancer weaver mender maker builder rider walker "
            + "sailor pilot porter butler clerk scribe monk nurse healer teacher student master servant stranger traveller traveler "
            + "merchant farmer butcher tailor potter thatcher chandler cooper turner archer chief elder speaker voice witness "
            + "mouth blade arrow shield hammer needle thread knife spear crown seal bell lamp candle mirror glass clock wheel "
            + "stick staff rope chain nail anchor sail oar boat ship cart cage coin purse ledger table chair window "
            + "raven crow wolf bear fox hare hawk falcon heron swan sparrow finch wren otter badger hound horse bull snake moth "
            + "thorn briar reed willow birch alder hazel holly aspen cedar maple flint slate clay sand salt ember cinder frost "
            + "mist cloud thunder tide wave shore cliff cave vale glen moor heath meadow orchard grove spring well "
            + "quiet silent swift bright sharp strong brave wise true free just good fair bold cold warm still mercy truth honour honor "
            + "pride sorrow patience silence promise debt chance fortune trust",
        nl: "hand hoofd hart oog stem bloed been huid tand tong vinger vuist voet schouder adem geest ziel "
            + "wachter hoeder rechter meester knecht jager lezer schrijver zanger danser wever maker bouwer ruiter loper "
            + "zeeman schipper bode klerk monnik genezer leraar leerling dienaar vreemdeling reiziger koopman boer slager bakker "
            + "smid molenaar timmerman visser herder schutter oudste spreker getuige koning koningin prins heer vrouwe "
            + "zwaard schild hamer naald draad mes speer kroon zegel klok lamp kaars spiegel glas wiel stok staf touw keten "
            + "spijker anker zeil boot schip kooi munt tafel stoel venster deur poort muur sleutel boek brief "
            + "raaf kraai wolf beer haas havik valk reiger zwaan mus vink otter hond paard stier slang "
            + "doorn riet wilg berk els hazelaar hulst steen klei zand zout vonk vorst mist wolk donder getij golf kust "
            + "rots grot dal heide weide boomgaard bron beek berg meer rivier "
            + "stil snel helder scherp sterk dapper wijs waar vrij goed trouw moed genade waarheid trots hoop geduld schuld geluk",
        de: "hand kopf herz auge stimme blut bein haut zahn zunge finger faust fuss fuß schulter atem geist seele "
            + "wachter wächter huter hüter richter meister knecht jager jäger leser schreiber sanger sänger tanzer tänzer weber "
            + "macher bauer reiter laufer läufer seemann schiffer bote monch mönch heiler lehrer schuler schüler diener fremde "
            + "reisende kaufmann metzger backer bäcker schmied muller müller zimmermann fischer hirte schutze schütze alteste "
            + "sprecher zeuge konig könig konigin königin prinz herr dame "
            + "schwert schild hammer nadel faden messer speer krone siegel glocke lampe kerze spiegel glas stab seil kette "
            + "nagel anker segel boot schiff kafig käfig munze münze tisch stuhl fenster tur tür tor mauer schlussel schlüssel "
            + "rabe krahe krähe wolf fuchs hase habicht falke reiher schwan spatz fink otter dachs hund pferd stier schlange "
            + "dorn schilf weide birke erle hasel stein lehm sand salz funke frost nebel wolke donner flut welle ufer fels "
            + "hohle höhle heide wiese garten quelle bach berg fluss see "
            + "still schnell hell scharf stark tapfer weise wahr frei gut treu mut gnade wahrheit stolz hoffnung geduld schuld glück",
        fr: "main tete tête coeur cœur oeil œil voix sang peau dent langue doigt poing pied epaule épaule souffle esprit "
            + "gardien juge maitre maître valet chasseur lecteur ecrivain écrivain chanteur danseur tisserand batisseur bâtisseur "
            + "cavalier marin passeur messager clerc moine guerisseur guérisseur serviteur etranger étranger voyageur marchand "
            + "fermier boucher boulanger forgeron meunier charpentier pecheur pêcheur berger archer ancien temoin témoin "
            + "roi reine prince seigneur dame "
            + "epee épée bouclier marteau aiguille couteau lance couronne sceau cloche lampe bougie miroir verre roue baton bâton "
            + "corde chaine chaîne clou ancre voile bateau navire cage piece pièce table chaise fenetre fenêtre porte muraille cle clé "
            + "corbeau corneille loup ours renard lievre lièvre faucon heron héron cygne moineau loutre chien cheval taureau serpent "
            + "epine épine roseau saule bouleau aulne pierre argile sable braise givre brume nuage tonnerre maree marée vague rive "
            + "falaise grotte vallee vallée lande pre pré verger source ruisseau mont fleuve "
            + "calme vive claire fort brave sage vrai libre juste bon pitie pitié verite vérité orgueil espoir patience dette chance",
        es: "mano cabeza corazon corazón ojos cara sangre hueso piel diente lengua dedo puño hombro aliento mente alma "
            + "guardian guardián juez maestro criado cazador lector escritor cantor bailarin bailarín tejedor jinete marinero "
            + "barquero mensajero escribano monje curandero sirviente extraño viajero mercader granjero carnicero panadero "
            + "herrero molinero carpintero pescador pastor arquero anciano testigo reina principe príncipe señor señora "
            + "espada escudo martillo aguja hilo cuchillo lanza corona sello campana lampara lámpara vela espejo vidrio rueda "
            + "baston bastón cuerda cadena clavo ancla barco nave jaula moneda mesa silla ventana puerta muro llave libro carta "
            + "cuervo lobo zorro liebre halcon halcón garza cisne gorrion gorrión nutria perro caballo toro serpiente "
            + "espina caña sauce abedul piedra arcilla arena brasa escarcha niebla nube trueno marea orilla roca cueva valle "
            + "prado huerto fuente arroyo monte "
            + "quieto veloz claro agudo fuerte bravo sabio libre justo bueno piedad verdad orgullo esperanza paciencia deuda suerte"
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
