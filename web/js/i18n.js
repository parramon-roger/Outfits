// Catalan (default) + English. t('key',{x:1}) replaces {x}. Add a language = add a column.
const R={
'nav.today':['Avui','Today'],'nav.outfit':['Outfit','Outfit'],'nav.wardrobe':['Armari','Wardrobe'],'nav.check':['Compra','Shop check'],
'city':['Ciutat','City'],'set':['Afegeix','Set'],'myloc':['La meva ubicació','My location'],'here':['Aquí','Here'],'add3':['Afegeix fins a 3 llocs','Add up to 3 places'],
'tap':['Toca «◎ Aquí» o escriu una ciutat.','Tap “◎ Here” or type a city.'],'loading':['Carregant…','Loading…'],'wxerr':['Temps no disponible','Weather unavailable'],
'feels':['sensació','feels'],'wind':['vent','wind'],'needitems':['Afegeix almenys una peça de dalt i una de baix a l’armari per veure suggeriments.','Add at least one top and one bottom to get suggestions.'],
'use':['Fes-lo servir','Use'],'blocked':['Ubicació bloquejada: escriu una ciutat','Location blocked: type a city'],'nocity':['Ciutat no trobada','City not found'],'searchfail':['Ha fallat la cerca','Search failed'],
'w.clear':['Serè','Clear'],'w.cloudy':['Ennuvolat','Cloudy'],'w.fog':['Boira','Fog'],'w.drizzle':['Plugim','Drizzle'],'w.rain':['Pluja','Rain'],'w.snow':['Neu','Snow'],'w.showers':['Ruixats','Showers'],'w.storm':['Tempesta','Storm'],
'tpl.casual':['Casual','Casual'],'tpl.work':['Feina','Work'],'tpl.training':['Entrenament','Training'],'tpl.night':['Sortir','Going out'],'tpl.travel':['Viatge','Travel'],
'look.any':['Qualsevol estil','Any style'],'look.classic':['Clàssic','Classic'],'look.minimalist':['Minimalista','Minimalist'],'look.old_money':['Old money','Old money'],'look.streetwear':['Streetwear','Streetwear'],'look.sporty':['Esportiu','Sporty'],'look.smart_casual':['Smart casual','Smart casual'],
'cat.top':['Dalt','Tops'],'cat.bottom':['Baix','Bottoms'],'cat.outer':['Abric','Outerwear'],'cat.shoes':['Sabates','Shoes'],'cat.acc':['Complements','Accessories'],
'sub':['Tipus de complement','Accessory type'],'sub.watch':['Rellotge','Watch'],'sub.scarf':['Bufanda','Scarf'],'sub.gloves':['Guants','Gloves'],'sub.cap':['Gorra','Cap'],'sub.bag':['Bossa','Bag'],'sub.earrings':['Arracades','Earrings'],'sub.bracelet':['Braçalet','Bracelet'],'sub.ring':['Anell','Ring'],'sub.piercing':['Piercing','Piercing'],'sub.sunglasses':['Ulleres de sol','Sunglasses'],'sub.other':['Altres','Other'],
'sty.casual':['Casual','Casual'],'sty.work':['Feina','Work'],'sty.sport':['Esport','Sport'],'sty.night':['Nit','Night'],
'n.rain1':['pluja coberta','rain covered'],'n.rain2':['pot ploure, porta paraigua','rain likely, bring an umbrella'],'n.under':['{a} sota {b}','{a} under {b}'],'n.plus':['{a} + {b}','{a} + {b}'],
'items':['peces','items'],'local':['guardat només en aquest dispositiu','stored on this device only'],'additem':['Afegeix peça','Add item'],'edititem':['Edita la peça','Edit item'],'export':['Exporta','Export'],'import':['Importa','Import'],'demo':['Carrega peces de prova','Load demo items'],
'all':['Tot','All'],'empty':['Encara no hi ha res aquí.','Nothing here yet.'],'confirmdel':['Vols esborrar aquesta peça?','Delete this item?'],'badfile':['Fitxer de còpia no vàlid','Invalid backup file'],
'photo':['Foto del davant (se’n treu el fons i el penjador)','Front photo (background and hanger get removed)'],'photob':['Foto del darrere (opcional)','Back photo (optional)'],'name':['Nom','Name'],'type':['Tipus','Type'],'warmth':['Abrigada','Warmth'],'rain':['Resistent a l’aigua','Water-resistant'],
'laundry':['A la bugada (no se suggereix)','In the laundry (skipped in suggestions)'],'looks':['Estils','Styles'],'save':['Desa','Save'],'cancel':['Cancel·la','Cancel'],'delete':['Esborra','Delete'],'processing':['Processant…','Processing…'],
'outfit.sub':['Tria peces o deixa que l’estilista triï, i mira el look sencer.','Pick pieces or let the stylist choose, then see the full look.'],'suggest':['● Suggereix pel temps actual','● Suggest for current weather'],'none':['Cap','None'],'bugada':['(bugada)','(laundry)'],'d3':['Veure en 3D','View in 3D'],
'acc1':['Complement 1','Accessory 1'],'acc2':['Complement 2','Accessory 2'],'acc3':['Complement 3','Accessory 3'],'nothing':['Encara no has triat res.','Nothing selected yet.'],
'check.sub':['Foto o captura d’una peça que vols comprar. Mira amb què combina i què ja tens de semblant.','Photo or screenshot of something you might buy. See what it matches and what you already own.'],
'choose':['Tria una foto','Choose photo'],'cleaning':['Netejant la foto…','Cleaning photo…'],'verdict':['Veredicte','Verdict'],
'sim':['Ja tens {n} peça(es) semblant(s): {names}.','You already own {n} similar piece(s): {names}.'],'nosim':['No tens res de semblant.','Nothing similar in your wardrobe.'],
'works':['Combina amb {a} de {b} peces pel color.','Works with {a} of {b} pieces by colour.'],'noouts':['Afegeix peces de dalt i de baix per veure outfits.','Add tops and bottoms to see outfits.']
,'warmthhelp':['1 estiu · 2 lleuger · 3 entretemps · 4 hivern · 5 molt d’abric','1 summer · 2 light · 3 mid-season · 4 winter · 5 very warm']
,'flip':['Davant / darrere','Front / back'],'slot':['Moment','Occasion'],'slot.work':['Feina','Work'],'slot.gym':['Gimnàs','Gym'],'slot.out':['Sortir','Going out'],'slot.home':['Casa','Home'],'slot.other':['Altre','Other']
,'nav.diary':['Registre','Log'],'diary.sub':['Què t’has posat i com t’ha anat.','What you wore and how it went.'],'stats':['Estadístiques','Stats'],'worn':['Més portades','Most worn'],'idle':['Fa 30 dies o més que no les portes','Not worn in 30+ days'],
'avg':['Valoració mitjana','Average rating'],'logged':['outfits registrats','outfits logged'],'reuse':['Torna-ho a posar','Wear again'],'noday':['Cap outfit aquest dia.','No outfit on this day.'],'rate':['Valora','Rate'],
'logit':['Registra aquest outfit','Log this outfit'],'date':['Data','Date'],'studio.title':['Vista 3D','3D view'],'studio.hint':['Arrossega per girar, roda o pessiga per fer zoom.','Drag to rotate, scroll or pinch to zoom.'],'back':['Torna a l’outfit','Back to outfit'],
'brush':['Mida de la goma','Eraser size'],'reset':['Restaura','Reset'],'erasehelp':['Esborra el que sobri (penjador, fons) amb el dit o el ratolí.','Erase leftovers (hanger, background) with finger or mouse.']};
let L=localStorage.lang||'ca';
export const lang=()=>L;
export const setLang=l=>{L=l;localStorage.lang=l};
export const t=(k,o)=>{let s=R[k]?.[L==='ca'?0:1]??k;if(o)for(const x in o)s=s.replace('{'+x+'}',o[x]);return s};
