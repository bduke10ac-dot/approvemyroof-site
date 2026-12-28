/* Maddie Books core — own code, on-device, no signup. Rule-based auto-categorize that learns corrections. */
(function(root){
"use strict";
const CATS=["Sales","Other income","Advertising","Software & subscriptions","Office & supplies","Materials & inventory","Contractors","Fuel & vehicle","Travel & meals","Phone & internet","Insurance","Fees & bank charges","Shipping","Equipment","Rent & utilities","Taxes & licenses","Refunds","Owner draw / personal","Uncategorized"];
const SCHEDC={"Sales":"Gross receipts","Other income":"Other income","Advertising":"Line 8 Advertising","Software & subscriptions":"Line 27a Other expenses","Office & supplies":"Line 18 Office expenses","Materials & inventory":"Line 4 Cost of goods sold","Contractors":"Line 11 Contract labor","Fuel & vehicle":"Line 9 Car/truck (or mileage)","Travel & meals":"Line 24b Travel & meals (50% meals)","Phone & internet":"Line 25 Utilities","Insurance":"Line 15 Insurance","Fees & bank charges":"Line 27a Other expenses","Shipping":"Line 27a Other expenses","Equipment":"Line 13 Depreciation / 179","Rent & utilities":"Line 20b/25 Rent & utilities","Taxes & licenses":"Line 23 Taxes & licenses","Refunds":"Line 2 Returns & allowances","Owner draw / personal":"Not deductible — owner draw","Uncategorized":"Review needed"};
const RULES=[
 [/gumroad|stripe|shopify|etsy|paypal.*(sale|payout)|square.*deposit/i,"Sales"],
 [/facebook ads|meta ads|google ads|tiktok ads|ad spend/i,"Advertising"],
 [/github|netlify|cloudflare|name\.com|godaddy|domain|hosting|supabase|openai|anthropic|claude|chatgpt|canva|adobe|microsoft|google one|dropbox|twilio/i,"Software & subscriptions"],
 [/home depot|lowes|lowe's|menards|ace hardware|abc supply|beacon|84 lumber/i,"Materials & inventory"],
 [/aliexpress|alibaba|dhgate|wholesale|inventory/i,"Materials & inventory"],
 [/ups|fedex|usps|stamps\.com|pirate ship/i,"Shipping"],
 [/shell|exxon|bp |chevron|speedway|circle k|gas station|fuel/i,"Fuel & vehicle"],
 [/verizon|t-mobile|at&t|mint mobile|xfinity|comcast|spectrum|internet/i,"Phone & internet"],
 [/insurance|geico|progressive|state farm/i,"Insurance"],
 [/bank fee|service charge|overdraft|interest charge|annual fee/i,"Fees & bank charges"],
 [/restaurant|cafe|coffee|doordash|uber eats|grubhub|hotel|airbnb|airline|delta|southwest/i,"Travel & meals"],
 [/office depot|staples|amazon.*(paper|ink|office)/i,"Office & supplies"],
 [/irs|tax payment|license|permit|secretary of state/i,"Taxes & licenses"],
 [/refund|chargeback|return credit/i,"Refunds"],
 [/venmo.*personal|cash app.*personal|owner draw/i,"Owner draw / personal"],
];
function categorize(desc,learned){
  const d=String(desc||"");
  if(learned){const key=d.toLowerCase().replace(/[^a-z ]/g," ").split(/\s+/).filter(w=>w.length>2).slice(0,3).join(" ");
    for(const k in learned){if(key&&k&&key.includes(k))return{cat:learned[k],why:"learned from your fix"};}}
  for(const[re,cat]of RULES)if(re.test(d))return{cat,why:"auto-matched"};
  return{cat:"Uncategorized",why:"needs your tap"};
}
function money(n){const v=Math.round((+n||0)*100)/100;return(v<0?"-$":"$")+Math.abs(v).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});}
function parseCSV(text){
  const rows=[];let row=[],cur="",q=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c=='"'){if(text[i+1]=='"'){cur+='"';i++;}else q=false;}else cur+=c;}
    else if(c=='"')q=true;else if(c==","){row.push(cur);cur="";}
    else if(c=="\n"||c=="\r"){if(c=="\r"&&text[i+1]=="\n")i++;row.push(cur);cur="";if(row.some(x=>x.trim()))rows.push(row);row=[];}
    else cur+=c;}
  if(cur||row.length){row.push(cur);if(row.some(x=>x.trim()))rows.push(row);}
  return rows;
}
function importBankCSV(text,learned){
  const rows=parseCSV(text);if(rows.length<2)return{txns:[],error:"No rows found — export a CSV from your bank and try again."};
  const head=rows[0].map(h=>h.toLowerCase());
  const di=head.findIndex(h=>/date/.test(h)), dsi=head.findIndex(h=>/desc|name|memo|payee|detail/.test(h)),
        ai=head.findIndex(h=>/^amount|amount$|transaction amount/.test(h)),
        debi=head.findIndex(h=>/debit|withdrawal|money out/.test(h)), credi=head.findIndex(h=>/credit|deposit|money in/.test(h));
  if(di<0||dsi<0||(ai<0&&debi<0&&credi<0))return{txns:[],error:"Couldn't find Date / Description / Amount columns. Columns seen: "+rows[0].join(", ")};
  const txns=[];
  for(let i=1;i<rows.length;i++){const r=rows[i];let amt=0;
    if(ai>=0)amt=parseFloat(String(r[ai]).replace(/[$,()]/g,m=>m=="("?"-":""))||0;
    else{const deb=parseFloat(String(r[debi]||"").replace(/[$,]/g,""))||0,cred=parseFloat(String(r[credi]||"").replace(/[$,]/g,""))||0;amt=cred-Math.abs(deb);}
    if(!amt)continue;
    const raw=String(r[di]||"").trim();let date=raw;
    const m=raw.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
    if(m)date=(m[3].length==2?"20"+m[3]:m[3])+"-"+m[1].padStart(2,"0")+"-"+m[2].padStart(2,"0");
    const desc=String(r[dsi]||"").trim();const c=categorize(desc,learned);
    txns.push({id:hash(date+desc+amt),date,desc,amount:Math.round(amt*100)/100,cat:amt>0&&c.cat=="Uncategorized"?"Sales":c.cat,why:c.why,src:"bank import"});
  }
  return{txns};
}
function hash(s){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return"tx"+(h>>>0).toString(36);}
function parseReceipt(text){
  const t=String(text||"");const lines=t.split(/\n/).map(x=>x.trim()).filter(Boolean);
  let total=null;const tm=t.match(/(?:total|amount due|balance due)\D{0,12}\$?\s*([\d,]+\.\d{2})/i)||t.match(/\$\s*([\d,]+\.\d{2})/g);
  if(tm){const vals=(Array.isArray(tm)&&tm[1]&&!tm[0].includes("$")&&tm.length>1&&/total/i.test(t))?[tm[1]]:(tm[1]?[tm[1]]:tm.map(x=>x.replace(/[$,]/g,"")));
    total=Math.max(...vals.map(v=>parseFloat(String(v).replace(/,/g,""))).filter(v=>v>0));}
  const dm=t.match(/(\d{4}-\d{2}-\d{2})|(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/);
  let date=new Date().toISOString().slice(0,10);
  if(dm){if(dm[1])date=dm[1];else{const m=dm[2].match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);date=(m[3].length==2?"20"+m[3]:m[3])+"-"+m[1].padStart(2,"0")+"-"+m[2].padStart(2,"0");}}
  return{vendor:lines[0]||"Receipt",total,date};
}
function summarize(txns,month){
  const list=month?txns.filter(t=>t.date.startsWith(month)):txns;
  let income=0,expenses=0,uncat=0;const byCat={};
  for(const t of list){if(t.cat=="Owner draw / personal")continue;
    if(t.amount>0)income+=t.amount;else expenses+=-t.amount;
    if(t.cat=="Uncategorized")uncat++;
    byCat[t.cat]=(byCat[t.cat]||0)+t.amount;}
  income=Math.round(income*100)/100;expenses=Math.round(expenses*100)/100;
  const profit=Math.round((income-expenses)*100)/100;
  return{income,expenses,profit,uncat,byCat,count:list.length,
    taxSetAside:profit>0?Math.round(profit*0.25*100)/100:0,
    margin:income>0?Math.round(profit/income*1000)/10:null};
}
function taxPack(txns,year){
  const list=txns.filter(t=>t.date.startsWith(String(year)));
  const s=summarize(list,null);const lines=[["Category","Schedule C mapping","Total"]];
  for(const c of CATS)if(s.byCat[c])lines.push([c,SCHEDC[c],s.byCat[c].toFixed(2)]);
  lines.push(["NET PROFIT (income - expenses, excl. owner draw)","Line 31 approx.",s.profit.toFixed(2)]);
  lines.push(["Suggested tax set-aside (25% of profit, estimate only)","Not tax advice",s.taxSetAside.toFixed(2)]);
  return lines.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(",")).join("\n");
}
const api={CATS,SCHEDC,categorize,money,parseCSV,importBankCSV,parseReceipt,summarize,taxPack,hash};
if(typeof module!=="undefined")module.exports=api;root.BooksCore=api;
})(typeof window!=="undefined"?window:globalThis);
