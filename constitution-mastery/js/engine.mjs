export const DAY = 86400000;
export const MINUTE = 60000;
export const VERSION = 1;
export const bn = value => String(value).replace(/\d/g, n => '০১২৩৪৫৬৭৮৯'[Number(n)]);
export function normalize(value) {
  return String(value ?? '').normalize('NFC').toLowerCase().replace(/[০-৯]/g, n => '০১২৩৪৫৬৭৮৯'.indexOf(n)).replace(/\s+/g, ' ').trim();
}
export function articleId(value) {
  return normalize(value).replace(/(?:অনুচ্ছেদ|article)/g,'').replace(/[-\s]/g,'').replace(/[কখগঘঙ]$/u, x => ({ক:'a',খ:'b',গ:'c',ঘ:'d',ঙ:'e'})[x]).toUpperCase();
}
export function shuffle(items, random=Math.random) {
  const result=[...items];
  for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}
  return result;
}
export function createCards(data) {
  const result=[];
  const push=(id,kind,group,q,a,note,options={})=>result.push({id,kind,group,q,a,note,...options});
  data.articles.forEach(x=>{
    push('article:'+x.id+':forward','article',x.group,x.number+' অনুচ্ছেদের বিষয়?',x.title,x.summary,{article:x.id,direction:'forward',sources:x.sources});
    push('article:'+x.id+':reverse','article',x.group,x.title+' — কোন অনুচ্ছেদ?',x.number,x.summary,{article:x.id,direction:'reverse',answerType:'article',sources:x.sources});
  });
  data.atomicFacts.forEach(x=> {
    const a=data.articles.find(a=>a.id===x.article);
    push('fact:'+x.id,'fact',a.group,x.question,x.answer,'অনুচ্ছেদ '+x.locator,{article:a.id,sources:[x.source]});
  });
  data.amendments.forEach(x=>{
    push('amendment:'+x.id+':forward','amendment',null,x.number+' নম্বর সংশোধনীর মূল বিষয়?',x.title,x.year+' • '+x.summary,{direction:'forward',sources:['source-2']});
    push('amendment:'+x.id+':reverse','amendment',null,x.title+' ('+x.year+') — কত নম্বর সংশোধনী?',x.number,x.summary,{direction:'reverse',answerType:'exact',sources:['source-2']});
  });
  data.schedules.forEach(x=>{
    push('schedule:'+x.id+':forward','schedule',null,x.number+' নম্বর তফসিলের বিষয়?',x.title,x.summary,{direction:'forward'});
    push('schedule:'+x.id+':reverse','schedule',null,x.title+' — কোন তফসিল?',x.number,x.summary,{direction:'reverse',answerType:'exact'});
  });
  data.cases.forEach(x=>push('case:'+x.id,'case',null,x.name+' — তাৎপর্য?',x.summary,x.date+' • '+x.locator));
  data.connections.forEach(x=>push('connection:'+x.id,'connection',null,x.title+' — সংশ্লিষ্ট অনুচ্ছেদগুলো?',x.articles.map(id=>data.articles.find(a=>a.id===id).number).join(', '),x.summary));
  data.numberFacts.forEach(x=>push('number:'+x.id,'number',null,x.topic+' — কত?',x.value,'অনুচ্ছেদ '+x.locator));
  return result;
}
export function blankState() { return {version:VERSION,reviews:{},attempts:[],mistakes:[],confusions:{},notes:'',revision:{},settings:{theme:'light',newLimit:12,sessionLimit:30},quizResults:[]} }
const validNumber=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(x)&&x>=min&&x<=max;
const validMap=x=>x&&typeof x==='object'&&!Array.isArray(x);
export function sanitizeState(raw, validIds, validArticleIds) {
  if(!validMap(raw)||raw.version!==VERSION)throw Error('Unsupported backup version.');
  const result=blankState(), ids=new Set(validIds), aids=new Set(validArticleIds);
  if(validMap(raw.reviews))for(const [k,v] of Object.entries(raw.reviews)){
    if(!ids.has(k)||!validMap(v))continue;
    if(!validNumber(v.due)||!validNumber(v.last)||!validNumber(v.interval,0,365)||!validNumber(v.reps,0,1000000)||!validNumber(v.lapses,0,1000000))continue;
    result.reviews[k]={due:v.due,last:v.last,interval:v.interval,reps:Math.trunc(v.reps),lapses:Math.trunc(v.lapses),successDays:Array.isArray(v.successDays)?[...new Set(v.successDays.filter(n=>Number.isInteger(n)&&n>=0))].slice(-30):[],lastRating:['again','hard','good','easy'].includes(v.lastRating)?v.lastRating:'again',delayedSuccess:!!v.delayedSuccess};
  }
  if(Array.isArray(raw.attempts))result.attempts=raw.attempts.filter(a=>validMap(a)&&ids.has(a.id)&&validNumber(a.at)&&['again','hard','good','easy'].includes(a.rating)&&validNumber(a.gap)).slice(-5000).map(a=>({id:a.id,at:a.at,rating:a.rating,gap:a.gap}));
  if(Array.isArray(raw.mistakes))result.mistakes=raw.mistakes.filter(a=>validMap(a)&&typeof a.question==='string'&&typeof a.answer==='string'&&typeof a.chosen==='string'&&validNumber(a.at)).slice(-500).map(a=>({question:a.question.slice(0,500),answer:a.answer.slice(0,1000),chosen:a.chosen.slice(0,500),at:a.at,cardId:ids.has(a.cardId)?a.cardId:null}));
  if(validMap(raw.confusions))for(const [key,v] of Object.entries(raw.confusions)){
    const [a,b,...rest]=key.split('|');if(!rest.length&&aids.has(a)&&aids.has(b)&&a!==b&&Number.isInteger(v)&&validNumber(v,1,1000000))result.confusions[key]=v;
  }
  result.notes=typeof raw.notes==='string'?raw.notes.slice(0,20000):'';
  if(validMap(raw.revision))for(let i=0;i<7;i++)if(raw.revision[i]===true)result.revision[i]=true;
  if(validMap(raw.settings)){
    result.settings.theme=raw.settings.theme==='dark'?'dark':'light';
    for(const k of ['newLimit','sessionLimit'])if(Number.isInteger(raw.settings[k])&&validNumber(raw.settings[k],1,100))result.settings[k]=raw.settings[k];
  }
  if(Array.isArray(raw.quizResults))result.quizResults=raw.quizResults.filter(q=>validMap(q)&&validNumber(q.at)&&[q.correct,q.wrong,q.blank].every(n=>Number.isInteger(n)&&validNumber(n,0,100))&&q.correct+q.wrong+q.blank>0).slice(-100).map(q=>({...scoreQuizCounts(q.correct,q.wrong,q.blank),at:q.at}));
  return result;
}
export function updateReview(old, rating, now=Date.now()) {
  if(!['again','hard','good','easy'].includes(rating))throw Error('Invalid rating');
  const prev=old||{last:0,interval:0,reps:0,lapses:0,successDays:[],delayedSuccess:false};
  const gap=old?Math.max(0,now-prev.last):0, day=Math.floor(now/DAY);
  const good=rating==='good'||rating==='easy';
  let interval,delay;
  if(rating==='again'){interval=0;delay=10*MINUTE}
  else if(rating==='hard'){interval=Math.max(1,Math.floor(prev.interval*.8));delay=interval*DAY}
  else {interval=Math.min(365,Math.max(rating==='easy'?3:1,Math.ceil(Math.max(1,prev.interval)*(rating==='easy'?2.7:1.8))));if(!old)interval=rating==='easy'?3:1;delay=interval*DAY}
  const successDays=rating==='again'?[]:[...new Set([...(prev.successDays||[]),...(good?[day]:[])])].slice(-30);
  return {due:now+delay,last:now,interval,reps:prev.reps+1,lapses:prev.lapses+(rating==='again'?1:0),successDays,lastRating:rating,delayedSuccess:rating==='again'?false:!!prev.delayedSuccess||(good&&gap>=7*DAY)};
}
export function recordReview(state, id, rating, now=Date.now()){
  const old=state.reviews[id];
  state.reviews[id]=updateReview(old,rating,now);
  state.attempts.push({id,rating,at:now,gap:old?Math.max(0,now-old.last):0});
  state.attempts=state.attempts.slice(-5000);
  return state.reviews[id];
}
export const mastered=record=>!!record&&record.successDays.length>=3&&record.delayedSuccess&&['good','easy'].includes(record.lastRating);
export function studyQueue(cards,state,{now=Date.now(),newLimit=state.settings.newLimit,limit=state.settings.sessionLimit,kind='all',group='all',mode='daily'}={}){
  const eligible=cards.filter(c=>(kind==='all'||c.kind===kind)&&(group==='all'||c.group===group));
  const reviewed=eligible.filter(c=>state.reviews[c.id]);
  if(mode==='all')return shuffle(eligible).slice(0,limit);
  if(mode==='mistakes')return reviewed.filter(c=>['again','hard'].includes(state.reviews[c.id].lastRating)).sort((a,b)=>state.reviews[a.id].due-state.reviews[b.id].due).slice(0,limit);
  const due=reviewed.filter(c=>state.reviews[c.id].due<=now).sort((a,b)=>state.reviews[a.id].due-state.reviews[b.id].due);
  const fresh=eligible.filter(c=>!state.reviews[c.id]);
  // Spread new concepts between decks; do not present the inverse of a fact back-to-back when possible.
  const buckets=new Map();for(const c of fresh){const k=c.kind+':'+(c.direction||'single');if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(c)}
  let chosen=[];while(chosen.length<newLimit&&[...buckets.values()].some(b=>b.length)){for(const b of buckets.values())if(b.length&&chosen.length<newLimit)chosen.push(b.shift())}
  return [...due,...chosen].slice(0,limit);
}
export function metrics(cards,state,now=Date.now()){
  const reviewed=cards.filter(c=>state.reviews[c.id]);
  const attempts=state.attempts.filter(a=>a.gap>=DAY);
  const delayed=attempts.filter(a=>a.rating==='good'||a.rating==='easy').length;
  return {total:cards.length,due:reviewed.filter(c=>state.reviews[c.id].due<=now).length,unseen:cards.length-reviewed.length,mastered:reviewed.filter(c=>mastered(state.reviews[c.id])).length,delayedAttempts:attempts.length,delayedAccuracy:attempts.length?Math.round(100*delayed/attempts.length):null};
}
export function exactMatch(card,typed){
  if(!typed.trim())return false;
  if(card.answerType==='article')return articleId(typed)===articleId(card.a);
  return normalize(typed)===normalize(card.a);
}
export function scoreQuizCounts(correct,wrong,blank){return {correct,wrong,blank,score:correct-.5*wrong,total:correct+wrong+blank}}
export function scoreQuiz(questions, answers) {
  let correct=0,wrong=0,blank=0;
  questions.forEach((q,i)=>{if(answers[i]===undefined||answers[i]===null)blank++;else if(answers[i]===q.answerIndex)correct++;else wrong++});
  return scoreQuizCounts(correct,wrong,blank);
}
export function generateQuiz(data,{count=30,group='all',random=Math.random}={}){
  const pool=data.articles.filter(a=>a.status==='text'&&(group==='all'||a.group===group));
  const generated=[];
  for(const a of pool){
    const near=shuffle(pool.filter(b=>b.id!==a.id&&b.group===a.group),random);
    const rest=shuffle(pool.filter(b=>b.id!==a.id&&b.group!==a.group),random);
    const choices=shuffle([a,...near.concat(rest).slice(0,3)],random);
    if(choices.length!==4)continue;
    generated.push({id:'article:'+a.id,question:a.title+' — কোন অনুচ্ছেদ?',options:choices.map(x=>x.number),optionArticles:choices.map(x=>x.id),answerIndex:choices.findIndex(x=>x.id===a.id),cardId:'article:'+a.id+':reverse',explanation:a.summary,origin:'generated'});
  }
  const fixed=group==='all'?data.modelQuestions.map(q=>{const numbered=q.options.map((o,j)=>({o,j})),order=shuffle(numbered,random);return {...q,options:order.map(x=>x.o),answerIndex:order.findIndex(x=>x.j===q.answerIndex)}}):[];
  // Use curated questions plus article-number practice, shuffled together.
  return shuffle([...shuffle(fixed,random).slice(0,Math.min(10,Math.ceil(count/3))),...shuffle(generated,random).slice(0,count)],random).slice(0,count);
}
export function recordQuiz(state,questions,answers,now=Date.now()){
  questions.forEach((q,i)=>{
    const selected=answers[i];if(selected==null||selected===q.answerIndex)return;
    state.mistakes.push({question:q.question,answer:q.options[q.answerIndex],chosen:q.options[selected],at:now,cardId:q.cardId||null});
    if(q.optionArticles){const key=q.optionArticles[q.answerIndex]+'|'+q.optionArticles[selected];state.confusions[key]=(state.confusions[key]||0)+1}
    if(q.cardId)recordReview(state,q.cardId,'again',now);
  });
  state.mistakes=state.mistakes.slice(-500);
  const result={...scoreQuiz(questions,answers),at:now};state.quizResults.push(result);state.quizResults=state.quizResults.slice(-100);return result;
}
