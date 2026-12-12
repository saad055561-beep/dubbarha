// محرك دبّرها الذكي v6 — توصيات محلية شفافة حسب الطلب والميزانية والاستخدام
// لا يتصل هذا الملف بخدمة ذكاء اصطناعي خارجية؛ يعتمد على مطابقة ذكية لبيانات الكتالوج.
window.DabbarhaSmart={
 normalize(value){
  const a='٠١٢٣٤٥٦٧٨٩',e='0123456789';
  return String(value||'').replace(/[٠-٩]/g,d=>e[a.indexOf(d)]).replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[،٬]/g,',').replace(/\s+/g,' ').trim().toLowerCase();
 },
 numbers(text){
  const s=this.normalize(text).replace(/٫/g,'.');
  return (s.match(/\d+(?:[,.]\d+)?/g)||[]).map(x=>Number(x.replace(/,/g,''))).filter(Number.isFinite);
 },
 budget(text){
  const nums=this.numbers(text);
  if(!nums.length)return null;
  // عند كتابة نطاق مثل 1000 إلى 1500 نأخذ الحد الأعلى.
  return Math.max(...nums);
 },
 intent(text){
  const s=this.normalize(text);
  const rules={
   gaming:/العاب|قيمنق|قيمينق|بلايستيشن|اكس بوكس|xbox|للعب|ps5|نينتندو/,
   camera:/تصوير|كاميرا|صور|فيديو|سيلفي|سلفي|camera/,
   work:/عمل|دوام|دراسه|جامعه|اوفيس|برمجه|وظيفه|مكتبي/,
   student:/طالب|طلاب|مدرسه|مدرسي|جامعة|جامعي/,
   battery:/بطاريه|استخدام طويل|تجلس البطاريه|بطاريه قويه|شحن طويل/,
   portable:/خفيف|محمول|تنقل|سفر|وزن خفيف/,
   cheap:/رخيص|اقتصادي|اوفر|اقل سعر|ارخص|الأرخص/,
   premium:/افضل|فخم|قوي|احترافي|اعلى جوده|جودة أعلى/,
   value:/قيمه|يستاهل|مقابل السعر|افضل سعر/,
   durability:/يتحمل|متين|جوده|عملي|استخدام يومي/
  };
  return Object.keys(rules).filter(k=>rules[k].test(s));
 },
 score(product,budget,intents){
  const price=Number(product.price)||0,rating=Number(product.rating)||0;
  let score=rating*11;
  if(budget!=null&&budget>0){
   const ratio=price/budget;
   if(ratio<=1){score+=42-(1-ratio)*10;if(ratio>=0.65)score+=7}
   else score-=Math.min(45,(ratio-1)*42);
  }
  const text=this.normalize([product.name,product.tags,product.useCases,product.category].join(' '));
  const hit=(re,points)=>{if(re.test(text))score+=points};
  if(intents.includes('gaming'))hit(/العاب|اداء|gaming|performance|بلايستيشن|xbox|rtx/,28);
  if(intents.includes('camera'))hit(/كاميرا|تصوير|صور|فيديو|سيلفي|camera/,28);
  if(intents.includes('work'))hit(/دراسه|عمل|دوام|برمجه|حاسب|لابتوب|تابلت|اوفيس/,22);
  if(intents.includes('student'))hit(/دراسه|مدرسه|جامعه|تعليم|تابلت|لابتوب/,18);
  if(intents.includes('battery'))hit(/بطاريه|battery|لاسلكي/,18);
  if(intents.includes('portable'))hit(/خفيف|محمول|portable|سفر|لاسلكي/,16);
  if(intents.includes('cheap')){if(budget!=null&&price<=budget)score+=18;hit(/اقتصادي|قيمه|اساسي/,8)}
  if(intents.includes('premium')){score+=rating*2;hit(/احترافي|قوي|فخم|اداء|فلاجشيب/,10)}
  if(intents.includes('value')){if(budget!=null&&price<=budget)score+=12;hit(/قيمه|اقتصادي/,10)}
  if(intents.includes('durability'))hit(/متين|مقاوم|عملي|جوده|حمايه/,14);
  return Math.round(score*10)/10;
 },
 explain(product,budget,intents){
  const reasons=[];
  if(budget!=null)reasons.push(Number(product.price)<=budget?'ضمن ميزانيتك':'يتجاوز ميزانيتك');
  const labels={gaming:'مناسب للألعاب',camera:'يلائم التصوير',work:'يلائم العمل والدراسة',student:'مناسب للدراسة',battery:'يراعي البطارية',portable:'مناسب للتنقل',cheap:'خيار اقتصادي',premium:'جودة وأداء أعلى',value:'قيمة مقابل السعر',durability:'يراعي المتانة'};
  intents.forEach(k=>{if(labels[k])reasons.push(labels[k])});
  if(Number(product.rating)>=4.5)reasons.push('تقييمه مرتفع في بيانات الكتالوج');
  return reasons.length?reasons.join(' • '):'ترتيبه مبني على السعر والتقييم وملاءمة الفئة';
 },
 recommend(products,query,category){
  const budget=this.budget(query),intents=this.intent(query),arr=Array.isArray(products)?products:[];
  const list=arr.filter(p=>!category||p.category===category)
   .map(p=>({...p,_score:this.score(p,budget,intents),_reason:this.explain(p,budget,intents)}));
  list.sort((a,b)=>b._score-a._score||((Number(a.price)||0)-(Number(b.price)||0)));
  return {budget,intents,items:list.slice(0,3),count:list.length,category:category||null};
 }
};
