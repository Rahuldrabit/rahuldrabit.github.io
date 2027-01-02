import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DAY,MINUTE,articleId,createCards,blankState,updateReview,recordReview,mastered,studyQueue,metrics,exactMatch,generateQuiz,scoreQuiz,recordQuiz,sanitizeState} from '../js/engine.mjs';
const data=JSON.parse(readFileSync(new URL('../data/constitution.json',import.meta.url),'utf8'));
const cards=createCards(data),ids=cards.map(c=>c.id),aids=data.articles.map(x=>x.id);
test('complete numbered index, unique article IDs and valid references',()=>{
 assert.equal(data.articles.length,172);assert.equal(new Set(aids).size,172);
 for(let i=1;i<=153;i++)assert.ok(aids.includes(String(i)),String(i));
 assert.equal(data.amendments.length,17);assert.equal(data.schedules.length,7);
 assert.equal(data.atomicFacts.length,80);assert.equal(data.modelQuestions.length,30);
 const sources=new Set(data.sources.map(x=>x.id)),groups=new Set(data.articleGroups.map(x=>x.id));
 for(const a of data.articles){assert.ok(groups.has(a.group));for(const id of a.sources)assert.ok(sources.has(id),id)}
 for(const f of data.atomicFacts){assert.ok(aids.includes(f.article));assert.ok(sources.has(f.source))}
 for(const g of data.connections)for(const id of g.articles)assert.ok(aids.includes(id),id);
 for(const q of data.modelQuestions){assert.equal(q.options.length,4);assert.ok(q.answerIndex>=0&&q.answerIndex<4)}
 assert.equal(new Set(ids).size,ids.length);assert.ok(cards.length>=500);
});
test('Bengali and ASCII article numbers normalize',()=>{assert.equal(articleId('অনুচ্ছেদ ১৪১ক'),'141A');assert.equal(articleId('58C'),'58C');assert.ok(exactMatch(cards.find(c=>c.id==='article:141A:reverse'),'১৪১ক'))});
test('scheduler: wrong retry, increased intervals, mastery requires delayed recall',()=>{
 const t=100*DAY;let r=updateReview(null,'again',t);assert.equal(r.due,t+10*MINUTE);assert.equal(r.lapses,1);
 r=updateReview(r,'good',t+DAY);assert.equal(mastered(r),false);r=updateReview(r,'good',t+2*DAY);assert.equal(mastered(r),false);
 r=updateReview(r,'good',t+10*DAY);assert.equal(mastered(r),true);r=updateReview(r,'again',t+11*DAY);assert.equal(mastered(r),false);
});
test('forward and reverse independent; due before fresh; deck filters',()=>{
 const s=blankState(),t=100*DAY,forward='article:1:forward',reverse='article:1:reverse';
 recordReview(s,forward,'again',t);assert.equal(s.reviews[reverse],undefined);
 const q=studyQueue(cards,s,{now:t+10*MINUTE,newLimit:3,limit:4,kind:'article',group:'1'});assert.equal(q[0].id,forward);assert.equal(q.length,4);assert.ok(q.every(c=>c.kind==='article'&&c.group==='1'));assert.equal(metrics(cards,s,t+10*MINUTE).due,1);
});
test('quiz options distinct, answers and negative marking',()=>{
 const q=generateQuiz(data,{count:30});assert.equal(q.length,30);assert.equal(new Set(q.map(x=>x.id)).size,30);
 for(const x of q){assert.equal(new Set(x.options).size,4);assert.ok(x.answerIndex>=0&&x.answerIndex<4)}
 const first=q[0],second=q[1];const score=scoreQuiz(q,{0:first.answerIndex,1:(second.answerIndex+1)%4});
 assert.deepEqual(score,{correct:1,wrong:1,blank:28,score:.5,total:30});
});
test('wrong quiz answers generate confusion and spaced repetition retry',()=>{
 const q=generateQuiz(data,{count:10,group:'3'}),s=blankState(),x=q[0];
 const answer=(x.answerIndex+1)%4;recordQuiz(s,q,{0:answer},100*DAY);
 assert.equal(s.mistakes.length,1);assert.equal(s.reviews[x.cardId].lastRating,'again');assert.equal(Object.values(s.confusions)[0],1);assert.equal(s.quizResults[0].score,-.5);
});
test('backup roundtrip and validation drops unknown keys',()=>{
 const s=blankState();recordReview(s,ids[0],'good',100*DAY);s.reviews.bad=s.reviews[ids[0]];s.notes='আমার নোট';
 const r=sanitizeState(JSON.parse(JSON.stringify(s)),ids,aids);assert.deepEqual(r.reviews[ids[0]],s.reviews[ids[0]]);assert.equal(r.reviews.bad,undefined);assert.equal(r.notes,s.notes);assert.throws(()=>sanitizeState({version:99},ids,aids));
});
