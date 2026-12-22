export type RestState={exerciseId:string;setNumber:number;durationMs:number;endsAt:number|null;remainingMs:number};
export function remainingRest(state:RestState,now:number){return Math.max(0,state.endsAt===null?state.remainingMs:state.endsAt-now);}
export function formatRest(ms:number){const seconds=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
