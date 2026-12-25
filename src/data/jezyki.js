export const jezyki = { pl: 'Polski', en: 'English', uk: 'Українська' };

// Polski leży pod głównym adresem, pozostałe języki w /en/ i /uk/.
export const sciezkiJezykow = () => Object.keys(jezyki).map((j) => ({ params: { jezyk: j === 'pl' ? undefined : j }, props: { jezyk: j } }));

// Adres z podkatalogiem GitHub Pages lub bez niego (własna domena)
export const adres = (s = '') => import.meta.env.BASE_URL.replace(/\/?$/, '/') + s;
export const strona = (jezyk, slug = '') => adres((jezyk === 'pl' ? '' : jezyk + '/') + (slug && slug + '/'));

export const t = (tekst, jezyk) => (tekst && typeof tekst === 'object' ? tekst[jezyk] ?? tekst.pl : tekst);

export const teksty = {
  tytul: { pl: 'Kolekcja Pawła Pecuszoka', en: 'The Paweł Pecuszok Collection', uk: 'Колекція Paweł Pecuszok' },
  opis: { pl: 'Kolekcja sztuki Pawła Pecuszoka: obrazy, rzeźby i obiekty.', en: 'The art collection of Paweł Pecuszok: paintings, sculptures and objects.', uk: 'Мистецька колекція Paweł Pecuszok: картини, скульптури та об’єкти.' },
  foldery: { pl: 'Foldery', en: 'Folders', uk: 'Розділи' },
  jezyk: { pl: 'Język', en: 'Language', uk: 'Мова' },
  menu: { pl: 'Menu', en: 'Menu', uk: 'Меню' },
  oKolekcji: { pl: 'O kolekcji', en: 'About', uk: 'Про колекцію' },
  kontakt: { pl: 'Kontakt', en: 'Contact', uk: 'Контакт' },
  zastepcze: { pl: 'Grafiki na stronie są zastępcze. W ich miejsce trafią zdjęcia prac.', en: 'The images on this site are placeholders. Photographs of the works will replace them.', uk: 'Зображення на сайті тимчасові. Їх замінять фотографії робіт.' },
  przewin: { pl: 'Przewiń, żeby wejść', en: 'Scroll to enter', uk: 'Прокрутіть, щоб увійти' },
  wszystkie: { pl: 'Wszystkie prace', en: 'All works', uk: 'Усі роботи' },
  wejdz: { pl: 'Wejdź do obrazów', en: 'Go to the paintings', uk: 'Перейти до картин' },
  sala: { pl: 'Biała sala z dużym obrazem w barwnych pasach i rzeźbą z brązu na postumencie', en: 'White room with a large painting in coloured bands and a bronze sculpture on a plinth', uk: 'Біла зала з великою картиною в кольорових смугах і бронзовою скульптурою на постаменті' },
  poprzednia: { pl: 'Poprzednia', en: 'Previous', uk: 'Попередня' },
  nastepna: { pl: 'Następna', en: 'Next', uk: 'Наступна' },
  zamknij: { pl: 'Zamknij', en: 'Close', uk: 'Закрити' },
  powieksz: { pl: 'Powiększ lub pomniejsz', en: 'Zoom in or out', uk: 'Збільшити або зменшити' },
  autor: { pl: 'Autor', en: 'Artist', uk: 'Автор' },
  technika: { pl: 'Technika', en: 'Medium', uk: 'Техніка' },
  rok: { pl: 'Rok', en: 'Year', uk: 'Рік' },
  wymiary: { pl: 'Wymiary', en: 'Dimensions', uk: 'Розміри' },
  pochodzenie: { pl: 'Pochodzenie', en: 'Provenance', uk: 'Походження' },
  wystawy: { pl: 'Wystawy', en: 'Exhibitions', uk: 'Виставки' },
  brak: { pl: 'do uzupełnienia', en: 'to be added', uk: 'буде додано' },
  uwaga: { pl: 'Uwaga', en: 'Note', uk: 'Примітка' },
  uwagaZastepcza: { pl: 'Grafika zastępcza, nie jest to praca z kolekcji.', en: 'Placeholder image, not a work from the collection.', uk: 'Тимчасове зображення, це не робота з колекції.' },
  mailPrzyklad: { pl: 'Adres przykładowy, do podmiany.', en: 'Sample address, to be replaced.', uk: 'Адреса для прикладу, буде замінена.' },
};

// Dane karty katalogowej dla podglądu pracy
export const karta = (p, jezyk) => JSON.stringify({ tytul: t(p.tytul, jezyk), pola: [
  ...['autor', 'technika', 'rok', 'wymiary', 'pochodzenie', 'wystawy'].map((k) => [t(teksty[k], jezyk), t(p[k], jezyk) || t(teksty.brak, jezyk)]),
  ...(p.zastepcza ? [[t(teksty.uwaga, jezyk), t(teksty.uwagaZastepcza, jezyk)]] : []),
] });
