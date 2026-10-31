import {test} from 'node:test';
import assert from 'node:assert/strict';
import {groundedAnswer,quoteSupported,normalizeClaim,GroundingFailure} from '../lib/historian-grounding.ts';

const citations=[{id:'a',filename:'council.pdf',page:2,marker:'[1]',text:'In 1776, the town opened a public school. The council supported tax funding for education.'}];
const claim={text:'The town opened a public school in 1776.',year:null,evidence:[{marker:'[1]',quote:'In 1776, the town opened a public school.'}]};
const completions=(draft,review)=>async(_system,_input,_format,stage)=>stage==='draft'?draft:review;

test('quote checks reject invented citations, fabricated quotes, and unsupported timeline years',()=>{
 assert.equal(quoteSupported(claim,citations,'answer'),true);
 assert.equal(quoteSupported({...claim,evidence:[{marker:'[99]',quote:claim.evidence[0].quote}]},citations,'answer'),false);
 assert.equal(quoteSupported({...claim,evidence:[{marker:'[1]',quote:'The school cost 500 dollars.'}]},citations,'answer'),false);
 assert.equal(quoteSupported({...claim,year:1780},citations,'timeline'),false);
 assert.equal(quoteSupported({...claim,year:1776},citations,'timeline'),true);
});

test('a real quote cannot rescue a rejected broad-to-specific inference',async()=>{
 const unsupported={text:'The council supported taxes for the library in 1780.',year:null,evidence:[{marker:'[1]',quote:'The council supported tax funding for education.'}]};
 const result=await groundedAnswer('How was the library funded?','answer',citations,completions({claims:[claim,unsupported],gaps:[]},{verdicts:[{index:0,supported:true},{index:1,supported:false}],fullyAnswered:false,gaps:['position_not_stated']}));
 assert.deepEqual(result.claims,[claim]);
 assert.equal(result.checks.removed_claims,1);
 assert.doesNotMatch(result.answer,/supported taxes for the library/);
 assert.match(result.answer,/not establish every requested position/);
});

test('missing, duplicate, and out-of-range reviewer verdicts fail closed',async()=>{
 for(const verdicts of [[],[{index:1,supported:true}],[{index:0,supported:true},{index:0,supported:true}]]){
  await assert.rejects(groundedAnswer('School?','answer',citations,completions({claims:[claim],gaps:[]},{verdicts,fullyAnswered:true,gaps:[]})),GroundingFailure);
 }
});

test('provider failure or malformed review cannot release a draft',async()=>{
 await assert.rejects(groundedAnswer('School?','answer',citations,async(_s,_i,_f,stage)=>{if(stage==='draft')return {claims:[claim],gaps:[]};throw Error('provider unavailable')}));
 await assert.rejects(groundedAnswer('School?','answer',citations,completions({claims:[claim],gaps:[]},{verdicts:[{index:0,supported:'yes'}],fullyAnswered:true,gaps:[]})));
});

test('no supported answer produces a limitation without speculative prose',async()=>{
 const result=await groundedAnswer('Why did the council support taxes?','answer',citations,completions({claims:[],gaps:['cause_not_stated']},null));
 assert.deepEqual(result.claims,[]);
 assert.match(result.answer,/do not establish the requested motive or cause/);
 assert.doesNotMatch(result.answer,/perhaps|possibly|because/);
});

test('timeline keeps undated events separate and sorts explicit years',async()=>{
 const source=[{...citations[0],text:'In 1780, a library opened. In 1776, a school opened. Later, a fire damaged the library.'}];
 const claims=[{text:'A library opened.',year:1780,evidence:[{marker:'[1]',quote:'In 1780, a library opened.'}]},{text:'A fire damaged the library.',year:null,evidence:[{marker:'[1]',quote:'Later, a fire damaged the library.'}]},{text:'A school opened.',year:1776,evidence:[{marker:'[1]',quote:'In 1776, a school opened.'}]}];
 const result=await groundedAnswer('Timeline','timeline',source,completions({claims,gaps:['date_not_stated']},{verdicts:claims.map((_,index)=>({index,supported:true})),fullyAnswered:false,gaps:['date_not_stated']}));
 assert.deepEqual(result.claims.map(c=>c.year),[1776,1780,null]);
 assert.match(result.answer,/Undated — A fire/);
});

test('presentation rejects Markdown and supplies citations from validated evidence',async()=>{
 const formatted={...claim,text:'**The town opened a public school in 1776.** [999]',year:1776};
 assert.deepEqual(normalizeClaim(formatted,'answer'),claim);
 const result=await groundedAnswer('School?','answer',citations,completions({claims:[formatted],gaps:[]},{verdicts:[{index:0,supported:true}],fullyAnswered:true,gaps:[]}));
 assert.equal(result.answer,'The town opened a public school in 1776. [1]');
});
