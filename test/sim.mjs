import M from '../src/model.js';
// 놀이 방식별 합격·최상 비율과 외운 박자·기다리기 요령 점검
const P=M.PARAMS;let R=1;const rnd=()=>{R=(R*16807)%2147483647;return R/2147483647};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),dt=1/60;
function bite(b,ctl){M.startPick(b);for(let i=0;i<48;i++)M.updatePick(b,dt,true);M.liftBite(b);let t=0,sh=0;while(t<20){const o=ctl(t,b);if(o.eat)break;const g=cl((b.c-P.dropLoose)/(P.dropTight-P.dropLoose),0,1),w=o.shake?Math.min(1.1,.95*P.dropStart*g):0;sh+=(w-sh)*(1-Math.exp(-dt/P.shakeTau));M.step(b,dt,{blowing:!!o.blow,shakeI:sh});t+=dt;}M.eat(b);return t;}
function run(mk,n=300){let s=0,f=0,pass=0,best=0,time=0,lost=0,pt=[0,0,0,0];for(let i=0;i<n;i++){const b=M.createBowl(9000+i);while(!b.done)time+=bite(b,mk(b))+1.2;const fail=b.burns>=2;s+=fail?0:b.score;f+=fail;pass+=!fail&&b.score>=8;best+=!fail&&b.score>=12;b.bites.forEach(x=>{pt[x.points]++;lost+=x.verdict==='lost'});}const q=x=>(x/n*100).toFixed(0).padStart(3)+'%';return {avg:s/n,txt:`평균 ${(s/n).toFixed(1)} 합격${q(pass)} 최상${q(best)} 들킴끝${q(f)} 떨어짐/판 ${(lost/n).toFixed(1)} 시간 ${(time/n).toFixed(0)}초`};}
// aim = { hot, cool }: the temperature this player eats at for each order
const read=(aim,err)=>b=>{const tg=aim[b.orders[b.biteIndex]]+(rnd()*2-1)*err;let on=true,stop=null;const loose=rnd()*.15+.42;return (t,b)=>{if(b.lock||b.B<.03)on=false;else if(b.B>.5)on=true;const sh=b.c>loose&&t<2.6;if(stop===null&&t>.3&&M.perceived(b)<=tg)stop=t;return stop!==null?{eat:t>=stop+.35}:{shake:sh,blow:!sh&&on};};};
for(const e of [4,7,10]){R=77;console.log('지시대로 ±'+e,run(read({hot:77,cool:64},e)).txt);}
for(const [k,a] of [['지시 무시·항상 중간',70],['지시 무시·항상 뜨겁게',77],['지시 무시·항상 식혀서',64]]){R=77;console.log(k,run(read({hot:a,cool:a},7)).txt);}
let best={avg:-1},wait={avg:-1};for(let L=0;L<=2.5;L+=.5)for(let B=0;B<=2.5;B+=.25)for(const g of [.2,1.5,3]){R=5;const T=L+B+g,x=run(()=>{const j=(rnd()-.5)*.3;return t=>({shake:t<L,blow:t>=L&&t<L+B+j,eat:t>=T+j})},60);if(x.avg>best.avg)best={...x,k:[L,B,T]};}
for(let T=3;T<14;T+=.5){R=5;const x=run(()=>t=>({eat:t>=T}),60);if(x.avg>wait.avg)wait={...x,k:T};}
console.log('외운 박자',best.k.join('/'),best.txt);console.log('안 불고 기다림',wait.k,wait.txt);
