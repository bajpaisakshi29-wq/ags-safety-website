// Exercise delivery outcomes and ensure analytics exclude personally identifying fields.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const code = fs.readFileSync('assets/forms.js', 'utf8');
function fixture(ok, country='Brasil') {
  const values={company:'Private Company',contact:'Private Name',email:'private@example.invalid',country,purchase_type:'private-label',quantity:'1200',message:'Private specification',access_key:'test-only',botcheck:'','form-name':'international-enquiry'};
  const button={textContent:'Enviar',disabled:false};
  const status={textContent:'',getAttribute:n=>({'data-confirm':'Recebido','data-error':'Erro localizado','data-sending':'Enviando'}[n]),classList:{add(){},remove(){}}};
  let handler, reset=0, calls=0, payload;
  let resolve;
  const pending = new Promise(r=>{resolve=r;});
  const form={reportValidity:()=>true,elements:{namedItem:()=>null},getAttribute:n=>({'data-locale':'pt-br','data-service':'leather-shoe-uppers',name:'international-enquiry'}[n]),addEventListener:(n,f)=>{handler=f;},querySelector:()=>button,reset:()=>{reset++;}};
  const window={location:{search:'?utm_source=campaign',origin:'https://www.sicura.in',pathname:'/pt-br/leather-shoe-uppers/'},dataLayer:[]};
  const context={window,document:{querySelectorAll:()=>[],getElementById:id=>id==='exportForm'?form:id==='exportStatus'?status:null},URLSearchParams,URL,Intl,AbortController,setTimeout,clearTimeout,FormData:class{get(n){return values[n]}forEach(f){Object.entries(values).forEach(([k,v])=>f(v,k))}},fetch:async(url,args)=>{calls++;payload=JSON.parse(args.body);await pending;return {ok,json:async()=>({success:ok})}}};
  vm.runInNewContext(code, context);
  return {run:()=>handler({preventDefault(){}}),release:()=>resolve(),get calls(){return calls},get reset(){return reset},get payload(){return payload},window,status,button};
}
(async()=>{
  const good=fixture(true);const first=good.run();await good.run();assert.equal(good.calls,1);assert.equal(good.button.disabled,true);good.release();await first;
  assert.equal(good.reset,1);assert.equal(good.status.textContent,'Recebido');assert.equal(good.button.disabled,false);
  const event=good.window.dataLayer.find(e=>e.event==='generate_lead');assert.equal(event.lead_country,'BR');assert.equal(event.quantity_band,'500_1999');assert.equal(event.lead_language,'pt-br');
  const analytics=JSON.stringify(good.window.dataLayer);for(const secret of ['Private','private@','specification','campaign'])assert(!analytics.includes(secret));
  assert.equal(good.payload.page_language,'pt-br');assert.equal(good.payload.source_url,'https://www.sicura.in/pt-br/leather-shoe-uppers/');assert.equal(good.payload.utm_source,'campaign');
  const bad=fixture(false);const second=bad.run();bad.release();await second;assert.equal(bad.reset,0);assert.equal(bad.window.dataLayer.length,0);assert.equal(bad.status.textContent,'Erro localizado');
  const arbitrary=fixture(true,'Person private@example.invalid');const third=arbitrary.run();arbitrary.release();await third;assert.equal(arbitrary.window.dataLayer[0].lead_country,'other');assert(!JSON.stringify(arbitrary.window.dataLayer).includes('private@'));
  console.log('PASS: accepted delivery, rejected delivery, duplicate blocking, localized status, source attribution and analytics privacy.');
})().catch(e=>{console.error(e);process.exitCode=1;});
