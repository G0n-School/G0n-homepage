"use strict";
const n=(v,d=0)=>{const x=Number(v);return Number.isFinite(x)?x:d};
const yen=v=>`${Math.round(v).toLocaleString("ja-JP")}円`;
const num=(v,d=0)=>Number(v).toLocaleString("ja-JP",{maximumFractionDigits:d});
const parseDate=s=>{if(!s)return null;const[a,b,c]=String(s).split("-").map(Number);const d=new Date(a,(b||1)-1,c||1);return Number.isNaN(d)?null:d};
const addDays=(d,days)=>{const x=new Date(d);x.setDate(x.getDate()+days);return x};
const diffDays=(a,b)=>Math.round((new Date(b.getFullYear(),b.getMonth(),b.getDate())-new Date(a.getFullYear(),a.getMonth(),a.getDate()))/864e5);
const fmt=d=>d?`${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}（${"日月火水木金土"[d.getDay()]}）`:"—";
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const rows=s=>String(s||"").split(/\n/).map(x=>x.trim()).filter(Boolean).map(x=>x.split(/[,、\t]/).map(y=>y.trim()));
const ceilTo=(v,u)=>Math.ceil(v/u)*u;
function ics(events){const esc=s=>String(s).replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,");const body=events.map((e,i)=>["BEGIN:VEVENT",`UID:benri-${Date.now()}-${i}@benri-lab`,`DTSTAMP:${iso(today()).replaceAll("-","")}T090000`,`DTSTART;VALUE=DATE:${iso(e.date).replaceAll("-","")}`,`SUMMARY:${esc(e.title)}`,"END:VEVENT"].join("\r\n")).join("\r\n");return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//benri-lab//JP\r\n${body}\r\nEND:VCALENDAR\r\n`}
const F=(key,label,type,def,extra={})=>({key,label,type,def,...extra});

const TOOLS=[
{id:"rokuyo-weekend",icon:"🗓️",cat:"手続き",title:"大安×週末 日候補ファインダー",desc:"入籍・納車・開業に。基準日の六曜から大安／友引の週末を探します。",inputs:[
 F("base","基準日","date",iso(today())),F("rokuyo","基準日の六曜","select","大安",{options:["先勝","友引","先負","仏滅","大安","赤口"]}),
 F("purpose","用途","select","入籍",{options:["入籍","納車","開業・開店","引っ越し","地鎮祭・上棟","その他"]}),
 F("weekend","土日だけに絞る","checkbox",true),F("span","探す期間（日）","number",180)],
 compute(v){const order=["先勝","友引","先負","仏滅","大安","赤口"];const base=parseDate(v.base)||today();const start=order.indexOf(v.rokuyo);const found=[];
  for(let i=0;i<n(v.span,180)&&found.length<12;i++){const d=addDays(base,i);const r=order[(start+i)%6];if(!["大安","友引"].includes(r))continue;if(v.weekend&&![0,6].includes(d.getDay()))continue;found.push(`${fmt(d)}　${r}`)}
  return{headline:found.length?`${v.purpose}の候補は ${found[0]}`:"候補が見つかりませんでした",lines:["六曜は6日周期で回るため、基準日の六曜が分かれば先の日付を正確にたどれます。","",...found,"","※祝日・役所の開庁・店舗営業日は別途確認してください。"]}}},

{id:"town-association",icon:"🏘️",cat:"暮らし",title:"町内会 集金＆回覧プランナー",desc:"班長の集金残り・1日あたりの回る軒数・不在時の置き手紙まで。",inputs:[
 F("households","担当世帯数","number",24),F("fee","1世帯あたり会費（円）","number",3000),F("collected","集金済み世帯数","number",9),
 F("deadline","締切日","date",iso(addDays(today(),14))),F("name","班長名（文面用・任意）","text","")],
 compute(v){const total=n(v.households),done=Math.min(n(v.collected),total),left=total-done,dl=parseDate(v.deadline)||today(),days=Math.max(diffDays(today(),dl),0);
  const pace=days>0?Math.ceil(left/days):left;
  return{headline:`残り ${left}世帯 ／ ${yen(left*n(v.fee))}`,lines:[`集金総額の見込み：${yen(total*n(v.fee))}（済み ${yen(done*n(v.fee))}）`,`締切 ${fmt(dl)} まで あと${days}日 → 1日 ${pace}軒ペースで回れば間に合います。`,"","【不在時の置き手紙】",`町内会費（${yen(n(v.fee))}）の集金でお伺いしました。ご不在でしたので、改めてお伺いします。ご都合のよい日時があればお知らせください。${v.name?`班長 ${v.name}`:""}`]}}},

{id:"otoshidama",icon:"🧧",cat:"お金",title:"お年玉 新札両替＆袋分け計算",desc:"子ども全員の年齢から金額・必要な新札の枚数・袋の数を一括計算。",inputs:[
 F("ages","子どもの年齢（カンマ区切り）","textarea","3, 7, 12, 16",{help:"例：3, 7, 12"}),F("rel","関係","select","親戚",{options:["親戚","友人・知人","自分の子・孫"]})],
 compute(v){const ages=String(v.ages).split(/[,、\s]+/).map(x=>parseInt(x)).filter(x=>Number.isFinite(x));
  const amt=a=>a<=2?1000:a<=5?2000:a<=11?3000:a<=17?5000:10000;
  const list=ages.map(a=>({a,m:amt(a)}));const total=list.reduce((s,x)=>s+x.m,0);
  let rest=total;const bills=[10000,5000,1000].map(b=>{const c=Math.floor(rest/b);rest-=c*b;return`${b.toLocaleString()}円札 × ${c}枚`}).filter(x=>!x.endsWith("× 0枚"));
  return{headline:`合計 ${yen(total)} ／ 袋 ${list.length}枚`,lines:[...list.map(x=>`${x.a}歳 → ${yen(x.m)}`),"",`用意する新札：${bills.join("、")||"なし"}`,"袋の表書きは「お年玉」、裏に自分の名前を書くのが一般的です。","※金額は目安です。家庭・地域の慣習を優先してください。"]}}},

{id:"celebration-year",icon:"🎂",cat:"暮らし",title:"七五三・長寿祝い 対象年判定",desc:"生まれた年から、今年／来年が七五三や還暦・米寿に当たるか判定。",inputs:[
 F("birth","生まれた年","number",2020),F("target","調べる年","number",new Date().getFullYear())],
 compute(v){const age=n(v.target)-n(v.birth),kazoe=age+1;const hits=[];
  if([3,5,7].includes(kazoe))hits.push(`七五三（数え${kazoe}歳）`);if([3,5,7].includes(age))hits.push(`七五三（満${age}歳で祝う場合）`);
  const longevity={60:"還暦",70:"古希",77:"喜寿",80:"傘寿",88:"米寿",90:"卒寿",99:"白寿",100:"百寿"};
  if(longevity[age])hits.push(`${longevity[age]}（満${age}歳）`);
  const next=Object.keys(longevity).map(Number).filter(a=>a>age).sort((a,b)=>a-b)[0];
  return{headline:hits.length?`${v.target}年は ${hits.join("・")} の年です`:`${v.target}年は大きな節目の年ではありません`,
   lines:[`満年齢（その年に迎える）：${age}歳／数え年：${kazoe}歳`,next?`次の長寿祝いは ${longevity[next]}（満${next}歳）＝ ${n(v.birth)+next}年です。`:"","七五三は満年齢で祝う家庭も増えています。写真館・神社の予約は秋の週末から埋まります。"]}}},

{id:"kouden-gaeshi",icon:"🕊️",cat:"お金",title:"香典返し 半返し＆のし書きプランナー",desc:"いただいた香典額から半返しの品物予算と、のし・挨拶状の文面を生成。",inputs:[
 F("amount","いただいた香典（円）","number",10000),F("name","故人の姓（文面用・任意）","text",""),F("people","返す相手の人数","number",5)],
 compute(v){const half=n(v.amount)/2;const tiers=[2000,2500,3000,3500,4000,5000,6000,8000,10000,15000,20000];
  const pick=tiers.reduce((best,t)=>Math.abs(t-half)<Math.abs(best-half)?t:best,tiers[0]);
  return{headline:`1件あたり ${yen(pick)} 前後の品物が目安`,lines:[`半返しの基準：${yen(n(v.amount))} ÷ 2 = ${yen(half)}`,`${n(v.people)}件分なら合計 約${yen(pick*n(v.people))}（送料別）`,"","のし：黒白結び切り／表書き「志」"+(v.name?`／下段「${v.name}家」`:""),"【挨拶状の一文】","このたびは亡き〇〇の葬儀に際し、ご厚志を賜り誠にありがとうございました。心ばかりの品をお送りいたしますので、ご笑納いただければ幸いです。","※地域により「即日返し」や半返しをしない慣習もあります。"]}}},

{id:"moving-boxes",icon:"📦",cat:"暮らし",title:"引っ越し段ボール＆挨拶品 同時計算",desc:"間取りと人数から段ボール数、近隣挨拶の軒数と予算を同時に出します。",inputs:[
 F("layout","間取り","select","2LDK",{options:["1K","1LDK","2LDK","3LDK","4LDK・一戸建て"]}),F("people","人数","number",2),
 F("books","本・書類の多さ","select","普通",{options:["少ない","普通","多い（本棚2つ以上）"]}),
 F("housing","住まい","select","マンション・アパート",{options:["マンション・アパート","一戸建て"]}),F("gift","挨拶品 1軒あたり予算（円）","number",800)],
 compute(v){const base={"1K":15,"1LDK":25,"2LDK":40,"3LDK":60,"4LDK・一戸建て":85}[v.layout]||40;
  const extra=(n(v.people,1)-1)*8+(v.books.startsWith("多い")?15:v.books==="少ない"?-5:0);
  const boxes=Math.max(base+extra,5);const neighbors=v.housing==="一戸建て"?6:4;
  return{headline:`段ボール 約${boxes}箱 ／ 挨拶 ${neighbors}軒で ${yen(neighbors*n(v.gift))}`,
   lines:[`内訳の目安：大（衣類・布団）${Math.round(boxes*.35)}箱／中（キッチン・雑貨）${Math.round(boxes*.45)}箱／小（本・重い物）${boxes-Math.round(boxes*.35)-Math.round(boxes*.45)}箱`,
   v.housing==="一戸建て"?"挨拶先：両隣・向かい3軒・裏3軒が目安です。":"挨拶先：両隣・真上・真下の4軒が目安です。",
   "挨拶品は洗剤・タオル・お菓子など消えものが無難。引っ越し当日〜1週間以内に。","【挨拶の一言】","本日引っ越してまいりました〇〇と申します。引っ越し作業でご迷惑をおかけしますが、どうぞよろしくお願いいたします。"]}}},

{id:"typhoon-tape",icon:"🌀",cat:"暮らし",title:"台風 窓養生テープ必要長さ計算",desc:"窓の寸法と枚数から、米字／井字貼りに必要なテープの長さと巻数を計算。",inputs:[
 F("count","窓の枚数","number",4),F("w","窓の幅（cm）","number",150),F("h","窓の高さ（cm）","number",120),
 F("pattern","貼り方","select","米字",{options:["米字","井字"]}),F("roll","テープ1巻の長さ（m）","number",25),F("perimeter","窓枠の四辺も貼る","checkbox",true)],
 compute(v){const w=n(v.w)/100,h=n(v.h)/100,diag=Math.hypot(w,h);
  let per=v.pattern==="米字"?diag*2+w+h:(w+h)*2; if(v.perimeter)per+=(w+h)*2;
  const total=per*n(v.count)*1.1;const rolls=Math.ceil(total/Math.max(n(v.roll,25),1));
  return{headline:`テープ 約${num(total,1)}m ／ ${rolls}巻`,lines:[`窓1枚あたり 約${num(per,1)}m（予備1割込みで計算）`,"貼るのは室内側。ガラスが割れても飛散を抑えるのが目的です。","カーテンを閉め、窓際の物を離すことも忘れずに。養生テープは剥がし跡が残りにくいものを。"]}}},

{id:"water-outage",icon:"🚰",cat:"暮らし",title:"断水 トイレ水量＆備蓄計算",desc:"人数と日数から、飲料水とトイレ用水、2Lボトル・ポリタンクの数を計算。",inputs:[
 F("people","人数","number",3),F("days","想定日数","number",3),F("flush","1人1日のトイレ回数","number",5),F("perFlush","1回に流す水（L）","number",6)],
 compute(v){const drink=n(v.people)*n(v.days)*3;const toilet=n(v.people)*n(v.days)*n(v.flush)*n(v.perFlush);const total=drink+toilet;
  return{headline:`合計 約${num(total)}L の水が必要`,lines:[`飲料・調理：${num(drink)}L（1人1日3L）→ 2Lボトル ${Math.ceil(drink/2)}本`,`トイレ用：${num(toilet)}L → 20Lポリタンク ${Math.ceil(toilet/20)}個分`,"トイレはバケツで一気に流すと少ない水でも流れます。浴槽に水を張っておくのが現実的です。","※マンションは停電でポンプが止まると断水することがあります。"]}}},

{id:"last-train",icon:"🚃",cat:"仕事",title:"終電逆算・飲み会解散時刻",desc:"終電から逆算して「何時に店を出るか」と、逃した場合のタクシー割り勘。",inputs:[
 F("last","終電の時刻","text","23:48",{help:"例 23:48／0:15"}),F("walk","店から駅まで（分）","number",8),F("buffer","余裕（分）","number",10),
 F("taxi","タクシー代の見込み（円）","number",6000),F("people","タクシーを割る人数","number",3)],
 compute(v){const m=String(v.last).match(/(\d{1,2}):(\d{2})/);let mins=m?+m[1]*60+ +m[2]:23*60+48;if(mins<12*60)mins+=24*60;
  const leave=mins-n(v.walk)-n(v.buffer);const hh=Math.floor(leave/60)%24,mm=String(leave%60).padStart(2,"0");
  return{headline:`${hh}:${mm} までに店を出れば間に合います`,lines:[`終電 ${v.last} − 徒歩${n(v.walk)}分 − 余裕${n(v.buffer)}分`,`逃した場合：タクシー ${yen(n(v.taxi))} ÷ ${n(v.people)}人 = 1人 ${yen(n(v.taxi)/Math.max(n(v.people),1))}`,"幹事は解散時刻を最初に宣言すると、だらだら延長を防げます。"]}}},

{id:"souvenir-budget",icon:"🎁",cat:"仕事",title:"お土産 配布予算配分",desc:"職場・家族・上司への配分と、個包装パックの必要数を予算内で最適化。",inputs:[
 F("budget","総予算（円）","number",8000),F("coworkers","職場で配る人数","number",18),F("pack","1箱の個数","number",12),
 F("boxPrice","1箱の価格（円）","number",1620),F("boss","上司用に別途（円）","number",2000),F("family","家族用に別途（円）","number",2500)],
 compute(v){const boxes=Math.ceil(n(v.coworkers)/Math.max(n(v.pack),1));const office=boxes*n(v.boxPrice);
  const total=office+n(v.boss)+n(v.family);const diff=n(v.budget)-total;
  return{headline:diff>=0?`予算内です（残り ${yen(diff)}）`:`予算オーバー ${yen(-diff)}`,
   lines:[`職場用：${boxes}箱 × ${yen(n(v.boxPrice))} = ${yen(office)}（${boxes*n(v.pack)}個、余り${boxes*n(v.pack)-n(v.coworkers)}個）`,
   `上司用 ${yen(n(v.boss))}／家族用 ${yen(n(v.family))}／合計 ${yen(total)}`,
   diff<0?"箱数を減らすか、上司用・家族用を調整してください。":"残りで自分用を買っても大丈夫です。"]}}},

{id:"suitcase",icon:"🧳",cat:"暮らし",title:"スーツケース3辺＆重量配分",desc:"3辺の和と重量が航空会社の制限に収まるか、その場で判定。",inputs:[
 F("w","幅（cm）","number",45),F("h","高さ（cm）","number",65),F("d","奥行き（cm）","number",28),
 F("limit","3辺の和の制限","select","158",{options:["100","115","158"],help:"機内持込は115cm前後、預け入れは158cmが一般的"}),
 F("weight","荷物の重さ（kg）","number",18),F("wlimit","重量制限（kg）","number",23)],
 compute(v){const sum=n(v.w)+n(v.h)+n(v.d),lim=n(v.limit),over=sum-lim,wOver=n(v.weight)-n(v.wlimit);
  return{headline:over<=0&&wOver<=0?"制限内に収まっています":"制限オーバーがあります",
   lines:[`3辺の和：${num(sum)}cm（制限 ${lim}cm、${over>0?`${num(over)}cm超過`:`あと${num(-over)}cm余裕`}）`,
   `重量：${num(n(v.weight),1)}kg（制限 ${n(v.wlimit)}kg、${wOver>0?`${num(wOver,1)}kg超過 → 手荷物へ移すか減らしてください`:`あと${num(-wOver,1)}kg余裕`}）`,
   "※車輪・持ち手を含む外寸で測る会社が多いです。搭乗前に公式条件を確認してください。"]}}},

{id:"supply-reorder",icon:"🧴",cat:"暮らし",title:"消耗品 残量＆注文タイミング逆算",desc:"コンタクト・常備品など「あと何日で切れるか」と注文すべき日を計算。",inputs:[
 F("item","品名","text","コンタクトレンズ"),F("left","残り（個・枚・回分）","number",18),F("perDay","1日の使用量","number",2),
 F("lead","配送にかかる日数","number",3),F("safety","安全在庫（日分）","number",5),F("start","今日の日付","date",iso(today()))],
 compute(v){const start=parseDate(v.start)||today();const days=Math.floor(n(v.left)/Math.max(n(v.perDay),.01));
  const empty=addDays(start,days);const orderBy=addDays(empty,-(n(v.lead)+n(v.safety)));
  return{headline:`${v.item}は あと${days}日分（${fmt(empty)}頃に切れます）`,
   lines:[`注文の期限：${fmt(orderBy)}${diffDays(start,orderBy)<0?"（もう過ぎています。今すぐ注文を）":""}`,
   `計算：残り${n(v.left)} ÷ 1日${n(v.perDay)} = ${days}日分。配送${n(v.lead)}日＋安全在庫${n(v.safety)}日を引いて逆算しました。`]}}},

{id:"cat-supplies",icon:"🐱",cat:"暮らし",title:"猫の餌＆トイレ砂 残日数計算",desc:"残量から餌と砂の切れる日を出し、早い方に合わせて注文日を決めます。",inputs:[
 F("foodLeft","餌の残り（g）","number",1200),F("foodPerDay","1日の餌（g）","number",60),
 F("litterLeft","トイレ砂の残り（L）","number",8),F("litterPerWeek","1週間の砂消費（L）","number",3),
 F("lead","配送日数","number",2),F("start","今日の日付","date",iso(today()))],
 compute(v){const start=parseDate(v.start)||today();
  const foodDays=Math.floor(n(v.foodLeft)/Math.max(n(v.foodPerDay),1));
  const litterDays=Math.floor(n(v.litterLeft)/Math.max(n(v.litterPerWeek),.1)*7);
  const sooner=Math.min(foodDays,litterDays);const orderBy=addDays(start,sooner-n(v.lead)-3);
  return{headline:`先に切れるのは${foodDays<=litterDays?"餌":"トイレ砂"}（あと${sooner}日）`,
   lines:[`餌：あと${foodDays}日（${fmt(addDays(start,foodDays))}頃）`,`トイレ砂：あと${litterDays}日（${fmt(addDays(start,litterDays))}頃）`,
   `まとめて注文する期限：${fmt(orderBy)}（配送${n(v.lead)}日＋予備3日）`]}}},

{id:"exchange-calendar",icon:"🌿",cat:"暮らし",title:"交換・お供え カレンダー生成",desc:"榊・仏壇のお供え・浄水器など、周期のある交換をカレンダー用ファイルに。",inputs:[
 F("items","項目（1行に「名前,周期日数」）","textarea","神棚の榊,15\n仏壇のお供え,7\n浄水器カートリッジ,90\n換気扇フィルター,60"),
 F("base","起点日（最後に替えた日）","date",iso(today())),F("times","先何回分まで作るか","number",6)],
 compute(v){const base=parseDate(v.base)||today();const events=[];const lines=[];
  for(const[name,cycle]of rows(v.items)){const c=n(cycle);if(!name||c<=0)continue;
   for(let i=1;i<=n(v.times,6);i++)events.push({date:addDays(base,c*i),title:`${name}を交換`});
   lines.push(`${name}：次回 ${fmt(addDays(base,c))}（${c}日周期）`)}
  events.sort((a,b)=>a.date-b.date);
  return{headline:`${lines.length}項目の交換予定を作りました`,lines:[...lines,"","下のボタンでカレンダー用ファイル（.ics）を保存できます。"],
   download:{filename:"exchange-calendar.ics",content:ics(events)}}}},

{id:"doujin-breakeven",icon:"📚",cat:"趣味",title:"同人誌 印刷部数＆頒布価格 損益分岐",desc:"印刷費・交通費まで入れて、何部売れれば赤字にならないかを計算。",inputs:[
 F("printCost","印刷費（円）","number",45000),F("copies","印刷部数","number",200),F("price","頒布価格（円）","number",800),
 F("eventCost","参加費・交通費など（円）","number",12000),F("free","無料配布・献本（部）","number",10)],
 compute(v){const total=n(v.printCost)+n(v.eventCost);const sellable=Math.max(n(v.copies)-n(v.free),0);
  const be=Math.ceil(total/Math.max(n(v.price),1));const profit=sellable*n(v.price)-total;
  return{headline:be<=sellable?`${be}部売れれば損益分岐（頒布可能 ${sellable}部）`:`完売しても ${yen(-profit)} の赤字見込み`,
   lines:[`総費用 ${yen(total)}（印刷 ${yen(n(v.printCost))}＋参加・交通 ${yen(n(v.eventCost))}）`,
   `1部あたり原価：${yen(total/Math.max(n(v.copies),1))}`,`完売時の収支：${profit>=0?"+":""}${yen(profit)}`,
   be>sellable?`価格を ${yen(ceilTo(total/Math.max(sellable,1),100))} 以上にするか、部数を増やす必要があります。`:`必要な販売率：${num(be/Math.max(sellable,1)*100)}%`]}}},

{id:"oshikatsu-settle",icon:"✨",cat:"趣味",title:"推し活 グッズ代行精算",desc:"代行で立て替えた分と送料割り勘を、相手ごとに請求額へまとめます。",inputs:[
 F("list","立替リスト（1行に「名前,金額」）","textarea","Aさん,3500\nBさん,5200\nCさん,1800"),
 F("shipping","送料・手数料の合計（円）","number",1200),F("includeMe","送料は自分も含めて割る","checkbox",true)],
 compute(v){const items=rows(v.list).map(([name,amt])=>({name,amt:n(amt)})).filter(x=>x.name);
  const heads=items.length+(v.includeMe?1:0);const share=heads?Math.ceil(n(v.shipping)/heads/10)*10:0;
  const total=items.reduce((s,x)=>s+x.amt,0);
  return{headline:`請求合計 ${yen(total+share*items.length)}（送料1人 ${yen(share)}）`,
   lines:[...items.map(x=>`${x.name}：${yen(x.amt)} ＋ 送料${yen(share)} = ${yen(x.amt+share)}`),"",
   "【送る文面】","グッズ代行の精算です。上記の金額を〇日までにお願いできますか。送料は人数で割っています。"]}}},

{id:"framing-mat",icon:"🖼️",cat:"趣味",title:"写真額装 マット寸法計算",desc:"写真と額の内寸から、マットの窓寸法と四辺の幅を正確に出します。",inputs:[
 F("pw","写真の幅（cm）","number",21),F("ph","写真の高さ（cm）","number",29.7),
 F("fw","額の内寸・幅（cm）","number",30),F("fh","額の内寸・高さ（cm）","number",40),F("overlap","写真にかぶせる幅（cm）","number",0.5)],
 compute(v){const winW=n(v.pw)-n(v.overlap)*2,winH=n(v.ph)-n(v.overlap)*2;
  const side=(n(v.fw)-winW)/2,top=(n(v.fh)-winH)/2;
  return{headline:`マット窓 ${num(winW,1)} × ${num(winH,1)} cm`,
   lines:[`マット外寸：${num(n(v.fw),1)} × ${num(n(v.fh),1)} cm`,`左右の幅：各 ${num(side,1)}cm／上下の幅：各 ${num(top,1)}cm`,
   side<2||top<2?"⚠ マットの幅が狭めです。ひと回り大きな額の方がきれいに見えます。":"バランスのよい幅です。",
   "下辺を上辺より5〜10mm広くすると、視覚的に安定して見えます。"]}}},

{id:"booklet-print",icon:"🖨️",cat:"仕事",title:"コンビニ小冊子印刷 面付け計算",desc:"ページ数から必要な用紙枚数・白紙ページ・印刷代を計算。",inputs:[
 F("pages","原稿ページ数","number",18),F("copies","部数","number",10),F("price","1枚あたり印刷代（円）","number",20)],
 compute(v){const padded=ceilTo(n(v.pages),4);const sheetsPer=padded/4;const total=sheetsPer*n(v.copies);
  return{headline:`1部 ${sheetsPer}枚 ／ 合計 ${total}枚で ${yen(total*n(v.price))}`,
   lines:[`小冊子は4ページ単位のため、${n(v.pages)}ページ → ${padded}ページ扱い（白紙 ${padded-n(v.pages)}ページ）`,
   `両面印刷で用紙 ${total}枚。ホッチキス中綴じは長辺とじ設定を確認してください。`,
   "コンビニ複合機では「小冊子」設定を選ぶと面付けは自動です。"]}}},

{id:"business-trip",icon:"💼",cat:"仕事",title:"出張 自腹額シミュレーター",desc:"日当・宿泊上限と実費の差から、結局いくら自腹になるかを可視化。",inputs:[
 F("days","出張日数","number",3),F("allowance","日当（1日・円）","number",2500),F("nights","宿泊数","number",2),
 F("hotelCap","宿泊費上限（1泊・円）","number",9000),F("hotelActual","実際の宿泊費（1泊・円）","number",11500),
 F("meal","食事・雑費の実費合計（円）","number",9000),F("transportDiff","交通費の自己負担分（円）","number",0)],
 compute(v){const support=n(v.days)*n(v.allowance)+n(v.nights)*Math.min(n(v.hotelCap),n(v.hotelActual));
  const actual=n(v.nights)*n(v.hotelActual)+n(v.meal)+n(v.transportDiff);const diff=support-actual;
  return{headline:diff>=0?`手元に ${yen(diff)} 残る見込み`:`自腹 ${yen(-diff)} の見込み`,
   lines:[`会社負担の見込み：日当 ${yen(n(v.days)*n(v.allowance))} ＋ 宿泊 ${yen(n(v.nights)*Math.min(n(v.hotelCap),n(v.hotelActual)))} = ${yen(support)}`,
   `実費の見込み：宿泊 ${yen(n(v.nights)*n(v.hotelActual))} ＋ 食事・雑費 ${yen(n(v.meal))} ＋ 交通自己負担 ${yen(n(v.transportDiff))} = ${yen(actual)}`,
   "※会社の出張規程（実費精算か定額か）で結果は変わります。"]}}},

{id:"side-income-wall",icon:"🧱",cat:"お金",title:"副業20万円＆扶養の壁 ペース予測",desc:"今年の累計と今後の見込みから、壁を超える月と抑えるべき月額を予測。",inputs:[
 F("cumulative","今年これまでの収入累計（円）","number",120000),F("monthly","今後の月平均見込み（円）","number",30000),
 F("monthsLeft","残りの月数","number",5),F("wall","超えたくない壁","select","200000",{options:["200000","1030000","1060000","1300000"],help:"副業の申告目安20万／扶養103万・106万・130万"})],
 compute(v){const wall=n(v.wall),forecast=n(v.cumulative)+n(v.monthly)*n(v.monthsLeft);
  const maxMonthly=n(v.monthsLeft)>0?Math.floor((wall-n(v.cumulative))/n(v.monthsLeft)):0;
  let cross="";let acc=n(v.cumulative);for(let i=1;i<=n(v.monthsLeft);i++){acc+=n(v.monthly);if(acc>wall){cross=`今のペースだと ${i}か月目に超えます。`;break}}
  return{headline:forecast>wall?`年末見込み ${yen(forecast)} で壁（${yen(wall)}）を超えます`:`年末見込み ${yen(forecast)} で壁の内側です`,
   lines:[cross||"今のペースでは超えません。",`壁の内側に収めるには、今後 月平均 ${yen(Math.max(maxMonthly,0))} まで。`,
   "※20万円は給与所得者で副業所得が対象、扶養の壁は勤務先・加入条件で異なります。税務・会社の規定を確認してください。"]}}},

{id:"memorial-service",icon:"🪷",cat:"暮らし",title:"法事 日程＆お供えプランナー",desc:"命日から四十九日・一周忌・三回忌の日付と、表書き・持ち物を案内。",inputs:[
 F("death","亡くなった日","date","2026-01-15"),F("sect","宗派","select","その他（一般）",{options:["その他（一般）","浄土真宗","神道","キリスト教"]}),
 F("rel","関係","select","親戚",{options:["家族・親族","親戚","友人・知人","仕事関係"]})],
 compute(v){const d=parseDate(v.death)||today();
  const addYears=(date,y)=>{const x=new Date(date);x.setFullYear(x.getFullYear()+y);return x};
  const events=[["四十九日",addDays(d,48)],["百か日",addDays(d,99)],["一周忌",addYears(d,1)],["三回忌",addYears(d,2)],["七回忌",addYears(d,6)]];
  const amount={"家族・親族":"10,000〜30,000円","親戚":"5,000〜10,000円","友人・知人":"3,000〜5,000円","仕事関係":"5,000〜10,000円"}[v.rel];
  const envelope=v.sect==="浄土真宗"?"御仏前":v.sect==="神道"?"御玉串料":v.sect==="キリスト教"?"御花料":"四十九日前は御霊前／後は御仏前";
  return{headline:`四十九日は ${fmt(events[0][1])}`,
   lines:[...events.map(([name,date])=>`${name}：${fmt(date)}`),"",`お供え・御仏前の目安（${v.rel}）：${amount}`,`封筒の表書き：${envelope}`,
   "持ち物：数珠、袱紗（ふくさ）、ハンカチ。法事は命日より前の週末に行うことが多いです。"]}}},

{id:"bicycle-transfer",icon:"🚲",cat:"手続き",title:"自転車 譲渡・防犯登録 書類チェック",desc:"譲る／もらう前に必要な書類の不足と、譲渡証明書の文面を生成。",inputs:[
 F("receipt","購入時の領収書・保証書がある","checkbox",false),F("card","防犯登録カードがある","checkbox",true),
 F("id","身分証がある","checkbox",true),F("from","譲る人の名前（文面用・任意）","text",""),F("to","もらう人の名前（文面用・任意）","text","")],
 compute(v){const missing=[];if(!v.receipt)missing.push("購入時の領収書・保証書（無ければ譲渡証明書で代用できる場合が多い）");
  if(!v.card)missing.push("防犯登録カード（登録番号が分かるもの）");if(!v.id)missing.push("身分証明書");
  return{headline:missing.length?`不足：${missing.length}点`:"書類はそろっています",
   lines:[...(missing.length?missing.map(m=>`・${m}`):["防犯登録の変更手続きに行けます。"]),"",
   "【譲渡証明書の文面】",`私${v.from?`（${v.from}）`:""}は、下記の自転車を${v.to?`${v.to}様`:"譲受人"}へ譲渡したことを証明します。`,
   "車体番号：＿＿＿＿＿＿　防犯登録番号：＿＿＿＿＿＿　日付：＿＿＿＿　署名：＿＿＿＿",
   "※手続き先（自転車店・交番）と必要書類は都道府県で異なります。"]}}},

{id:"cleaning-reverse",icon:"👔",cat:"暮らし",title:"クリーニング 仕上がり逆算",desc:"着る日から逆算して、いつまでに店へ出すべきかと料金見込みを計算。",inputs:[
 F("wear","着る日","date",iso(addDays(today(),10))),F("shopDays","店の仕上がり日数","number",4),
 F("items","点数","number",3),F("price","1点あたり料金（円）","number",900),F("express","特急仕上げ（+50%）を使う","checkbox",false)],
 compute(v){const wear=parseDate(v.wear)||today();const days=v.express?Math.max(Math.ceil(n(v.shopDays)/2),1):n(v.shopDays);
  const dropBy=addDays(wear,-days-1);const total=n(v.items)*n(v.price)*(v.express?1.5:1);
  return{headline:`${fmt(dropBy)} までに出せば間に合います`,
   lines:[`着用日 ${fmt(wear)} の前日に受け取る想定で、仕上がり${days}日を逆算しました。`,`料金見込み：${n(v.items)}点で ${yen(total)}${v.express?"（特急込み）":""}`,
   "冠婚葬祭用は、受け取り後にシワ・ボタン・シミの仕上がり確認を。"]}}},

{id:"reservation-reverse",icon:"⏰",cat:"手続き",title:"期限から逆算 予約リマインダー生成",desc:"車検・免許更新・定期検診など、期限の何日前に動くべきかを一括逆算。",inputs:[
 F("items","項目（1行に「名前,期限YYYY-MM-DD,何日前に動くか」）","textarea","車検満了,2027-03-31,30\n運転免許更新,2027-06-15,45\n歯の定期検診,2027-01-20,14")],
 compute(v){const parsed=rows(v.items).map(([name,date,lead])=>({name,expiry:parseDate(date),lead:n(lead,14)}))
   .filter(x=>x.name&&x.expiry).map(x=>({...x,actBy:addDays(x.expiry,-x.lead)}))
   .sort((a,b)=>a.actBy-b.actBy);
  const events=parsed.map(x=>({date:x.actBy,title:`${x.name}の手続き・予約（期限 ${fmt(x.expiry)}）`}));
  return{headline:parsed.length?`次に動くのは ${fmt(parsed[0].actBy)}：${parsed[0].name}`:"項目を入力してください",
   lines:[...parsed.map(x=>`${x.name}：期限 ${fmt(x.expiry)} → ${fmt(x.actBy)} までに動く（${x.lead}日前）`),"",
   "下のボタンでカレンダー用ファイル（.ics）を保存できます。"],
   download:{filename:"reservation-reminders.ics",content:ics(events)}}}},

{id:"bulky-waste",icon:"🛋️",cat:"暮らし",title:"粗大ごみ シール枚数＆申込プランナー",desc:"年末の大掃除に。品目ごとの手数料から、買う処理券の額面と枚数を計算。",inputs:[
 F("items","品目（1行に「名前,手数料」）","textarea","布団,400\n自転車,800\n電子レンジ,1000"),
 F("denoms","処理券の額面（カンマ区切り）","text","500,300,200",{help:"自治体の券の額面を入れてください"}),
 F("pickup","収集希望日","date",iso(addDays(today(),10)))],
 compute(v){const denoms=String(v.denoms).split(/[,、\s]+/).map(Number).filter(x=>x>0).sort((a,b)=>b-a);
  const items=rows(v.items).map(([name,fee])=>({name,fee:n(fee)})).filter(x=>x.name&&x.fee>0);
  const counts={};let total=0;
  const bestFor=fee=>{if(!denoms.length)return null;const cap=fee+Math.max(...denoms);
   const dp=Array(cap+1).fill(null);dp[0]={count:0,prev:-1,denom:0};
   for(let a=0;a<=cap;a++){if(!dp[a])continue;for(const d of denoms){const na=a+d;if(na>cap)continue;
    if(!dp[na]||dp[a].count+1<dp[na].count)dp[na]={count:dp[a].count+1,prev:a,denom:d}}}
   for(let a=fee;a<=cap;a++){if(dp[a]){const used=[];let cur=a;while(cur>0){used.push(dp[cur].denom);cur=dp[cur].prev}return used}}
   return null};
  const detail=items.map(it=>{const used=bestFor(it.fee)||[];const per={};
   used.forEach(d=>{per[d]=(per[d]||0)+1;counts[d]=(counts[d]||0)+1});
   const parts=Object.keys(per).map(Number).sort((a,b)=>b-a).map(d=>`${d}円券×${per[d]}`);
   total+=it.fee;return`${it.name}（${yen(it.fee)}）：${parts.join("＋")||"額面を入力してください"}`});
  const buy=Object.keys(counts).map(Number).sort((a,b)=>b-a).map(d=>`${d}円券×${counts[d]}枚`).join("、");
  const dl=parseDate(v.pickup)||today();
  return{headline:`合計 ${yen(total)} ／ 買う券は ${buy||"—"}`,
   lines:[...detail,"",`収集希望日 ${fmt(dl)}（あと${Math.max(diffDays(today(),dl),0)}日）。申込は自治体の締切（多くは収集日の数日前）までに。`,
   "券には受付番号・収集日・名前を書いて、見えやすい場所に貼ります。","※手数料と額面は自治体で大きく異なります。公式ページの金額を入力してください。"]}}},

{id:"rolling-stock",icon:"🥫",cat:"暮らし",title:"防災備蓄 賞味期限ローリングストック表",desc:"備蓄の期限を近い順に並べ、期限までに食べきれるか・買い足す時期を判定。",inputs:[
 F("items","備蓄（1行に「名前,個数,期限YYYY-MM-DD,月あたり消費」）","textarea","レトルトご飯,12,2027-03-01,4\n缶詰,9,2027-06-01,3\n水2L,6,2027-09-01,1"),
 F("start","今日の日付","date",iso(today()))],
 compute(v){const start=parseDate(v.start)||today();
  const items=rows(v.items).map(([name,qty,expiry,perMonth])=>({name,qty:n(qty),expiry:parseDate(expiry),perMonth:n(perMonth)}))
   .filter(x=>x.name&&x.expiry).sort((a,b)=>a.expiry-b.expiry);
  const lines=items.map(x=>{const days=diffDays(start,x.expiry);const months=Math.max(days/30,0);
   const canEat=Math.floor(months*x.perMonth);const surplus=x.qty-canEat;
   return`${x.name}：期限 ${fmt(x.expiry)}（あと${days}日）／ ${x.qty}個中、今の消費ペースで食べきれるのは約${canEat}個${surplus>0?` → ${surplus}個は早めに献立へ`:""}`});
  const first=items[0];
  return{headline:first?`いちばん近い期限は ${first.name}（${fmt(first.expiry)}）`:"備蓄を入力してください",
   lines:[...lines,"","食べたら同じ分を買い足すのがローリングストック。期限の3か月前を「食べ始める目安」にすると無駄が減ります。"]}}},

{id:"homecoming-souvenir",icon:"🚄",cat:"暮らし",title:"帰省・旅行 手土産配り忘れ防止プランナー",desc:"配る相手と予算を並べて合計と不足を出し、渡す順のチェックリストにします。",inputs:[
 F("budget","総予算（円）","number",15000),
 F("list","配る相手（1行に「相手,予算,渡す日」）","textarea","実家,5000,12/29\n祖父母,3000,12/29\n親戚A家,3000,12/30\n仏壇用,2000,12/29")],
 compute(v){const items=rows(v.list).map(([name,amt,day])=>({name,amt:n(amt),day:day||""})).filter(x=>x.name);
  const total=items.reduce((s,x)=>s+x.amt,0);const diff=n(v.budget)-total;
  return{headline:diff>=0?`${items.length}件で合計 ${yen(total)}（予算内・残り ${yen(diff)}）`:`${items.length}件で合計 ${yen(total)}（予算オーバー ${yen(-diff)}）`,
   lines:[...items.map(x=>`☐ ${x.name}：${yen(x.amt)}${x.day?`（${x.day}に渡す）`:""}`),"",
   "買う前にこの一覧をスクショしておくと、現地での買い足し・配り忘れを防げます。のしは「御年賀」（年明け）／「お歳暮」（年内）が目安です。"]}}},

{id:"snow-melting",icon:"❄️",cat:"暮らし",title:"雪かき 融雪剤 必要量計算",desc:"撒く面積と散布量から、塩化カルシウムなどの必要量と袋数を計算。",inputs:[
 F("area","撒く面積（㎡）","number",20),F("dose","散布量（g/㎡）","number",50,{help:"予防は30〜50g、凍結後は多めが目安"}),
 F("bag","1袋の重さ（kg）","number",10),F("price","1袋の価格（円）","number",1800),F("times","今シーズン撒く回数","number",8)],
 compute(v){const perTime=n(v.area)*n(v.dose)/1000;const season=perTime*n(v.times);
  const bags=Math.ceil(season/Math.max(n(v.bag),.1));
  return{headline:`1回 約${num(perTime,1)}kg ／ シーズンで ${bags}袋（${yen(bags*n(v.price))}）`,
   lines:[`計算：${n(v.area)}㎡ × ${n(v.dose)}g = ${num(perTime,1)}kg／回 × ${n(v.times)}回 = ${num(season,1)}kg`,
   "雪が降る前・凍る前に撒くと少量で効きます。撒きすぎは植物・コンクリート・ペットの足に負担になります。",
   "※製品ごとの推奨散布量が優先します。"]}}},
];

if(typeof module!=="undefined"&&module.exports){module.exports={TOOLS};}

if(typeof document!=="undefined"){
 const home=document.getElementById("home"),toolEl=document.getElementById("tool"),catsEl=document.getElementById("cats"),searchEl=document.getElementById("search");
 document.getElementById("tool-count").textContent=`全${TOOLS.length}サービス`;
 let cat="すべて";
 const cats=["すべて",...new Set(TOOLS.map(t=>t.cat))];
 function renderCats(){catsEl.innerHTML=cats.map(c=>`<button data-cat="${c}" class="${c===cat?"active":""}">${c}</button>`).join("");
  catsEl.querySelectorAll("button").forEach(b=>b.onclick=()=>{cat=b.dataset.cat;renderCats();renderHome()})}
 function renderHome(){const q=searchEl.value.trim();
  const list=TOOLS.filter(t=>(cat==="すべて"||t.cat===cat)&&(!q||(t.title+t.desc+t.cat).includes(q)));
  home.innerHTML=list.length?`<div class="grid">${list.map(t=>`<a class="card" href="#tool/${t.id}"><div class="icon">${t.icon}</div><span class="tag">${t.cat}</span><h3>${t.title}</h3><p>${t.desc}</p></a>`).join("")}</div>`
   :`<p class="empty">見つかりませんでした。別の言葉で探してみてください。</p>`}
 searchEl.addEventListener("input",renderHome);
 function fieldHtml(f,val){
  if(f.type==="checkbox")return`<label class="field check"><input type="checkbox" name="${f.key}" ${val?"checked":""}> ${f.label}</label>`;
  if(f.type==="select")return`<label class="field">${f.label}<select name="${f.key}">${f.options.map(o=>`<option ${o===val?"selected":""}>${o}</option>`).join("")}</select>${f.help?`<small>${f.help}</small>`:""}</label>`;
  if(f.type==="textarea")return`<label class="field">${f.label}<textarea name="${f.key}">${val??""}</textarea>${f.help?`<small>${f.help}</small>`:""}</label>`;
  return`<label class="field">${f.label}<input type="${f.type}" name="${f.key}" value="${val??""}" ${f.type==="number"?'step="any"':""}>${f.help?`<small>${f.help}</small>`:""}</label>`}
 function renderTool(t){
  const saved=JSON.parse(localStorage.getItem("benri:"+t.id)||"{}");
  const values={};t.inputs.forEach(f=>values[f.key]=saved[f.key]??f.def);
  toolEl.innerHTML=`<div class="panel"><a class="back" href="#">← サービス一覧へ</a><div style="font-size:40px;margin-top:10px">${t.icon}</div>
   <span class="tag">${t.cat}</span><h2>${t.title}</h2><p>${t.desc}</p>
   <form class="form" id="tool-form">${t.inputs.map(f=>fieldHtml(f,values[f.key])).join("")}</form>
   <div class="result" id="result" aria-live="polite"></div>
   <div class="actions"><button class="btn primary" id="copy">結果をコピー</button><button class="btn" id="share">このサービスのリンクをコピー</button><span id="dl"></span></div></div>`;
  const form=document.getElementById("tool-form"),result=document.getElementById("result");
  let currentText="";
  function update(){const v={};t.inputs.forEach(f=>{const el=form.elements[f.key];v[f.key]=f.type==="checkbox"?el.checked:el.value});
   localStorage.setItem("benri:"+t.id,JSON.stringify(v));
   try{const r=t.compute(v);currentText=`${t.title}\n${r.headline}\n${r.lines.join("\n")}`;
    result.innerHTML=`<div class="headline"></div><div class="body"></div>`;
    result.querySelector(".headline").textContent=r.headline;
    result.querySelector(".body").textContent=r.lines.join("\n");
    const dl=document.getElementById("dl");dl.innerHTML="";
    if(r.download){const b=document.createElement("button");b.className="btn teal";b.textContent="カレンダー用ファイルを保存";
     b.onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([r.download.content],{type:"text/calendar"}));a.download=r.download.filename;a.click();URL.revokeObjectURL(a.href)};dl.appendChild(b)}
   }catch(e){result.textContent="入力を確認してください。"}}
  form.addEventListener("input",update);update();
  document.getElementById("copy").onclick=async e=>{try{await navigator.clipboard.writeText(currentText);e.target.textContent="コピーしました";setTimeout(()=>e.target.textContent="結果をコピー",1600)}catch{}};
  document.getElementById("share").onclick=async e=>{try{await navigator.clipboard.writeText(location.href);e.target.textContent="リンクをコピーしました";setTimeout(()=>e.target.textContent="このサービスのリンクをコピー",1600)}catch{}};}
 function route(){const m=location.hash.match(/^#tool\/(.+)$/);const t=m&&TOOLS.find(x=>x.id===m[1]);
  if(t){home.hidden=true;toolEl.hidden=false;document.title=`${t.title}｜べんりラボ`;renderTool(t);window.scrollTo(0,0)}
  else{toolEl.hidden=true;home.hidden=false;document.title="べんりラボ｜競合のいない生活のすきま便利サービス集";renderHome()}}
 window.addEventListener("hashchange",route);renderCats();route();
}
