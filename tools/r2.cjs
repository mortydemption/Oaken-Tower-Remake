const fs = require("fs");
const src = [
  "trails",
  "marches",
  "city",
  "core",
  "equipment",
  "paths",
  "mastery",
  "sky",
  "guild",
  "replay",
  "weekly",
]
  .map((name) => fs.readFileSync("public/" + name + ".js", "utf8"))
  .join("\n");
const run = (s) =>
  Function(
    "document",
    "profileKeys",
    "profileChecks",
    src + "\n" + s,
  )({ addEventListener() {} }, [], []);
run(`let rand=955;const choice=k=>((rand=Math.imul(rand,1664525)+1013904223>>>0)>>>8)%k;
for(let n=0;n<6;n++){
let w=weekBoard(n,true),hist=[0,0,0,0],ex=[];
for(let j=0;j<900;j++){
w=weekBoard(n,true);w.path=choice(2);w.gift=choice(2);for(let k=0;k<3+j%2;k++)weekBuy(w,w.stock[choice(w.stock.length)]);
for(let k=0;k<4;k++){let i=choice(8),l=choice(8),s=w.g.slots;[s[i],s[l]]=[s[l],s[i]]}
let r=weekTrial(w);hist[r.stars]++;if(r.stars===3&&ex.length<2)ex.push(weekCode(w))
} console.log(n,hist,ex);if(!hist[1]||ex.length<2)throw Error(n)
}`);
run(`let high=0;
for(let i of [0,1,5,6,9])for(let j of [0,1,5,6,9])if(i!==j)for(let path of [0,1])for(let gift of [0,1]){
let perfect=0;
for(let n=6;n<18;n++){
let w=weekBoard(n,true);Object.assign(w,{path,gift});for(let id of [i,j,...[0,1,5,6,9].filter(k=>k!==i&&k!==j)])weekBuy(w,id);perfect+=+(weekTrial(w).stars===3)
}high=Math.max(high,perfect)}
console.log(high);if(high>6)throw Error(high)`);
