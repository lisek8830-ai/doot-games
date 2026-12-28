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
function makeRounds(mode,players,count){
 let pool;
 if(mode==="quiz")pool=QUIZ.map(([category,prompt,options,correct])=>{const indexes=shuffle(options.map((_,i)=>i));return {category,prompt,options:indexes.map(i=>options[i]),correct:indexes.indexOf(correct)}});
 if(mode==="estimate")pool=ESTIMATE.map(([prompt,correct,unit])=>({category:"Szacowanie",prompt,correct,unit,options:[]}));
 if(mode==="choice")pool=CHOICE.map(([prompt,options])=>({category:"Głosowanie",prompt,options:options.slice()}));
 if(mode==="who")pool=WHO.map(prompt=>({category:"Głosowanie na znajomych",prompt,options:players.map(p=>p.name)}));
 return shuffle(pool).slice(0,count);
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
 s.result={right,counts,winners,answers:entries.map(([id,value])=>({id,value}))};s.phase="reveal";s.deadline=0;s.rev++;
}
function snapshot(s,who){
 const p=who.player,q=s.rounds[s.index],active=["question","reveal"].includes(s.phase)&&q;
 return {code:s.code,rev:s.rev,phase:s.phase,mode:s.mode,game:s.mode?GAMES[s.mode]:null,games:GAMES,index:s.index,total:s.rounds.length,deadline:s.deadline,roundId:s.roundId||null,serverNow:Date.now(),players:s.players.map(({id,name,score,bot})=>({id,name,score,bot:!!bot})),answered:Object.keys(s.answers).length,me:p?{id:p.id,name:p.name,score:p.score,answer:Object.prototype.hasOwnProperty.call(s.answers,p.id)?s.answers[p.id]:null}:null,role:who.host?(who.player?"solo":"host"):"player",question:active?{category:q.category,prompt:q.prompt,options:q.options,unit:q.unit||""}:null,result:s.phase==="reveal"?s.result:null};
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
    const count=[5,8,10].includes(b.count)?b.count:5;
    s.mode=b.mode;s.seconds=[20,30,45,60].includes(b.seconds)?b.seconds:30;s.rounds=makeRounds(b.mode,s.players,count);s.index=0;beginRound(s);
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
