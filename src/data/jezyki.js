export const jezyki = { pl: 'Polski', en: 'English', uk: 'Українська' };

// Polski leży pod głównym adresem, pozostałe języki w /en/ i /uk/.
export const sciezkiJezykow = () => Object.keys(jezyki).map((j) => ({ params: { jezyk: j === 'pl' ? undefined : j }, props: { jezyk: j } }));

// Adres z podkatalogiem GitHub Pages lub bez niego (własna domena)
export const adres = (s = '') => import.meta.env.BASE_URL.replace(/\/?$/, '/') + s;
export const strona = (jezyk, slug = '') => adres((jezyk === 'pl' ? '' : jezyk + '/') + (slug && slug + '/'));

export const t = (tekst, jezyk) => (tekst && typeof tekst === 'object' ? tekst[jezyk] ?? tekst.pl : tekst);

export const teksty = {
  tytul: { pl: 'Tobiasz Kenio | Paweł Pecuszok', en: 'Tobiasz Kenio | Paweł Pecuszok', uk: 'Tobiasz Kenio | Paweł Pecuszok' },
  opis: { pl: 'Obrazy Tobiasza Kenio i kolekcja sztuki Pawła Pecuszoka: obrazy, rzeźby i obiekty.', en: 'Paintings by Tobiasz Kenio and the art collection of Paweł Pecuszok: paintings, sculptures and objects.', uk: 'Картини Tobiasz Kenio та мистецька колекція Paweł Pecuszok: картини, скульптури та об’єкти.' },
  foldery: { pl: 'Foldery', en: 'Folders', uk: 'Розділи' },
  jezyk: { pl: 'Język', en: 'Language', uk: 'Мова' },
  menu: { pl: 'Menu', en: 'Menu', uk: 'Меню' },
  oKolekcji: { pl: 'O kolekcji', en: 'About', uk: 'Про колекцію' },
  kontakt: { pl: 'Kontakt', en: 'Contact', uk: 'Контакт' },
  zastepcze: { pl: 'Grafiki na stronie są zastępcze. W ich miejsce trafią zdjęcia prac.', en: 'The images on this site are placeholders. Photographs of the works will replace them.', uk: 'Зображення на сайті тимчасові. Їх замінять фотографії робіт.' },
muzeum: { pl: 'Muzeum', en: 'Museum', uk: 'Музей' },
  sztuka: { pl: 'Sztuka', en: 'Art', uk: 'Мистецтво' },
  otworz: { pl: 'Otwórz muzeum', en: 'Open the museum', uk: 'Відкрити музей' },
  wejdzDoMuzeum: { pl: 'Wejdź do muzeum', en: 'Enter the museum', uk: 'Увійти до музею' },
  wstep: { pl: 'Obrazy, rzeźby i obiekty w czterech salach muzeum 3D.', en: 'Paintings, sculptures and objects in the four rooms of a 3D museum.', uk: 'Картини, скульптури та об’єкти в чотирьох залах 3D-музею.' },
  przewin: { pl: 'albo przewiń w dół', en: 'or scroll down', uk: 'або прокрутіть донизу' },
  zwiedzaj: { pl: 'Przewijaj w dół, żeby zwiedzać', en: 'Keep scrolling to look around', uk: 'Прокручуйте донизу, щоб оглядати' },
  sale: { pl: 'Sale muzeum', en: 'Museum rooms', uk: 'Зали музею' },
  prace: { pl: 'Prace', en: 'Works', uk: 'Роботи' },
  naGore: { pl: 'Na górę', en: 'Back to top', uk: 'Нагору' },
  wszystkie: { pl: 'Wszystkie prace', en: 'All works', uk: 'Усі роботи' },
  wejdz: { pl: 'Wejdź do obrazów', en: 'Go to the paintings', uk: 'Перейти до картин' },
  sala: { pl: 'Malowana kompozycja: pomarańczowy łuk, zielone drzwi i żółty pas na turkusowym tle', en: 'Painted composition: an orange arch, a green door and a yellow strip on teal', uk: 'Живописна композиція: помаранчева арка, зелені двері та жовта смуга на бірюзовому тлі' },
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
  qr: { pl: 'Kod QR prowadzący do tej strony', en: 'QR code leading to this website', uk: 'QR-код, що веде на цей сайт' },
  mailPrzyklad: { pl: 'Adres przykładowy, do podmiany.', en: 'Sample address, to be replaced.', uk: 'Адреса для прикладу, буде замінена.' },
};

// Dane karty katalogowej dla podglądu pracy
export const karta = (p, jezyk) => JSON.stringify({ tytul: t(p.tytul, jezyk), pola: [
  ...['autor', 'technika', 'rok', 'wymiary', 'pochodzenie', 'wystawy'].map((k) => [t(teksty[k], jezyk), t(p[k], jezyk) || t(teksty.brak, jezyk)]),
  ...(p.zastepcza ? [[t(teksty.uwaga, jezyk), t(teksty.uwagaZastepcza, jezyk)]] : []),
] });
