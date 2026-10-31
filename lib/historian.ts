export type Passage={id:string;filename:string;page:number;text:string};
export type Citation=Passage & {marker:string};
const stop=new Set('a an the of to in and or is are was were what which who how why did does do it this that for on with from about tell me sources source document documents'.split(' '));
export function terms(text:string){return text.toLowerCase().match(/[a-z0-9]{2,}/g)?.filter(x=>!stop.has(x))||[]}
export function retrieve(question:string,passages:Passage[],mode='answer'):Citation[]{
 const query=[...new Set(terms(question))];
 const ranked=passages.map(p=>{const words=terms(p.text);const set=new Set(words);return {p,score:query.reduce((s,q)=>s+(set.has(q)?1+Math.log(1+words.filter(w=>w===q).length):0),0)/Math.sqrt(Math.max(1,words.length/150))}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 let selected=ranked.slice(0,6);
 if(mode==='compare'){const first=new Map<string,typeof ranked[number]>();for(const r of ranked)if(!first.has(r.p.id))first.set(r.p.id,r);selected=[...first.values()].slice(0,6);for(const r of ranked){if(selected.length>=6)break;if(!selected.includes(r))selected.push(r)}}
 return selected.map(({p},i)=>({...p,marker:`[${i+1}]`}));
}
export function validCitations(answer:string,citations:Citation[]){const markers=answer.match(/\[\d+\]/g)||[];const allowed=new Set(citations.map(c=>c.marker));return markers.length>0&&markers.every(m=>allowed.has(m))}
export function extractive(citations:Citation[]){return citations.map(c=>`${c.marker} ${c.text}`).join('\n\n')}
export const sample:Passage[]=[{id:'sample-declaration',filename:'Declaration of Independence · sample excerpt',page:1,text:'We hold these truths to be self-evident, that all men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness.—That to secure these rights, Governments are instituted among Men, deriving their just powers from the consent of the governed.'},{id:'sample-declaration',filename:'Declaration of Independence · sample excerpt',page:1,text:'That whenever any Form of Government becomes destructive of these ends, it is the Right of the People to alter or to abolish it, and to institute new Government, laying its foundation on such principles and organizing its powers in such form, as to them shall seem most likely to effect their Safety and Happiness.'}];
