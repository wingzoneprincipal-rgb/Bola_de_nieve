// Reproduce: agregar una deuda en Ajustes y guardar, en modo local y en modo nube.
// Correr con: node pruebas/navegador/agregar-deuda.cjs (necesita Playwright). Debe decir "true" en ambos modos.
const {chromium}=require('playwright');
(async()=>{
 const html=require('fs').readFileSync(require('path').join(__dirname,'../../index.html'),'utf8');
 for(const modo of ['local','nube']){
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:400,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const db=new Map(); let t=1; const log=[];
  await p.route('https://demo.pages.dev/**', async r=>{
    const u=new URL(r.request().url()), m=r.request().method();
    if(u.pathname==='/') return r.fulfill({body:html,contentType:'text/html'});
    if(modo==='local') return r.fulfill({status:404,body:'no'});
    if(u.pathname==='/api/todo'){ const d=+u.searchParams.get('desde'); return r.fulfill({contentType:'application/json',body:JSON.stringify({ahora:++t,docs:[...db.values()].filter(x=>x.actualizado>d)})}); }
    const mm=u.pathname.match(/^\/api\/doc\/(\w+)\/(.+)$/);
    if(mm){ log.push(m+' '+mm[1]); db.set(mm[1]+'/'+mm[2],{col:mm[1],id:mm[2],data:m==='PUT'?JSON.parse(r.request().postData()):null,actualizado:++t}); return r.fulfill({contentType:'application/json',body:'{"ok":true}'}); }
    return r.fulfill({status:404,body:'no'});
  });
  await p.goto('https://demo.pages.dev/'); await p.waitForTimeout(500);
  await p.click('#crearPerfil'); await p.waitForTimeout(300);
  await p.click('[data-add="deuda"]');
  const fila=p.locator('[data-row="deuda"]').last();
  await fila.locator('[data-k="nombre"]').fill('Deuda de prueba');
  await fila.locator('[data-k="saldo"]').fill('500000');
  await fila.locator('[data-k="cuota"]').fill('50000');
  await p.click('#ajForm button[type=submit]'); await p.waitForTimeout(800);
  await p.click('[data-tab="deudas"]'); await p.waitForTimeout(200);
  console.log(modo, '→ aparece en Deudas:', (await p.textContent('#view')).includes('Deuda de prueba'), modo==='nube'?'| enviado: '+log.join(', '):'', '| errores:', errs);
  await b.close();
 }
})();
