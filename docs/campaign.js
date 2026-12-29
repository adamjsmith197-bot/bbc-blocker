const byId=id=>document.getElementById(id);
const health=byId('health'),schools=byId('schools');
function update(){
 const a=Number(health.value);
 schools.max=100-a;
 const b=Number(schools.value);
 [a,b,100-a-b].forEach((v,i)=>{
  document.querySelectorAll('.bar i')[i].style.width=v+'%';
  byId('v'+i).textContent=v+'% · £'+(984*v/1000).toFixed(3)+'m';
 });
}
health.oninput=schools.oninput=update;
byId('reset').onclick=()=>{health.value=40;schools.max=60;schools.value=30;update()};
update();

