import type {GroundedClaim} from '../../lib/historian-grounding';
import type {Citation} from '../../lib/historian';

export function GroundedResult({claims,limitations,citations,mode}:{claims:GroundedClaim[];limitations:string[];citations:Citation[];mode:string}){
 return <div className="grounded-result">
  {claims.length>0&&<ol className="grounded-claims">{claims.map((claim,index)=><li className="grounded-claim" key={index}>
   {mode==='timeline'&&<span className="claim-year">{claim.year??'Undated'}</span>}
   <p>{claim.text} <span className="claim-markers">{[...new Set(claim.evidence.map(e=>e.marker))].join(' ')}</span></p>
   <details className="claim-support"><summary>Supporting quotes</summary>{claim.evidence.map((e,i)=>{const source=citations.find(c=>c.marker===e.marker);return <blockquote key={i}><p>“{e.quote}”</p><footer>{e.marker} {source?.filename} · p. {source?.page}</footer></blockquote>})}</details>
  </li>)}</ol>}
  {limitations.length>0&&<aside className="evidence-limits"><h3>What the sources don’t establish</h3><ul>{limitations.map(text=><li key={text}>{text}</li>)}</ul></aside>}
 </div>;
}
