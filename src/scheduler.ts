export type ReviewState={box:number;dueAt:number};
const DAY_MS=24*60*60*1000;
const INTERVAL_DAYS=[0,1,3,7,14,30] as const;

export function scheduleLeitner(previousBox:number,remembered:boolean,reviewedAt:number):ReviewState{
 if(!Number.isInteger(previousBox)||previousBox<0||previousBox>=INTERVAL_DAYS.length||!Number.isFinite(reviewedAt))throw new Error('Invalid review state');
 const box=remembered?Math.min(previousBox+1,INTERVAL_DAYS.length-1):0;
 return{box,dueAt:reviewedAt+INTERVAL_DAYS[box]*DAY_MS};
}

export function isReviewDue(dueAt:number,now:number):boolean{return Number.isFinite(dueAt)&&dueAt<=now}
