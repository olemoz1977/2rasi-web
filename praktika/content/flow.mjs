export default {
 id:'packing-flow',version:'1.0.0',level:2,title:'Linija laukia pakavimo',minutes:'8–12',topic:'Proceso gerinimas',method:'pdca',start:'opening',
 initial:{facts:false,people:false,hypothesis:false,plan:'',baseline:false,test:false,measure:false,interpret:false,standard:false,unsafe:false},
 required:['facts','hypothesis','test','measurement','interpretation','stability'],
 criteria:[
 {id:'facts',label:'Proceso stebėjimas',when:['and',['eq','facts',true],['eq','people',true]],success:'Sujungei stebėjimą ir darbuotojų paaiškinimą.',improve:'Reikia patikrinti patį procesą ir paklausti jame dirbančių žmonių.'},
 {id:'hypothesis',label:'Tikrinama priežastis',when:['eq','hypothesis',true],success:'Pasirinkai patikrinamą darbo organizavimo hipotezę.',improve:'Priežastį verta tikrinti prieš darant nuolatinį pakeitimą.'},
 {id:'test',label:'Ribotas bandymas',when:['eq','test',true],success:'Pokytį išbandei ribotai, palikdamas galimybę grįžti.',improve:'Prieš nuolatinį pakeitimą reikia mažo kontroliuojamo bandymo.'},
 {id:'measurement',label:'Palyginami duomenys',when:['and',['eq','baseline',true],['eq','measure',true]],success:'Numatei pradinį palyginimą, laukimo ir kokybės patikrą.',improve:'Be pradinio palyginimo ar kokybės patikros poveikį lengva įvertinti klaidingai.'},
 {id:'interpretation',label:'Išvada pagal rezultatą',when:['eq','interpret',true],success:'Atpažinai, ką duomenys leidžia ir ko dar neleidžia teigti.',improve:'Išvada turi apimti srautą, kokybę ir palyginimo ribas.'},
 {id:'stability',label:'Pokyčio įtvirtinimas',when:['eq','standard',true],success:'Numatei atsakomybes, tęstinę patikrą ir aiškų darbų perdavimą.',improve:'Vienas pagerėjimas dar neužtikrina, kad pokytis išliks.'}],
 outcomes:[{when:['eq','plan','speed'],text:'Trumpu bandymu linijos greitis padidintas, bet pakavimo eilė augo. Išvežimui paruošto kiekio padaugėjo mažai. Priežasties šis pakeitimas nepašalino.'},{when:['eq','test',true],text:'Mažo bandymo metu sumažėjo linijos laukimas. Tai signalas tęsti patikrą su panašiomis sąlygomis, o ne įrodymas visai produkcijai.'},{text:'Sprendimas priimtas neatlikus palyginamo bandymo. Jo veiksmingumas dar nepatvirtintas.'}],
 nodes:{
 opening:{title:'Greitis yra, rezultato trūksta',body:'Išgalvota darbo vieta: linija kelis kartus per valandą sustoja, nes pakavime kaupiasi gaminiai. Gedimo žymų nėra. Gali trumpam keisti komandos darbų paskirstymą pagal turimas kompetencijas, bet negali keisti įrangos saugos nustatymų ar pasamdyti papildomo darbuotojo.',choices:[
 {id:'observe',text:'Stebiu kelis ciklus ir fiksuoju, kada linija laukia.',set:{facts:true},next:'people'},
 {id:'ask',text:'Kartu su operatoriumi ir pakuotoju pereinu jų darbo eigą.',set:{people:true},next:'facts'},
 {id:'speed',text:'Pirmiausia išbandau didesnį linijos tempą.',set:{plan:'speed'},next:'hypothesis'}]},
 facts:{title:'Kur atsiranda laukimas?',body:'Per stebėtą laiką pakuotojas kelis kartus nuėjo pasiimti medžiagų. Tuo metu gaminiai kaupėsi. Įrenginio greitis pats savaime pakavimo neužbaigė.',choices:[{id:'inspect',text:'Užfiksuoju ciklus ir laukimo vietas.',set:{facts:true},next:'hypothesis'}]},
 people:{title:'Ką sako komanda?',body:'Pakuotojas: „Kol atsinešu dėžes ir etiketes, susikaupia eilė.“ Operatorius pastebi, kad medžiagų papildymas neturi aiškaus atsakingo žmogaus.',choices:[
 {id:'join',text:'Patikrinu medžiagų papildymą darbo vietoje.',set:{people:true,facts:true},next:'hypothesis'},
 {id:'record',text:'Užfiksuoju paaiškinimą ir renkuosi bandymą.',set:{people:true},next:'hypothesis'}]},
 hypothesis:{title:'Ką tikrinsi?',body:'Pasirink pirmą tikrinamą priežastį.',choices:[
 {id:'supply',text:'Pakavimas stringa, kai pakuotojas pats papildo medžiagas.',set:{hypothesis:true,plan:'supply'},next:'baseline'},
 {id:'pace',text:'Linijai reikia didesnio tempo, kad atsirastų rezervas.',set:{plan:'speed'},next:'baseline'},
 {id:'person',text:'Pirmiausia pakeičiu pakuotoją kitu darbuotoju.',set:{plan:'replace'},next:'baseline'}]},
 baseline:{title:'Su kuo palyginsi?',body:'Skirtingų gaminių pakavimo trukmė nevienoda. Vien bendras pamainos kiekis gali klaidinti.',choices:[
 {id:'baseline',text:'Palyginimui imu tą patį gaminį, laukimo laiką ir kokybės rezultatą.',set:{baseline:true},next:'trial'},
 {id:'yesterday',text:'Palyginimui imu vakarykštės pamainos bendrą kiekį.',next:'trial'}]},
 trial:{title:'Kaip išbandysi?',body:'Mažam bandymui galima perskirstyti medžiagų papildymą vienai užduočiai. Nuolatinio papildomo žmogaus nėra.',bodyCases:[{when:['eq','plan','speed'],text:'Didesnį tempą galima trumpai išbandyti tik įprastų patvirtintų darbo ribų viduje. Saugos nustatymai neliečiami.'},{when:['eq','plan','replace'],text:'Galima trumpam pakeisti pakuotoją tinkamai pasirengusiu kolega, tačiau kitas darbas liks laukti.'}],choices:[
 {id:'small',text:'Vienai užduočiai išbandau pasirinktą pakeitimą ir stebiu poveikį abiem darbo vietoms.',set:{test:true},next:'measure'},
 {id:'permanent',text:'Iškart pakeičiu paskirstymą visai pamainai.',next:'measure'}]},
 measure:{title:'Ką matuosi?',body:'Srauto pakeitimas gali perkelti laukimą į kitą vietą.',choices:[
 {id:'balanced',text:'Tikrinu linijos laukimą, paruoštą kiekį, kokybę ir medžiagų papildytojo darbo apkrovą.',set:{measure:true},next:'results'},
 {id:'output',text:'Tikrinu tik linijos greitį ir pagamintą kiekį.',next:'results'}]},
 results:{title:'Bandymo duomenys',body:'Bandymas užbaigtas.',bodyCases:[
 {when:['eq','plan','speed'],text:'Linija trumpam dirbo greičiau. Pakavimo eilė augo, paruošto kiekio beveik nepadaugėjo. Laukimas persikėlė į pakavimą.'},
 {when:['eq','baseline',false],text:'Bendras kiekis padidėjo, tačiau bandymo metu gamintas kitas gaminys. Neaišku, kiek pokyčio lėmė darbo paskirstymas.'},
 {when:['eq','measure',false],text:'Linijos laukimas sumažėjo. Kokybė ir papildytojo apkrova neužfiksuotos, todėl visas poveikis dar nežinomas.'},
 {when:['eq','test',true],text:'Su tuo pačiu gaminiu laukimo mažiau, paruošto kiekio daugiau. Kokybė nepablogėjo, papildytojas savo užduotį atliko. Tai vienas ribotas bandymas.'}],choices:[
 {id:'reject_speed',text:'Didesnis greitis nepašalino pakavimo kliūties. Grįžtu prie darbo eigos.',when:['eq','plan','speed'],set:{interpret:true},next:'standard'},
 {id:'uncertain',text:'Dar trūksta palyginamų duomenų arba kokybės ir apkrovos patikros.',when:['and',['not',['eq','plan','speed']],['or',['eq','baseline',false],['eq','measure',false],['eq','test',false]]],set:{interpret:true},next:'standard'},
 {id:'continue',text:'Bandymas teikia pagrindą pakartoti patikrą ir aiškiai sutarti darbo būdą.',when:['and',['not',['eq','plan','speed']],['eq','baseline',true],['eq','measure',true],['eq','test',true]],set:{interpret:true},next:'standard'},
 {id:'win',text:'Kiekis padidėjo, todėl sprendimą laikau patvirtintu visiems gaminiams.',next:'standard'}]},
 standard:{title:'Kas toliau?',body:'Pamainos keičiasi. Be aiškaus perdavimo komanda gali grįžti prie ankstesnio paskirstymo.',choices:[
 {id:'stabilize',text:'Sutariu atsakomybes, perduodu darbo būdą kitai pamainai ir numatau pakartotinę patikrą.',set:{standard:true},next:'end'},
 {id:'announce',text:'Pranešu, kad nuo šiol dirbame naujai, ir pereinu prie kito klausimo.',next:'end'}]},
 end:{title:'Bandymo aptarimas',body:'Sprendimų eiga užbaigta.',choices:[],terminal:true}
 }
};
