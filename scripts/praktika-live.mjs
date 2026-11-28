import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const {chromium}=createRequire(new URL('../workers/praktika/package.json',import.meta.url))('playwright');
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:390,height:844}});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
await fs.mkdir('live-screenshots',{recursive:true});
let signedIn=false;
try{
 await page.goto('https://2rasi.com/praktika/',{waitUntil:'networkidle'});
 await page.getByRole('button',{name:'Pradėti situaciją',exact:true}).waitFor();
 await page.screenshot({path:'live-screenshots/01-production-mobile.png',fullPage:true});
 const cdp=await context.newCDPSession(page);
 await cdp.send('WebAuthn.enable');
 await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
 await page.getByRole('button',{name:'Mano paskyra',exact:true}).first().click();
 await page.getByLabel('Vardas arba slapyvardis').fill('Automatinė platformos patikra');
 await page.getByRole('button',{name:'Sukurti paskyrą su prieigos raktu',exact:true}).click();
 await page.getByRole('button',{name:'Pridėti atsarginį prieigos raktą',exact:true}).waitFor({timeout:30000});signedIn=true;
 await page.getByRole('button',{name:'Mokymosi kelias',exact:true}).first().click();
 await page.getByRole('button',{name:'Pradėti situaciją',exact:true}).click();
 const labels=[
 'Pakviečiu globėją trumpam pasikalbėti atskirai.',
 'Patikrinu, ar mokymui buvo pakeista darbo užduotis.',
 'Pasitikrinu, ką naujokas jau moka ir kur jam reikia pagalbos.',
 'Suderinu šiandienos darbo ir mokymo planą.',
 'Atlaisvinu globėjui pusvalandį ir pranešu planavimui, kaip tai paveiks kiekį.',
 'Pateikiu likusio darbo įvertį ir suderinu, ką perduodame kitai pamainai.',
 'Pasitikrinti, ką naujokas žino, ir susitarti, ko šiandien mokysis.',
 'Rodyti po žingsnį, atskirai paaiškinant svarbius akcentus ir jų priežastis.',
 'Paprašyti atlikti darbą ir paaiškinti, ką bei kodėl tikrina.',
 'Sutarti kitą patikrą, pagalbos žmogų ir pagal atlikimą mažinti priežiūrą.',
 'Mokymo rezultatas geras; jo laiką ir poveikį planui reikia įtraukti į kitus paskyrimus.'
 ];
 for(let i=0;i<labels.length;i++){await page.getByRole('button',{name:labels[i],exact:true}).click();await page.screenshot({path:'live-screenshots/step-'+String(i+1).padStart(2,'0')+'.png',fullPage:true});}
 await page.getByRole('button',{name:'Išsaugoti į paskyrą',exact:true}).click();
 await page.getByText('Bandymas išsaugotas. Atverk mokymosi kelią.',{exact:true}).waitFor({timeout:30000});
 await page.getByRole('button',{name:'Mokymosi kelias',exact:true}).first().click();
 if(await page.getByRole('button',{name:'Pradėti situaciją',exact:true}).count()!==2)throw Error('Production level unlock failed');
 await page.screenshot({path:'live-screenshots/02-production-unlocked.png',fullPage:true});
 await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:'live-screenshots/03-production-desktop.png',fullPage:true});
 if(errors.length)throw Error('Browser errors: '+errors.join('; '));
 console.log('PASS production: actual 2rasi.com assets, passkey signup, persisted attempt, level unlock.');
}finally{
 if(signedIn){await page.getByRole('button',{name:'Mano paskyra',exact:true}).first().click();page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Ištrinti paskyrą ir jos pažangą',exact:true}).click();await page.getByText('Paskyra ištrinta. Vietinius bandymus gali ištrinti mokymosi kelyje.',{exact:true}).waitFor({timeout:20000});}
 await browser.close();
}
