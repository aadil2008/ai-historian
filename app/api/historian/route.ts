import { z } from 'zod';
import {retrieve, extractive} from '../../../lib/historian';
import {groundedAnswer} from '../../../lib/historian-grounding';
import {hasAllowedOrigin} from '../../../lib/request-origin';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=60;
const schema=z.object({question:z.string().trim().min(3).max(1000),mode:z.enum(['answer','timeline','compare']).default('answer'),passages:z.array(z.object({id:z.string().max(100),filename:z.string().max(200),page:z.number().int().positive().max(10000),text:z.string().min(1).max(2400)})).max(600)});
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(){return json({configured:Boolean(process.env.GROQ_API_KEY),provider:'Groq'})}
export async function POST(request:Request){
 if(!hasAllowedOrigin(request.headers))return json({error:'This request must come from this website.'},403);
 // Limit the body while streaming, before parsing or calling the paid provider.
 const reader=request.body?.getReader();if(!reader)return json({error:'A question and source passages are required.'},400);
 let size=0;const chunks:Uint8Array[]=[];
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>1600000){await reader.cancel();return json({error:'The source collection is too large. Select fewer documents.'},413)}chunks.push(value)}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
 let body;try{body=schema.parse(JSON.parse(new TextDecoder().decode(bytes)))}catch{return json({error:'Enter a question of 3–1,000 characters and valid source passages.'},400)}
 const citations=retrieve(body.question,body.passages,body.mode);
 const base={citations,question:body.question,mode:body.mode,created_at:new Date().toISOString(),answer_id:crypto.randomUUID()};
 if(!citations.length)return json({...base,answer:'I could not find relevant evidence in the selected documents. Try a more specific question using names or terms from the source.',provider:'extractive',note:'No matching passages; no AI request was sent.'});
 if(body.mode==='compare'&&new Set(citations.map(c=>c.id)).size<2)return json({error:'Comparison needs relevant passages from at least two selected documents. Try a topic shared by both sources.'},422);
 const fallback=(note:string)=>json({...base,answer:extractive(citations),provider:'extractive',note});
 if(!process.env.GROQ_API_KEY)return fallback('Groq is not connected yet. These are retrieved source excerpts, not an AI-generated answer.');
 try{
 // One deadline covers drafting and review. No generated prose is released if
 // either request, JSON validation, or complete claim-support review fails.
 const signal=AbortSignal.timeout(45000);
 const result=await groundedAnswer(body.question,body.mode,citations,async(system,input,format)=>{
  const upstream=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${process.env.GROQ_API_KEY}`},signal,body:JSON.stringify({model:process.env.GROQ_MODEL||'openai/gpt-oss-20b',temperature:0,max_completion_tokens:4096,response_format:format,messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(input)}]})});
  if(!upstream.ok)throw new Error(upstream.status===429?'rate_limit':'upstream');
  const data=await upstream.json() as {choices?:{finish_reason?:string;message?:{content?:string}}[]};
  const choice=data.choices?.[0];
  if(choice?.finish_reason!=='stop'||!choice.message?.content)throw new Error('incomplete');
  return JSON.parse(choice.message.content);
 });
 return json({...base,...result,provider:'Groq',note:result.claims.length?'Supporting quotes match the selected passages, and a separate AI review checked each claim. This reduces unsupported claims but does not guarantee factual accuracy. Check the originals.':'No generated factual claims were accepted. Review the selected passages below; a missing answer does not establish that the event never happened.'});
 }catch(error){return fallback(error instanceof Error&&error.message==='rate_limit'?'Groq is temporarily rate-limited. Showing source excerpts instead.':'A complete evidence-checked answer could not be produced. Showing original source excerpts instead of unchecked claims.')}
}
