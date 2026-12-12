// محرك دبّرها الذكي v6: فهم أفضل للميزانية والاستخدام باللهجة العربية
window.DabbarhaSmart={
 normalize(t){
  const a='٠١٢٣٤٥٦٧٨٩',e='0123456789';
  return String(t||'').replace(/[٠-٩]/g,d=>e[a.indexOf(d)]).replace(/[٬،]/g,',').toLowerCase().replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ـ]/g,' ').replace(/\s+/g,' ').trim();
 },
 numbers(t){return (this.normalize(t).match(/\d[\d,]*/g)||[]).map(x=>Number(x.replace(/,/g,''))).filter(Number.isFinite)},
 budget(t){
  const s=this.normalize(t), nums=this.numbers(s);
  if(!nums.length)return null;
  // إذا ذكر المستخدم نطاقاً، نعتمد الحد الأعلى حتى لا نستبعد الخيارات المناسبة.
  const range=s.match(/(?:من\s*)?(\d[\d,]*)\s*(?:الى|إلى|حتى|[-–])\s*(\d[\d,]*)/);
  if(range)return Math.max(Number(range[1].replace(/,/g,'')),Number(range[2].replace(/,/g,'')));
  // نعطي الأولوية للرقم المرتبط صراحةً بالميزانية أو الحد الأعلى.
  const explicit=s.match(/(?:بميزانيه|ميزانيتي|ميزانيه|حدي|حدود|حد اقصى|ما يتعدى|لا يتعدى|اقل من|تحت|في حدود|حدودها)\s*(\d[\d,]*)/);
  if(explicit)return Number(explicit[1].replace(/,/g,''));
  // صيغة "جوال/لابتوب ... بـ 1500" أو "1500 ريال".
  const currency=s.match(/(\d[\d,]*)\s*(?:ريال|ر\.س|sar)\b/);
  if(currency)return Number(currency[1].replace(/,/g,''));
  const by=s.match(/(?:ب|بـ)\s*(\d[\d,]*)\b/);
  if(by)return Number(by[1].replace(/,/g,''));
  // توافقاً مع الطلبات القديمة: الرقم الأخير هو الخيار الاحتياطي فقط.
  return nums[nums.length-1];
 },
 intent(t){
  const s=this.normalize(t);
  const rules={
   gaming:/العاب|قيمنق|قيمينق|بلايستيشن|اكس بوكس|xbox|للعب|قيم|العاب ثقيله|العاب قويه|للألعاب/,
   camera:/تصوير|كاميرا|صور|فيديو|سيلفي|سلفي|تصوير قوي|كاميرا قويه/,
   work:/عمل|دوام|دراسه|جامعه|اوفيس|برمجه|وظيفه|مكتبي|شغل/,
   battery:/بطاريه|استخدام طويل|تجلس البطاريه|بطاريه قويه|يطول شحنه/,
   cheap:/رخيص|اقتصادي|اوفر|اقل سعر|ارخص|الأرخص|على قد الميزانيه/,
   premium:/افضل|فخم|قوي|احترافي|اعلى جوده|جودة أعلى|ممتاز/,
   value:/قيمه|يستاهل|مقابل السعر|افضل سعر|أفضل قيمة/
  };
  return Object.keys(rules).filter(k=>rules[k].test(s));
 },
 score(p,budget,intents){
  const price=Number(p.price)||0,rating=Number(p.rating)||0;let score=rating*12;
  if(budget!=null&&budget>0){
   const ratio=price/budget;
   if(ratio<=1){score+=42-(1-ratio)*12;if(ratio>=0.7)score+=6}
   else score-=Math.min(45,(ratio-1)*42);
  }
  const text=this.normalize((p.name||'')+' '+(p.tags||'')+' '+(p.useCases||''));
  const hit=(re,pts)=>{if(re.test(text))score+=pts};
  if(intents.includes('gaming'))hit(/العاب|اداء|gaming|performance|بلايستيشن|xbox|rtx|معالج قوي/,30);
  if(intents.includes('camera'))hit(/كاميرا|تصوير|صور|فيديو|سيلفي|camera/,30);
  if(intents.includes('work'))hit(/دراسه|عمل|دوام|برمجه|حاسب|لابتوب|تابلت|اوفيس|انتاجيه/,24);
  if(intents.includes('battery'))hit(/بطاريه|battery|استخدام طويل/,22);
  if(intents.includes('cheap')){if(budget!=null&&price<=budget)score+=20;if(/اقتصادي|قيمه/.test(text))score+=10}
  if(intents.includes('premium')){score+=rating*2;if(/احترافي|قوي|فخم|اداء|كاميرا/.test(text))score+=10}
  if(intents.includes('value')){if(budget!=null&&price<=budget)score+=12;if(/قيمه|اقتصادي/.test(text))score+=12}
  return Math.round(score*10)/10;
 },
 recommend(products,query,category){
  const b=this.budget(query),i=this.intent(query),arr=Array.isArray(products)?products:[];
  let list=arr.filter(p=>!category||p.category===category).map(p=>({...p,_score:this.score(p,b,i)}));
  list.sort((a,z)=>z._score-a._score||((Number(a.price)||0)-(Number(z.price)||0)));
  return {budget:b,intents:i,items:list.slice(0,3)};
 }
};
