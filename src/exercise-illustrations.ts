// Sprite atlases contain equal square cells in row-major order. The UI crops
// a single cell both in the thumbnail and in the enlarged reference dialog.
export type ExerciseIllustration={src:string;columns:number;rows:number;column:number;row:number};
export const ILLUSTRATION_ATLASES=[
  [
    "Supino reto",
    "Supino inclinado",
    "Supino com halteres",
    "Crucifixo",
    "Peck deck",
    "Crossover"
  ],
  [
    "Flexão de braço",
    "Puxada alta",
    "Puxada neutra",
    "Remada baixa",
    "Remada curvada",
    "Remada unilateral"
  ],
  [
    "Barra fixa",
    "Pullover na polia",
    "Rosca direta",
    "Rosca alternada",
    "Rosca martelo",
    "Rosca Scott"
  ],
  [
    "Rosca na polia",
    "Tríceps corda",
    "Tríceps barra",
    "Tríceps francês",
    "Tríceps testa",
    "Mergulho"
  ],
  [
    "Elevação lateral",
    "Desenvolvimento",
    "Elevação frontal",
    "Crucifixo inverso",
    "Face pull",
    "Agachamento"
  ],
  [
    "Leg press",
    "Cadeira extensora",
    "Hack squat",
    "Afundo",
    "Agachamento búlgaro",
    "Mesa flexora"
  ],
  [
    "Cadeira flexora",
    "Stiff",
    "Levantamento terra romeno",
    "Elevação pélvica",
    "Cadeira abdutora",
    "Coice na polia"
  ],
  [
    "Agachamento sumô",
    "Cadeira adutora",
    "Adução de quadril na polia",
    "Esteira",
    "Bicicleta ergométrica",
    "Elíptico"
  ],
  [
    "Escada",
    "Remo ergométrico",
    "Caminhada",
    "Corrida",
    "Pular corda",
    "Panturrilha em pé"
  ],
  [
    "Panturrilha sentada",
    "Panturrilha no leg press",
    "Abdominal",
    "Prancha",
    "Elevação de pernas",
    "Abdominal na polia"
  ],
  [
    "Rosca de punho",
    "Rosca inversa"
  ],
  [
    "Remada aberta",
    "Leg press unilateral"
  ]
] as const;
const normalize=(name:string)=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
const lookup=new Map<string,ExerciseIllustration>();
ILLUSTRATION_ATLASES.forEach((names,index)=>{
  const columns=names.length===2?2:3,rows=Math.ceil(names.length/columns);
  names.forEach((name,cell)=>lookup.set(normalize(name),{src:'/exercises/atlas-'+String(index+1).padStart(2,'0')+'.jpg',columns,rows,column:cell%columns,row:Math.floor(cell/columns)}));
});
// Keep the original leg-press atlas untouched while replacing only the row illustration.
lookup.set(normalize('Remada aberta'),{src:'/exercises/remada-aberta-v2.jpg',columns:1,rows:1,column:0,row:0});
const aliases=new Map(Object.entries({
  'supino':'Supino reto',
  'remada com halter':'Remada unilateral',
  'remada fechada':'Remada baixa',
  'remada baixa fechada':'Remada baixa',
  'remada baixa aberta':'Remada aberta',
  'crucifixo invertido':'Crucifixo inverso',
  'cadeira adultora':'Cadeira adutora',
  'adultora':'Cadeira adutora',
  'adutora':'Cadeira adutora',
  'leg press 45 unilateral':'Leg press unilateral',
  'flexao':'Flexão de braço',
  'bicicleta':'Bicicleta ergométrica',
  'triceps na corda':'Tríceps corda',
  'triceps na barra':'Tríceps barra',
  'hip thrust':'Elevação pélvica',
  'leg curl deitado':'Mesa flexora',
  'cadeira extensora de pernas':'Cadeira extensora'
}));
export function exerciseIllustration(name:string):ExerciseIllustration|undefined {
  const id=normalize(name);
  const alias=aliases.get(id);
  return lookup.get(id)??(alias?lookup.get(normalize(alias)):undefined);
}
