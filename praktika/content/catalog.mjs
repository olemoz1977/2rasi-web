import mentor from './mentor.mjs';
import flow from './flow.mjs';
export const scenarios=[mentor,flow];
export const catalog={version:'1.0.0',levels:[
 {id:1,title:'Žmogus ir darbo sąlygos',prerequisites:[],scenarioIds:['mentor-capacity'],guest:true},
 {id:2,title:'Procesas ir jo rezultatas',prerequisites:['mentor-capacity'],scenarioIds:['packing-flow'],guest:false}
]};
export const methods={
 twi:{title:'TWI JI · mokymas darbo vietoje',steps:['Paruošk mokinį ir išsiaiškink, ką jis jau moka.','Parodyk žingsnius, svarbius akcentus ir jų priežastis.','Leisk atlikti ir paaiškinti.','Patikrink, paskirk pagalbą ir pagal pasirengimą mažink priežiūrą.'],source:'https://www.lean.org/lexicon-terms/training-within-industry-twi/'},
 pdca:{title:'PDCA · tikrinamas proceso pakeitimas',steps:['Apibrėžk problemą, hipotezę ir pradinį palyginimą.','Išbandyk ribotą pakeitimą.','Patikrink rezultatą ir šalutinį poveikį.','Pagal duomenis įtvirtink arba koreguok.'],source:'https://www.lean.org/lexicon-terms/pdca/'}
};
export function getScenario(id){const s=scenarios.find(s=>s.id===id);if(!s)throw Error('Unknown scenario');return s;}
