/* Prévia de "Reportar um problema" (v1.230) com dados de exemplo. ?como=admin (padrão) vê a página Reportes; ?como=convidado é uma pessoa comum.
   Base: prévia dos idiomas (v1.224). SÓ NO BRANCH, nunca no main. Não fala com o servidor: nada é lido nem gravado de verdade.
   ?tela=entrar mostra a tela de entrada (sem login), com os botões de idioma.
   ?conta=en (ou es, pt) simula uma conta que já tem idioma salvo: ao abrir, o app passa para esse idioma. */
try{ if(navigator.serviceWorker) navigator.serviceWorker.register=()=>Promise.resolve(); }catch(e){}

(function(){
  const P=new URLSearchParams(location.search), COMO=P.get("como")||"admin";
  const iso=d=>new Date(Date.now()-d*864e5).toISOString(), day=d=>iso(d).slice(0,10);
  const AL="u-alvaro", MA="u-marina", RA="u-rafa", NI="u-nina", JO="u-joao";
  const ME={admin:{id:AL,email:"alvaro@exemplo.com",nome:"Álvaro"},convidado:{id:MA,email:"marina@exemplo.com",nome:"Marina"},novo:{id:JO,email:"joao@exemplo.com",nome:""}}[COMO]||{id:AL,email:"alvaro@exemplo.com",nome:"Álvaro"};
  const tank=(id,name,pos,uid,liters,emoji)=>({id,data:{name,liters,emoji,startedAt:"2026-03-01"},position:pos,user_id:uid});
  const db={
    tanks:[tank("k1","Reef Principal",0,AL,300,"🪸"),tank("k2","Frag Tank",1,AL,90,"🌱"),tank("k3","Pico Reef",2,AL,20,"🐠"),tank("m1","Nano da Marina",0,MA,40,"🐟")],
    corals:[{id:"w1",tank_id:"k1",user_id:AL,data:{name:"Cirrhilabrus solorensis",group:"bodiao",wish:true,maxPrice:"1,300"}},{id:"c1",tank_id:"k1",user_id:AL,data:{name:"Acropora tenuis",group:"sps"}},{id:"c2",tank_id:"k1",user_id:AL,data:{name:"Palhaço",group:"palhaco",qty:2}},
      {id:"c3",tank_id:"k2",user_id:AL,data:{name:"Zoanthus",group:"zoa"}},{id:"c4",tank_id:"k3",user_id:AL,data:{name:"Goby",group:"goby"}},{id:"c5",tank_id:"m1",user_id:MA,data:{name:"Montipora",group:"sps"}}],
    tests:["k1","k2","k3","m1"].flatMap((k,j)=>Array.from({length:6},(_,i)=>({id:"t"+k+i,tank_id:k,user_id:k==="m1"?MA:AL,data:Object.assign({date:day(i*3+j),time:"10:00",kh:8+(i%3)*0.2,ca:420,mg:1350,no3:5,po4:0.05},i===0&&k==="k1"?{no3:22}:i===0&&k==="k2"?{kh:7.6}:{})}))),
    reminders:[{id:"r1",tank_id:"k1",user_id:AL,data:{name:"Trocar 10% da água",icon:"drop",mode:"int",every:7,days:[],next:day(1),time:"",act:"none",liters:"",params:[],panel:true,paused:false,obs:"",log:[]}},{id:"r2",tank_id:"k2",user_id:AL,data:{name:"Limpar o skimmer",icon:"drop",mode:"int",every:7,days:[],next:day(0),time:"08:00",act:"none",liters:"",params:[],panel:true,paused:false,obs:"",log:[]}},{id:"r3",tank_id:"k3",user_id:AL,data:{name:"Trocar o carvão",icon:"drop",mode:"int",every:7,days:[],next:day(-5),time:"",act:"none",liters:"",params:[],panel:true,paused:false,obs:"",log:[]}},{id:"r4",tank_id:"m1",user_id:MA,data:{name:"Dosar cálcio",icon:"drop",mode:"int",every:7,days:[],next:day(2),time:"",act:"none",liters:"",params:[],panel:true,paused:false,obs:"",log:[]}}],
    shares:[{id:"s1",token:"DEMO_TOKEN_AAAAAAAAAAAAAAAAAAAAAA",tank_id:"k1",scope:"all",pages:["parametros","habitantes"],expires_at:null,created_at:iso(6),created_by:AL,user_id:AL},
      {id:"s2",token:"DEMO_TOKEN_BBBBBBBBBBBBBBBBBBBBBB",tank_id:"k2",scope:"all",pages:["habitantes"],expires_at:null,created_at:iso(1),created_by:MA,user_id:AL}],
    audit_log:[{id:3,at:iso(0.05),tank_id:"k1",entity:"coral",entity_id:"c1",name:"Acropora tenuis",action:"update",changes:[],by_user:MA},
      {id:2,at:iso(0.3),tank_id:"k2",entity:"test",entity_id:"tk20",name:day(0)+" 10:00",action:"create",changes:[],by_user:RA},
      {id:1,at:iso(1),tank_id:"k1",entity:"tank",entity_id:"k1",name:"Reef Principal",action:"update",changes:[],by_user:AL}],
    photo_trash:[],
    reports:[
      {id:"r1",user_id:MA,email:"marina@exemplo.com",created_at:iso(0.3),kind:"info",text:"A ficha do Cirrhilabrus solorensis diz que ele chega a 20 cm, mas acho que o máximo é uns 11 cm.",screen:"habitantes",modal:"lib",item:{t:"biblioteca",id:"cirrhilabrus-solorensis",n:"Cirrhilabrus solorensis"},tank:{id:"m1",n:"Nano da Marina"},ctx:{v:"v1.229",lang:"pt",plat:"android",model:"Galaxy S23",br:"chrome"},photo:null,status:"novo",resolved_at:null},
      {id:"r2",user_id:RA,email:"rafa@exemplo.com",created_at:iso(1.2),kind:"bug",text:"Toquei em Salvar no teste e nada aconteceu. Tive que fechar e abrir de novo.",screen:"parametros",modal:"test",item:{t:"teste",id:"tk21",n:"2026-12-16"},tank:{id:"k2",n:"Frag Tank"},ctx:{v:"v1.229",lang:"pt",plat:"iphone",model:"",br:"safari"},photo:null,status:"novo",resolved_at:null},
      {id:"r3",user_id:NI,email:"nina@exemplo.com",created_at:iso(4),kind:"ideia",text:"Seria ótimo poder ordenar os habitantes pela data em que entraram.",screen:"habitantes",modal:null,item:null,tank:{id:"k1",n:"Reef Principal"},ctx:{v:"v1.228",lang:"es",plat:"computador",model:"",br:"firefox"},photo:null,status:"resolvido",resolved_at:iso(2)}],
    members:[
      {id:"mb1",owner_id:AL,member_id:MA,email:"marina@exemplo.com",nome:"Marina",invited_by:AL,status:"ativo",all_tanks:true,tank_ids:[],owner_label:"Álvaro",created_at:iso(20),accepted_at:iso(19),sent_at:iso(20)},
      {id:"mb2",owner_id:AL,member_id:RA,email:"rafa@exemplo.com",nome:"Rafa",invited_by:AL,status:"ativo",all_tanks:false,tank_ids:["k2"],owner_label:"Álvaro",created_at:iso(12),accepted_at:iso(11),sent_at:iso(12)},
      {id:"mb3",owner_id:AL,member_id:NI,email:"nina@exemplo.com",nome:"Nina",invited_by:MA,status:"ativo",all_tanks:false,tank_ids:["k1"],owner_label:"Álvaro",created_at:iso(5),accepted_at:iso(4),sent_at:iso(5)},
      {id:"mb4",owner_id:AL,member_id:null,email:"loja.reef@exemplo.com",nome:"",invited_by:AL,status:"enviado",all_tanks:false,tank_ids:["k3"],owner_label:"Álvaro",created_at:iso(0.2),accepted_at:null,sent_at:iso(0.2)},
      {id:"mb5",owner_id:AL,member_id:null,email:"joao@exemplo.com",nome:"João",invited_by:AL,status:"enviado",all_tanks:false,tank_ids:["k3"],owner_label:"Álvaro",created_at:iso(0.1),accepted_at:null,sent_at:iso(0.1)}]};
  const EXIST=["marina@exemplo.com","rafa@exemplo.com","nina@exemplo.com","joao@exemplo.com","tem.conta@exemplo.com"];
  const meta=JSON.parse(sessionStorage.getItem("demo-meta")||"null")||{nome:ME.nome}; if(P.get("conta")&&!sessionStorage.getItem("demo-meta")){ meta.lang=P.get("conta"); sessionStorage.setItem("demo-meta",JSON.stringify(meta)); }
  const session={user:{id:ME.id,email:ME.email,created_at:"2026-01-05T10:00:00Z",user_metadata:meta},access_token:"demo"};
  /* o que o banco deixaria esta pessoa ver (as mesmas regras da prévia do banco) */
  const act=o=>db.members.find(m=>m.owner_id===o&&m.member_id===ME.id&&m.status==="ativo");
  const canTank=t=>t.user_id===ME.id||(()=>{ const m=act(t.user_id); return !!m&&(m.all_tanks||m.tank_ids.includes(t.id)); })();
  const vis={tanks:()=>db.tanks.filter(canTank),
    members:()=>db.members.filter(m=>m.owner_id===ME.id||m.member_id===ME.id||(m.status==="ativo"&&act(m.owner_id))||(m.status==="enviado"&&!m.member_id&&m.email===ME.email))};
  const byTank=k=>()=>{ const ids=vis.tanks().map(t=>t.id); return db[k].filter(r=>ids.includes(r.tank_id)); };
  ["corals","tests","reminders","shares","audit_log"].forEach(k=>vis[k]=byTank(k));
  const clone=x=>JSON.parse(JSON.stringify(x));
  function q(table){ const st={op:"select"}; const api={then(res){ return res(st.op==="ok"?{data:null,error:null}:st.op==="select"?{data:clone((vis[table]?vis[table]():db[table])||[]),error:null}:{data:null,error:{message:"Demonstração: nada é gravado."}}); }};
    ["select","order","range","limit","single","maybeSingle","eq","neq","gte","lte","gt","lt","in","is","filter","not","or","match","ilike","contains"].forEach(m=>api[m]=()=>api);
    ["upsert","delete","insert","update"].forEach(m=>api[m]=()=>{ st.op=table==="notice_reads"?"ok":"w"; return api; }); return api; }
  const err=m=>({data:null,error:{message:m}});
  /* reportes: cada pessoa vê os seus; o admin vê todos (como a regra do banco em supabase/reportes.sql) */
  function qr(){ const st={op:"select",row:null,patch:null,id:null}; const api={then(res){ return Promise.resolve().then(()=>new Promise(r=>setTimeout(r,350))).then(()=>{
      if(st.op==="insert"){ db.reports.unshift(Object.assign({user_id:ME.id,email:ME.email,created_at:new Date().toISOString(),status:"novo",resolved_at:null},st.row)); return {data:null,error:null}; }
      if(st.op==="update"){ if(COMO!=="admin") return {data:null,error:{message:"sem permissão"}}; const r=db.reports.find(x=>x.id===st.id); if(r) Object.assign(r,st.patch); return {data:null,error:null}; }
      const l=db.reports.filter(r=>COMO==="admin"||r.user_id===ME.id).sort((a,b)=>a.created_at<b.created_at?1:-1); return {data:clone(l),error:null}; }).then(res); }};
    ["select","order","limit","range"].forEach(m=>api[m]=()=>api); api.eq=(k,v)=>{ if(k==="id") st.id=v; return api; };
    api.insert=row=>{ st.op="insert"; st.row=row; return api; }; api.update=p=>{ st.op="update"; st.patch=p; return api; }; return api; }
  const PICS={};
  const mine=m=>m.owner_id===ME.id||(m.invited_by===ME.id&&!!act(m.owner_id));
  const RPC={
    member_set(a){ const m=db.members.find(x=>x.id===a.p_id); if(!m||!mine(m)) return err("Você não pode mudar este convite.");
      if(a.p_status){ if(m.status==="enviado") return err("Este convite ainda não foi aceito."); m.status=a.p_status; }
      if(a.p_all!=null){ m.all_tanks=!!a.p_all; m.tank_ids=a.p_all?[]:a.p_tanks.slice(); } return {data:null,error:null}; },
    member_remove(a){ const i=db.members.findIndex(x=>x.id===a.p_id); if(i<0) return err("Você não pode remover este convite."); const m=db.members[i]; if(!mine(m)&&m.member_id!==ME.id) return err("Você não pode remover este convite."); db.members.splice(i,1); return {data:null,error:null}; },
    invite_answer(a){ const m=db.members.find(x=>x.id===a.p_id); if(!m||m.member_id||m.email!==ME.email) return err("Convite não encontrado.");
      if(a.p_accept){ m.member_id=ME.id; m.status="ativo"; m.accepted_at=new Date().toISOString(); } else db.members.splice(db.members.indexOf(m),1); return {data:null,error:null}; }};
  function invoke(name,o){ const b=(o&&o.body)||{};
    if(name!=="convidar") return err("Demonstração");
    if(b.mode==="invite"){ const e=String(b.email||"").toLowerCase();
      if(e===ME.email) return {data:{error:"Este e-mail é o seu."},error:null};
      if(e==="alvaro@exemplo.com"&&b.owner===AL) return {data:{error:"Esta pessoa é a dona destes aquários."},error:null};
      if(db.members.some(m=>m.owner_id===b.owner&&m.email===e)) return {data:{error:"Esta pessoa já foi convidada. Para mudar o acesso, toque no nome dela."},error:null};
      const sc=b.owner===ME.id?null:(act(b.owner).all_tanks?null:act(b.owner).tank_ids);
      if(sc&&(b.all||b.tanks.some(t=>!sc.includes(t)))) return {data:{error:"Você só pode liberar os aquários que você cuida."},error:null};
      const lbl=b.owner===ME.id?(meta.nome||ME.email):(act(b.owner).owner_label);
      db.members.push({id:"mbx"+Date.now(),owner_id:b.owner,member_id:null,email:e,nome:b.nome||"",invited_by:ME.id,status:"enviado",all_tanks:!!b.all,tank_ids:b.all?[]:b.tanks.slice(),owner_label:lbl,created_at:new Date().toISOString(),accepted_at:null,sent_at:new Date().toISOString()});
      return {data:{id:"x",sent:!EXIST.includes(e),existing:EXIST.includes(e)},error:null}; }
    if(b.mode==="resend"){ const m=db.members.find(x=>x.id===b.id); if(m) m.sent_at=new Date().toISOString(); return {data:{sent:true},error:null}; }
    return err("Demonstração"); }
  window.supabase={createClient(){ return {from:t=>t==="reports"?qr():q(t),
    rpc:async(fn,a)=>{ await new Promise(r=>setTimeout(r,250)); if(fn==="usage_admin") return {data:COMO==="admin",error:null}; return RPC[fn]?RPC[fn](a||{}):{data:null,error:null}; },
    auth:{getSession:async()=>({data:{session:P.get("tela")==="entrar"?null:session},error:null}),onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}};},signOut:async()=>({error:null}),
      resetPasswordForEmail:async()=>({error:{message:"Demonstração: nenhum e-mail enviado."}}),
      updateUser:async(o)=>{ if(o&&o.data){ Object.assign(meta,o.data); sessionStorage.setItem("demo-meta",JSON.stringify(meta)); return {data:{user:session.user},error:null}; } if(COMO==="novo") return {data:{user:session.user},error:null}; return {error:{message:"Demonstração: a senha não muda."}}; }},
    storage:{from(b){ if(b==="reports") return {upload:async(p,blob)=>{ await new Promise(r=>setTimeout(r,500)); PICS[p]=URL.createObjectURL(blob); return {data:{path:p},error:null}; },remove:async()=>({error:null}),createSignedUrls:async(ps)=>({data:ps.map(p=>({path:p,signedUrl:PICS[p]||""})),error:null})};
      return {remove:async()=>({error:null}),upload:async()=>({error:{message:"Demonstração"}}),getPublicUrl:()=>({data:{publicUrl:""}})};}},
    functions:{invoke:async(n,o)=>{ await new Promise(r=>setTimeout(r,500)); return invoke(n,o); }}}; }};
})();
