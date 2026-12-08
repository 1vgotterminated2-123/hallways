(() => {
const W=16,H=10, START=[0,4], END=[15,4];
const $=id=>document.getElementById(id);
const levels=[
 {name:"The Monday Morning Migration",count:24,walls:[] ,target:8.8},
 {name:"The Great Water Fountain Incident",count:30,target:9.8,walls:[[6,1],[6,2],[6,3],[6,5],[6,6],[6,7],[9,2],[9,3],[9,4],[9,5],[9,6]]},
 {name:"Two-Way Traffic, One Brain Cell",count:36,target:11.5,walls:[[4,0],[4,1],[4,2],[4,7],[4,8],[4,9],[11,0],[11,1],[11,2],[11,7],[11,8],[11,9]]},
 {name:"The Department of Unnecessary Corners",count:28,target:10.5,walls:[[4,1],[5,1],[6,1],[7,1],[8,1],[9,1],[10,1],[10,2],[10,3],[10,4],[10,5],[10,6],[10,7],[9,7],[8,7],[7,7],[6,7],[5,7],[4,7]]},
 {name:"Final Exam: Hallway Economics",count:48,target:14,walls:[[3,0],[3,1],[3,2],[3,7],[3,8],[3,9],[6,0],[6,1],[6,2],[6,7],[6,8],[6,9],[9,0],[9,1],[9,2],[9,7],[9,8],[9,9],[12,0],[12,1],[12,2],[12,7],[12,8],[12,9]]}
];
let levelIndex=0,layout=[],tool="wall",people=[],running=false,tickTimer=null,arrivedTimes=[],tick=0,total=24,custom=false,customLevel=null,dragging=false;
const key=(x,y)=>y*W+x, inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H, isFixed=(x,y)=>(x===START[0]&&y===START[1])||(x===END[0]&&y===END[1]);
function freshLayout(walls=[]){let a=Array(W*H).fill(0);walls.forEach(([x,y])=>{if(inside(x,y)&&!isFixed(x,y))a[key(x,y)]=1});return a}
function loadLevel(i){stop();custom=false;levelIndex=(i+levels.length)%levels.length;const l=levels[levelIndex];layout=freshLayout(l.walls);total=l.count;updateHead();resetStats();render();$("result").hidden=true;$("hint").textContent="Psst: try adding walls to split the crowd into separate lanes. More walls ≠ more better."}
function updateHead(){$("levelKicker").textContent=custom?"CUSTOM LEVEL":"LEVEL "+String(levelIndex+1).padStart(2,"0")+" / "+String(levels.length).padStart(2,"0");$("levelName").textContent=custom?customLevel.name:levels[levelIndex].name}
function resetStats(){$("arrived").textContent="0 / "+total;$("avgTime").textContent="—";$("efficiency").textContent="—";$("vibe").textContent="Awaiting chaos";people=[];arrivedTimes=[];tick=0}
function render(){const board=$("board");board.innerHTML="";for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=document.createElement("div");t.className="tile";t.dataset.x=x;t.dataset.y=y;t.setAttribute("role","gridcell");if(layout[key(x,y)])t.classList.add("wall");if(x===START[0]&&y===START[1])t.classList.add("start");if(x===END[0]&&y===END[1])t.classList.add("end");const occupants=people.filter(p=>p.x===x&&p.y===y);if(occupants.length){t.classList.add("person");occupants.slice(0,4).forEach((p,i)=>{const d=document.createElement("i");d.className="person-dot";d.style.transform=`translate(${(i%2)*7-3}px,${Math.floor(i/2)*7-3}px)`;t.append(d)});if(occupants.length>1){const n=document.createElement("b");n.className="crowd-count";n.textContent=occupants.length;t.append(n)}}t.addEventListener("pointerdown",e=>{e.preventDefault();dragging=true;paint(x,y)});t.addEventListener("pointerenter",()=>{if(dragging)paint(x,y)});board.append(t)}}
function paint(x,y){if(running||isFixed(x,y))return;let v=tool==="wall"?1:tool==="erase"||tool==="floor"?0:0;layout[key(x,y)]=v;render()}
document.addEventListener("pointerup",()=>dragging=false);
function neighbors(x,y){return [[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([a,b])=>inside(a,b)&&!layout[key(a,b)])}
function findPath(sx,sy,usage){ // Dijkstra: route cost includes crowding from routes already assigned
 const dist=Array(W*H).fill(Infinity),prev=Array(W*H).fill(-1),done=new Set(),start=key(sx,sy),end=key(...END);dist[start]=0;
 while(done.size<W*H){let u=-1,best=Infinity;for(let i=0;i<dist.length;i++)if(!done.has(i)&&dist[i]<best){best=dist[i];u=i}if(u<0||u===end)break;done.add(u);let x=u%W,y=Math.floor(u/W);for(const [nx,ny] of neighbors(x,y)){let v=key(nx,ny),cost=1+(usage[v]||0)*1.35;if(best+cost<dist[v]){dist[v]=best+cost;prev[v]=u}}}
 if(!Number.isFinite(dist[end]))return null;let path=[],cur=end;while(cur!==-1){path.unshift([cur%W,Math.floor(cur/W)]);cur=prev[cur]}return path;
}
function planPeople(){let usage=Array(W*H).fill(0),plans=[];for(let i=0;i<total;i++){let p=findPath(...START,usage);if(!p)return null;p.forEach(([x,y])=>usage[key(x,y)]++);plans.push(p)}return plans}
function start(){if(running)return;const plans=planPeople();if(!plans){$("hint").textContent="🚧 This hallway is fully blocked. The commuters have formed a committee.";return}
 resetStats();running=true;$("runBtn").disabled=true;$("runBtn").textContent="PEOPLE ARE WALKING…";$("hint").textContent="Live crowd simulation. Please do not make eye contact with the commuters.";
 people=plans.map((path,i)=>({id:i,path,step:0,x:0,y:4,wait:0,done:false}));render();tickTimer=setInterval(step,125)}
function step(){tick++;let occupied=new Set(people.filter(p=>!p.done).map(p=>key(p.x,p.y)));let order=[...people].sort((a,b)=>((a.id+tick)%people.length)-((b.id+tick)%people.length));
 for(const p of order){if(p.done)continue;if(p.step>=p.path.length-1){p.done=true;arrivedTimes.push(tick);continue}const [nx,ny]=p.path[p.step+1],next=key(nx,ny),here=key(p.x,p.y);if(occupied.has(next)){p.wait++;continue}
 // Head-on swaps create a brief awkward "you go / no you go" delay.
 const swap=people.some(q=>!q.done&&q!==p&&q.x===nx&&q.y===ny&&q.path[q.step+1]&&q.path[q.step+1][0]===p.x&&q.path[q.step+1][1]===p.y);
 if(swap&&tick%3!==0){p.wait++;continue}
 occupied.delete(here);occupied.add(next);p.x=nx;p.y=ny;p.step++;
 }
 const count=arrivedTimes.length;$("arrived").textContent=count+" / "+total;
 if(count){const avg=arrivedTimes.reduce((a,b)=>a+b,0)/count;$("avgTime").textContent=avg.toFixed(1)+" ticks"}
 const remaining=people.filter(p=>!p.done);const waits=people.reduce((a,p)=>a+p.wait,0);
 $("efficiency").textContent=count===total?Math.max(0,Math.round(100-(waits/Math.max(1,total*12))*100))+"%":"…";
 $("vibe").textContent=remaining.length>total*.7?"Mild panic":remaining.length>total*.3?"Hallway vibes":"Nearly civilised";
 render();
 if(count===total){finish(waits);}}
function finish(waits){stop();const avg=arrivedTimes.reduce((a,b)=>a+b,0)/total,base=custom?avg:levels[levelIndex].target;const score=Math.max(0,Math.min(100,Math.round(100*(base/Math.max(avg,1)))));const stars=score>=95?"★★★★★":score>=80?"★★★★☆":score>=60?"★★★☆☆":"★★☆☆☆";$("result").hidden=false;$("result").innerHTML=`<strong>${stars} &nbsp; ${score>=95?"PROMOTION!":score>=80?"EXCELLENT CORRIDORING":score>=60?"ACCEPTABLE HALLWAY":"PLEASE SEE MANAGEMENT"}</strong><br>All ${total} people arrived in an average of ${avg.toFixed(1)} ticks. ${waits} total waiting moments. ${score>=80?"The hallway has been declared legally walkable.":"The commuters have left a one-star review."}`;
 $("hint").textContent="Simulation complete. You may now brag about your hallway on company Slack."}
function stop(){if(tickTimer)clearInterval(tickTimer);tickTimer=null;running=false;$("runBtn").disabled=false;$("runBtn").textContent="▶ LET THE PEOPLE LOOSE"}
function reset(){stop();resetStats();render();$("result").hidden=true}
function setTool(t){tool=t;document.querySelectorAll(".tool").forEach(b=>b.classList.toggle("active",b.dataset.tool===t))}
document.querySelectorAll(".tool").forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
$("runBtn").onclick=start;$("resetBtn").onclick=reset;$("prevLevel").onclick=()=>loadLevel(levelIndex-1);$("nextLevel").onclick=()=>loadLevel(levelIndex+1);
$("editorBtn").onclick=()=>{$("editorPanel").hidden=false;$("editorPanel").scrollIntoView({behavior:"smooth",block:"center"})};$("closeEditor").onclick=()=>$("editorPanel").hidden=true;
$("saveLevel").onclick=()=>{stop();custom=true;customLevel={name:$("customName").value.trim()||"Untitled Hallway",count:Number($("customCount").value),walls:layout.map((v,i)=>v?[i%W,Math.floor(i/W)]:null).filter(Boolean)};total=customLevel.count;updateHead();resetStats();$("editorMessage").textContent="Saved! Your custom layout is ready. It is stored in this browser."; $("editorPanel").hidden=true;$("result").hidden=true;render()};
$("exportLevel").onclick=async()=>{const data={v:1,name:$("customName").value,count:Number($("customCount").value),walls:layout.map((v,i)=>v?[i%W,Math.floor(i/W)]:null).filter(Boolean)};const code=btoa(unescape(encodeURIComponent(JSON.stringify(data))));try{await navigator.clipboard.writeText(code);$("editorMessage").textContent="Level code copied! Send it to a friend and challenge their hallway credentials."}catch{$("editorMessage").textContent="Copy this code: "+code}};
$("importLevel").onclick=()=>{const code=prompt("Paste a Hall Pass level code:");if(!code)return;try{const d=JSON.parse(decodeURIComponent(escape(atob(code.trim()))));if(d.v!==1||!Array.isArray(d.walls))throw Error();layout=freshLayout(d.walls);$("customName").value=d.name||"Imported Hallway";$("customCount").value=String([12,24,36,48].includes(d.count)?d.count:24);reset();$("editorMessage").textContent="Imported! Your new hallway is ready for testing."}catch{$("editorMessage").textContent="That code looks like it was written by a pigeon. Try another."}};
$("helpBtn").onclick=()=>$("helpModal").hidden=false;$("closeHelp").onclick=$("gotIt").onclick=()=>$("helpModal").hidden=true;
document.addEventListener("keydown",e=>{if(e.target.matches("input,select,textarea"))return;if(e.key==="1")setTool("wall");if(e.key==="2")setTool("erase");if(e.key==="3")setTool("floor");if(e.code==="Space"){e.preventDefault();start()}});
loadLevel(0);
})();
