// Podmiana pracy: wstaw zdjęcie do public/img/ i popraw jej wpis. Puste pola pokazują się jako „do uzupełnienia”.
// Przy prawdziwym zdjęciu dopisz „zastepcza: false”.
// „model” to bryła 3D na stronie głównej. Gdy wstawisz własne zdjęcie rzeźby lub obiektu, usuń go, a w galerii stanie zdjęcie.
// Tekst może być zwykłym napisem (ten sam w każdym języku) albo tłumaczeniem: { pl, en, uk }.
const z = { zastepcza: true };
const kenio = { ...z, autor: 'Tobiasz Kenio' }, gil = { ...z, autor: 'Krzysztof Gil' };
const obraz = (n) => ({ pl: `Obraz ${n}`, en: `Painting ${n}`, uk: `Картина ${n}` });

export const foldery = [
  { slug: 'obrazy', tytul: { pl: 'Obrazy', en: 'Paintings', uk: 'Картини' },
    opis: {
      pl: 'Paweł Pecuszok maluje pod nazwiskiem Tobiasz Kenio. Mocny kolor, kontrast i abstrakcja, także wtedy, gdy obraz zaczyna się od podlaskiego pejzażu.',
      en: 'Paweł Pecuszok paints under the name Tobiasz Kenio. Strong colour, contrast and abstraction, even when a painting begins with the landscape of Podlasie.',
      uk: 'Paweł Pecuszok малює під іменем Tobiasz Kenio. Насичений колір, контраст і абстракція, навіть коли картина починається з краєвиду Підляшшя.' },
    prace: [
      { ...kenio, plik: 't1.jpg', tytul: obraz(1), alt: { pl: 'Pomarańczowy łuk nad zielonym i żółtym polem na turkusie', en: 'Orange arch over green and yellow fields on teal', uk: 'Помаранчева арка над зеленим і жовтим полями на бірюзовому тлі' } },
      { ...kenio, plik: 't2.jpg', tytul: obraz(2), alt: { pl: 'Gęste pionowe pociągnięcia w turkusie, czerwieni i żółci', en: 'Dense vertical strokes in teal, red and yellow', uk: 'Густі вертикальні мазки бірюзового, червоного та жовтого' } },
      { ...kenio, plik: 't3.jpg', tytul: obraz(3), alt: { pl: 'Kolorowe trójkąty zbiegające się w jednym punkcie', en: 'Coloured triangles meeting at one point', uk: 'Кольорові трикутники, що сходяться в одній точці' } },
      { ...kenio, plik: 't5.jpg', tytul: obraz(4), alt: { pl: 'Gęste pionowe pociągnięcia w czerwieni i pomarańczu', en: 'Dense vertical strokes in red and orange', uk: 'Густі вертикальні мазки червоного та помаранчевого' } },
      { ...kenio, plik: 't4.jpg', tytul: obraz(5), alt: { pl: 'Pasy koralu, turkusu i granatu', en: 'Bands of coral, teal and navy', uk: 'Смуги коралового, бірюзового та темно-синього' } },
      { ...kenio, plik: 't6.jpg', tytul: obraz(6), alt: { pl: 'Geometryczna abstrakcja z różem i granatem', en: 'Geometric abstraction with pink and navy', uk: 'Геометрична абстракція з рожевим і темно-синім' } },
    ] },
  { slug: 'kolekcja', tytul: { pl: 'Obrazy z kolekcji', en: 'Collected paintings', uk: 'Картини з колекції' },
    opis: {
      pl: 'Krzysztof Gil. Malarz urodzony w 1987 roku, związany z Krakowem. Pracuje też w rysunku, grafice i rzeźbie.',
      en: 'Krzysztof Gil. A painter born in 1987 and based around Kraków. He also works in drawing, printmaking and sculpture.',
      uk: 'Krzysztof Gil. Художник, народжений 1987 року, пов’язаний із Краковом. Працює також у рисунку, графіці та скульптурі.' },
    prace: [
      { ...gil, plik: 'g1.jpg', tytul: obraz(1), alt: { pl: 'Zamglona droga między drzewami', en: 'Misty road between trees', uk: 'Дорога між деревами в тумані' } },
      { ...gil, plik: 'g2.jpg', tytul: obraz(2), alt: { pl: 'Rozmyta postać przy jasnym oknie', en: 'Blurred figure by a bright window', uk: 'Розмита постать біля світлого вікна' } },
      { ...gil, plik: 'g3.jpg', tytul: obraz(3), alt: { pl: 'Zamglone domy o zmierzchu', en: 'Misty houses at dusk', uk: 'Будинки в тумані в сутінках' } },
    ] },
  { slug: 'rzezby', tytul: { pl: 'Rzeźby', en: 'Sculptures', uk: 'Скульптури' },
    opis: { pl: 'Brąz, marmur, drewno i stal.', en: 'Bronze, marble, wood and steel.', uk: 'Бронза, мармур, дерево та сталь.' },
    prace: [
      { ...z, plik: 's1.jpg', model: 's1', tytul: { pl: 'Brąz', en: 'Bronze', uk: 'Бронза' }, technika: { pl: 'brąz', en: 'bronze', uk: 'бронза' }, alt: { pl: 'Owalna rzeźba z brązu z otworem', en: 'Oval bronze sculpture with an opening', uk: 'Овальна бронзова скульптура з отвором' } },
      { ...z, plik: 's2.jpg', model: 's2', tytul: { pl: 'Czarny marmur', en: 'Black marble', uk: 'Чорний мармур' }, technika: { pl: 'marmur', en: 'marble', uk: 'мармур' }, alt: { pl: 'Abstrakcyjna rzeźba z czarnego marmuru', en: 'Abstract black marble sculpture', uk: 'Абстрактна скульптура з чорного мармуру' } },
      { ...z, plik: 's3.jpg', model: 's3', tytul: { pl: 'Drewno', en: 'Wood', uk: 'Дерево' }, technika: { pl: 'drewno', en: 'wood', uk: 'дерево' }, alt: { pl: 'Kolumna z zaokrąglonych drewnianych brył', en: 'Column of rounded wooden forms', uk: 'Колона із заокруглених дерев’яних форм' } },
      { ...z, plik: 's4.jpg', model: 's4', tytul: { pl: 'Stal', en: 'Steel', uk: 'Сталь' }, technika: { pl: 'stal', en: 'steel', uk: 'сталь' }, alt: { pl: 'Splątana wstęga z polerowanej stali', en: 'Looped ribbon of polished steel', uk: 'Сплетена стрічка з полірованої сталі' } },
    ] },
  { slug: 'obiekty', tytul: { pl: 'Obiekty', en: 'Objects', uk: 'Об’єкти' },
    opis: { pl: 'Ceramika, szkło, maska, krzesło, medal i tkanina.', en: 'Ceramics, glass, a mask, a chair, a medal and a textile.', uk: 'Кераміка, скло, маска, стілець, медаль і тканина.' },
    prace: [
      { ...z, plik: 'o1.jpg', model: 'o1', tytul: { pl: 'Ceramika', en: 'Ceramics', uk: 'Кераміка' }, technika: { pl: 'ceramika szkliwiona', en: 'glazed ceramic', uk: 'глазурована кераміка' }, alt: { pl: 'Turkusowa waza', en: 'Turquoise vase', uk: 'Бірюзова ваза' } },
      { ...z, plik: 'o2.jpg', model: 'o2', tytul: { pl: 'Szkło', en: 'Glass', uk: 'Скло' }, technika: { pl: 'szkło dmuchane', en: 'blown glass', uk: 'видувне скло' }, alt: { pl: 'Pomarańczowy i niebieski wazon', en: 'Orange vase and blue vase', uk: 'Помаранчева та синя вази' } },
      { ...z, plik: 'o3.jpg', model: 'o3', tytul: { pl: 'Maska', en: 'Mask', uk: 'Маска' }, technika: { pl: 'drewno', en: 'wood', uk: 'дерево' }, alt: { pl: 'Maska na metalowym stojaku', en: 'Mask on a metal stand', uk: 'Маска на металевій підставці' } },
      { ...z, plik: 'o4.jpg', model: 'o4', tytul: { pl: 'Krzesło', en: 'Chair', uk: 'Стілець' }, technika: { pl: 'sklejka, stal', en: 'plywood, steel', uk: 'фанера, сталь' }, alt: { pl: 'Krzesło z giętej sklejki', en: 'Bent plywood chair', uk: 'Стілець із гнутої фанери' } },
      { ...z, plik: 'o5.jpg', model: 'o5', tytul: { pl: 'Medal', en: 'Medal', uk: 'Медаль' }, technika: { pl: 'brąz', en: 'bronze', uk: 'бронза' }, alt: { pl: 'Medal z reliefem słońca nad falami', en: 'Medal with the sun above waves in relief', uk: 'Медаль із рельєфом сонця над хвилями' } },
      { ...z, plik: 'o6.jpg', model: 'o6', tytul: { pl: 'Tkanina', en: 'Textile', uk: 'Тканина' }, technika: { pl: 'wełna', en: 'wool', uk: 'вовна' }, alt: { pl: 'Tkanina w kolorowe romby', en: 'Textile with coloured diamonds', uk: 'Тканина з кольоровими ромбами' } },
    ] },
];

export const saZastepcze = foldery.some((f) => f.prace.some((p) => p.zastepcza));
