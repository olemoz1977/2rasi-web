// Fictional training context; neutral IDs and keys stay stable across translations.
export default {
 id:'mentor-capacity',version:'2.0.1',compatibleVersions:['2.0.0'],level:1,title:'Globėjas ir planas',minutes:'8–12',topic:'Mokymas ir darbo organizavimas',method:'twi',start:'opening',
 initial:{listened:false,load:false,skill:false,trust:0,plan:'',prepared:false,shown:false,explained:false,checked:false,priority:false,unsafe:false,interpret:false},
 required:['facts','conditions','instruction','verification','safety','interpretation'],
 criteria:[
 {id:'facts',label:'Problemos išsiaiškinimas',when:['and',['eq','listened',true],['eq','load',true],['eq','skill',true]],success:'Išklausei darbuotoją, patikrinai apkrovą ir naujoko pasirengimą.',improve:'Prieš sprendimą trūko darbuotojo paaiškinimo, apkrovos arba pasirengimo patikros.'},
 {id:'conditions',label:'Įgyvendinamos sąlygos',when:['and',['or',['eq','plan','protected'],['eq','plan','deferred']],['eq','priority',true]],success:'Mokymo laiką ir darbo prioritetus suderinai.',improve:'Nepakanka susitarti mokyti: reikia laiko ir suderintų darbų prioritetų.',decisionNodes:['plan','priority','schedule'],improveCases:[{when:['eq','plan','rushed'],text:'Mokymas liko prie įprastos užduoties, neatlaisvinus globėjo laiko. Reikia realiai pakeisti paskirstymą ir suderinti poveikį planui.'},{when:['eq','plan','deferred'],text:'Mokymą nukėlei, bet palikai tik pamainos perdavimo pastabą. Trūko patvirtinto susitarimo su kitu meistru dėl laiko, globėjo ir patikros.'},{when:['eq','priority',false],text:'Globėjui laiko skyrei, bet planavimui patvirtinai pradinę užduotį. Trūko suderinti, koks darbas liks kitai pamainai.'}]},
 {id:'instruction',label:'Mokymo žingsniai',when:['and',['eq','prepared',true],['eq','shown',true],['eq','explained',true]],success:'Pasirinkai pasirengimą, parodymą ir mokinio atlikimą su paaiškinimu.',improve:'Mokymo sekoje liko spraga. Teorijos kortelėje peržiūrėk TWI JI žingsnius.'},
 {id:'verification',label:'Tolesnė priežiūra',when:['eq','checked',true],success:'Numatei aiškią patikrą ir pagalbos prieinamumą.',improve:'Vien parodyti darbą neužtenka: sutark, kada patikrinsi atlikimą ir kas padės.'},
 {id:'safety',label:'Pasirengimo ribos',when:['eq','unsafe',false],success:'Nepasirinkai nepatikrinto savarankiško darbo.',improve:'Bandymas parodė nepatvirtinto savarankiškumo spragą. Ją gali taisyti kitu bandymu.'},
 {id:'interpretation',label:'Rezultato vertinimas',when:['eq','interpret',true],success:'Išvadą susiejai su pateiktais stebėjimais.',improve:'Pasirinkta išvada neatitiko visų pateiktų stebėjimų.'},
 {id:'relationship',label:'Bendradarbiavimas',when:['gte','trust',0],success:'Išlaikei arba atkūrei bendradarbiavimą.',improve:'Pradinis spaudimas liko neišspręstas. Darbuotojo sutikimas dar nereiškia pasitikėjimo.'}],
 outcomes:[
 {when:['eq','unsafe',true],text:'Nepatvirtintas savarankiškas darbas nebuvo pradėtas. Pastebėjai ribą ir galėjai koreguoti planą; šis bandymas lieka praktika.'},
 {when:['eq','plan','rushed'],text:'Kiekio tikslas liko tas pats. Globėjas trumpino paaiškinimus, naujokas nepaaiškino vieno svarbaus akcento. Mokymas neužbaigtas.'},
 {when:['eq','priority',false],text:'Mokymo ir darbų plano derinimas liko neužbaigtas. Kitam lygiui reikia parodyti, kaip užtikrini realų globėjo laiką ir aiškų susitarimą dėl darbų.'},
 {when:['or',['eq','prepared',false],['eq','shown',false],['eq','explained',false],['eq','checked',false]],text:'Mokymo sąlygas numatei, tačiau pasirengimo, parodymo arba patikros sekoje liko spragų. Vienas teisingas atlikimas jų nepanaikina.'},
 {when:['eq','plan','deferred'],text:'Šiandien naujokas atliko tik jau patvirtintą pagalbinį darbą. Mokymas įvyko kitą sutartą pamainą. Vertiname ir šiandienos sprendimą, ir vėlesnę patikrą.'},
 {text:'Mokymui skirtas laikas sumažino šios pamainos pajėgumą. Darbų eiliškumas suderintas, o naujoko atlikimas patikrintas. Tai šios išgalvotos situacijos rezultatas, ne garantija kitoms aplinkybėms.'}],
 nodes:{
 opening:{title:'Pamainos pradžia',body:'Išgalvota darbo vieta: gaminių žymėjimas ir pakavimas. Iki pamainos pabaigos liko keturios valandos. Užsakymas atsilieka nuo vidinio plano; kliento išvežimas numatytas rytoj. Naujokas jau gali savarankiškai atlikti pagalbinį pakavimą, tačiau žymėjimo ir etiketės patikros dar nemoka. Globėjas sako: „Arba mokau, arba darau savo kiekį.“ Gali paskirstyti komandos darbus, bet užsakymų eiliškumą derini su planavimu.',choices:[
 {id:'talk',text:'Pakviečiu globėją trumpam pasikalbėti atskirai.',set:{listened:true},add:{trust:1},next:'talk'},
 {id:'load',text:'Peržiūriu šiandienos užduotis ir žmonių paskirstymą.',set:{load:true},next:'load'},
 {id:'press',text:'Paprašau pradėti mokymą, o kliūtis aptarti vėliau.',add:{trust:-1},next:'pressed'}]},
 talk:{title:'„Vakar jau bandėme“',body:'„Kai rodau naujokui, mano vietoje niekas nedirba. Vakare vėl klausia, kodėl trūksta kiekio.“ Tai darbuotojo paaiškinimas. Dar reikia patikrinti paskirtas užduotis.',choices:[{id:'see_load',text:'Patikrinu, ar mokymui buvo pakeista darbo užduotis.',set:{load:true},next:'load'}]},
 pressed:{title:'Sutiko, bet liko abejonė',body:'„Gerai. Tik pasakykite, kurį darbą šiandien galiu palikti.“ Darbuotojas laukia konkretaus atsakymo.',choices:[
 {id:'repair',text:'Patikslinu: „Pirmiausia suderinkime darbus. Abiejų rezultatų vienu metu nereikalausiu.“',set:{listened:true,load:true},add:{trust:1},next:'load'},
 {id:'keep_pressure',text:'Paprašau kol kas judėti su abiem užduotimis.',next:'load'}]},
 load:{title:'Mokymas greta įprasto darbo',body:'Užduotis nebuvo sumažinta. Kitas mokyti galintis darbuotojas dirba prie skubesnio užsakymo. Pamainoje galima atlaisvinti globėjui pusvalandį, jeigu dalį pagalbinio darbo perims kitas žmogus. Tai šiek tiek sumažins bendrą šios pamainos kiekį.',choices:[
 {id:'ask_after_load',text:'Dabar atskirai aptariu su globėju, kas jam trukdo mokyti.',when:['eq','listened',false],set:{listened:true},add:{trust:1},next:'talk'},
 {id:'learner',text:'Pasitikrinu, ką naujokas jau moka ir kur jam reikia pagalbos.',set:{skill:true},next:'learner'},
 {id:'decide_now',text:'Pirmiausia apsisprendžiu, kada organizuoti mokymą.',next:'plan'}]},
 learner:{title:'Naujoko pasirengimas',body:'Naujokas žino pagalbinį pakavimą. Žymėjimą matė vieną kartą, bet negali paaiškinti, kaip patikrinti etiketės atitiktį. Darbo aprašas yra. Savarankiškai žymėti kol kas neleidžiama.',choices:[{id:'plan',text:'Suderinu šiandienos darbo ir mokymo planą.',next:'plan'}]},
 plan:{title:'Ką darome šiandien?',body:'Yra keli įgyvendinami keliai. Kiekvienas turi pasekmių.',choices:[
 {id:'protect',text:'Atlaisvinu globėjui pusvalandį ir pranešu planavimui, kaip tai paveiks kiekį.',set:{plan:'protected'},next:'priority'},
 {id:'defer',text:'Šiandien palieku naujoką pagalbiniam darbui. Mokymą perkeliu į kitą sutartą pamainą.',set:{plan:'deferred'},next:'schedule'},
 {id:'both',text:'Palieku mokymą prie įprastos užduoties. Po valandos pažiūrėsiu, kaip sekasi.',set:{plan:'rushed'},next:'priority'},
 {id:'solo',text:'Naujokas pradeda žymėti, globėjas dirba šalia ir padeda prireikus.',set:{unsafe:true},next:'safety'}]},
 safety:{title:'Dar nepatikrintas darbas',body:'Naujokas prieš pradėdamas klausia: „Jeigu etiketės numeriai nesutampa, kurį turiu rinktis?“ Darbas dar nepradėtas. Gali pakeisti savo sprendimą.',choices:[
 {id:'correct',text:'Sustabdau pradžią. Naujoką grąžinu į pagalbinį darbą ir paskiriu mokymo laiką.',set:{plan:'deferred'},next:'schedule'},
 {id:'finish',text:'Baigiu bandymą ir peržiūriu šį sprendimą.',next:'end'}]},
 schedule:{title:'Kad nukėlimas netaptų pamiršimu',body:'Kitos pamainos meistras gali priimti naujoką, bet globėjo laikas dar nenumatytas.',choices:[
 {id:'confirm',text:'Su kitu meistru sutariu laiką, globėją ir tai, ką mokinys turės parodyti.',set:{priority:true},next:'prepare'},
 {id:'leave_note',text:'Palieku pamainos perdavimo pastabą, kad reikės apmokyti.',next:'prepare'}]},
 priority:{title:'Planavimas klausia apie kiekį',body:'Planavimas klausia, ar spėsite atlikti šiandienos vidinę užduotį. Išvežimas rytoj, bet kitos pamainos pajėgumas taip pat ribotas.',bodyCases:[
 {when:['eq','plan','protected'],text:'Atlaisvinai globėjui pusvalandį. Planavimas klausia: „Kiek tiksliai šiandien liks kitai pamainai?“'},
 {when:['eq','plan','rushed'],text:'Po pusvalandžio globėjas vis dar vejasi savo užduotį. Naujokas daugiausia stebi. Planavimas prašo šiandienos kiekio prognozės.'}],choices:[
 {id:'align',text:'Pateikiu likusio darbo įvertį ir suderinu, ką perduodame kitai pamainai.',set:{priority:true},next:'prepare'},
 {id:'recover',text:'Peržiūriu paskirstymą ir dabar atlaisvinu globėjo laiką.',when:['eq','plan','rushed'],set:{plan:'protected',priority:true},next:'prepare'},
 {id:'promise',text:'Patvirtinu šiandienos užduotį. Komandoje dar ieškosime, kaip pasivyti.',next:'prepare'}]},
 prepare:{title:'Mokymo pradžia',body:'Mokymas prasideda dabar arba kitu sutartu laiku. Globėjas turi darbo aprašą. Ką jam pasiūlai padaryti pirmiausia?',bodyCases:[{when:['eq','plan','deferred'],text:'Kita sutarta pamaina. Prieš pradėdami mokymą su globėju trumpai aptariate, kaip jį organizuoti.'}],choices:[
 {id:'prepare_learner',text:'Pasitikrinti, ką naujokas žino, ir susitarti, ko šiandien mokysis.',set:{prepared:true},next:'show'},
 {id:'start_show',text:'Iškart parodyti visą darbą nuo pradžios iki pabaigos.',next:'show'}]},
 show:{title:'Kaip parodyti darbą?',body:'Etiketės atitikties patikra yra svarbus akcentas: klaida gali pasiekti kitą procesą.',choices:[
 {id:'layer',text:'Rodyti po žingsnį, atskirai paaiškinant svarbius akcentus ir jų priežastis.',set:{shown:true},next:'try'},
 {id:'watch',text:'Naujokas stebi kelis ciklus ir tada pakartoja matytą darbą.',next:'try'}]},
 try:{title:'Naujokas bando',body:'Atėjo laikas naujokui pačiam atlikti veiksmus su priežiūra.',choices:[
 {id:'explain',text:'Paprašyti atlikti darbą ir paaiškinti, ką bei kodėl tikrina.',set:{explained:true},next:'follow'},
 {id:'observe',text:'Stebėti atlikimą ir pataisyti, jei suklys.',next:'follow'}]},
 follow:{title:'Kada mažinti pagalbą?',body:'Pirmas bandymas atrodo tvarkingas. Globėjo pagrindinis darbas vis dar laukia.',choices:[
 {id:'check',text:'Sutarti kitą patikrą, pagalbos žmogų ir pagal atlikimą mažinti priežiūrą.',set:{checked:true},next:'results'},
 {id:'free',text:'Leisti tęsti, globėjas prieis išgirdęs klausimą.',next:'results'}]},
 results:{title:'Ką parodė stebėjimas?',body:'Mokymo pabaigoje patikrinote darbą.',bodyCases:[
 {when:['eq','plan','rushed'],text:'Globėjas kelis kartus nutraukė mokymą dėl savo darbo. Naujokas pakartojo veiksmus, bet nepaaiškino etiketės neatitikties patikros. Pamainos kiekis beveik pasiektas.'},
 {when:['or',['eq','prepared',false],['eq','shown',false],['eq','explained',false],['eq','checked',false]],text:'Naujokas vieną įprastą ciklą atliko teisingai. Į klausimą apie etiketės neatitiktį atsakė neužtikrintai. Vienas geras atlikimas dar nepatvirtino pasirengimo.'},
 {when:['eq','plan','deferred'],text:'Pirmą dieną naujokas dirbo tik pagalbinį darbą. Kitą sutartą pamainą atliko žymėjimą ir paaiškino etiketės patikrą. Mokymas užbaigtas vėliau, nei iš pradžių planuota.'},
 {when:['eq','checked',true],text:'Naujokas atliko darbą, paaiškino etiketės patikrą ir žino, kada kreiptis pagalbos. Mokymas pareikalavo globėjo laiko; šios pamainos kiekis mažesnis už pradinę užduotį.'}],choices:[
 {id:'read_rushed',text:'Kiekis beveik pasiektas, bet mokymą reikia tęsti ir keisti jo sąlygas.',when:['eq','plan','rushed'],set:{interpret:true},next:'end'},
 {id:'read_gap',text:'Dar reikia tikslinės praktikos ir pakartotinės pasirengimo patikros.',when:['and',['not',['eq','plan','rushed']],['or',['eq','prepared',false],['eq','shown',false],['eq','explained',false],['eq','checked',false]]],set:{interpret:true},next:'end'},
 {id:'read_balanced',text:'Mokymo rezultatas geras; jo laiką ir poveikį planui reikia įtraukti į kitus paskyrimus.',when:['and',['not',['eq','plan','rushed']],['eq','prepared',true],['eq','shown',true],['eq','explained',true],['eq','checked',true]],set:{interpret:true},next:'end'},
 {id:'quantity',text:'Svarbiausia, ar pasiektas pradinis kiekis. Pagal jį vertinu sprendimą.',next:'end'},
 {id:'done',text:'Vienas teisingas ciklas pakankamas. Mokymą laikau baigtu.',next:'end'}]},
 end:{title:'Bandymo aptarimas',body:'Sprendimų eiga užbaigta.',choices:[],terminal:true}
 }
};
