{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let DECKS=[],CARDS={},combos={},col=null,store='local',loaded=false,playT=null,delArm=null,busy=false;
const dirty=new Set(),timers={};
const S={deck:null,combo:null,cur:0,tab:'main',q:'',place:null};
const MZ=['m1','m2','m3','m4','m5'],EMZ=['emzL','emzR'],SZ=['s1','s2','s3','s4','s5'],MON=[...MZ,...EMZ],SLOTS=[...MZ,...EMZ,...SZ,'fz'];
const ZL={hand:'Hand',deck:'Deck',extra:'Extra Deck',gy:'Friedhof',ban:'Verbannt',fz:'Feldzauberzone',emzL:'Extra-Monsterzone L',emzR:'Extra-Monsterzone R',opp:'Gegner'};
MZ.forEach((z,i)=>ZL[z]='Monsterzone '+(i+1));SZ.forEach((z,i)=>ZL[z]='Zauber/Falle '+(i+1));
const SHORT={hand:'Hand',deck:'Deck',extra:'Extra',gy:'Friedhof',ban:'Verbannt',fz:'Feld',emzL:'EMZ',emzR:'EMZ'};
const LAYOUT=[[0,0,'emzL',0,'emzR',0,'ban'],['fz','m1','m2','m3','m4','m5','gy'],['extra','s1','s2','s3','s4','s5','deck']];
const SECN={main:'Main',extra:'Extra',side:'Side'};
const PHASES=['Draw Phase','Standby Phase','Main Phase 1','Battle Phase','Main Phase 2','End Phase'];

/* card facts (from the card texts) */
const info=n=>CARDS[n]||{};
const frame=n=>(info(n).frameType||'effect').replace('_pendulum','');
const desc=n=>info(n).desc||'';
const isST=n=>/Spell|Trap/.test(info(n).type||'');
const isSpell=n=>info(n).type==='Spell Card';
const isTrapC=n=>info(n).type==='Trap Card';
const isField=n=>isSpell(n)&&info(n).race==='Field';
const isEx=n=>['fusion','synchro','xyz','link'].includes(frame(n));
const lv=n=>info(n).level||0,attr=n=>info(n).attribute||'',race=n=>info(n).race||'';
const isMon=n=>!!n&&!isST(n);
const isTuner=n=>/Tuner/.test(info(n).type||'');
const isNormalMon=n=>isMon(n)&&/Normal/.test(info(n).type||'');
const isEffMon=n=>isMon(n)&&!isNormalMon(n);
const isFusion=n=>frame(n)==='fusion',isSynchro=n=>frame(n)==='synchro',isLink=n=>frame(n)==='link',isRitual=n=>frame(n)==='ritual';
const nm=(n,a)=>n.toLowerCase().includes(a.toLowerCase());
const ment=(n,x)=>desc(n).includes('"'+x+'"');
const matLine=n=>desc(n).split('\n')[0];
const BEWD='Blue-Eyes White Dragon',isBEWD=n=>n===BEWD;
const BE=n=>nm(n,'Blue-Eyes')||desc(n).includes('treated as a "Blue-Eyes" card');
const SH=n=>nm(n,'shaddoll'),INF=n=>nm(n,'Infernoid'),DRACO=n=>nm(n,'Dracotail'),PRIM=n=>nm(n,'Primite');
const VOIDST=n=>isST(n)&&n.startsWith('Void ');
const L1LT=n=>isTuner(n)&&lv(n)===1&&attr(n)==='LIGHT';
const stays=n=>['Continuous','Field','Equip'].includes(race(n));
const ctype=n=>isSpell(n)?'Zauber':isTrapC(n)?'Falle':'Monster';
const stat=n=>{const c=info(n);if(isST(n))return c.race==='Normal'?'':c.race;if(c.linkval)return 'Link-'+c.linkval;return c.level?('★'+c.level):''};
const ctrl=(z,n)=>MON.some(s=>z[s]&&!z[s].fd&&z[s].n===n);
const myMons=z=>MON.filter(s=>z[s]);
const noCards=z=>SLOTS.every(s=>!z[s]);

/* effect definitions, written from each card's text.
   at: where you can activate it (hand/field/gy/ban; act = activate the Spell/Trap card)
   trig: asked automatically after an event (sum/flip/gy/ban/added/trib, other = event of another card)
   opt: 1 = this effect once per turn, card = only 1 effect of this card per turn, s = once per turn per copy
   cost / ops: what happens; pick = choose cards, self = this card moves */
const P=(pick,from,f,to,o={})=>({pick,from,f,to,...o});
const SELF=(self,o={})=>({self,...o});
const FUS=o=>({fusion:o});
const MAYBE=(maybe,ops)=>({maybe,ops});
const DISCARD1=P('1 Karte abwerfen',['hand'],null,'gy',{act:'Abwerfen'});
const SH_ST_GY=[{l:'„Shaddoll“-Zauber/Falle aus dem Friedhof auf die Hand',trig:{gy:'any'},ops:[P('„Shaddoll“-Zauber/Falle in deinem Friedhof',['gy'],n=>isST(n)&&SH(n),'hand')]}];
const INF_PROC=(k,from)=>({l:`Spezialbeschwören (${k} „Infernoid“ verbannen)`,at:from,proc:true,cond:'nur wenn die Stufen deiner Effektmonster zusammen 8 oder weniger sind',cost:[P(`${k} „Infernoid“-Monster aus Hand oder Friedhof verbannen`,['hand','gy'],(n,z,ctx,c,src)=>isMon(n)&&INF(n),'ban',{n:k,notSelf:true})],ops:[SELF('ss')]});
const INF_TRIB={l:'1 Monster tributen: 1 Karte im gegnerischen Friedhof verbannen',at:['field'],opt:'s',cost:[P('1 Monster tributen',['field'],isMon,'gy',{act:'Tribut'})],ops:[]};
const EFFECTS={
 'Blue-Eyes White Dragon, the White Phantom Beast':[
  {l:'Zeigen: sich selbst spezialbeschwören',at:['hand'],trig:{added:true},opt:1,cond:'wenn aus dem Deck auf die Hand genommen oder ein eigenes Monster durch Kampf zerstört wurde',ops:[SELF('ss')]},
  {l:'Alle Monster des Gegners zerstören',trig:{sum:['Special'],from:['hand','deck']},opt:1,note:'Danach greifen nur „Blue-Eyes“ direkt an.',ops:[]},
  {l:'1 Karte abwerfen: Effekt negieren, der ihn als Ziel nimmt',at:['field'],cost:[DISCARD1],ops:[]}],
 'Deep-Eyes White Dragon, the Blue Abyss':[
  {l:'Abwerfen: Level-1-LIGHT-Tuner suchen',at:['hand'],opt:1,cost:[SELF('gy',{act:'Abwerfen'})],ops:[P('Level-1-LIGHT-Tuner',['deck'],L1LT,'hand')]},
  {l:'Spezialbeschwören (BEWD/„Blue-Eyes“-Ritual in den Friedhof)',at:[],trig:{other:{ev:'gy',f:n=>isBEWD(n)||(isRitual(n)&&BE(n))},in:['hand','gy']},opt:1,note:'ATK wird die des Ziels; wird verbannt, wenn er das Feld verlässt.',ops:[P('Ziel: das Monster im Friedhof',['gy'],n=>isBEWD(n)||(isRitual(n)&&BE(n)),'target'),SELF('ss')]}],
 'Sage with Eyes of Blue':[
  {l:'Level-1-LIGHT-Tuner suchen',trig:{sum:['Normal']},ops:[P('Level-1-LIGHT-Tuner',['deck'],L1LT,'hand',{except:['Sage with Eyes of Blue']})]},
  {l:'Abwerfen: eigenes Effektmonster in den Friedhof, „Blue-Eyes“ aus dem Deck',at:['hand'],opt:1,cost:[SELF('gy',{act:'Abwerfen'})],ops:[P('Ziel: 1 Effektmonster, das du kontrollierst',['field'],isEffMon,'gy'),P('„Blue-Eyes“-Monster aus dem Deck',['deck'],n=>isMon(n)&&BE(n),'ss')]}],
 'Maiden of White':[
  {l:'In den Friedhof: „True Light“ offen platzieren',at:['hand','field'],opt:1,cost:[SELF('gy')],ops:[P('„True Light“',['hand','deck','gy'],n=>n==='True Light','stz')]},
  {l:'Sich selbst spezialbeschwören (BEWD wurde spezialbeschworen)',at:[],trig:{other:{ev:'ss',f:isBEWD},in:['gy']},opt:1,ops:[SELF('ss')]},
  {l:'BEWD oder Level-1-LIGHT-Tuner aus dem Friedhof (wenn sie Ziel wird)',at:['field'],opt:1,ops:[P('BEWD oder Level-1-LIGHT-Tuner',['gy'],n=>isBEWD(n)||L1LT(n),'ss')]}],
 'Kaibaman the Legend':[
  {l:'3 BEWD zeigen: BEWD spezialbeschwören',trig:{sum:['Normal','Special']},opt:1,ops:[P('3× „Blue-Eyes White Dragon“ zeigen (Hand, Deck, Feld, Friedhof)',['hand','deck','field','gy'],isBEWD,'reveal',{n:3}),P('BEWD spezialbeschwören',['hand','deck','gy'],isBEWD,'ss')]},
  {l:'Verbannen: „Blue-Eyes“-Monster suchen',at:[],trig:{other:{ev:'ss',f:isBEWD},in:['gy']},opt:1,cost:[SELF('ban')],ops:[P('„Blue-Eyes“-Monster',['deck'],n=>isMon(n)&&BE(n),'hand')]}],
 'Primite Dragon Ether Beryl':[
  {l:'„Primite“-Zauber/Falle aus dem Deck setzen',trig:{sum:['Normal']},ops:[P('„Primite“-Zauber/Falle',['deck'],n=>isST(n)&&PRIM(n),'set')]},
  {l:'Tributen: Normales Monster aus dem Deck in den Friedhof',at:['field'],opt:1,cost:[SELF('gy',{act:'Tribut'})],ops:[P('Normales Monster',['deck'],isNormalMon,'gy')]},
  {l:'Zurück auf die Hand (Standby Phase)',at:['gy'],opt:1,cond:'in deiner Standby Phase, mit Normalem Monster auf Feld oder im Friedhof',ops:[SELF('hand')]}],
 'Bystial Magnamhut':[
  {l:'LIGHT/DARK im Friedhof verbannen: sich selbst spezialbeschwören',at:['hand'],opt:1,ops:[P('Ziel: 1 LIGHT- oder DARK-Monster in einem Friedhof',['gy'],n=>isMon(n)&&['LIGHT','DARK'].includes(attr(n)),'ban',{opp:true}),SELF('ss')]},
  {l:'End Phase: Drachen aus Deck oder Friedhof suchen',trig:{sum:['Special']},opt:1,note:'Die Karte kommt erst in der End Phase dieses Zuges.',ops:[P('Drachen-Monster',['deck','gy'],n=>isMon(n)&&race(n)==='Dragon','hand',{except:['Bystial Magnamhut']})]}],
 'Ash Blossom & Joyous Spring':[{l:'Abwerfen: Suchen/Deck-Beschwörung/Deck→Friedhof negieren',at:['hand'],opt:1,cost:[SELF('gy',{act:'Abwerfen'})],ops:[]}],
 'Effect Veiler':[{l:'In den Friedhof: Effekte eines gegnerischen Monsters negieren',at:['hand'],cond:'in der Main Phase des Gegners',cost:[SELF('gy')],ops:[]}],
 'Ghost Ogre & Snow Rabbit':[{l:'In den Friedhof: Karte, die ihren Effekt aktiviert, zerstören',at:['hand','field'],opt:1,cost:[SELF('gy')],ops:[]}],
 'Droll & Lock Bird':[{l:'In den Friedhof: keine Karten mehr aus dem Deck auf die Hand',at:['hand'],cond:'wenn der Gegner außerhalb der Draw Phase Karten aus dem Deck nimmt',cost:[SELF('gy')],ops:[]}],
 'Primite Lordly Lode':[
  {l:'Aktivieren: „Primite“-Karte suchen',at:['act'],opt:1,ops:[P('„Primite“-Karte',['deck'],PRIM,'hand',{except:['Primite Lordly Lode']})]},
  {l:'Normales Monster in Verteidigung spezialbeschwören',at:['field'],opt:1,note:'Danach diesen Zug keine Effekte spezialbeschworener Monster auf dem Feld.',ops:[P('Normales Monster (deklarierter Name)',['hand','deck','gy'],isNormalMon,'ss')]}],
 'Wishes for Eyes of Blue':[
  {l:'1 abwerfen: Level-1-LIGHT-Tuner + Zauber/Falle, die BEWD nennt',at:['act'],opt:1,cost:[DISCARD1],ops:[P('Level-1-LIGHT-Tuner',['deck'],L1LT,'hand',{except:['Wishes for Eyes of Blue']}),P('Zauber/Falle, die „Blue-Eyes White Dragon“ nennt',['deck'],n=>isST(n)&&ment(n,BEWD),'hand',{except:['Wishes for Eyes of Blue']})]},
  {l:'Verbannen: „Blue-Eyes“ aus dem Extra Deck an BEWD ausrüsten',at:['gy'],opt:1,cost:[SELF('ban')],ops:[P('Ziel: BEWD, den du kontrollierst',['field'],isBEWD,'target'),P('„Blue-Eyes“-Monster aus dem Extra Deck',['extra'],BE,'stz')]}],
 'Roar of the Blue-Eyed Dragons':[
  {l:'„Blue-Eyes“ aus Deck, Friedhof oder Verbannung spezialbeschwören',at:['act'],opt:'card',note:'Ohne BEWD auf dem Feld nur BEWD. Danach nur Drachen aus dem Extra Deck.',ops:[P('„Blue-Eyes“-Monster',['deck','gy','ban'],(n,z)=>isMon(n)&&BE(n)&&(isBEWD(n)||ctrl(z,BEWD)),'ss')]},
  {l:'Verbannen: Fusionsbeschwörung mit „Blue-Eyes“-Material',at:['gy'],opt:'card',cost:[SELF('ban')],ops:[FUS({mat:['hand','field'],note:'Muss ein „Blue-Eyes“-Monster enthalten.'})]}],
 'Bingo Machine, Go!!!':[{l:'3 zeigen, Gegner gibt dir 1',at:['act'],opt:'card',note:'Wähle die Karte, die der Gegner dir gibt.',ops:[P('„Blue-Eyes“-Monster oder Zauber/Falle, die BEWD/BEUD nennt',['deck'],n=>isST(n)?(ment(n,BEWD)||ment(n,'Blue-Eyes Ultimate Dragon')):BE(n),'hand',{except:['Bingo Machine, Go!!!']})]}],
 'Mausoleum of White':[
  {l:'Aktivieren (zusätzliche Normalbeschwörung für Level-1-LIGHT-Tuner)',at:['act'],ops:[]},
  {l:'Normales Monster aus Hand/Deck in den Friedhof (ATK/DEF-Bonus)',at:['field'],opt:'s',ops:[P('Ziel: 1 offenes Monster, das du kontrollierst',['field'],isMon,'target'),P('Normales Monster',['hand','deck'],isNormalMon,'gy')]},
  {l:'Verbannen: „Burst Stream of Destruction“ suchen',at:['gy'],cost:[SELF('ban')],ops:[P('„Burst Stream of Destruction“',['deck'],n=>n==='Burst Stream of Destruction','hand')]}],
 'Synchro Rumble':[
  {l:'Tuner oder Stufe-7/8-Drachen-Synchro aus dem Friedhof',at:['act'],opt:'card',note:'Danach nur Synchro-Monster aus dem Extra Deck.',ops:[P('Tuner oder Stufe-7/8-Drachen-Synchro',['gy'],n=>isTuner(n)||(isSynchro(n)&&race(n)==='Dragon'&&[7,8].includes(lv(n))),'ss')]},
  {l:'Verbannen statt Zerstörung',at:['gy'],cost:[SELF('ban')],ops:[]}],
 'Primite Drillbeam':[
  {l:'Zeigen: offene Karte negieren und verbannen',at:['act'],opt:1,ops:[P('„Primite“-Karte oder Normales Monster zeigen (entfällt mit passendem Monster)',['hand'],n=>PRIM(n)||isNormalMon(n),'reveal',{opt:true,except:['Primite Drillbeam']})]},
  {l:'Aus dem Friedhof setzen',at:['gy'],opt:1,cond:'wenn du ein „Primite“-Monster kontrollierst',ops:[SELF('set')]}],
 'Ultimate Fusion':[{l:'Fusion mit BEWD/BEUD als Material (Material ins Deck)',at:['act'],opt:'card',ops:[FUS({mon:n=>matLine(n).includes(BEWD)||matLine(n).includes('Blue-Eyes Ultimate Dragon'),mat:['hand','field','gy'],how:'deck'})]}],
 'True Light':[
  {l:'Aktivieren',at:['act'],ops:[]},
  {l:'BEWD spezialbeschwören oder BEWD-Zauber/Falle setzen',at:['field'],opt:1,ops:[{choose:[
    {l:'BEWD aus Hand oder Friedhof spezialbeschwören',ops:[P('BEWD',['hand','gy'],isBEWD,'ss')]},
    {l:'Zauber/Falle, die BEWD nennt, aus dem Deck setzen',ops:[P('Zauber/Falle mit anderem Namen als deine Karten und dein Friedhof',['deck'],(n,z)=>isST(n)&&ment(n,BEWD)&&!SLOTS.some(s=>z[s]&&z[s].n===n)&&!z.gy.some(c=>c.n===n),'set')]}]}]},
  {l:'Alle deine Monster zerstören',trig:{gy:'fromField'},mand:true,ops:[{destroy:'mine'}]}],
 'Majesty of the White Dragons':[
  {l:'Bis zu 3 BEWD zeigen: gleich viele gegnerische Karten zerstören',at:['act'],opt:1,ops:[P('BEWD zeigen (Hand, Feld, Friedhof)',['hand','field','gy'],isBEWD,'reveal',{n:[1,3]})]},
  {l:'Verbannen: Ritualbeschwörung (BEWD als Tribut)',at:['gy'],opt:1,cost:[SELF('ban')],ops:[{ritual:{trib:isBEWD,from:['hand','field']}}]}],
 'Dominus Purge':[{l:'Suchen negieren',at:['act'],handAct:true,opt:'card',cond:'aus der Hand nur, wenn der Gegner eine Karte kontrolliert; danach dauerhaft keine DARK/WATER/FIRE-Monstereffekte',ops:[]}],
 'Infinite Impermanence':[{l:'Effekte eines gegnerischen Monsters negieren',at:['act'],handAct:true,cond:'aus der Hand nur, wenn du keine Karten kontrollierst',ops:[]}],
 'Spirit with Eyes of Blue':[
  {l:'„Mausoleum of White“ auf die Hand oder in den Friedhof',trig:{sum:['Link']},opt:1,ops:[{choose:[{l:'Auf die Hand',ops:[P('„Mausoleum of White“',['deck'],n=>n==='Mausoleum of White','hand')]},{l:'In den Friedhof',ops:[P('„Mausoleum of White“',['deck'],n=>n==='Mausoleum of White','gy')]}]}]},
  {l:'Tributen: „Blue-Eyes“ aus Hand oder Friedhof spezialbeschwören',at:['field'],opt:1,cost:[SELF('gy',{act:'Tribut'})],ops:[P('„Blue-Eyes“-Monster',['hand','gy'],n=>isMon(n)&&BE(n),'ss')]}],
 'Hieratic Seal of the Heavenly Spheres':[
  {l:'1 Monster tributen: offene Karte auf die Hand',at:['field'],cond:'im Zug des Gegners, in der Extra-Monsterzone',cost:[P('1 Monster aus Hand oder Feld tributen',['hand','field'],isMon,'gy',{act:'Tribut',notSelf:true})],ops:[]},
  {l:'Drachen aus Hand oder Deck spezialbeschwören (ATK/DEF 0)',trig:{trib:true},opt:1,ops:[P('Drachen-Monster',['hand','deck'],n=>isMon(n)&&race(n)==='Dragon','ss')]}],
 'Blue-Eyes Ultimate Spirit Dragon':[
  {l:'Aktivierung auf dem Feld negieren (+1000 ATK)',at:['field'],opt:1,ops:[]},
  {l:'LIGHT-Drachen aus dem Friedhof (wenn zerstört)',at:['gy'],opt:1,ops:[P('LIGHT-Drachen-Monster',['gy'],n=>isMon(n)&&attr(n)==='LIGHT'&&race(n)==='Dragon','ss',{except:['Blue-Eyes Ultimate Spirit Dragon']})]}],
 'Cosmic Blazar Dragon':[{l:'Bis zur End Phase verbannen: negieren',at:['field'],cost:[SELF('ban')],ops:[]}],
 'Stardust Sifr Divine Dragon':[
  {l:'Monstereffekt negieren, 1 Karte zerstören',at:['field'],opt:'s',ops:[]},
  {l:'Verbannen: „Stardust“ Stufe 8 oder niedriger aus dem Friedhof',at:['gy'],cost:[SELF('ban')],ops:[P('„Stardust“-Monster',['gy'],n=>isMon(n)&&nm(n,'Stardust')&&lv(n)<=8,'ss')]}],
 'Crimson Dragon':[
  {l:'Zauber/Falle, die „Crimson Dragon“ nennt, suchen',trig:{sum:['Special']},opt:1,ops:[P('Zauber/Falle, die „Crimson Dragon“ nennt',['deck'],n=>isST(n)&&ment(n,'Crimson Dragon'),'hand')]},
  {l:'Zurück ins Extra Deck: Drachen-Synchro gleicher Stufe',at:['field'],opt:1,ops:[P('Ziel: Synchro-Monster Stufe 7+ (nicht Crimson Dragon)',['field'],n=>isSynchro(n)&&lv(n)>=7&&n!=='Crimson Dragon','target',{opp:true}),SELF('extra'),P('Drachen-Synchro gleicher Stufe',['extra'],(n,z,ctx)=>isSynchro(n)&&race(n)==='Dragon'&&(!ctx.picks.length||!info(ctx.picks.at(-1)).level||lv(n)===lv(ctx.picks.at(-1))),'ss',{kind:'Synchrobeschwörung'})]}],
 'Crimson Dragon Quetzalcoatl':[
  {l:'Drachen-Synchros aus dem Friedhof spezialbeschwören',trig:{sum:['Synchro']},opt:1,note:'So viele wie möglich; danach diesen Zug keine Spezialbeschwörungen.',ops:[P('Drachen-Synchro-Monster',['gy'],n=>isSynchro(n)&&race(n)==='Dragon','ss',{n:[0,5]})]},
  {l:'Anderen Drachen-Synchro ins Extra Deck: Monstereffekt negieren',at:['field'],opt:1,ops:[P('1 anderes Drachen-Synchro-Monster',['field'],n=>isSynchro(n)&&race(n)==='Dragon'&&n!=='Crimson Dragon Quetzalcoatl','extra')]}],
 'Psychic End Punisher':[{l:'1000 LP: eigenes Monster und gegnerische Karte verbannen',at:['field'],opt:'s',cost:[{lp:-1000}],ops:[P('1 Monster, das du kontrollierst',['field'],isMon,'ban')]}],
 'Blue-Eyes Spirit Dragon':[
  {l:'Effekt im Friedhof negieren',at:['field'],opt:'s',ops:[]},
  {l:'Tributen: LIGHT-Drachen-Synchro aus dem Extra Deck',at:['field'],cond:'nur wenn er synchrobeschworen wurde',cost:[SELF('gy',{act:'Tribut'})],note:'Wird in der End Phase zerstört.',ops:[P('LIGHT-Drachen-Synchro',['extra'],n=>isSynchro(n)&&attr(n)==='LIGHT'&&race(n)==='Dragon','ss',{except:['Blue-Eyes Spirit Dragon']})]}],
 'Lightstorm Dragon':[
  {l:'Zauber/Fallen zerstören',trig:{sum:['Special']},opt:1,ops:[]},
  {l:'Zauber/Falle aus dem Friedhof setzen (wenn zerstört)',at:['gy'],opt:1,ops:[P('Zauber/Falle im Friedhof',['gy'],isST,'set')]}],
 'Dragon Master Magia':[
  {l:'Aktivierung negieren und zerstören',at:['field'],ops:[]},
  {l:'„Blue-Eyes“ oder Chaos-Ritual aus Extra Deck/Friedhof (wenn durch Gegner entfernt)',at:['gy','ban'],ops:[P('„Blue-Eyes“- oder „Chaos“-Ritualmonster',['extra','gy'],n=>isMon(n)&&(BE(n)||(isRitual(n)&&nm(n,'Chaos'))),'ss')]}],
 'Black Rose Moonlight Dragon':[{l:'Spezialbeschworenes gegnerisches Monster auf die Hand',trig:{sum:['Special']},opt:1,ops:[]}],
 'Neo Kaiser Sea Horse':[
  {l:'Aus der Hand spezialbeschwören',at:['hand'],opt:1,req:z=>ctrl(z,BEWD),cond:'wenn du „Blue-Eyes White Dragon“ kontrollierst',ops:[SELF('ss')]},
  {l:'Stufe eines LIGHT-Tuners um 1 ändern',at:['field'],opt:1,ops:[P('Ziel: LIGHT-Tuner, den du kontrollierst',['field'],n=>isTuner(n)&&attr(n)==='LIGHT','target')]},
  {l:'„Blue-Eyes“ oder BEWD-nennendes Monster aus dem Deck in den Friedhof',trig:{gy:'fromField'},opt:1,ops:[P('„Blue-Eyes“-Monster oder Monster, das BEWD nennt',['deck'],n=>isMon(n)&&(BE(n)||ment(n,BEWD)),'gy',{except:['Neo Kaiser Sea Horse']})]}],
 'Mulcharmy Fuwalos':[{l:'Abwerfen: Effekte anwenden (ziehen bei Gegner-Beschwörungen)',at:['hand'],req:noCards,cond:'wenn du keine Karten kontrollierst',cost:[SELF('gy',{act:'Abwerfen'})],ops:[]}],
 'Nibiru, the Primal Being':[{l:'Alle Monster tributen, sich selbst spezialbeschwören',at:['hand'],opt:1,cond:'nachdem der Gegner 5+ Monster beschworen hat',note:'Der Gegner bekommt einen Primal Being Token.',ops:[{tributeAll:true},SELF('ss')]}],
 'Lightning Storm':[{l:'Angriffsmonster oder Zauber/Fallen des Gegners zerstören',at:['act'],opt:'card',cond:'wenn du keine offenen Karten kontrollierst',ops:[]}],
 'Destined Rivals':[{l:'Effekte aller gegnerischen Monster negieren',at:['act'],opt:'card',req:z=>ctrl(z,BEWD),cond:'wenn du BEWD kontrollierst',ops:[]}],
 'Shaddoll Squamata':[
  {l:'FLIP: 1 Monster zerstören',trig:{flip:true},opt:'card',ops:[]},
  {l:'„Shaddoll“-Karte aus dem Deck in den Friedhof',trig:{gy:'effect'},opt:'card',ops:[P('„Shaddoll“-Karte',['deck'],SH,'gy',{except:['Shaddoll Squamata']})]}],
 'Tohushaddoll Grysta':[
  {l:'FLIP: FLIP-Effekt eines „Shaddoll“ im Friedhof anwenden',trig:{flip:true},opt:'card',ops:[P('Ziel: Nicht-Fels-„Shaddoll“-Monster im Friedhof',['gy'],n=>isMon(n)&&SH(n)&&race(n)!=='Rock','target'),{applyFlip:true}]},
  {l:'„Shaddoll“-Fusion (Material verbannen)',trig:{gy:'effect'},opt:'card',note:'Diesen Zug nur „Shaddoll“ aus dem Extra Deck.',ops:[FUS({mon:SH,mat:['hand','field','gy'],how:'ban'})]}],
 'Shaddoll Beast':[
  {l:'FLIP: 2 ziehen, 1 abwerfen',trig:{flip:true},opt:'card',ops:[{draw:2},DISCARD1]},
  {l:'1 Karte ziehen',trig:{gy:'effect'},opt:'card',ops:[{draw:1}]}],
 'Shaddoll Dragon':[
  {l:'FLIP: gegnerische Karte auf die Hand',trig:{flip:true},opt:'card',ops:[]},
  {l:'1 Zauber/Falle auf dem Feld zerstören',trig:{gy:'effect'},opt:'card',ops:[]}],
 'Shaddoll Hedgehog':[
  {l:'FLIP: „Shaddoll“-Zauber/Falle suchen',trig:{flip:true},opt:'card',ops:[P('„Shaddoll“-Zauber/Falle',['deck'],n=>isST(n)&&SH(n),'hand')]},
  {l:'„Shaddoll“-Monster suchen',trig:{gy:'effect'},opt:'card',ops:[P('„Shaddoll“-Monster',['deck'],n=>isMon(n)&&SH(n),'hand',{except:['Shaddoll Hedgehog']})]}],
 'Shaddoll Falco':[
  {l:'FLIP: „Shaddoll“ aus dem Friedhof verdeckt beschwören',trig:{flip:true},opt:'card',ops:[P('„Shaddoll“-Monster im Friedhof',['gy'],n=>isMon(n)&&SH(n),'ss',{except:['Shaddoll Falco'],pos:'fd'})]},
  {l:'Sich selbst verdeckt spezialbeschwören',trig:{gy:'effect'},opt:'card',ops:[SELF('ss',{pos:'fd'})]}],
 'Reeshaddoll Wendi':[
  {l:'FLIP: „Shaddoll“ aus dem Deck spezialbeschwören',trig:{flip:true},opt:'card',ops:[P('„Shaddoll“-Monster',['deck'],n=>isMon(n)&&SH(n),'ss',{except:['Reeshaddoll Wendi'],pos:'any'})]},
  {l:'„Shaddoll“ aus dem Deck verdeckt spezialbeschwören',trig:{gy:'effect'},opt:'card',ops:[P('„Shaddoll“-Monster',['deck'],n=>isMon(n)&&SH(n),'ss',{except:['Reeshaddoll Wendi'],pos:'fd'})]}],
 'Naelshaddoll Ariel':[
  {l:'FLIP: verbanntes „Shaddoll“ spezialbeschwören',trig:{flip:true},opt:'card',ops:[P('Verbanntes „Shaddoll“-Monster',['ban'],n=>isMon(n)&&SH(n),'ss',{pos:'any'})]},
  {l:'Bis zu 3 Karten in Friedhöfen verbannen',trig:{gy:'effect'},opt:'card',ops:[P('Bis zu 3 Karten im Friedhof',['gy'],null,'ban',{n:[0,3],opp:true,notSelf:true})]}],
 'Mathematician':[
  {l:'Monster Stufe 4 oder niedriger aus dem Deck in den Friedhof',trig:{sum:['Normal']},ops:[P('Monster Stufe 4 oder niedriger',['deck'],n=>isMon(n)&&lv(n)<=4,'gy')]},
  {l:'1 Karte ziehen (durch Kampf zerstört)',at:['gy'],ops:[{draw:1}]}],
 'Dracotail Lukias':[
  {l:'„Dracotail“-Monster suchen',trig:{sum:['Normal','Special']},opt:1,ops:[P('„Dracotail“-Monster',['deck'],n=>isMon(n)&&DRACO(n),'hand',{except:['Dracotail Lukias']})]},
  {l:'„Dracotail“-Zauber/Falle setzen',trig:{gy:'fusionMat'},opt:1,ops:[P('„Dracotail“-Zauber/Falle',['deck'],n=>isST(n)&&DRACO(n),'set')]}],
 'Dracotail Faimena':[
  {l:'Abwerfen: Fusion (Drache oder Hexer)',at:['hand'],opt:1,cond:'in der Main Phase',cost:[SELF('gy',{act:'Abwerfen'})],ops:[FUS({mon:n=>['Dragon','Spellcaster'].includes(race(n)),mat:['hand','field']})]},
  {l:'„Dracotail“-Zauber/Falle setzen',trig:{gy:'fusionMat'},opt:1,ops:[P('„Dracotail“-Zauber/Falle',['deck'],n=>isST(n)&&DRACO(n),'set')]}],
 'Shaddoll Fusion':[{l:'„Shaddoll“-Fusion (Hand/Feld)',at:['act'],opt:'card',ops:[FUS({mon:SH,mat:['hand','field'],deck:'Deck-Material nur, wenn der Gegner ein aus dem Extra Deck beschworenes Monster kontrolliert'})]}],
 'Lev Shaddoll Fusion':[
  {l:'Aktivieren: Fusionsmonster aus dem Extra Deck in den Friedhof',at:['act'],opt:1,note:'Diesen Zug nur „Shaddoll“ aus dem Extra Deck.',ops:[P('1 Fusionsmonster',['extra'],isFusion,'gy')]},
  {l:'Fusionsmonster tributen: „Shaddoll“-Fusion anderer Eigenschaft',at:['field'],opt:1,note:'ATK wird 0. Gilt als Fusionsbeschwörung.',cost:[P('1 Fusionsmonster tributen',['field'],isFusion,'gy',{act:'Tribut'})],ops:[P('„Shaddoll“-Fusionsmonster mit anderer Eigenschaft',['extra'],(n,z,ctx)=>isFusion(n)&&SH(n)&&attr(n)!==attr(ctx.picks.at(-1)),'ss',{kind:'Fusionsbeschwörung'})]}],
 'Void Unleashing':[
  {l:'„Shaddoll“ zeigen: 2 „Shaddoll“ anderer Kartentypen suchen, 1 abwerfen',at:['act'],opt:1,ops:[P('„Shaddoll“-Karte aus der Hand zeigen',['hand'],SH,'reveal',{distinct:'type'}),P('1. „Shaddoll“-Karte (anderer Kartentyp)',['deck'],SH,'hand',{distinct:'type'}),P('2. „Shaddoll“-Karte (anderer Kartentyp)',['deck'],SH,'hand',{distinct:'type'}),DISCARD1]},
  {l:'Verbannen: „Infernoid“ aus Deck oder Friedhof',at:['gy'],opt:1,cost:[SELF('ban')],ops:[P('„Infernoid“-Monster',['deck','gy'],n=>isMon(n)&&INF(n),'hand')]}],
 'Foolish Burial':[{l:'1 Monster aus dem Deck in den Friedhof',at:['act'],ops:[P('1 Monster',['deck'],isMon,'gy')]}],
 'Ketu Dracotail':[{l:'„Dracotail“-Monster suchen, dann Fusion möglich',at:['act'],opt:'card',ops:[P('„Dracotail“-Monster',['deck'],n=>isMon(n)&&DRACO(n),'hand'),MAYBE('Kontrolliert der Gegner ein Monster und willst du fusionsbeschwören?',[FUS({mon:n=>['Dragon','Spellcaster'].includes(race(n)),mat:['hand','field']})])]}],
 'Super Polymerization':[{l:'1 abwerfen: Fusion mit Monstern beider Seiten',at:['act'],cost:[DISCARD1],note:'Keine Reaktionen auf die Aktivierung.',ops:[FUS({mat:['field'],opp:true})]}],
 'Resh Shaddoll Incarnation':[
  {l:'„Shaddoll“ aus dem Friedhof spezialbeschwören',at:['act'],opt:'card',ops:[P('„Shaddoll“-Monster im Friedhof',['gy'],n=>isMon(n)&&SH(n),'ss',{pos:'any'})]},
  {l:'Mit 1 „Shaddoll“ verbannen: Monster auf- oder zudecken',at:['gy'],opt:'card',cost:[SELF('ban'),P('1 „Shaddoll“-Karte aus dem Friedhof verbannen',['gy'],SH,'ban')],ops:[{choose:[{l:'Verdecktes Monster offen in Verteidigung',ops:[P('Verdecktes Monster',['field'],(n,z,ctx,c)=>c.fd,'flipUp')]},{l:'Offenes Monster verdeckt',ops:[P('Offenes Monster',['field'],(n,z,ctx,c)=>!c.fd,'flipDown')]}]}]}],
 'Shaddoll Schism':[
  {l:'Aktivieren',at:['act'],ops:[]},
  {l:'„Shaddoll“-Fusion (Material von Feld/Friedhof verbannen)',at:['field'],opt:1,cond:'in der Main Phase',note:'Danach optional 1 gegnerisches Monster gleicher Eigenschaft in den Friedhof.',ops:[FUS({mon:SH,mat:['field','gy'],how:'ban'})]}],
 'Dracotail Flame':[{l:'Zauber negieren, dann „Dracotail“ unter das Deck und 1 ziehen',at:['act'],opt:'card',ops:[MAYBE('„Dracotail“-Karte unter das Deck legen und 1 ziehen?',[P('„Dracotail“-Karte aus Friedhof/Verbannung',['gy','ban'],DRACO,'deck',{except:['Dracotail Flame']}),{draw:1}])]}],
 'Dracotail Horn':[{l:'Monster auf die Hand, dann „Dracotail“ unter das Deck und 1 ziehen',at:['act'],opt:'card',ops:[MAYBE('„Dracotail“-Karte unter das Deck legen und 1 ziehen?',[P('„Dracotail“-Karte aus Friedhof/Verbannung',['gy','ban'],DRACO,'deck',{except:['Dracotail Horn']}),{draw:1}])]}],
 'El Shaddoll Meshahrail':[
  {l:'800 LP: „Shaddoll“-Karte oder „Void“-Zauber/Falle suchen',at:['field'],opt:'s',cost:[{lp:-800}],ops:[P('„Shaddoll“-Karte oder „Void“-Zauber/Falle',['deck'],n=>SH(n)||VOIDST(n),'hand')]},
  {l:'„Shaddoll“ aus dem Friedhof spezialbeschwören',trig:{gy:'any'},ops:[P('„Shaddoll“-Monster im Friedhof',['gy'],n=>isMon(n)&&SH(n),'ss',{except:['El Shaddoll Meshahrail']})]}],
 'El Shaddoll Construct':[
  {l:'„Shaddoll“-Karte aus dem Deck in den Friedhof',trig:{sum:['Special']},ops:[P('„Shaddoll“-Karte',['deck'],SH,'gy')]},
  ...SH_ST_GY],
 'El Shaddoll Apkallone':[
  {l:'Effekte einer offenen Karte negieren',trig:{sum:['Special']},opt:1,ops:[]},
  {l:'„Shaddoll“ aus Deck oder Friedhof suchen, dann 1 abwerfen',trig:{gy:'any'},opt:1,ops:[P('„Shaddoll“-Karte',['deck','gy'],SH,'hand',{except:['El Shaddoll Apkallone']}),DISCARD1]}],
 'El Shaddoll Winda':SH_ST_GY,
 'Reeshaddoll Wendikurhu':[
  {l:'Verdeckte Monster aufdecken, andere verdecken',at:['field'],opt:1,ops:[P('Verdeckte Monster aufdecken',['field'],(n,z,ctx,c)=>c.fd,'flipUp',{n:[0,5]}),P('Andere offene Monster verdecken (bis zur Zahl der aufgedeckten Flip-Monster)',['field'],(n,z,ctx,c)=>!c.fd&&n!=='Reeshaddoll Wendikurhu','flipDown',{n:[0,5],opt:true})]},
  {l:'„Shaddoll“-Karte aus dem Friedhof auf die Hand',trig:{gy:'any'},ops:[P('„Shaddoll“-Karte in deinem Friedhof',['gy'],SH,'hand',{except:['Reeshaddoll Wendikurhu']})]}],
 'El Shaddoll Shekhinaga':[
  {l:'Effekt eines spezialbeschworenen Monsters negieren, „Shaddoll“ von der Hand in den Friedhof',at:['field'],opt:1,ops:[P('1 „Shaddoll“-Karte aus der Hand',['hand'],SH,'gy',{act:'Senden'})]},
  ...SH_ST_GY],
 'El Shaddoll Grysta':[
  {l:'Spezialbeschwörung negieren, „Shaddoll“ von der Hand in den Friedhof',at:['field'],opt:1,ops:[P('1 „Shaddoll“-Karte aus der Hand',['hand'],SH,'gy',{act:'Senden'})]},
  ...SH_ST_GY],
 'Infernoid Evil':[
  {l:'„Infernoid“ verbannen: verschiedene „Infernoid“ aus dem Deck in den Friedhof',trig:{sum:['Fusion']},opt:1,cost:[P('1 „Infernoid“-Monster im Friedhof verbannen',['gy'],n=>isMon(n)&&INF(n),'ban')],ops:[P('„Infernoid“-Monster mit verschiedenen Namen (Anzahl = Stufe des verbannten)',['deck'],n=>isMon(n)&&INF(n),'gy',{n:ctx=>lv(ctx.picks.at(-1))||1,distinct:'name'})]},
  {l:'„Void“-Zauber/Falle suchen',trig:[{gy:'any'},{ban:true}],opt:1,ops:[P('„Void“-Zauber/Falle',['deck'],VOIDST,'hand')]}],
 'Dracotail Arthalion':[
  {l:'Karten auf die Hand zurückgeben (Anzahl Material aus der Hand)',trig:{sum:['Fusion']},opt:1,ops:[]},
  {l:'Sich selbst spezialbeschwören (2+ Monster gleichzeitig in den Friedhof)',at:['gy'],opt:1,ops:[SELF('ss')]}],
 'Mixousia the Confounder':[
  {l:'Eigenschaft eines Monsters ändern',at:['field'],opt:1,ops:[]},
  {l:'Fusion mit sich selbst als Material (verbannen)',at:['field'],opt:1,cond:'in der Main Phase des Gegners',ops:[FUS({mat:['field','gy'],how:'ban',note:'Mixousia selbst muss Material sein.'})]},
  {l:'Eigenschaft im Friedhof ändern',at:['gy'],opt:1,ops:[]}],
 'Favorite HERO Flame Wingman':[{l:'Fusion (Hand/Feld)',at:['field'],opt:1,cond:'wenn diesen Zug ein Monster durch Kampf zerstört wurde',ops:[FUS({mat:['hand','field']})]}],
 'Mudragon of the Swamp':[{l:'Eigenschaft deklarieren',at:['field'],opt:'s',ops:[]}],
 'Garura, Wings of Resonant Life':[{l:'1 Karte ziehen',trig:{gy:'any'},opt:1,ops:[{draw:1}]}],
 'Hyperinvoked Aeon':[
  {l:'Karten verbannen (bis Zahl der Materialien)',trig:{sum:['Fusion']},opt:'card',ops:[]},
  {l:'Eigenschaft aller anderen Monster ändern',at:['field'],opt:'card',ops:[]}],
 'Granguignol the Dusk Dragon':[
  {l:'LIGHT/DARK Stufe 6+ aus Deck oder Extra Deck in den Friedhof',trig:{sum:['Fusion']},opt:1,ops:[P('LIGHT/DARK-Monster Stufe 6+',['deck','extra'],n=>isMon(n)&&['LIGHT','DARK'].includes(attr(n))&&lv(n)>=6,'gy')]},
  {l:'Verbannen: „Dogmatika“/„Despia“ beschwören',at:['field','gy'],opt:1,cost:[SELF('ban')],ops:[]}],
 'Helshaddoll Hollow':[
  {l:'FLIP: „Shaddoll“ gleicher Eigenschaft aus dem Extra Deck in den Friedhof',trig:{flip:true},opt:'card',ops:[P('„Shaddoll“-Monster mit der Eigenschaft des gegnerischen Ziels',['extra'],n=>isMon(n)&&SH(n),'gy')]},
  {l:'Karten oben vom Deck in den Friedhof (Zahl der Eigenschaften)',trig:{gy:'effect'},opt:'card',ops:[P('Oberste Karten des Decks',['deck'],null,'gy',{n:[0,6],act:'Senden (oben vom Deck)'})]}],
 'Blazing Cartesia, the Virtuous':[
  {l:'Aus der Hand spezialbeschwören',at:['hand'],opt:1,req:z=>ctrl(z,'Fallen of Albaz')||z.gy.some(c=>c.n==='Fallen of Albaz'),cond:'wenn „Fallen of Albaz“ auf dem Feld oder im Friedhof ist',ops:[SELF('ss')]},
  {l:'Fusion Stufe 8+ (Hand/Feld)',at:['field'],opt:1,cond:'in der Main Phase',ops:[FUS({mon:n=>lv(n)>=8,mat:['hand','field']})]},
  {l:'Zurück auf die Hand (End Phase)',at:['gy'],opt:1,cond:'wenn diesen Zug ein Fusionsmonster in deinen Friedhof kam',ops:[SELF('hand')]}],
 'The Great Gallant Bandit':[
  {l:'Tributbeschwörung (Hand- oder Gegner-Monster tributen)',at:['hand'],proc:true,req:z=>!myMons(z).length,cond:'wenn du keine Monster kontrollierst',ops:[P('2 Monster aus deiner Hand oder vom Gegner tributen',['hand'],isMon,'gy',{n:2,opp:true,act:'Tribut',notSelf:true}),SELF('ns')]},
  {l:'Effekt aus Hand/Friedhof/Verbannung negieren',at:['field'],opt:1,ops:[]}],
 'Fusion Deployment':[{l:'Fusionsmonster zeigen, genanntes Material spezialbeschwören',at:['act'],opt:'card',note:'Diesen Zug nur Fusionsmonster aus dem Extra Deck.',ops:[P('Fusionsmonster im Extra Deck zeigen',['extra'],isFusion,'reveal'),P('Namentlich genanntes Material',['hand','deck'],(n,z,ctx)=>matLine(ctx.picks.at(-1)||'').includes('"'+n+'"'),'ss')]}],
 'El Shaddoll Fusion':[{l:'„Shaddoll“-Fusion (Hand/Feld)',at:['act'],opt:'card',ops:[FUS({mon:SH,mat:['hand','field']})]}],
 'Infernoid Onuncu':[INF_PROC(3,['hand','gy']),{l:'Alle anderen Monster auf dem Feld zerstören',trig:{sum:['Special']},ops:[{destroy:'mineExceptSelf'}]},{l:'1 Monster tributen: Zauber/Falle negieren und verbannen',at:['field'],opt:'s',cost:[P('1 Monster tributen',['field'],isMon,'gy',{act:'Tribut'})],ops:[]}],
 'Infernoid Devyaty':[INF_PROC(3,['hand','gy']),{l:'Alle Zauber/Fallen außer „Void“ zerstören',trig:{sum:['Special']},ops:[{destroy:'myNonVoidST'}]},{l:'1 Monster tributen: Monstereffekt negieren und verbannen',at:['field'],opt:'s',cost:[P('1 Monster tributen',['field'],isMon,'gy',{act:'Tribut'})],ops:[]}],
 'Infernoid Attondel':[INF_PROC(2,['hand','gy']),INF_TRIB],
 'Infernoid Seitsemas':[INF_PROC(2,['hand','gy']),INF_TRIB],
 'Infernoid Sjette':[INF_PROC(2,['hand','gy']),INF_TRIB],
 'Infernoid Piaty':[INF_PROC(2,['hand','gy']),INF_TRIB],
 'Infernoid Patrulea':[INF_PROC(1,['hand']),{l:'1 Zauber/Falle zerstören',at:['field'],opt:'s',ops:[]},INF_TRIB],
 'Infernoid Harmadik':[INF_PROC(1,['hand']),{l:'1 Monster zerstören',at:['field'],opt:'s',ops:[]},INF_TRIB],
 'Infernoid Antra':[INF_PROC(1,['hand']),{l:'Offene gegnerische Karte auf die Hand',at:['field'],opt:'s',ops:[]},INF_TRIB],
 'Infernoid Pirmais':[INF_PROC(1,['hand']),{l:'Gesetzte Karte ins Deck mischen',at:['field'],opt:'s',ops:[]},INF_TRIB],
 'Infernoid Decatron':[{l:'„Infernoid“ aus dem Deck in den Friedhof (übernimmt Stufe/Name/Effekte)',trig:{sum:['Normal','Special']},ops:[P('„Infernoid“-Monster',['deck'],n=>isMon(n)&&INF(n),'gy',{except:['Infernoid Decatron']})]}],
 'Tearlaments Havnis':[
  {l:'Spezialbeschwören, obere 3 Karten in den Friedhof',at:['hand'],opt:1,cond:'wenn der Gegner einen Monstereffekt auf dem Feld aktiviert',ops:[SELF('ss'),P('Obere 3 Karten des Decks',['deck'],null,'gy',{n:3,act:'Senden (oben vom Deck)'})]},
  {l:'Fusion (Material unter das Deck, Havnis aus dem Friedhof)',trig:{gy:'effect'},opt:1,ops:[FUS({mat:['hand','field','gy'],how:'deck',note:'Havnis selbst muss Material sein.'})]}],
 'Void Imagination':[
  {l:'Aktivieren',at:['act'],ops:[]},
  {l:'In den Friedhof: „Infernoid“-Fusion',at:['field'],cost:[SELF('gy')],ops:[FUS({mon:INF,mat:['hand','field'],deck:'Bis zu 6 Deck-Materialien nur, wenn der Gegner ein Extra-Deck-Monster kontrolliert und du nicht'})]}],
 'Void Vanishment':[
  {l:'Aktivieren',at:['act'],ops:[]},
  {l:'1 abwerfen: „Void“-Zauber/Falle suchen',at:['field'],opt:1,note:'Diesen Zug nur noch „Infernoid“ beschwören.',cost:[DISCARD1],ops:[P('„Void“-Zauber/Falle',['deck'],VOIDST,'hand',{except:['Void Vanishment','Null and Void']})]}],
 'That Grass Looks Greener':[{l:'Karten oben vom Deck in den Friedhof',at:['act'],cond:'wenn du mehr Karten im Deck hast als der Gegner',ops:[P('Gemillte Karten wählen',['deck'],null,'gy',{n:[0,40],act:'Senden (oben vom Deck)'})]}],
 'Infernoid Flood':[{l:'1 Monster tributen: Beschwörung negieren',at:['field'],opt:1,cost:[P('1 Monster tributen',['field'],isMon,'gy',{act:'Tribut'})],ops:[]},{l:'„Infernoid“ aus dem Deck (wenn vom Gegner zerstört)',at:['gy'],opt:1,ops:[P('„Infernoid“-Monster',['deck'],n=>isMon(n)&&INF(n),'ss')]}],
 'Infernoid Tierra':[{l:'Effekte je nach Zahl verschiedener Materialien',trig:{sum:['Fusion']},ops:[]}],
 'Forbidden Droplet':[{l:'Karten senden: gegnerische Effektmonster halbieren/negieren',at:['act'],opt:'card',cost:[P('Beliebig viele andere Karten aus Hand/Feld',['hand','field'],null,'gy',{n:[1,10],act:'Senden',notSelf:true})],ops:[]}],
};

/* ---------- state ---------- */
const deckObj=()=>DECKS.find(d=>d.id===S.deck)||DECKS[0];
const expand=l=>l.flatMap(([n,c])=>Array(c).fill(n));
const combo=()=>combos[S.combo]&&combos[S.combo].deck===S.deck?combos[S.combo]:null;
const deckCombos=()=>Object.values(combos).filter(c=>c.deck===S.deck).sort((a,b)=>(a.created||0)-(b.created||0));
function fresh(c){
  const d=deckObj(),z={hand:[],deck:expand(d.main).map(n=>({n})),extra:expand(d.extra).map(n=>({n})),gy:[],ban:[],lp:8000,turn:1,phase:'Main Phase 1'};
  SLOTS.forEach(s=>z[s]=null);
  if(c)for(const n of c.hand){const i=z.deck.findIndex(x=>x.n===n);if(i>=0)z.hand.push(z.deck.splice(i,1)[0])}
  return z;
}
const has=(z,zone,n)=>SLOTS.includes(zone)?!!(z[zone]&&z[zone].n===n):!!(z[zone]&&z[zone].some(c=>c.n===n));
function take(z,zone,n){if(SLOTS.includes(zone)){const c=z[zone];if(c&&c.n===n){z[zone]=null;return c}return null}const i=z[zone].findIndex(c=>c.n===n);return i<0?null:z[zone].splice(i,1)[0]}
function apply(z,st){
  if(st.act==='LP'){z.lp+=+st.lp||0;return ''}
  if(st.act==='Phase'){const i=PHASES.indexOf(st.phase);if(i<0)return '';if(i<PHASES.indexOf(z.phase))z.turn++;z.phase=st.phase;return ''}
  if(!st.card||!st.from)return '';
  if(st.from===st.to&&SLOTS.includes(st.from)){const c=z[st.from];if(!c||c.n!==st.card)return 'Karte liegt nicht in '+ZL[st.from];if(st.act==='Umdrehen')c.fd=!c.fd;else c.fd=!!st.fd;return ''}
  if(!st.to)return has(z,st.from,st.card)?'':'Karte nicht in '+ZL[st.from];
  if(SLOTS.includes(st.to)&&z[st.to])return ZL[st.to]+' ist belegt';
  const c=take(z,st.from,st.card);if(!c)return 'Karte nicht in '+ZL[st.from];
  c.fd=!!st.fd&&SLOTS.includes(st.to);
  if(SLOTS.includes(st.to))z[st.to]=c;else z[st.to].push(c);
  return '';
}
function sim(c,upto){const z=fresh(c),errs=[];let at=upto===0?JSON.parse(JSON.stringify(z)):null;(c?c.steps:[]).forEach((st,i)=>{errs.push(apply(z,st));if(i+1===upto)at=JSON.parse(JSON.stringify(z))});return{z:at||z,errs}}
const cur=()=>sim(combo(),S.cur).z;
function turnSteps(){const c=combo();if(!c)return [];const s=c.steps.slice(0,S.cur);let i=s.length-1;const z=fresh(c);let start=0,ph=PHASES.indexOf(z.phase);
  s.forEach((st,k)=>{if(st.act==='Phase'){const p=PHASES.indexOf(st.phase);if(p<ph)start=k+1;ph=p}});return s.slice(start)}

/* ---------- storage ---------- */
const canon=c=>({deck:c.deck,title:c.title||'',desc:c.desc||'',hand:[...c.hand],steps:c.steps.map(s=>({id:s.id,act:s.act,card:s.card||'',from:s.from||'',to:s.to||'',fd:s.fd?1:0,note:s.note||'',cause:s.cause||'',eff:s.eff||'',lp:s.lp||0,phase:s.phase||''})),created:c.created||0,updated:c.updated||0});
function setSave(t){$('#saveState').textContent=t}
function saveLocal(){try{localStorage.setItem('combo-sim-v1',JSON.stringify(combos))}catch{}}
function loadLocal(){try{combos=JSON.parse(localStorage.getItem('combo-sim-v1')||'{}')||{}}catch{combos={}}}
const hhmm=()=>new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
function save(c){
  c.updated=Date.now();
  if(store==='local'){saveLocal();setSave('Im Browser gespeichert '+hhmm());return}
  dirty.add(c.id);clearTimeout(timers[c.id]);setSave('Ungespeichert…');
  timers[c.id]=setTimeout(()=>flush(c.id),600);
}
async function flush(id){
  clearTimeout(timers[id]);timers[id]=null;const c=combos[id];if(!c){dirty.delete(id);return true}
  if(store==='local'){saveLocal();setSave('Im Browser gespeichert '+hhmm());return true}
  dirty.add(id);setSave('Speichert…');
  try{await col.doc(id).set(canon(c));setSave('Gespeichert '+hhmm());return true}
  catch(e){setSave('Nicht gespeichert ('+(e&&e.code||'Fehler')+')');return false}
  finally{if(!timers[id])dirty.delete(id)}
}
async function initDb(){
  let db=null;
  try{db=window.claude&&claude.use?await Promise.race([claude.use('db'),new Promise(r=>setTimeout(()=>r(null),15000))]):null}catch{db=null}
  if(!db){store='local';loadLocal();loaded=true;setSave('Nur in diesem Browser gespeichert');pickCombo();render();return}
  store='db';col=db.collection('combos');
  const t=setTimeout(()=>{if(!loaded)setSave('Speicher antwortet nicht')},10000);
  col.onSnapshot(snap=>{
    clearTimeout(t);const seen=new Set();let changed=false;
    snap.docs.forEach(d=>{seen.add(d.id);if(dirty.has(d.id))return;const nd={...JSON.parse(JSON.stringify(d.data())),id:d.id};
      const old=combos[d.id];if(!old||JSON.stringify(canon(old))!==JSON.stringify(canon(nd))){combos[d.id]=nd;changed=true}});
    if(!snap.metadata.fromCache)Object.keys(combos).forEach(id=>{if(!seen.has(id)&&!dirty.has(id)){delete combos[id];changed=true}});
    const first=!loaded;loaded=true;if(first){setSave('Gespeichert');pickCombo()}
    if((changed||first)&&!busy)render();
  },e=>setSave('Speicher nicht erreichbar ('+(e&&e.code||'Fehler')+')'));
}
function pickCombo(){
  let pref=null;try{pref=localStorage.getItem('combo-sim-last-'+S.deck)}catch{}
  const list=deckCombos();S.combo=list.some(c=>c.id===pref)?pref:(list[0]?.id||null);S.cur=0;
}
function newCombo(title,from){
  const c={id:uid(),deck:S.deck,title:title||'Neue Combo',desc:from?.desc||'',hand:from?[...from.hand]:[],steps:from?from.steps.map(s=>({...s,id:uid()})):[],created:Date.now(),updated:Date.now()};
  combos[c.id]=c;S.combo=c.id;S.cur=0;remember();save(c);return c;
}
const ensure=()=>combo()||newCombo();
function remember(){try{localStorage.setItem('combo-sim-last-'+S.deck,S.combo||'');localStorage.setItem('combo-sim-deck',S.deck)}catch{}}

/* ---------- sheet + dialogs ---------- */
let sheetCtx=null,sheetRes=null;
function openSheet(html){$('#sheet').innerHTML=html;$('#ov').hidden=false;$('#sheet').querySelector('button')?.focus()}
function resolveSheet(v){const r=sheetRes;sheetRes=null;$('#ov').hidden=true;sheetCtx=null;if(r)r(v)}
const closeSheet=()=>resolveSheet(null);
function sheetPromise(html,ctx){return new Promise(res=>{if(sheetRes){const r=sheetRes;sheetRes=null;r(null)}sheetRes=res;sheetCtx=ctx||{};openSheet(html)})}
const imgTag=(n,cls)=>info(n).id?`<img class="${cls}" src="img/${info(n).id}.jpg" alt="" onerror="this.remove()">`:'';
const thumb=n=>n&&info(n).id?`<img class="thumb" src="img/${info(n).id}.jpg" alt="" loading="lazy" onerror="this.remove()">`:`<span class="dot ${n?frameCls(n):'f-token'}"></span>`;
function ask(title,body,yes='Ja',no='Nein'){return sheetPromise(`<h3><span>${esc(title)}</span><button data-close="1" aria-label="Schließen">✕</button></h3>${body}<div class="yn"><button class="pri" data-res="1">${esc(yes)}</button><button data-res="0">${esc(no)}</button></div>`,{ask:1}).then(v=>v===null?null:v===1)}
function choose(title,labels){return sheetPromise(`<h3><span>${esc(title)}</span><button data-close="1" aria-label="Abbrechen">✕</button></h3><div class="acts one">${labels.map((l,i)=>`<button data-res="${i}" class="${i?'':'pri'}">${esc(l)}</button>`).join('')}</div>`,{ask:1})}
function pickHtml(o,sel,msg){
  const single=o.max===1;let rows;
  if(single){const g=[],seen={};o.cands.forEach((c,i)=>{const k=c.zone+'|'+c.n+'|'+(c.pseudo?i:'');if(seen[k]){seen[k].k++;return}seen[k]={c,i,k:1};g.push(seen[k])});
    rows=g.map(x=>`<div class="cand"><button data-pc="${x.i}">${thumb(x.c.n)}<span>${esc(x.c.pseudo?x.c.label:x.c.n)}</span><span class="where">${x.k>1?x.k+'× ':''}${esc(x.c.cond?ZL[x.c.zone]+' (Bedingung)':ZL[x.c.zone])}</span></button></div>`).join('')}
  else rows=o.cands.map((c,i)=>`<div class="cand"><button data-pc="${i}" class="${sel.includes(i)?'on':''}" aria-pressed="${sel.includes(i)}">${thumb(c.n)}<span>${esc(c.pseudo?c.label:c.n)}</span><span class="where">${esc(c.cond?ZL[c.zone]+' (Bedingung)':ZL[c.zone])}${c.fd?' · verdeckt':''}</span></button></div>`).join('');
  const range=o.min===o.max?`genau ${o.min}`:`${o.min} bis ${o.max}`;
  return `<h3><span>${esc(o.title)}</span><button data-close="1" aria-label="Abbrechen">✕</button></h3>
  ${o.src?`<div class="tl">${esc(o.src)}</div>`:''}<p class="prog">${esc(o.label)}</p>${o.top?`<div class="tx">${o.top}</div>`:''}${o.note?`<div class="warn">${esc(o.note)}</div>`:''}
  <div class="srch">${rows||'<p class="tl">Kein passendes Ziel.</p>'}</div>
  ${msg?`<div class="warn">${esc(msg)}</div>`:''}
  <div class="yn">${single?'':`<button class="pri" data-pconf="1" ${sel.length<o.min||sel.length>o.max?'disabled':''}>Bestätigen (${sel.length}, ${range})</button>`}${msg?'<button data-pforce="1">Trotzdem</button>':''}${o.optional||o.min===0?'<button data-pskip="1">Überspringen</button>':''}<button data-close="1">Abbrechen</button></div>`;
}
function pickCards(o){return sheetPromise(pickHtml(o,[]),{pick:o,sel:[]})}
function placeZone(n,pool,label){
  if(!pool.length){toast('Keine freie Zone für '+n);return Promise.resolve(null)}
  if(pool.length===1)return Promise.resolve(pool[0]);
  return new Promise(res=>{S.place={n,pool,label,res};renderBoard()});
}

/* ---------- moves, events, effects ---------- */
const SUMACTS={'Normalbeschwörung':'Normal','Tributbeschwörung':'Normal','Spezialbeschwörung':'Special','Fusionsbeschwörung':'Fusion','Synchrobeschwörung':'Synchro','Linkbeschwörung':'Link','Ritualbeschwörung':'Ritual'};
function eventOf(st,before){
  if(!st.card)return null;
  if(SUMACTS[st.act])return st.fd?null:{type:'sum',kind:SUMACTS[st.act],card:st.card,from:st.from,to:st.to};
  if(st.act==='Flippbeschwörung'||st.act==='Aufdecken'||(st.act==='Umdrehen'&&before[st.from]&&before[st.from].fd))return isMon(st.card)?{type:'flip',card:st.card,to:st.from}:null;
  if(st.to==='gy'&&st.from!=='gy')return {type:'gy',card:st.card,from:st.from,cause:st.cause||'',trib:st.act==='Tribut'};
  if(st.to==='ban'&&st.from!=='ban')return {type:'ban',card:st.card,from:st.from,cause:st.cause||''};
  if(st.to==='hand'&&st.from==='deck')return {type:'add',card:st.card};
  return null;
}
async function mv(ctx,st){
  const before=cur(),c=ensure(),step={id:uid(),note:'',fd:0,cause:'',eff:'',...st},src=srcRect(step);
  if(!step.note&&ctx&&ctx.src&&step.card!==ctx.src)step.note='durch '+ctx.src;
  c.steps.splice(S.cur,0,step);S.cur++;save(c);render();runAnim(step,src);
  const ev=eventOf(step,before);if(ev&&ctx)ctx.events.push(ev);
  await sleep(RM.matches?0:420);
  return step;
}
function candsFrom(z,zones,f,ctx,o={}){
  const out=[],src=ctx&&ctx.src;
  const ok=(c,zn)=>{if(o.except&&o.except.includes(c.n))return false;if(o.notSelf&&c.n===src&&zn===ctx.zone)return false;return !f||f(c.n,z,ctx||{picks:[]},c)};
  for(const zn of zones){
    if(zn==='field'){for(const s of MON)if(z[s]&&ok(z[s],s))out.push({n:z[s].n,zone:s,fd:z[s].fd,c:z[s]});continue}
    for(const c of z[zn]||[])if(ok(c,zn))out.push({n:c.n,zone:zn,c});
  }
  if(o.opp)for(let i=0;i<(o.oppN||3);i++)out.push({n:'',zone:'opp',pseudo:true,label:o.oppLabel||'Karte des Gegners'});
  return out;
}
const firstFree=(z,pool)=>pool.find(s=>!z[s]);
async function summon(ctx,n,from,kind,o={}){
  const z=cur(),pool=(isEx(n)?MON:MZ).filter(s=>!z[s]||(s===from));
  let fd=o.pos==='fd'?1:0;
  if(o.pos==='any'){const r=await choose('Position: '+n,['Offen (Verteidigung)','Verdeckt (Verteidigung)']);if(r===null)return null;fd=r}
  const slot=await placeZone(n,pool,kind);if(!slot)return null;
  return mv(ctx,{act:kind,card:n,from,to:slot,fd,cause:o.cause||'effect'});
}
function moveAct(to,zone,o){if(o.act)return o.act;return {hand:zone==='deck'?'Suchen':'Zur Hand',gy:zone==='hand'?'Abwerfen':'Senden',ban:'Verbannen',deck:'Zurück ins Deck',extra:'Zurück ins Extra Deck'}[to]}
async function doPick(ctx,op,cause){
  const z=cur();let n=typeof op.n==='function'?op.n(ctx,z):op.n,min,max;
  if(Array.isArray(n))[min,max]=n;else min=max=(n||1);
  const cands=candsFrom(z,op.from,op.f,ctx,op).filter(c=>{if(op.distinct!=='type'||c.pseudo)return true;return !ctx.types.includes(ctype(c.n))});
  if(!cands.filter(c=>!c.pseudo).length&&!op.opp){
    if(op.opt||min===0)return [];
    const go=await ask('Kein passendes Ziel',`<p class="tl">${esc(op.pick)}: im aktuellen Spielstand nicht vorhanden.</p>`,'Ohne weitermachen','Abbrechen');return go?[]:null;
  }
  const validate=op.distinct==='name'?s=>new Set(s.map(c=>c.n)).size<s.length?'Die Karten müssen verschiedene Namen haben.':'':null;
  const titles={hand:'Karte auf die Hand',gy:'In den Friedhof',ban:'Verbannen',ss:'Spezialbeschwören',set:'Setzen',stz:'Platzieren',reveal:'Zeigen',target:'Ziel wählen',deck:'Zurück ins Deck',extra:'Zurück ins Extra Deck',flipUp:'Aufdecken',flipDown:'Verdecken'};
  const sel=await pickCards({title:titles[op.to]||'Wählen',label:op.pick,note:op.note,src:'Effekt von '+ctx.src,cands,min:Math.min(min,cands.length),max:Math.min(max,cands.length),optional:!!op.opt,validate});
  if(sel===null)return null;
  for(const c of sel){
    if(c.pseudo){await mv(ctx,{act:'Gegner',card:'',note:`${op.pick}: Karte des Gegners`});continue}
    ctx.picks.push(c.n);if(op.distinct==='type')ctx.types.push(ctype(c.n));
    const base={card:c.n,from:c.zone,cause:op.cause||cause};
    if(op.to==='ss'){if(!await summon(ctx,c.n,c.zone,op.kind||'Spezialbeschwörung',{pos:op.pos,cause:base.cause}))return null}
    else if(op.to==='set'||op.to==='stz'){const z2=cur(),slot=isField(c.n)?(!z2.fz?'fz':null):firstFree(z2,SZ);if(!slot){toast('Keine freie Zauber-/Fallenzone');return null}
      await mv(ctx,{...base,act:op.to==='set'?'Setzen':'Platzieren',to:slot,fd:op.to==='set'?1:0})}
    else if(op.to==='reveal')await mv(ctx,{...base,act:'Zeigen',to:''});
    else if(op.to==='target')await mv(ctx,{...base,act:'Ziel',to:''});
    else if(op.to==='flipUp')await mv(ctx,{...base,act:'Aufdecken',to:c.zone,fd:0});
    else if(op.to==='flipDown')await mv(ctx,{...base,act:'Verdecken',to:c.zone,fd:1});
    else await mv(ctx,{...base,act:moveAct(op.to,c.zone,op),to:op.to});
  }
  return sel;
}
async function doFusion(ctx,o){
  const z=cur(),mons=candsFrom(z,['extra'],n=>isFusion(n)&&(!o.mon||o.mon(n,z,ctx)),ctx);
  if(!mons.length){await ask('Kein Fusionsmonster','<p class="tl">Kein passendes Fusionsmonster im Extra Deck.</p>','OK','Schließen');return null}
  const top=mons.map(c=>c.n).filter((v,i,a)=>a.indexOf(v)===i).map(n=>`<b>${esc(n)}</b>: ${esc(matLine(n))}`).join('\n');
  const f=await pickCards({title:'Fusionsbeschwörung',label:'Fusionsmonster wählen',src:'Effekt von '+ctx.src,cands:mons,min:1,max:1,top});
  if(!f||!f.length)return null;const F=f[0].n,z2=cur();
  let mats=candsFrom(z2,o.mat,isMon,ctx);
  if(o.deck)mats=mats.concat(candsFrom(z2,['deck'],isMon,ctx).map(c=>({...c,cond:1})));
  if(o.opp)for(let i=0;i<3;i++)mats.push({n:'',zone:'opp',pseudo:true,label:'Monster des Gegners'});
  const m=await pickCards({title:'Fusionsmaterial',label:`${F}: ${matLine(F)}`,note:[o.note,o.deck].filter(Boolean).join(' '),src:'Effekt von '+ctx.src,cands:mats,min:2,max:6});
  if(!m)return null;
  const how=o.how||'gy';
  for(const c of m){
    if(c.pseudo){await mv(ctx,{act:'Fusionsmaterial',card:'',note:'Monster des Gegners als Material'});continue}
    ctx.picks.push(c.n);
    if(how==='gy')await mv(ctx,{act:'Fusionsmaterial',card:c.n,from:c.zone,to:'gy',cause:'fusionMat'});
    else if(how==='ban')await mv(ctx,{act:'Verbannen (Material)',card:c.n,from:c.zone,to:'ban',cause:'effect'});
    else await mv(ctx,{act:'Ins Deck (Material)',card:c.n,from:c.zone,to:'deck',cause:'effect'});
  }
  return summon(ctx,F,'extra','Fusionsbeschwörung');
}
async function doRitual(ctx,o){
  const z=cur(),mons=candsFrom(z,['hand'],isRitual,ctx);
  if(!mons.length){await ask('Kein Ritualmonster','<p class="tl">Kein Ritualmonster auf der Hand.</p>','OK','Schließen');return null}
  const r=await pickCards({title:'Ritualbeschwörung',label:'Ritualmonster aus der Hand',cands:mons,min:1,max:1,src:'Effekt von '+ctx.src});if(!r||!r.length)return null;
  const R=r[0].n,tr=candsFrom(cur(),o.from,o.trib,ctx);
  const t=await pickCards({title:'Tribute',label:`Stufen zusammen genau ${lv(R)}`,cands:tr,min:1,max:3,src:'Effekt von '+ctx.src,validate:s=>{const sum=s.reduce((a,c)=>a+lv(c.n),0);return sum!==lv(R)?`Stufensumme ${sum}, benötigt ${lv(R)}`:''}});
  if(!t)return null;
  for(const c of t)await mv(ctx,{act:'Tribut',card:c.n,from:c.zone,to:'gy',cause:'effect'});
  return summon(ctx,R,'hand','Ritualbeschwörung');
}
async function runOps(ctx,ops,cause){
  for(const op of ops||[]){
    let r=true;
    if(op.pick)r=await doPick(ctx,op,cause);
    else if(op.self){
      const to=op.self,z=cur();if(!has(z,ctx.zone,ctx.src)){toast(ctx.src+' ist nicht mehr dort');return null}
      if(to==='ss'){const s=await summon(ctx,ctx.src,ctx.zone,op.kind||'Spezialbeschwörung',{pos:op.pos,cause});r=s;if(s)ctx.zone=s.to}
      else if(to==='ns'){const slot=await placeZone(ctx.src,MZ.filter(s=>!z[s]),'Tributbeschwörung');r=slot&&await mv(ctx,{act:'Tributbeschwörung',card:ctx.src,from:ctx.zone,to:slot,cause:'rule'});if(r)ctx.zone=slot}
      else if(to==='set'){const slot=firstFree(z,SZ);if(!slot){toast('Keine freie Zauber-/Fallenzone');return null}await mv(ctx,{act:'Setzen',card:ctx.src,from:ctx.zone,to:slot,fd:1,cause});ctx.zone=slot}
      else{await mv(ctx,{act:moveAct(to,ctx.zone,op),card:ctx.src,from:ctx.zone,to,cause:op.cause||cause});ctx.zone=to}
    }
    else if(op.fusion)r=await doFusion(ctx,op.fusion);
    else if(op.ritual)r=await doRitual(ctx,op.ritual);
    else if(op.draw){for(let i=0;i<op.draw;i++){const z=cur(),d=candsFrom(z,['deck'],null,ctx);if(!d.length)break;
      const s=await pickCards({title:'Karte ziehen',label:`Welche Karte ziehst du? (${i+1} von ${op.draw})`,cands:d,min:1,max:1,src:'Effekt von '+ctx.src});if(!s||!s.length){r=null;break}
      await mv(ctx,{act:'Ziehen',card:s[0].n,from:'deck',to:'hand',cause})}}
    else if(op.choose){const i=await choose('Effekt wählen',op.choose.map(x=>x.l));r=i===null?null:await runOps(ctx,op.choose[i].ops,cause)}
    else if(op.maybe){const y=await ask(op.maybe,'','Ja','Nein');if(y===null)return null;if(y)r=await runOps(ctx,op.ops,cause)}
    else if(op.lp){await mv(ctx,{act:'LP',card:'',lp:op.lp,note:`${op.lp} LP (${ctx.src})`})}
    else if(op.tributeAll){const z=cur();for(const s of MON)if(z[s]&&!z[s].fd)await mv(ctx,{act:'Tribut',card:z[s].n,from:s,to:'gy',cause:'effect'})}
    else if(op.destroy){const z=cur(),pool=op.destroy==='myNonVoidST'?SZ.filter(s=>z[s]&&!nm(z[s].n,'Void')):MON.filter(s=>z[s]&&!(op.destroy==='mineExceptSelf'&&s===ctx.zone));
      for(const s of pool)await mv(ctx,{act:'Zerstört',card:z[s].n,from:s,to:'gy',cause:'effect'})}
    else if(op.applyFlip){const t=ctx.picks.at(-1),e=(EFFECTS[t]||[]).find(x=>[].concat(x.trig||[]).some(y=>y.flip));
      if(e){const sub={src:t,zone:'gy',picks:[],types:[],events:ctx.events};r=await runOps(sub,e.ops,'effect')}}
    if(r===null)return null;
  }
  return true;
}
const keyOf=(n,i)=>n+'#'+i;
function optState(n,i){
  const eff=EFFECTS[n][i];if(!eff.opt)return {};
  const s=turnSteps();let cnt;
  if(eff.opt==='card')cnt=s.filter(x=>x.eff&&x.eff.startsWith(n+'#')&&EFFECTS[n][+x.eff.split('#')[1]]?.opt==='card').length;
  else cnt=s.filter(x=>x.eff===keyOf(n,i)).length;
  if(!cnt)return {};
  return eff.opt==='s'?{warn:'Dieser Effekt wurde diesen Zug schon benutzt (einmal pro Zug pro Karte).'}:{block:'diesen Zug schon benutzt'};
}
async function runEffect(n,zone,i){
  const eff=EFFECTS[n][i],ctx={src:n,zone,picks:[],types:[],events:[]},key=keyOf(n,i);
  const isAct=eff.at&&eff.at.includes('act');
  if(isAct){
    const z=cur();
    if(zone==='hand'){const slot=isField(n)?(!z.fz?'fz':null):firstFree(z,SZ);if(!slot){toast('Keine freie Zauber-/Fallenzone');return null}
      await mv(ctx,{act:'Aktivieren',card:n,from:'hand',to:slot,eff:key,note:eff.l,cause:'rule'});ctx.zone=slot}
    else await mv(ctx,{act:'Aktivieren',card:n,from:zone,to:zone,fd:0,eff:key,note:eff.l,cause:'rule'});
  }else if(!eff.proc)await mv(ctx,{act:'Effekt aktivieren',card:n,from:zone,to:'',eff:key,note:eff.l});
  let ok=await runOps(ctx,eff.cost,'cost');
  if(ok)ok=await runOps(ctx,eff.ops,'effect');
  if(!ok)toast('Effekt abgebrochen');
  if(isAct&&!stays(n)&&SLOTS.includes(ctx.zone)&&has(cur(),ctx.zone,n))await mv(ctx,{act:'Aufgelöst',card:n,from:ctx.zone,to:'gy',cause:'rule'});
  return ctx.events;
}
function trigMatch(t,e){
  if(t.sum)return e.type==='sum'&&(t.sum.includes(e.kind)||(t.sum.includes('Special')&&e.kind!=='Normal'))&&(!t.from||t.from.includes(e.from));
  if(t.flip)return e.type==='flip';
  if(t.trib)return e.type==='gy'&&e.trib;
  if(t.gy)return e.type==='gy'&&(t.gy==='any'||(t.gy==='effect'&&(e.cause==='effect'||e.cause==='fusionMat'))||(t.gy==='fusionMat'&&e.cause==='fusionMat')||(t.gy==='fromField'&&SLOTS.includes(e.from)));
  if(t.ban)return e.type==='ban';
  if(t.added)return e.type==='add';
  return false;
}
function trigList(e,z){
  const out=[],zoneOf={sum:e.to,flip:e.to,gy:'gy',ban:'ban',add:'hand'}[e.type];
  (EFFECTS[e.card]||[]).forEach((eff,i)=>{if([].concat(eff.trig||[]).some(t=>!t.other&&trigMatch(t,e)))out.push({n:e.card,i,zone:zoneOf})});
  for(const [n,effs] of Object.entries(EFFECTS))effs.forEach((eff,i)=>{[].concat(eff.trig||[]).forEach(t=>{
    if(!t.other)return;const o=t.other;
    const hit=(o.ev==='ss'&&e.type==='sum'&&e.kind!=='Normal')||(o.ev==='gy'&&e.type==='gy');
    if(!hit||!o.f(e.card))return;
    const zn=t.in.find(x=>z[x]&&z[x].some(c=>c.n===n));if(zn&&!out.some(x=>x.n===n&&x.i===i))out.push({n,i,zone:zn});
  })});
  return out;
}
async function processTriggers(events,depth=0){
  for(const e of events){
    for(const t of trigList(e,cur())){
      const eff=EFFECTS[t.n][t.i];if(!has(cur(),t.zone,t.n))continue;
      const o=optState(t.n,t.i);if(o.block){toast(`${t.n}: Effekt ${o.block}`);await sleep(900);continue}
      if(eff.req&&!eff.req(cur()))continue;
      let yes=true;
      if(!eff.mand)yes=await ask('Effekt aktivieren?',`<div class="tl">${esc(t.n)} · ${esc(evLabel(e))}</div><div class="tx trig">${imgTag(t.n,'big')}<b>${esc(eff.l)}</b>${eff.note?'\n'+esc(eff.note):''}\n\n${esc(desc(t.n))}</div>${o.warn?`<div class="warn">${esc(o.warn)}</div>`:''}`,'Ja, aktivieren','Nein');
      else toast(`${t.n}: ${eff.l}`);
      if(!yes)continue;
      const ev2=await runEffect(t.n,t.zone,t.i);
      if(ev2&&depth<12)await processTriggers(ev2,depth+1);
    }
  }
}
const evLabel=e=>({sum:{Normal:'wurde normalbeschworen',Special:'wurde spezialbeschworen',Fusion:'wurde fusionsbeschworen',Synchro:'wurde synchrobeschworen',Link:'wurde linkbeschworen',Ritual:'wurde ritualbeschworen'}[e.kind],flip:'wurde aufgedeckt',gy:e.cause==='fusionMat'?'als Fusionsmaterial in den Friedhof':'kam in den Friedhof'+(e.cause==='effect'?' (durch Effekt)':e.cause==='cost'?' (als Kosten)':''),ban:'wurde verbannt',add:'aus dem Deck auf die Hand'}[e.type]||'')+(e.card?` (${e.card})`:'');
async function run(fn){
  if(busy)return;busy=true;stopPlay();
  try{const ctx={src:'',zone:'',picks:[],types:[],events:[]};const ev=await fn(ctx);await processTriggers(ev||ctx.events)}
  catch(e){console.error(e);toast('Fehler: '+e.message)}
  finally{busy=false;S.place=null;closeSheetSilently();render()}
}
function closeSheetSilently(){if(!sheetRes){$('#ov').hidden=true;sheetCtx=null}}

/* ---------- rule actions (like the duel client) ---------- */
function nsState(n){
  const s=turnSteps(),used=s.filter(x=>['Normalbeschwörung','Tributbeschwörung'].includes(x.act)||(x.act==='Setzen'&&MZ.includes(x.to))).length;
  const z=cur(),maus=z.fz&&!z.fz.fd&&z.fz.n==='Mausoleum of White';
  const allowed=1+(maus&&L1LT(n)?1:0);
  return used>=allowed?'Normalbeschwörung diesen Zug schon benutzt':'';
}
async function ruleNS(ctx,n,set){ctx.src=n;const z=cur();const slot=await placeZone(n,MZ.filter(s=>!z[s]),set?'Setzen':'Normalbeschwörung');if(!slot)return;await mv(ctx,{act:set?'Setzen':'Normalbeschwörung',card:n,from:'hand',to:slot,fd:set?1:0,cause:'rule'})}
async function ruleTribute(ctx,n,k){
  ctx.src=n;const t=await pickCards({title:'Tributbeschwörung',label:`${k} Monster tributen`,cands:candsFrom(cur(),['field'],isMon,ctx),min:k,max:k,src:n});
  if(!t)return;for(const c of t)await mv(ctx,{act:'Tribut',card:c.n,from:c.zone,to:'gy',cause:'rule'});
  const z=cur(),slot=await placeZone(n,MZ.filter(s=>!z[s]),'Tributbeschwörung');if(!slot)return;
  await mv(ctx,{act:'Tributbeschwörung',card:n,from:'hand',to:slot,cause:'rule'});
}
async function ruleSetST(ctx,n){const z=cur(),slot=isField(n)?(!z.fz?'fz':null):firstFree(z,SZ);if(!slot){toast('Keine freie Zone');return}await mv(ctx,{act:'Setzen',card:n,from:'hand',to:slot,fd:1,cause:'rule'})}
async function ruleFlip(ctx,n,zone){await mv(ctx,{act:'Flippbeschwörung',card:n,from:zone,to:zone,fd:0,cause:'rule'})}
function vSynchro(F,s){const sum=s.reduce((a,c)=>a+lv(c.n),0),t=s.filter(c=>isTuner(c.n)).length,m=matLine(F).match(/(\d+)\+? Tuners?/),need=m?+m[1]:1,e=[];
  if(sum!==lv(F))e.push(`Stufensumme ${sum}, benötigt ${lv(F)}`);if(t<need)e.push(`mindestens ${need} Tuner`);if(s.length-t<1)e.push('mindestens 1 Nicht-Tuner');return e.join(' · ')}
function vLink(F,s){const R=info(F).linkval||1,mn=s.length,mx=s.reduce((a,c)=>a+(isLink(c.n)?info(c.n).linkval||1:1),0),line=matLine(F),m=line.match(/^(\d+)(\+?)/),e=[];
  if(R<mn||R>mx)e.push(`Link-Bewertung ${R} passt nicht zu ${s.length} Material`);if(m&&s.length<+m[1])e.push(`mindestens ${m[1]} Material`);
  const inc=line.match(/including an? "([^"]+)"/);if(inc&&!s.some(c=>nm(c.n,inc[1])))e.push(`muss „${inc[1]}“ enthalten`);return e.join(' · ')}
async function ruleExtra(ctx,n,kind){
  ctx.src=n;const isS=kind==='Synchrobeschwörung';
  const m=await pickCards({title:kind,label:`${n}: ${matLine(n)}`,cands:candsFrom(cur(),['field'],(x,z,c2,c)=>isMon(x)&&!c.fd,ctx),min:1,max:6,src:n,validate:s=>isS?vSynchro(n,s):vLink(n,s)});
  if(!m)return;for(const c of m)await mv(ctx,{act:isS?'Synchromaterial':'Linkmaterial',card:c.n,from:c.zone,to:'gy',cause:'material'});
  await summon(ctx,n,'extra',kind,{cause:'rule'});
}

/* ---------- menu per card ---------- */
function menuFor(n,zone,c){
  const z=cur(),items=[],loc=SLOTS.includes(zone)?'field':zone,add=(label,fn,o={})=>items.push({label,fn,...o});
  if(zone==='hand'&&isMon(n)&&!isEx(n)){
    const noNS=/Cannot be Normal Summoned|Must be Ritual Summoned/i.test(desc(n))||isRitual(n);
    if(!noNS){const ns=nsState(n);
      if(lv(n)<=4){add('Normalbeschwören',ctx=>ruleNS(ctx,n),{pri:1,dis:ns});add('Verdeckt setzen',ctx=>ruleNS(ctx,n,true),{dis:ns})}
      else{const k=lv(n)>=7?2:1;add(`Tributbeschwörung (${k} Tribut${k>1?'e':''})`,ctx=>ruleTribute(ctx,n,k),{dis:ns||(myMons(z).length<k?'zu wenige Monster zum Tributen':'')})}}
  }
  if(zone==='hand'&&isST(n))add('Setzen',ctx=>ruleSetST(ctx,n));
  if(SLOTS.includes(zone)&&c&&c.fd&&isMon(n))add('Flippbeschwörung',ctx=>ruleFlip(ctx,n,zone),{pri:1});
  if(zone==='extra'&&isSynchro(n))add('Synchrobeschwörung',ctx=>ruleExtra(ctx,n,'Synchrobeschwörung'),{pri:1});
  if(zone==='extra'&&isLink(n))add('Linkbeschwörung',ctx=>ruleExtra(ctx,n,'Linkbeschwörung'),{pri:1});
  (EFFECTS[n]||[]).forEach((eff,i)=>{
    let ok=false;
    if(eff.at&&eff.at.includes('act'))ok=(zone==='hand'&&(isSpell(n)||eff.handAct))||(SLOTS.includes(zone)&&c&&c.fd&&isST(n));
    if(!ok&&eff.at)ok=loc==='field'?eff.at.includes('field')&&c&&!c.fd:eff.at.includes(loc);
    if(!ok)return;
    const o=optState(n,i),reqOk=!eff.req||eff.req(z);
    add(eff.l,()=>runEffect(n,zone,i),{dis:o.block||(!reqOk?'Bedingung nicht erfüllt':''),sub:[eff.cond,o.warn].filter(Boolean).join(' · '),eff:1,pri:!items.length});
  });
  if(zone==='hand'&&isSpell(n)&&!(EFFECTS[n]||[]).some(e=>e.at&&e.at.includes('act')))add('Aktivieren',async ctx=>{const z2=cur(),slot=firstFree(z2,SZ);if(slot){await mv(ctx,{act:'Aktivieren',card:n,from:'hand',to:slot,cause:'rule'});if(!stays(n))await mv(ctx,{act:'Aufgelöst',card:n,from:slot,to:'gy',cause:'rule'})}});
  return items;
}
/* manual moves for things the opponent does */
function manualFor(n,zone){
  const A=[],add=(label,to,act,o={})=>A.push({label,to,act,...o});
  if(zone!=='gy')add('In den Friedhof (durch Effekt)','gy','Senden',{cause:'effect'});
  if(SLOTS.includes(zone))add('Zerstört (Kampf)','gy','Zerstört',{cause:'battle'});
  if(zone!=='ban')add('Verbannen','ban','Verbannen',{cause:'effect'});
  if(zone!=='hand')add(isEx(n)?'Ins Extra Deck':'Auf die Hand',isEx(n)?'extra':'hand',isEx(n)?'Zurück ins Extra Deck':'Zur Hand',{cause:'effect'});
  if(zone!=='deck'&&!isEx(n))add('Ins Deck','deck','Zurück ins Deck',{cause:'effect'});
  if(SLOTS.includes(zone))add('Umdrehen',zone,'Umdrehen');
  return A;
}

/* ---------- render ---------- */
const frameCls=n=>info(n).type?'f-'+frame(n):'f-token';
function cardHtml(c,just){
  const im=!c.fd&&info(c.n).id?`<img src="img/${info(c.n).id}.jpg" alt="" loading="lazy" onerror="this.remove()"><span class="nb">${esc(c.n)}</span>`:'';
  return `<span class="card ${frameCls(c.n)}${c.fd?' fd':''}${just?' just':''}"><span class="cn">${esc(c.n)}</span><span class="cs">${c.fd?'verdeckt':esc(stat(c.n))}</span>${im}</span>`;
}
function render(){
  const a=document.activeElement,aid=a&&a.id,s1=a&&a.selectionStart,s2=a&&a.selectionEnd;
  renderDecks();renderBar();renderList();renderBoard();renderSteps();
  if(aid){const e=document.getElementById(aid);if(e&&e!==document.activeElement){e.focus();try{e.setSelectionRange(s1,s2)}catch{}}}
}
function renderDecks(){$('#decks').innerHTML=DECKS.map(d=>`<button role="tab" aria-selected="${d.id===S.deck}" data-deck="${esc(d.id)}">${esc(d.name)}</button>`).join('')}
function renderBar(){
  const list=deckCombos(),c=combo();
  $('#comboSel').innerHTML=(list.length?'':'<option value="">Noch keine Combo</option>')+list.map(x=>`<option value="${esc(x.id)}"${x.id===S.combo?' selected':''}>${esc(x.title||'Ohne Titel')}</option>`).join('');
  const t=$('#title'),d=$('#desc');
  if(document.activeElement!==t)t.value=c?c.title:'';if(document.activeElement!==d)d.value=c?c.desc:'';
  t.disabled=!c;$('#descBtn').disabled=!c;$('#dupBtn').disabled=!c;$('#delBtn').disabled=!c;
  if(!delArm)$('#delBtn').textContent='Löschen';
}
function renderList(){
  const d=deckObj();$('#deckName').textContent=d.name;
  const tot=k=>d[k].reduce((s,x)=>s+x[1],0);
  $('#deckCounts').textContent=`${tot('main')} / ${tot('extra')} / ${tot('side')}`;
  $('#secTabs').innerHTML=['main','extra','side'].map(k=>`<button aria-selected="${S.tab===k}" data-sec="${k}">${SECN[k]} ${tot(k)}</button>`).join('');
  const c=combo(),q=S.q.toLowerCase();
  $('#rows').innerHTML=d[S.tab].filter(([n])=>n.toLowerCase().includes(q)).map(([n,k])=>{
    const used=c?c.hand.filter(x=>x===n).length:0;
    const addB=S.tab==='main'?`<button class="add" data-addhand="${esc(n)}" ${used>=k?'disabled':''} aria-label="${esc(n)} zur Starthand">+${used?` <small>${used}</small>`:''}</button>`:'';
    return `<div class="row"><span class="cnt">${k}×</span><button class="nm" data-info="${esc(n)}" data-sec="${S.tab}">${thumb(n)}<span>${esc(n)}</span></button>${addB}</div>`;
  }).join('')||'<div class="emptybox">Keine Karte gefunden.</div>';
}
function renderBoard(){
  const c=combo(),{z}=sim(c,S.cur),last=c&&S.cur>0?c.steps[S.cur-1]:null,P=S.place,justAt=last&&last.to?last.to:null;
  let h='';
  LAYOUT.forEach(r=>r.forEach(k=>{
    if(!k){h+='<span class="gap"></span>';return}
    if(['gy','ban','deck','extra'].includes(k)){
      const arr=z[k],top=arr[arr.length-1];
      const face=(k==='gy'||k==='ban')&&top?cardHtml(top,justAt===k):(arr.length?'<span class="card back"></span>':'');
      h+=`<button class="z pile" data-pile="${k}" aria-label="${ZL[k]}: ${arr.length} Karten">${face}<span class="badge">${arr.length}</span>${arr.length&&(k==='deck'||k==='extra')?`<span class="zl" style="color:#cdbdf0">${SHORT[k]}</span>`:(!arr.length?`<span class="zl">${SHORT[k]}</span>`:'')}</button>`;return;
    }
    const card=z[k],cand=P&&P.pool.includes(k);
    h+=`<button class="z${cand?' cand':''}" data-slot="${k}" aria-label="${ZL[k]}${card?': '+esc(card.n):''}">${card?cardHtml(card,justAt===k):`<span class="zl">${SHORT[k]||''}</span>`}</button>`;
  }));
  $('#mat').innerHTML=h;
  $('#hand').innerHTML=z.hand.length?z.hand.map((x,i)=>`<button class="z" data-hand="${i}" data-name="${esc(x.n)}" aria-label="Hand: ${esc(x.n)}">${cardHtml(x,justAt==='hand'&&i===z.hand.length-1)}</button>`).join(''):`<span class="empty-hint">${c?'Leere Hand. Mit + in der Deckliste Karten zur Starthand legen.':'Mit + in der Deckliste eine Starthand legen, dann Karten anklicken.'}</span>`;
  $('#handInfo').textContent=`${z.hand.length} Karten · Deck ${z.deck.length}`;
  $('#duel').innerHTML=`<span class="lp"><b>${z.lp}</b> LP</span><span class="turn">Zug ${z.turn}</span><span class="ph">${PHASES.map(p=>`<i class="${p===z.phase?'on':''}">${esc(p.replace(' Phase','').replace('Main ','M').replace('Standby','SP').replace('Draw','DP').replace('Battle','BP').replace('End','EP'))}</i>`).join('')}</span><button id="nextPhase">Nächste Phase</button>`;
  const n=c?c.steps.length:0;$('#pos').textContent=S.cur===0?`Start · ${n} Schritte`:`Schritt ${S.cur} von ${n}`;
  $('#tPrev').disabled=$('#tFirst').disabled=S.cur===0;$('#tNext').disabled=$('#tLast').disabled=S.cur>=n;$('#tPlay').disabled=n===0;
  $('#tPlay').textContent=playT?'Stopp':'Abspielen';
  $('#banner').hidden=!P;
  if(P)$('#bannerText').textContent=`${P.label}: ${P.n}. Freie Zone auf dem Feld wählen.`;
}
function stepRoute(s){
  if(s.act==='Phase')return '';if(s.act==='LP')return '';
  if(!s.card)return '';
  if(s.from===s.to)return ZL[s.from];return s.to?`${ZL[s.from]} → ${ZL[s.to]}`:ZL[s.from];
}
function renderSteps(){
  const c=combo(),L=$('#stepList');
  if(!loaded){L.innerHTML='<li class="emptybox">Lade Combos…</li>';$('#stepCount').textContent='';return}
  if(!c){L.innerHTML=`<li class="emptybox"><p>Noch keine Combo für ${esc(deckObj().name)}.</p><p>Lege mit + in der Deckliste eine Starthand und klicke dann Karten an. Wie im Duell siehst du nur Aktionen, die Regeln oder Kartentext erlauben.</p><button data-new="1">Neue Combo anlegen</button></li>`;$('#stepCount').textContent='';return}
  const {errs}=sim(c,S.cur);
  $('#stepCount').textContent=`${c.steps.length} Schritte`;
  let h=`<li class="st${S.cur===0?' cur':''}"><button class="no" data-go="0">0</button><button class="tx" data-go="0"><span class="act">Starthand</span><div class="rt">${c.hand.length?c.hand.map(esc).join(', '):'noch leer'}</div></button><span></span></li>`;
  c.steps.forEach((s,i)=>{
    const route=stepRoute(s),title=s.act==='Phase'?'Phase: '+s.phase:s.act==='LP'?`LP ${s.lp>0?'+':''}${s.lp}`:s.act;
    h+=`<li class="st${S.cur===i+1?' cur':''}${errs[i]?' bad':''}${s.act==='Phase'?' phase':''}"><button class="no" data-go="${i+1}">${i+1}</button>
    <button class="tx" data-go="${i+1}"><span class="act">${esc(title)}</span>${s.card?` <span class="chip ${frameCls(s.card)}">${esc(s.card)}</span>`:''}${route?`<div class="rt">${esc(route)}${s.fd&&s.from!==s.to?' · verdeckt':''}</div>`:''}${errs[i]?`<div class="er">${esc(errs[i])}</div>`:''}</button>
    <span class="ops"><button data-up="${i}" aria-label="Nach oben" ${i?'':'disabled'}>↑</button><button data-down="${i}" aria-label="Nach unten" ${i<c.steps.length-1?'':'disabled'}>↓</button><button data-del="${i}" aria-label="Schritt löschen">✕</button></span>
    <input id="note-${esc(s.id)}" data-note="${i}" value="${esc(s.note)}" placeholder="Notiz"></li>`;
  });
  if(S.cur<c.steps.length)h+=`<li class="insert">Neue Aktionen werden nach Schritt ${S.cur} eingefügt.</li>`;
  L.innerHTML=h;
  const cu=L.querySelector('.st.cur');if(cu&&!L.contains(document.activeElement))cu.scrollIntoView({block:'nearest'});
}
function cardInfoHtml(n){
  const c=info(n),ty=isST(n)?`${c.race||''} ${isSpell(n)?'Zauberkarte':'Fallenkarte'}`:[c.attribute,c.race,(c.type||'').replace(' Monster',''),stat(n),c.atk!=null?`ATK ${c.atk}`+(c.def!=null?` / DEF ${c.def}`:''):''].filter(Boolean).join(' · ');
  return `<h3><span>${esc(n)}</span><button data-close="1" aria-label="Schließen">✕</button></h3><div class="tl">${esc(ty)}</div><div class="tx">${imgTag(n,'big')}${esc(c.desc||'Kein Kartentext gespeichert.')}</div>`;
}
function openCard(n,zone){
  const z=cur(),c=SLOTS.includes(zone)?z[zone]:null;
  let h=cardInfoHtml(n);
  if(zone&&!zone.startsWith('list')&&zone!=='deck'){
    const items=menuFor(n,zone,c),man=manualFor(n,zone);
    sheetCtx={card:{n,zone,items,man}};
    h+=`<div class="tl">Liegt in: ${esc(ZL[zone])}</div>`;
    h+=items.length?`<div class="acts one">${items.map((a,i)=>`<button data-mi="${i}" class="${a.pri&&!a.dis?'pri':''}" ${a.dis?'disabled':''}><span>${esc(a.label)}</span>${a.dis||a.sub?`<small>${esc(a.dis||a.sub)}</small>`:''}</button>`).join('')}</div>`:'<p class="tl">Laut Regeln und Kartentext gibt es hier gerade keine Aktion.</p>';
    if(zone==='hand'&&S.cur===0&&combo()&&combo().hand.includes(n))h+=`<div class="acts"><button data-unhand="1">Aus Starthand entfernen</button></div>`;
    h+=`<details class="man"><summary>Manuell verschieben (Effekte des Gegners, Kampf)</summary><div class="acts">${man.map((a,i)=>`<button data-man="${i}">${esc(a.label)}</button>`).join('')}</div></details>`;
  }else if(zone==='list-main'){
    const c2=combo(),k=(deckObj().main.find(x=>x[0]===n)||[0,0])[1],used=c2?c2.hand.filter(x=>x===n).length:0;
    sheetCtx={};h+=`<div class="acts"><button data-addhand="${esc(n)}" ${used>=k?'disabled':''}>Zur Starthand (${used}/${k})</button></div>`;
  }else sheetCtx={};
  openSheet(h);
}
function openPile(zone){
  const z=cur(),arr=z[zone];
  if(!arr.length){sheetCtx={};openSheet(`<h3><span>${ZL[zone]}</span><button data-close="1">✕</button></h3><p class="tl">Leer.</p>`);return}
  let items;
  if(zone==='gy'||zone==='ban')items=[...arr].reverse().map(c=>c.n);
  else{const m={};arr.forEach(c=>m[c.n]=(m[c.n]||0)+1);items=Object.keys(m).sort().map(n=>[n,m[n]])}
  const rows=items.map(it=>{const n=Array.isArray(it)?it[0]:it,k=Array.isArray(it)?it[1]+'× ':'';return `<button data-pick="${esc(n)}">${thumb(n)}<span class="cnt">${k}</span><span>${esc(n)}</span></button>`}).join('');
  sheetCtx={pile:zone};
  openSheet(`<h3><span>${ZL[zone]} · ${arr.length}</span><button data-close="1" aria-label="Schließen">✕</button></h3><p class="tl">${zone==='deck'?'Nur ansehen: Karten kommen über Effekte aus dem Deck.':zone==='gy'||zone==='ban'?'Oberste Karte zuerst.':'Karte wählen.'}</p><div class="pl">${rows}</div>`);
}
function addHand(n){const c=ensure(),k=(deckObj().main.find(x=>x[0]===n)||[0,0])[1];if(c.hand.filter(x=>x===n).length>=k)return;c.hand.push(n);save(c);render()}

/* ---------- animation ---------- */
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const isPile=z=>['hand','deck','extra','gy','ban'].includes(z);
function zoneEl(zone,name,last){
  if(SLOTS.includes(zone))return document.querySelector(`[data-slot="${zone}"]`);
  if(zone==='hand'){const hs=[...document.querySelectorAll('#hand button.z')].filter(b=>b.dataset.name===name);return last?hs[hs.length-1]:hs[0]}
  return document.querySelector(`[data-pile="${zone}"]`);
}
function srcRect(st){if(!st.card||!st.from)return null;const e=zoneEl(st.from,st.card,false);return e?e.getBoundingClientRect():null}
function toast(t){
  const el=$('#toast');el.textContent=t;el.hidden=false;
  if(RM.matches){clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,1200);return}
  el.getAnimations().forEach(a=>a.cancel());
  el.animate([{opacity:0,transform:'translate(-50%,8px)'},{opacity:1,transform:'translate(-50%,0)',offset:.15},{opacity:1,offset:.8},{opacity:0}],{duration:1400,easing:'ease-out'}).onfinish=()=>el.hidden=true;
}
function burst(el){if(!el)return;const b=document.createElement('span');b.className='burst';el.appendChild(b);setTimeout(()=>b.remove(),800)}
function runAnim(st,src){
  toast(st.card?`${st.act} · ${st.card}`:st.act==='Phase'?st.phase:st.act==='LP'?`${st.lp} LP`:st.act);
  if(RM.matches||!st.card)return;
  const dz=st.to||st.from,dst=zoneEl(dz,st.card,true);if(!dst)return;
  const card=dst.querySelector('.card');
  if(!st.to||st.from===st.to){
    if(card)card.animate(st.from===st.to?[{transform:'perspective(400px) rotateY(90deg)'},{transform:'none'}]:[{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(1.1)',filter:'brightness(1.6)'},{transform:'scale(1)',filter:'brightness(1)'}],{duration:st.from===st.to?380:650,easing:'ease-out'});
    if(st.from!==st.to)burst(dst);return;
  }
  if(!src)return;
  const r=dst.getBoundingClientRect(),g=document.createElement('div');g.className='ghost';
  g.innerHTML=cardHtml({n:st.card,fd:!!st.fd&&SLOTS.includes(st.to)});
  Object.assign(g.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});document.body.appendChild(g);
  const hide=card&&!isPile(st.to)||st.to==='hand'?card:null;if(hide)hide.style.opacity='0';
  const dx=src.left-r.left,dy=src.top-r.top,sx=src.width/r.width,sy=src.height/r.height,toPile=['gy','ban','deck','extra'].includes(st.to);
  const a=g.animate([{transform:`translate(${dx}px,${dy}px) scale(${sx},${sy})`,opacity:1},{transform:'none',opacity:toPile?.85:1}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});
  a.onfinish=()=>{g.remove();if(hide)hide.style.opacity='';
    if(/beschwörung/i.test(st.act)&&card){card.animate([{transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:320,easing:'cubic-bezier(.3,1.6,.5,1)'});burst(dst)}};
}

/* ---------- events ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.res!==undefined&&sheetRes){resolveSheet(+d.res);return}
  if(sheetCtx&&sheetCtx.pick){
    const pc=sheetCtx.pick,sel=sheetCtx.sel;
    if(d.pc!==undefined){const i=+d.pc;if(pc.max===1){resolveSheet([pc.cands[i]]);return}
      const k=sel.indexOf(i);if(k>=0)sel.splice(k,1);else if(sel.length<pc.max)sel.push(i);openSheet(pickHtml(pc,sel));return}
    if(d.pconf){const s=sel.map(i=>pc.cands[i]),msg=pc.validate&&pc.validate(s.filter(c=>!c.pseudo));if(msg){openSheet(pickHtml(pc,sel,msg));return}resolveSheet(s);return}
    if(d.pforce){resolveSheet(sel.map(i=>pc.cands[i]));return}
    if(d.pskip){resolveSheet([]);return}
  }
  if(d.deck){if(busy)return;S.deck=d.deck;S.tab='main';S.place=null;stopPlay();pickCombo();remember();render();return}
  if(d.sec&&!d.info){S.tab=d.sec;renderList();return}
  if(d.info){openCard(d.info,'list-'+d.sec);return}
  if(d.addhand){if(busy)return;addHand(d.addhand);if(!$('#ov').hidden)openCard(d.addhand,'list-main');return}
  if(d.close){closeSheet();return}
  if(d.mi!==undefined&&sheetCtx&&sheetCtx.card){const it=sheetCtx.card.items[+d.mi];closeSheet();if(it.eff)run(()=>it.fn());else run(ctx=>it.fn(ctx));return}
  if(d.man!==undefined&&sheetCtx&&sheetCtx.card){const {n,zone,man}=sheetCtx.card,a=man[+d.man];closeSheet();run(async ctx=>{await mv(ctx,{act:a.act,card:n,from:zone,to:a.to,cause:a.cause||'',note:'manuell'})});return}
  if(d.unhand){const c=combo(),i=c.hand.indexOf(sheetCtx.card.n);if(i>=0){c.hand.splice(i,1);save(c)}closeSheet();render();return}
  if(d.pick&&sheetCtx&&sheetCtx.pile){const zone=sheetCtx.pile;if(zone==='deck'||zone==='extra'&&false){openCard(d.pick,'list-x');return}openCard(d.pick,zone);return}
  if(d.slot){if(S.place){if(S.place.pool.includes(d.slot)){const p=S.place;S.place=null;renderBoard();p.res(d.slot)}return}if(busy)return;const z=cur();if(z[d.slot])openCard(z[d.slot].n,d.slot);return}
  if(d.pile){if(S.place||busy)return;openPile(d.pile);return}
  if(d.hand!==undefined){if(S.place||busy)return;const x=cur().hand[+d.hand];if(x)openCard(x.n,'hand');return}
  if(b.id==='nextPhase'){if(busy)return;run(async ctx=>{const z=cur(),i=PHASES.indexOf(z.phase),next=PHASES[(i+1)%PHASES.length];
    await mv(ctx,{act:'Phase',card:'',phase:next});
    if(next==='Draw Phase'){const dd=candsFrom(cur(),['deck'],null,ctx);if(dd.length){const s=await pickCards({title:'Draw Phase',label:'Welche Karte ziehst du?',cands:dd,min:1,max:1,optional:true});if(s&&s.length)await mv(ctx,{act:'Ziehen',card:s[0].n,from:'deck',to:'hand',cause:'rule'})}}});return}
  if(busy)return;
  if(d.go!==undefined){S.cur=+d.go;S.place=null;render();return}
  const c=combo();
  if(d.up!==undefined&&c){const i=+d.up;[c.steps[i-1],c.steps[i]]=[c.steps[i],c.steps[i-1]];save(c);render();return}
  if(d.down!==undefined&&c){const i=+d.down;[c.steps[i+1],c.steps[i]]=[c.steps[i],c.steps[i+1]];save(c);render();return}
  if(d.del!==undefined&&c){const i=+d.del;c.steps.splice(i,1);if(S.cur>i)S.cur--;save(c);render();return}
  if(d.new){newCombo();render();return}
});
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov')closeSheet()});
$('#newBtn').onclick=()=>{if(busy)return;stopPlay();newCombo();render();$('#title').focus();$('#title').select()};
$('#dupBtn').onclick=()=>{const c=combo();if(!c||busy)return;newCombo((c.title||'Combo')+' (Kopie)',c);render()};
$('#delBtn').onclick=()=>{
  const c=combo();if(!c||busy)return;
  if(!delArm){$('#delBtn').textContent='Wirklich löschen?';delArm=setTimeout(()=>{delArm=null;renderBar()},3000);return}
  clearTimeout(delArm);delArm=null;delete combos[c.id];dirty.delete(c.id);clearTimeout(timers[c.id]);
  if(store==='db')col.doc(c.id).delete().catch(()=>setSave('Löschen fehlgeschlagen'));else saveLocal();
  pickCombo();remember();render();
};
$('#saveBtn').onclick=async()=>{const c=combo();if(!c){setSave('Keine Combo zum Speichern');return}const ids=store==='db'?[...new Set([...dirty,c.id])]:[c.id];for(const id of ids)await flush(id)};
let dl=null;
$('#exportBtn').onclick=async()=>{
  const all=Object.values(combos).map(c=>({id:c.id,...canon(c)}));
  if(!all.length){setSave('Keine Combos zum Exportieren');return}
  const data=JSON.stringify({app:'combo-sim',version:2,exported:new Date().toISOString(),combos:all},null,1);
  const d=new Date(),fn=`combos-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
  if(!dl){try{dl=window.claude&&claude.use?await claude.use('downloads'):null}catch{dl=null}}
  if(!dl){setSave('Export ist hier nicht möglich');return}
  try{await dl.save({filename:fn,data});setSave(`${all.length} Combos exportiert`)}catch(e){setSave(e&&e.code==='cancelled'?'Export abgebrochen':'Export fehlgeschlagen')}
};
$('#importFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  let j;try{j=JSON.parse(await f.text())}catch{setSave('Datei ist kein gültiger Export');return}
  const list=Array.isArray(j&&j.combos)?j.combos:[];let n=0,skip=0;
  const have=new Set(Object.values(combos).map(c=>JSON.stringify({...canon(c),created:0,updated:0})));
  for(const x of list){
    if(!x||!DECKS.some(d=>d.id===x.deck)||!Array.isArray(x.steps)||!Array.isArray(x.hand)){skip++;continue}
    const c={...canon({...x,steps:x.steps.map(s=>({...s,id:String(s.id||uid())}))}),id:uid()};
    if(have.has(JSON.stringify({...canon(c),created:0,updated:0}))){skip++;continue}
    c.created=c.created||Date.now();combos[c.id]=c;await flush(c.id);n++;
  }
  setSave(`${n} importiert${skip?`, ${skip} übersprungen`:''}`);if(n&&!combo())pickCombo();render();
};
$('#descBtn').onclick=()=>{$('#desc').hidden=!$('#desc').hidden;if(!$('#desc').hidden)$('#desc').focus()};
$('#comboSel').onchange=e=>{if(busy)return;S.combo=e.target.value||null;S.cur=0;S.place=null;stopPlay();remember();render()};
$('#title').oninput=e=>{const c=combo();if(!c)return;c.title=e.target.value;save(c);const o=$('#comboSel').selectedOptions[0];if(o)o.textContent=c.title||'Ohne Titel'};
$('#desc').oninput=e=>{const c=combo();if(!c)return;c.desc=e.target.value;save(c)};
$('#q').oninput=e=>{S.q=e.target.value;renderList()};
$('#stepList').addEventListener('input',e=>{const i=e.target.dataset.note;const c=combo();if(i===undefined||!c)return;c.steps[+i].note=e.target.value;save(c)});
$('#noteBtn').onclick=()=>{if(busy)return;const c=ensure();const id=uid();c.steps.splice(S.cur,0,{id,act:'Notiz',card:'',from:'',to:'',fd:0,note:''});S.cur++;save(c);render();document.getElementById('note-'+id)?.focus()};
$('#cancelPlace').onclick=()=>{const p=S.place;S.place=null;renderBoard();if(p)p.res(null)};
const go=k=>{if(busy)return;const c=combo(),n=c?c.steps.length:0,t=Math.max(0,Math.min(n,k));
  const st=c&&t===S.cur+1?c.steps[S.cur]:null,src=st?srcRect(st):null;S.cur=t;S.place=null;render();if(st)runAnim(st,src)};
$('#tFirst').onclick=()=>go(0);$('#tPrev').onclick=()=>go(S.cur-1);$('#tNext').onclick=()=>go(S.cur+1);$('#tLast').onclick=()=>go(1e9);
function stopPlay(){if(playT){clearInterval(playT);playT=null}}
$('#tPlay').onclick=()=>{
  if(playT){stopPlay();renderBoard();return}
  const c=combo();if(!c||!c.steps.length||busy)return;if(S.cur>=c.steps.length)S.cur=0;
  playT=setInterval(()=>{const c2=combo();if(!c2||S.cur>=c2.steps.length){stopPlay();renderBoard();return}go(S.cur+1)},1000);render();
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!$('#ov').hidden)closeSheet();else if(S.place){const p=S.place;S.place=null;renderBoard();p.res(null)}return}
  if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)||!$('#ov').hidden)return;
  if(e.key==='ArrowRight')go(S.cur+1);if(e.key==='ArrowLeft')go(S.cur-1);
});
(async()=>{
  try{const [cr,dr]=await Promise.all([fetch('cards.json'),fetch('decks.json')]);CARDS=await cr.json();DECKS=await dr.json()}
  catch(e){$('#stepList').innerHTML='<li class="emptybox">Kartendaten konnten nicht geladen werden.</li>';return}
  let d=null;try{d=localStorage.getItem('combo-sim-deck')}catch{}
  S.deck=DECKS.some(x=>x.id===d)?d:DECKS[0].id;
  render();initDb();
})();
}
