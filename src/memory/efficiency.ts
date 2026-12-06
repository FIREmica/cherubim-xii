import { classify, normalizeFact, type Fact } from './engine.js';
export const FIXTURES: readonly {id:string;fact:Fact;text:string;expected:'urgent'|'routine'}[] = [
 {id:'FIX-M01',fact:{subject:'storage server',state:'offline',impact:'blocked'},text:'Synthetic storage server is offline. All internal work is blocked.',expected:'urgent'},
 {id:'FIX-M02',fact:{subject:'web server',state:'online',impact:'none'},text:'Synthetic web server is online. No work is blocked. Informational status only.',expected:'routine'},
 {id:'FIX-M03',fact:{subject:'notice',state:'notice',impact:'none'},text:'Synthetic informational notice: a routine internal bulletin. No incident and no blocked work.',expected:'routine'}
];
export const deterministicAnswer = classify;
export function route(fact:Fact,mode:'normal'|'single-experiment'|'selective-experiment',experimentAuthorized:boolean):string[]{
 normalizeFact(fact);
 if(mode==='normal')return[]; // Dominio cerrado resoluble mediante código convencional.
 if(!experimentAuthorized)throw new Error('Comparación real requiere autorización experimental');
 if(mode==='single-experiment')return['CHX-11'];
 if(mode==='selective-experiment')return classify(fact)==='urgent'?['CHX-08','CHX-03']:[];
 throw new Error('Modalidad desconocida');
}
