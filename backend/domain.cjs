const prices={'鱼籽炸酱面':22,'红烧牛肉面':26,'番茄鸡蛋面':16,'红油拌面':15,'卤蛋':3,'酸梅汤':6}
exports.seed=()=>Array.from({length:30},(_,i)=>{
 const d=new Date(Date.now()+28800000-i*86400000).toISOString().slice(0,10)
 return [...Object.entries(prices).map(([k,p],j)=>{
  const q=31-j*4+(i*(j+5))%11
  return {d,k,q,a:p*q}
 }),{d,k:'食材采购',a:-670-i*3}]
}).flat()
exports.update=({data})=>Array.isArray(data)&&data.length<=10000&&data.every(x=>{
 if(!x||Object.keys(x).some(k=>!['k','q','d','a'].includes(k)))return false
 const {k,q,d,a}=x
 if(typeof k!=='string'||!k.trim()||k.length>180||!Number.isFinite(a)||Math.round(a*100)/100!==a)return false
 if(!/^\d{4}-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)return false
 return q===undefined?a<0&&a>=-100000:Number.isInteger(q)&&q>0&&q<=100000&&Object.hasOwn(prices,k)&&a===q*prices[k]
})?data:null
