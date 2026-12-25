import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const dir=new URL('../', import.meta.url);
const checkouts=['checkout.html','checkout-v2.html','checkout-v3.html','checkout-v4.html','checkout-v5.html'];
let tests=0;
function ok(cond,msg){assert.ok(cond,msg);tests++}
const ids=['sovereign','architect','wild-one','magician','flame','oracle','dreamer','mystic'].map(x=>'reading-'+x);
for(const file of [...checkouts,'access.html','shop.html']){
  const html=fs.readFileSync(new URL(file,dir),'utf8');
  for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
    if(/\bsrc\s*=/.test(m[1])||/application\/ld\+json/.test(m[1]))continue;
    new vm.Script(m[2],{filename:file});
    tests++;
  }
  if(!checkouts.includes(file))continue;
  const helper=html.slice(html.indexOf('function readingKind('),html.indexOf('function guardedProduct('));
  const ctx=vm.createContext({});vm.runInContext(helper,ctx);
  for(const id of ids){ok(ctx.readingKind(id)==='question',file+id);const a=ctx.readingCheckoutCopy(id);ok(a.subtitle.includes('Submit one question')&&a.paid.includes('Do not pay again')&&!/download/i.test(a.paid),file+id);}
  ok(ctx.readingKind('reading-unlimited-30d')==='pass',file);
  ok(ctx.readingCheckoutCopy('reading-unlimited-30d').subtitle.includes('30 days')&&ctx.readingCheckoutCopy('reading-unlimited-30d').subtitle.includes('No subscription'),file);
  ok(ctx.readingKind('pleasure-mindset-book')==='other',file);
  ok(!html.includes('Open and download my reading')&&!html.includes('Opening your PDF access'),file);
  ok(html.includes("if(readingKind(product.id)==='question')return"),file);
  ok(html.includes('saveReadingAttempt(null)')&&html.includes('attemptSecret=readingSecret()'),file);
}
const a=fs.readFileSync(new URL('access.html',dir),'utf8');ok(a.includes('isReadingPass')&&a.includes('duration of your 30-day pass'),'pass copy');ok(a.includes('use the private question link in your purchase email')&&a.includes('Any existing reading files or links are available below'),'existing access');ok(a.includes('docs.map(docRow)'),'downloads preserved');
const shop=fs.readFileSync(new URL('shop.html',dir),'utf8');ok(!shop.includes('<small>lifetime access</small>')&&shop.includes('lifetime interactive access'),'specific access terms');
console.log(tests+' offline source checks passed; no network calls or checkout transactions.');
