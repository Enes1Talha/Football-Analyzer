import data from './career-trails.json';
import {answerKey} from './solo-game';
export interface CareerStage {club:string;startYear:number;endYear:number|null;loan:boolean}
export interface CareerTrail {id:string;playerName:string;aliases:string[];stages:CareerStage[];source:string;note:string}
export const careerTrails:CareerTrail[]=data;
export function careerPoints(total:number,revealed:number) {
 return revealed>=total?0:Math.max(0,100-20*Math.max(0,revealed-2));
}
export function pickCareer(previous='') {
 const pool=careerTrails.filter(t=>t.id!==previous);
 return pool[Math.floor(Math.random()*pool.length)];
}
export function careerCorrect(trail:CareerTrail,value:string){if(!answerKey(value))return false;return [trail.playerName,...trail.aliases].some(name=>answerKey(name)===answerKey(value));}
