import { DurableObject } from "cloudflare:workers";

const MAX_PLAYERS=24, LIFE=8*60*60*1000;
const GAMES={
 quiz:{name:"Quiz wiedzy",description:"Wybierz prawidłową odpowiedź. 100 pkt za trafienie."},
 estimate:{name:"Strzel liczbę",description:"Wpisz liczbę. Najbliższa odpowiedź daje 100 pkt."},
 choice:{name:"Co wybiera większość?",description:"Zgadnij, co wybiorą znajomi. 100 pkt za odpowiedź większości."},
 who:{name:"Kto z nas?",description:"Głosuj na osobę, która najlepiej pasuje. Większość zdobywa 100 pkt."}
};
const QUIZ=[
 ["Geografia","Które miasto jest stolicą Australii?",["Sydney","Canberra","Melbourne","Perth"],1],
 ["Polska","Nad jaką rzeką leży Toruń?",["Wartą","Odrą","Wisłą","Bugiem"],2],
 ["Nauka","Który gaz stanowi największą część atmosfery Ziemi?",["Tlen","Azot","Hel","Wodór"],1],
 ["Sport","Ile osób z jednej drużyny gra jednocześnie na boisku w siatkówce halowej?",["5","6","7","8"],1],
 ["Kultura","Kto napisał Pana Tadeusza?",["Juliusz Słowacki","Adam Mickiewicz","Henryk Sienkiewicz","Bolesław Prus"],1],
 ["Film","W jakim mieście osadzona jest akcja filmu animowanego Ratatuj?",["Rzym","Paryż","Londyn","Madryt"],1],
 ["Nauka","Który pierwiastek ma symbol Fe?",["Fluor","Żelazo","Fosfor","Miedź"],1],
 ["Jedzenie","Z czego tradycyjnie robi się hummus?",["Soczewicy","Ciecierzycy","Ziemniaków","Ryżu"],1],
 ["Geografia","Które z tych państw nie graniczy z Polską?",["Czechy","Litwa","Węgry","Słowacja"],2],
 ["Sport","Ile punktów jest wart rzut wolny w koszykówce?",["1","2","3","4"],0],
 ["Polska","W którym mieście znajduje się Manufaktura?",["Katowice","Łódź","Wrocław","Lublin"],1],
 ["Nauka","Jaka jest największa planeta Układu Słonecznego?",["Mars","Saturn","Jowisz","Neptun"],2],
 ["Geografia","Który ocean jest największy?",["Atlantycki","Indyjski","Spokojny","Arktyczny"],2],
 ["Kultura","Który instrument ma zwykle 88 klawiszy?",["Trąbka","Gitara","Fortepian","Skrzypce"],2],
 ["Technika","Czym mierzy się napięcie elektryczne?",["Woltomierzem","Barometrem","Termometrem","Amperomierzem"],0],
 ["Natura","Które zwierzę jest ssakiem?",["Rekin","Mątwa","Delfin","Pstrąg"],2],
 ["Historia","W którym roku Polska przystąpiła do Unii Europejskiej?",["1999","2000","2004","2007"],2],
 ["Matematyka","Ile wynosi 12 × 12?",["124","132","144","156"],2],
 ["Geografia","Które państwo ma kształt buta?",["Grecja","Włochy","Portugalia","Norwegia"],1],
 ["Jedzenie","Z jakiego kraju pochodzi tradycyjne danie paella?",["Francji","Hiszpanii","Turcji","Grecji"],1],
 ["Technika","Co oznacza skrót GPS?",["System nawigacji satelitarnej","Typ procesora","Format obrazu","Rodzaj akumulatora"],0],
 ["Sport","W jakiej dyscyplinie używa się pojęcia birdie?",["Tenis","Golf","Boks","Hokej"],1],
 ["Nauka","Co jest jednostką mocy?",["Wolt","Wat","Om","Amper"],1],
 ["Polska","Który kolor znajduje się u góry polskiej flagi?",["Czerwony","Biały","Niebieski","Żółty"],1]
];
const QUIZ_MEDIUM=[
 ["Polska","Które miasto było siedzibą pierwszego polskiego arcybiskupstwa w 1000 roku?",["Poznań","Gniezno","Kraków","Płock"],1,"Arcybiskupstwo w Gnieźnie utworzono podczas zjazdu gnieźnieńskiego."],
 ["Geografia","Które z tych państw ma dostęp do Morza Czarnego?",["Węgry","Rumunia","Serbia","Austria"],1,"Rumunia leży nad zachodnią częścią Morza Czarnego."],
 ["Historia","Kto był pierwszym królem Polski?",["Mieszko I","Bolesław Chrobry","Kazimierz Odnowiciel","Władysław Łokietek"],1,"Bolesław Chrobry został koronowany w 1025 roku."],
 ["Nauka","Który narząd produkuje insulinę?",["Wątroba","Trzustka","Nerka","Śledziona"],1,"Insulinę wytwarzają komórki beta trzustki."],
 ["Technika","Co oznacza litera C w skrócie USB-C?",["Typ złącza","Prędkość przesyłu","Pojemność","Napięcie"],0,"USB-C opisuje fizyczny typ złącza, a nie gwarantowaną prędkość."],
 ["Sport","Który z tych turniejów tenisowych rozgrywa się na trawie?",["Roland Garros","Australian Open","Wimbledon","US Open"],2,"Wimbledon jest turniejem wielkoszlemowym na trawie."],
 ["Film","Kto wyreżyserował film Incepcja?",["Denis Villeneuve","Christopher Nolan","David Fincher","Ridley Scott"],1,"Reżyserem filmu z 2010 roku jest Christopher Nolan."],
 ["Literatura","Kto jest autorem powieści Proces?",["Franz Kafka","George Orwell","Albert Camus","Thomas Mann"],0,"Proces to powieść Franza Kafki."],
 ["Geografia","Która z wymienionych stolic leży najbardziej na północ?",["Berlin","Rzym","Oslo","Paryż"],2,"Oslo leży około 60° szerokości północnej."],
 ["Nauka","Która planeta ma najkrótszy okres obiegu wokół Słońca?",["Wenus","Ziemia","Merkury","Mars"],2,"Merkury obiega Słońce w około 88 dni."],
 ["Jedzenie","Z której części świata pochodzi tradycja kimchi?",["Korea","Wietnam","Indie","Meksyk"],0,"Kimchi to tradycyjna koreańska potrawa fermentowana."],
 ["Historia","W którym roku upadł mur berliński?",["1987","1989","1990","1991"],1,"Otwarcie granicy wewnątrz Berlina nastąpiło w listopadzie 1989 roku."],
 ["Sztuka","Kto namalował Gwiaździstą noc?",["Claude Monet","Vincent van Gogh","Salvador Dalí","Paul Cézanne"],1,"Van Gogh namalował ten obraz w 1889 roku."],
 ["Nauka","Która jednostka opisuje częstotliwość?",["Dżul","Herc","Paskal","Niuton"],1,"Herc (Hz) oznacza jeden cykl na sekundę."],
 ["Polska","Który z tych parków narodowych leży w województwie łódzkim lub obejmuje jego obszar?",["Kampinoski","Bory Tucholskie","Ojcowski","Żaden z wymienionych"],3,"W województwie łódzkim nie ma parku narodowego."],
 ["Matematyka","Produkt kosztował 200 zł. Podrożał o 20%, a później staniał o 20%. Ile kosztuje teraz?",["192 zł","200 zł","196 zł","180 zł"],0,"200 × 1,2 × 0,8 = 192 zł."],
 ["Sport","Ile zawodników jednej drużyny może grać na boisku w piłce ręcznej, łącznie z bramkarzem?",["6","7","8","9"],1,"Standardowy skład na boisku to siedmiu zawodników."],
 ["Technika","Który z tych formatów jest formatem bezstratnej kompresji dźwięku?",["MP3","AAC","FLAC","WMA Lossy"],2,"FLAC kompresuje dźwięk bez usuwania danych audio."],
 ["Geografia","Które państwo ma najdłuższą granicę lądową z Polską?",["Niemcy","Czechy","Ukraina","Słowacja"],1,"Najdłuższy odcinek polskiej granicy lądowej przebiega z Czechami."],
 ["Muzyka","Który kompozytor urodził się w Żelazowej Woli?",["Stanisław Moniuszko","Fryderyk Chopin","Karol Szymanowski","Henryk Wieniawski"],1,"Żelazowa Wola jest miejscem urodzenia Chopina."],
 ["Historia","Z którą dynastią związany był Zygmunt Stary?",["Wazowie","Piastowie","Jagiellonowie","Sasi"],2,"Zygmunt I Stary był synem Kazimierza IV Jagiellończyka."],
 ["Nauka","Co jest głównym składnikiem naturalnego diamentu?",["Krzem","Węgiel","Wapń","Żelazo"],1,"Diament jest odmianą alotropową węgla."],
 ["Film","Który film jest ekranizacją powieści Philipa K. Dicka Czy androidy marzą o elektrycznych owcach?",["Łowca androidów","Matrix","Interstellar","Tron"],0,"Powieść Dicka stała się podstawą filmu Łowca androidów."],
 ["Jedzenie","Czym jest szafran?",["Korzeniem","Przyprawą ze znamion kwiatów","Suszoną korą","Rodzajem pieprzu"],1,"Szafran pozyskuje się ze znamion krokusa uprawnego."],
 ["Geografia","Która rzeka przepływa przez Budapeszt?",["Ren","Dunaj","Łaba","Sekwana"],1,"Dunaj rozdziela historyczne Budę i Peszt."],
 ["Literatura","Który bohater literacki przemierzał świat z Sancho Pansą?",["Don Kichot","Robinson Crusoe","Guliwer","Hrabia Monte Christo"],0,"Sancho Pansa jest giermkiem Don Kichota."],
 ["Matematyka","Jeśli trzy maszyny wykonają trzy detale w trzy minuty, ile czasu potrzebuje sześć takich maszyn na sześć detali?",["1,5 minuty","3 minuty","6 minut","9 minut"],1,"Każda maszyna wykonuje jeden detal w trzy minuty."],
 ["Polska","Który z tych obiektów znajduje się w Malborku?",["Zamek krzyżacki","Sukiennice","Hala Stulecia","Kopalnia Guido"],0,"Malbork słynie z wielkiego średniowiecznego zamku krzyżackiego."],
 ["Nauka","Jak nazywa się przejście substancji ze stanu stałego bezpośrednio w gazowy?",["Resublimacja","Sublimacja","Skraplanie","Krystalizacja"],1,"Sublimacja omija stan ciekły."],
 ["Technika","Który stalowy element poddaje się nawęglaniu przede wszystkim w celu zwiększenia twardości powierzchni po hartowaniu?",["Stal niskowęglowa do nawęglania","Czyste aluminium","Miedź","Żeliwo szare bez obróbki"],0,"Nawęglanie zwiększa zawartość węgla w warstwie wierzchniej stali."],
 ["Sport","Który kraj wygrał piłkarskie mistrzostwa świata w 2014 roku?",["Brazylia","Argentyna","Niemcy","Hiszpania"],2,"Niemcy pokonali Argentynę w finale."],
 ["Sztuka","Które muzeum mieści się w dawnej paryskiej stacji kolejowej?",["Luwr","Musée d’Orsay","Prado","Uffizi"],1,"Musée d’Orsay zajmuje budynek dawnego dworca."],
 ["Geografia","Które państwo leży zarówno na Półwyspie Iberyjskim, jak i w Afryce przez Ceutę i Melillę?",["Portugalia","Hiszpania","Francja","Włochy"],1,"Ceuta i Melilla są hiszpańskimi miastami autonomicznymi w Afryce."],
 ["Nauka","Co oznacza pH równe 7 w typowych warunkach dla roztworu wodnego?",["Silny kwas","Odczyn obojętny","Silna zasada","Brak wody"],1,"W temperaturze około 25°C pH 7 oznacza odczyn obojętny."],
 ["Historia","Który traktat zakończył wojnę między Niemcami i zwycięskimi mocarstwami po I wojnie światowej?",["Poczdamski","Wersalski","Tylżycki","Ryski"],1,"Traktat wersalski podpisano w 1919 roku."],
 ["Matematyka","Jaka jest szansa uzyskania dokładnie dwóch orłów w trzech rzutach uczciwą monetą?",["1/8","1/4","3/8","1/2"],2,"Trzy z ośmiu równoprawdopodobnych wyników zawierają dokładnie dwa orły."]
];
const QUIZ_HARD=[
 ["Geografia","Które z tych państw nie ma dostępu do Morza Kaspijskiego?",["Azerbejdżan","Kazachstan","Armenia","Turkmenistan"],2,"Armenia jest państwem śródlądowym; nie leży nad Morzem Kaspijskim."],
 ["Historia","W którym roku zawarto unię lubelską?",["1410","1525","1569","1655"],2,"Unia lubelska z 1569 roku utworzyła Rzeczpospolitą Obojga Narodów."],
 ["Nauka","W jakiej jednostce SI mierzy się strumień magnetyczny?",["Tesla","Weber","Henry","Om"],1,"Weber (Wb) jest jednostką strumienia magnetycznego."],
 ["Matematyka","Ile różnych sposobów wyboru dwóch osób istnieje w grupie ośmiu osób, bez rozróżniania kolejności?",["16","28","56","64"],1,"8 × 7 / 2 = 28 par."],
 ["Literatura","Który pisarz stworzył powieść Mistrz i Małgorzata?",["Fiodor Dostojewski","Michaił Bułhakow","Lew Tołstoj","Nikołaj Gogol"],1,"Autorem powieści jest Michaił Bułhakow."],
 ["Geografia","Które z tych miast leży najbliżej równika?",["Nairobi","Kair","Kapsztad","Pretoria"],0,"Nairobi leży około jednego stopnia szerokości południowej."],
 ["Nauka","Co jest produktem fotosyntezy uwalnianym do atmosfery w procesie rozkładu cząsteczek wody?",["Azot","Tlen","Metan","Hel"],1,"Tlen powstaje w fazie świetlnej fotosyntezy podczas utleniania wody."],
 ["Technika","Co oznacza ujemny znak współczynnika temperaturowego rezystancji?",["Opór rośnie wraz z temperaturą","Opór maleje wraz z temperaturą","Napięcie musi być ujemne","Moc zawsze wynosi zero"],1,"Ujemny współczynnik wskazuje, że rezystancja maleje przy wzroście temperatury."],
 ["Historia","Który polski król przeniósł główną rezydencję królewską z Krakowa do Warszawy?",["Stefan Batory","Zygmunt III Waza","Jan III Sobieski","August II Mocny"],1,"Zmiana wiąże się z panowaniem Zygmunta III Wazy."],
 ["Sport","Który styl pływacki płynie się jako pierwszy w indywidualnym wyścigu zmiennym?",["Grzbietowy","Klasyczny","Motylkowy","Dowolny"],2,"Kolejność indywidualna to motylkowy, grzbietowy, klasyczny, dowolny."],
 ["Sztuka","Który artysta stworzył obraz Guernica?",["Pablo Picasso","Joan Miró","Diego Velázquez","Francisco Goya"],0,"Picasso namalował Guernicę w 1937 roku."],
 ["Matematyka","Cena najpierw spadła o 25%. O ile procent trzeba ją zwiększyć, żeby wróciła do wartości wyjściowej?",["25%","30%","33 1/3%","40%"],2,"Po obniżce zostaje 75%; 25/75 daje 1/3."],
 ["Nauka","Który z tych hormonów jest syntetyzowany przede wszystkim w korze nadnerczy?",["Kortyzol","Melatonina","Insulina","Oksytocyna"],0,"Kortyzol jest glikokortykosteroidem wytwarzanym w korze nadnerczy."],
 ["Film","Który reżyser nakręcił Rashomon i Siedmiu samurajów?",["Akira Kurosawa","Yasujirō Ozu","Hayao Miyazaki","Takeshi Kitano"],0,"Oba filmy wyreżyserował Akira Kurosawa."],
 ["Geografia","Który kraj ma stolicę o nazwie Ułan Bator?",["Kirgistan","Mongolia","Tadżykistan","Uzbekistan"],1,"Ułan Bator jest stolicą Mongolii."],
 ["Technika","Co mierzy twardość Vickersa?",["Ugięcie próbki","Rozmiar odcisku pozostawionego przez diamentowy wgłębnik","Przewodność cieplną","Gęstość stopu"],1,"Metoda Vickersa opiera się na pomiarze przekątnych odcisku diamentowego ostrosłupa."],
 ["Historia","Który władca pokonał krzyżaków pod Grunwaldem w 1410 roku jako król Polski?",["Kazimierz Wielki","Władysław II Jagiełło","Władysław Warneńczyk","Zygmunt August"],1,"Władysław Jagiełło dowodził wówczas siłami polsko-litewskimi."],
 ["Matematyka","Ile wynosi suma pierwszych 20 dodatnich liczb całkowitych?",["190","200","210","220"],2,"20 × 21 / 2 = 210."],
 ["Nauka","Który typ promieniowania elektromagnetycznego ma większą długość fali niż światło czerwone, ale mniejszą niż mikrofale?",["Ultrafiolet","Podczerwień","Promieniowanie rentgenowskie","Gamma"],1,"Podczerwień leży pomiędzy światłem widzialnym a mikrofalami."],
 ["Muzyka","Kto skomponował operę Straszny dwór?",["Fryderyk Chopin","Stanisław Moniuszko","Karol Kurpiński","Ignacy Paderewski"],1,"Straszny dwór to opera Moniuszki."],
 ["Geografia","Która cieśnina oddziela Europę od Afryki pomiędzy Hiszpanią a Marokiem?",["Bosfor","Gibraltarska","Dardanele","Beringa"],1,"Cieśnina Gibraltarska łączy Atlantyk z Morzem Śródziemnym."],
 ["Nauka","Która zasada azotowa występuje w RNA zamiast tyminy typowej dla DNA?",["Adenina","Cytozyna","Guanina","Uracyl"],3,"RNA używa uracylu zamiast tyminy."],
 ["Ekonomia","Co oznacza realna stopa zwrotu inwestycji?",["Zwrot przed podatkami zawsze równy nominalnemu","Zwrot uwzględniający zmianę poziomu cen","Wartość samego oprocentowania nominalnego","Stopę wolną od ryzyka"],1,"Realna stopa zwrotu uwzględnia siłę nabywczą, czyli inflację."],
 ["Historia","Które porozumienie z 1721 roku zakończyło wielką wojnę północną między Szwecją a Rosją?",["Traktat w Nystad","Traktat w Tylży","Pokój w Oliwie","Pokój westfalski"],0,"Pokój w Nystad zakończył konflikt szwedzko-rosyjski."],
 ["Matematyka","Ile wynosi prawdopodobieństwo wyrzucenia sumy 7 przy rzucie dwiema uczciwymi sześciennymi kostkami?",["1/5","1/6","1/9","1/12"],1,"Sześć spośród 36 równoprawdopodobnych par daje sumę 7."],
 ["Technika","Co w metalurgii oznacza przemiana martenzytyczna?",["Dyfuzyjna krystalizacja cieczy","Przemiana bezdyfuzyjna struktury krystalicznej","Odparowanie metalu","Korozja galwaniczna"],1,"W stali martenzyt powstaje w przemianie bezdyfuzyjnej przy odpowiednim chłodzeniu."],
 ["Literatura","Który autor napisał Imię róży?",["Umberto Eco","Italo Calvino","Dino Buzzati","Alberto Moravia"],0,"Imię róży to powieść Umberta Eco."],
 ["Nauka","Które zjawisko tłumaczy zmianę częstotliwości sygnału odbieranego od poruszającego się źródła?",["Efekt Dopplera","Efekt fotoelektryczny","Interferencja","Dyfrakcja"],0,"Efekt Dopplera związany jest z ruchem względnym źródła i obserwatora."],
 ["Geografia","Nad jakim morzem położony jest port Batumi?",["Kaspijskim","Egejskim","Czarnym","Adriatyckim"],2,"Batumi znajduje się w Gruzji, nad Morzem Czarnym."],
 ["Sztuka","Który z tych artystów był głównym przedstawicielem surrealizmu?",["Peter Paul Rubens","Salvador Dalí","Jan Matejko","Caravaggio"],1,"Dalí jest jednym z najbardziej znanych surrealistów."],
 ["Matematyka","Ile przekątnych ma dziesięciokąt wypukły?",["35","40","45","50"],0,"Wzór n(n−3)/2 daje 10 × 7 / 2 = 35."],
 ["Technika","Jaki system liczbowy jest najczęściej używany do zapisu adresów IPv6?",["Dwójkowy","Ósemkowy","Dziesiętny","Szesnastkowy"],3,"Adresy IPv6 zapisuje się jako grupy cyfr szesnastkowych."],
 ["Historia","Który polski astronom opublikował De revolutionibus orbium coelestium?",["Jan Heweliusz","Mikołaj Kopernik","Marcin Bylica","Wojciech Brudzewski"],1,"Dzieło Kopernika ukazało się w 1543 roku."],
 ["Nauka","Która z tych wielkości jest bezwymiarowa?",["Liczba Reynoldsa","Gęstość","Lepkość dynamiczna","Ciśnienie"],0,"Liczba Reynoldsa opisuje stosunek efektów bezwładności i lepkości."],
 ["Geografia","Która z tych wysp należy do archipelagu Azorów?",["Madeira","São Miguel","Teneryfa","Majorka"],1,"São Miguel jest największą wyspą Azorów."],
 ["Sport","Które państwo zdobyło pierwsze mistrzostwo świata FIFA w 1930 roku?",["Brazylia","Urugwaj","Argentyna","Włochy"],1,"Urugwaj był gospodarzem i zwycięzcą pierwszego mundialu."]
];
const ESTIMATE_MEDIUM=[
 ["Ile metrów wynosi jedna mila morska?",1852,"m","Międzynarodowa mila morska ma 1852 m."],
 ["Ile kilometrów ma w przybliżeniu obwód Ziemi na równiku?",40075,"km","Obwód równikowy Ziemi to około 40 075 km."],
 ["Ile hektarów ma kilometr kwadratowy?",100,"ha","1 ha = 10 000 m², a 1 km² = 1 000 000 m²."],
 ["Ile punktów można maksymalnie zdobyć w pojedynczym podejściu trzech lotek w standardowych rzutkach?",180,"pkt","Trzy potrójne dwudziestki dają 180 punktów."],
 ["Ile lat trwała II wojna światowa, licząc różnicę między latami rozpoczęcia i zakończenia?",6,"lat","1939–1945: różnica wynosi 6 lat."],
 ["Ile milimetrów przypada na jeden cal?",25.4,"mm","Cal międzynarodowy to dokładnie 25,4 mm."],
 ["Ile stopni ma suma kątów wewnętrznych sześciokąta wypukłego?",720,"°","(6−2) × 180° = 720°."],
 ["Ile różnych wyników daje rzut dwiema rozróżnialnymi sześciennymi kostkami?",36,"wyników","6 × 6 = 36."],
 ["Ile metrów ma wysokość Rysów po polskiej stronie granicy?",2499,"m","Polski wierzchołek Rysów ma wysokość 2499 m n.p.m."],
 ["Ile chromosomów ma typowa ludzka komórka somatyczna?",46,"chromosomów","23 pary chromosomów."],
 ["Ile litrów mieści jeden metr sześcienny?",1000,"l","1 m³ = 1000 litrów."],
 ["Ile sekund ma 7,5 minuty?",450,"s","7,5 × 60 = 450."],
 ["Ile pól w sumie mają cztery szachownice?",256,"pól","4 × 64 = 256."],
 ["Ile metrów ma kilometr i jedna mila morska razem?",2852,"m","1000 + 1852 = 2852."],
 ["Ile stopni ma kąt wewnętrzny foremnego dwunastokąta?",150,"°","(12−2)×180/12 = 150°."]
];
const ESTIMATE_HARD=[
 ["Ile kilometrów wynosi w przybliżeniu średnia odległość Ziemi od Księżyca?",384400,"km","Średnia odległość wynosi ok. 384 400 km."],
 ["Ile sekund ma nieprzestępny rok liczący 365 dni?",31536000,"s","365 × 24 × 3600 = 31 536 000."],
 ["Ile możliwych kombinacji ma czterocyfrowy PIN, jeśli cyfry mogą się powtarzać i może zaczynać się zerem?",10000,"kombinacji","10⁴ = 10 000."],
 ["Ile metrów na sekundę wynosi prędkość światła w próżni?",299792458,"m/s","Wartość jest dokładnie zdefiniowana w SI."],
 ["Ile minut ma tydzień?",10080,"min","7 × 24 × 60 = 10 080."],
 ["Ile bajtów ma jeden mebibajt (MiB)?",1048576,"B","MiB to 2²⁰ bajtów."],
 ["Ile różnych par można utworzyć z 30 osób, bez rozróżniania kolejności?",435,"par","30 × 29 / 2 = 435."],
 ["Ile procent wynosi łączna podwyżka ceny po dwóch kolejnych podwyżkach o 15%?",32.25,"%","1,15² − 1 = 0,3225."],
 ["Ile różnych wyników ma 10 rzutów rozróżnialną uczciwą monetą, jeśli zachowujemy kolejność?",1024,"wyników","2¹⁰ = 1024."],
 ["Ile sekund trwa 1/100 doby?",864,"s","86 400 / 100 = 864."],
 ["Ile gramów ma 1,2 litra wody o gęstości 1 kg/l?",1200,"g","1,2 × 1000 = 1200."],
 ["Ile stopni ma suma kątów wewnętrznych wypukłego 25-kąta?",4140,"°","(25−2)×180 = 4140."],
 ["Ile mebibajtów ma 8 gibibajtów?",8192,"MiB","1 GiB = 1024 MiB."],
 ["Jaka liczba jest sumą kwadratów liczb od 1 do 5?",55,"","1+4+9+16+25=55."],
 ["Ile metrów pokona ciało poruszające się ze stałą prędkością 108 km/h przez 45 sekund?",1350,"m","108 km/h = 30 m/s; 30 × 45 = 1350."]
];
const DIFFICULTIES={easy:"Łatwy",medium:"Średni",hard:"Trudny",mixed:"Mieszany"};
const ESTIMATE=[
 ["Ile minut ma doba?",1440,"min"],["Ile centymetrów ma kilometr?",100000,"cm"],
 ["Ile pól ma zwykła szachownica?",64,"pola"],["Ile kości ma typowy szkielet dorosłego człowieka?",206,"kości"],
 ["Ile sekund ma godzina?",3600,"s"],["Ile kart ma standardowa talia bez jokerów?",52,"kart"],
 ["Ile państw należy do UE po dołączeniu Chorwacji i wystąpieniu Wielkiej Brytanii?",27,"państw"],
 ["Ile kilometrów wynosi długość maratonu?",42.195,"km"],["Ile gramów jest w 2,5 kg?",2500,"g"],
 ["Ile stopni ma pełny obrót?",360,"°"],["Ile dni miał rok 2024?",366,"dni"],["Ile metrów wynosi długość standardowego basenu olimpijskiego?",50,"m"]
];
const CHOICE=[
 ["Co jest lepsze na wieczór ze znajomymi?",["Planszówki","Film","Karaoke","Gotowanie"]],
 ["Idealny weekend?",["Góry","Morze","Miasto","Dom"]],
 ["Którą supermoc wolisz?",["Teleportacja","Latanie","Niewidzialność","Czytanie w myślach"]],
 ["Który posiłek wybrałaby większość?",["Pizza","Burgery","Kebab","Pierogi"]],
 ["Co najchętniej dostaniesz w prezencie?",["Wycieczkę","Gadżet","Kolację","Gotówkę"]],
 ["Na co najłatwiej się skusić?",["Frytki","Lody","Czekolada","Chipsy"]],
 ["Jaki typ filmu wybierze większość?",["Komedia","Thriller","Science fiction","Kryminał"]],
 ["Które obowiązki najchętniej oddasz robotowi?",["Sprzątanie","Gotowanie","Pranie","Zakupy"]],
 ["Jaką porę roku wybierze większość?",["Wiosna","Lato","Jesień","Zima"]],
 ["Co wolisz mieć bez limitu?",["Wolny czas","Podróże","Książki","Dobre jedzenie"]]
];
const WHO=["Kto pierwszy zgubiłby się w obcym mieście?","Kto najlepiej zorganizowałby spontaniczny wyjazd?","Kto najdłużej wytrzymałby bez telefonu?","Kto najczęściej mówi: jeszcze tylko pięć minut?","Kto najlepiej poradziłby sobie w teleturnieju?","Kto najchętniej zatańczyłby na środku parkietu?","Kto zrobiłby najlepszą kolację?","Kto najszybciej zaprzyjaźniłby się z obcą osobą?","Kto pamiętałby o zabraniu wszystkich rzeczy na wakacje?","Kto najprawdopodobniej wygrałby konkurs na dowcip?"];
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function makeRounds(mode,players,count,difficulty,history){
 let pool=[];
 if(mode==="quiz"){
 const groups={easy:QUIZ,medium:QUIZ_MEDIUM,hard:QUIZ_HARD};
 const keys=difficulty==="mixed"?Object.keys(groups):[difficulty];
 for(const level of keys)for(const [category,prompt,options,correct,explanation] of groups[level]){
 const indexes=shuffle(options.map((_,i)=>i));pool.push({category,prompt,options:indexes.map(i=>options[i]),correct:indexes.indexOf(correct),explanation:explanation||"",level});}
 }
 if(mode==="estimate"){
 const groups={easy:ESTIMATE,medium:ESTIMATE_MEDIUM,hard:ESTIMATE_HARD};
 const keys=difficulty==="mixed"?Object.keys(groups):[difficulty];
 for(const level of keys)for(const [prompt,correct,unit,explanation] of groups[level])pool.push({category:"Szacowanie",prompt,correct,unit,options:[],explanation:explanation||"",level});
 }
 if(mode==="choice")pool=CHOICE.map(([prompt,options])=>({category:"Głosowanie",prompt,options:options.slice()}));
 if(mode==="who")pool=WHO.map(prompt=>({category:"Głosowanie na znajomych",prompt,options:players.map(p=>p.name)}));
 const key=mode+"-"+(mode==="quiz"||mode==="estimate"?difficulty:"all"),seen=history[key]||[];
 const fresh=shuffle(pool.filter(q=>!seen.includes(q.prompt))),used=shuffle(pool.filter(q=>seen.includes(q.prompt)));
 const selected=fresh.concat(used).slice(0,count);
 history[key]=(fresh.length<count?[]:seen).concat(selected.map(q=>q.prompt));return selected;
}
function tok(){return crypto.randomUUID().replace(/-/g,"");}
function codeGen(){const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",arr=crypto.getRandomValues(new Uint8Array(6));return Array.from(arr,x=>chars[x%chars.length]).join("");}
function json(value,status=200){return new Response(JSON.stringify(value),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});}
function bad(message,status=400){return json({error:message},status);}
async function body(req){const declared=Number(req.headers.get("content-length")||0);if(declared>4096)throw Error("Za duże żądanie.");const raw=await req.text();if(raw.length>4096)throw Error("Za duże żądanie.");const obj=JSON.parse(raw||"{}");if(!obj||typeof obj!=="object"||Array.isArray(obj))throw Error("Nieprawidłowe dane.");return obj;}
function auth(req,s){const token=(req.headers.get("authorization")||"").replace(/^Bearer /,"");if(token===s.host)return s.solo?{host:true,player:s.players.find(p=>!p.bot)}:{host:true};const p=s.players.find(p=>p.token===token);return p?{player:p}:null;}
function resolve(s){
 if(s.phase!=="question")return;
 const q=s.rounds[s.index],entries=Object.entries(s.answers),counts=q.options.map(()=>0);
 for(const [,value] of entries)if(s.mode!=="estimate"&&counts[value]!==undefined)counts[value]++;
 let winners=[],right;
 if(s.mode==="quiz"){right=q.correct;winners=entries.filter(([,v])=>v===right).map(([id])=>id);}
 else if(s.mode==="estimate"){right=q.correct;const best=entries.length?Math.min(...entries.map(([,v])=>Math.abs(v-right))):Infinity;winners=entries.filter(([,v])=>Math.abs(v-right)===best).map(([id])=>id);}
 else {const best=Math.max(0,...counts);right=counts.reduce((out,n,i)=>{if(best>0&&n===best)out.push(i);return out;},[]);winners=entries.filter(([,v])=>right.includes(v)).map(([id])=>id);}
 for(const p of s.players)if(winners.includes(p.id))p.score+=100;
 s.result={right,counts,winners,explanation:q.explanation||"",answers:entries.map(([id,value])=>({id,value}))};s.phase="reveal";s.deadline=0;s.rev++;
}
function snapshot(s,who){
 const p=who.player,q=s.rounds[s.index],active=["question","reveal"].includes(s.phase)&&q;
 return {code:s.code,rev:s.rev,phase:s.phase,mode:s.mode,game:s.mode?GAMES[s.mode]:null,games:GAMES,index:s.index,total:s.rounds.length,difficulty:s.difficulty||"medium",seconds:s.seconds,deadline:s.deadline,roundId:s.roundId||null,serverNow:Date.now(),players:s.players.map(({id,name,score,bot})=>({id,name,score,bot:!!bot})),answered:Object.keys(s.answers).length,me:p?{id:p.id,name:p.name,score:p.score,answer:Object.prototype.hasOwnProperty.call(s.answers,p.id)?s.answers[p.id]:null}:null,role:who.host?(who.player?"solo":"host"):"player",question:active?{category:q.category,prompt:q.prompt,options:q.options,unit:q.unit||"",level:q.level||null}:null,result:s.phase==="reveal"?s.result:null};
}
function beginRound(s){
 s.phase="question";s.roundId=tok();s.answers={};s.result=null;s.deadline=Date.now()+s.seconds*1000;
 if(s.solo){const q=s.rounds[s.index];for(const p of s.players.filter(p=>p.bot)){
  if(s.mode==="estimate"){s.answers[p.id]=Math.max(0,Math.round(q.correct*(0.6+Math.random()*0.8)*1000)/1000);}
  else if(s.mode==="quiz"){const wrong=q.options.map((_,i)=>i).filter(i=>i!==q.correct);s.answers[p.id]=Math.random()<0.5?q.correct:wrong[Math.floor(Math.random()*wrong.length)];}
  else {s.answers[p.id]=Math.floor(Math.random()*q.options.length);}
 }}
 s.rev++;
}
export class PartyRoom extends DurableObject {
 async fetch(req){
 const op=new URL(req.url).pathname.slice(1);
 let b={};try{if(req.method==="POST")b=await body(req);}catch(e){return bad(e.message);}
 if(op==="create"&&req.method==="POST"){
  const now=Date.now();
  const created=await this.ctx.storage.transaction(async tx=>{const old=await tx.get("room");if(old&&old.expires>now)return null;const host=tok();const solo=b.solo===true;const players=solo?["Ty","Bot Ada","Bot Leon"].map((name,i)=>({id:tok().slice(0,12),token:tok(),name,score:0,bot:i!==0})):[];const s={code:b.code,host,solo,expires:now+LIFE,players,phase:"lobby",mode:null,rounds:[],index:0,answers:{},result:null,seconds:30,deadline:0,rev:1};await tx.put("room",s);return {host,s};});
  if(!created)return bad("Kod jest zajęty.",409);await this.ctx.storage.setAlarm(now+LIFE);return json({token:created.host,state:snapshot(created.s,created.s.solo?{host:true,player:created.s.players[0]}:{host:true})});
 }
 return this.ctx.storage.transaction(async tx=>{
  const s=await tx.get("room");
  if(!s||s.expires<=Date.now())return bad("Nie znaleziono aktywnego pokoju.",404);
  if(s.phase==="question"&&Date.now()>=s.deadline){resolve(s);await tx.put("room",s);}
  if(op==="join"&&req.method==="POST"){
   if(s.solo)return bad("To jest prywatny pokój treningowy.",403);
   const name=typeof b.name==="string"?b.name.trim().replace(/\s+/g," "):"";
   if(!name||name.length>20)return bad("Podaj nick: 1–20 znaków.");
   if(!["lobby","finished"].includes(s.phase))return bad("Poczekaj do końca gry.",409);
   if(s.players.length>=MAX_PLAYERS)return bad("Pokój jest pełny (24 osoby).",409);
   if(s.players.some(p=>p.name.toLocaleLowerCase("pl")===name.toLocaleLowerCase("pl")))return bad("Ten nick jest zajęty. Wybierz inny.",409);
   const p={id:tok().slice(0,12),token:tok(),name,score:0};s.players.push(p);s.rev++;await tx.put("room",s);return json({token:p.token,state:snapshot(s,{player:p})});
  }
  const who=auth(req,s);if(!who)return bad("Sesja wygasła albo kod dostępu jest nieprawidłowy.",401);
  if(op==="state"&&req.method==="GET")return json(snapshot(s,who));
  if(op!=="action"||req.method!=="POST")return bad("Nieznana operacja.",404);
  if(b.action==="answer"){
   if(!who.player||s.phase!=="question"||b.roundId!==s.roundId)return bad("Ta runda jest już zamknięta.",409);
   const p=who.player,v=b.value,q=s.rounds[s.index];
   if(Object.prototype.hasOwnProperty.call(s.answers,p.id))return json(snapshot(s,who));
   if(s.mode==="estimate"){if(typeof v!=="number"||!Number.isFinite(v)||v<0||v>1e12)return bad("Wpisz liczbę od 0 do 1 000 000 000 000.");}
   else if(!Number.isInteger(v)||v<0||v>=q.options.length)return bad("Nieprawidłowa odpowiedź.");
   s.answers[p.id]=v;s.rev++;
   if(s.players.every(p=>Object.prototype.hasOwnProperty.call(s.answers,p.id)))resolve(s);
  }else{
   if(!who.host)return bad("Tylko prowadzący może wykonać tę operację.",403);
   if(b.action==="start"&&["lobby","finished"].includes(s.phase)){
    if(!Object.prototype.hasOwnProperty.call(GAMES,b.mode))return bad("Nieznana gra.");
    if(s.players.length<(b.mode==="who"?2:1))return bad("Za mało graczy.");
    const count=(b.mode==="quiz"?[5,8,10,15,20]:[5,8,10]).includes(b.count)?b.count:5;
    s.difficulty=Object.prototype.hasOwnProperty.call(DIFFICULTIES,b.difficulty)?b.difficulty:"medium";s.history=s.history||{};
    s.mode=b.mode;s.seconds=[20,30,45,60].includes(b.seconds)?b.seconds:30;s.rounds=makeRounds(b.mode,s.players,count,s.difficulty,s.history);s.index=0;beginRound(s);
   }else if(b.action==="reveal"&&s.phase==="question"){resolve(s);}
   else if(b.action==="next"&&s.phase==="reveal"){if(s.index+1>=s.rounds.length){s.phase="finished";s.rev++;}else{s.index++;beginRound(s);}}
   else if(b.action==="lobby"&&s.phase==="finished"){s.phase="lobby";s.mode=null;s.rounds=[];s.answers={};s.result=null;s.index=0;s.rev++;}
   else return bad("Ta operacja nie jest teraz dostępna.",409);
  }
  await tx.put("room",s);return json(snapshot(s,who));
 });
 }
 async alarm(){const s=await this.ctx.storage.get("room");if(s&&s.expires>Date.now()){await this.ctx.storage.setAlarm(s.expires);return;}await this.ctx.storage.deleteAll();}
}
export default {async fetch(req,env){
 try{
 const u=new URL(req.url),path=u.pathname;
 if(!path.startsWith("/api/"))return env.ASSETS.fetch(req);
 if(path==="/api/rooms"&&req.method==="POST"){
  let createBody;try{createBody=await body(req);}catch(e){return bad(e.message);}
  for(let i=0;i<5;i++){const code=codeGen();const response=await env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(new Request("https://room/create",{method:"POST",body:JSON.stringify({code,solo:createBody.solo===true})}));if(response.status!==409)return response;}return bad("Nie udało się utworzyć pokoju. Spróbuj ponownie.",503);
 }
 const m=path.match(/^\/api\/rooms\/([A-HJ-NP-Z2-9]{6})\/(join|state|action)$/);
 if(!m)return bad("Nieznana ścieżka.",404);
 if((m[2]==="state"&&req.method!=="GET")||(m[2]!=="state"&&req.method!=="POST"))return bad("Niedozwolona metoda.",405);
 return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(new Request("https://room/"+m[2],req));
 }catch(e){console.error("party room:",e);return bad("Błąd serwera. Spróbuj ponownie.",500);}
}};
