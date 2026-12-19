const $=id=>document.getElementById(id),esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let timer
function say(v){$('note').textContent=v;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',4500)}

let data=[],revision=0,saving=0,dirty=false,queue=Promise.resolve()
function fail(e){
 dirty=true
 $('state').textContent='未保存 · '+e.message
 $('state').classList.add('warn')
 say('请保留当前输入，刷新后重试。')
}
async function init(){
 try{
  const r=await fetch('api/state')
  if(!r.ok)throw Error('读取失败')
  const result=await r.json()
  data=result.data;revision=result.rev
  render()
  document.querySelector('main').inert=false
  $('state').textContent='独立演示 · '+(revision?'已保存':'模拟数据')
 }catch(e){fail(e)}
}
async function put(payload){
 const r=await fetch('api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({rev:revision,...payload})})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'保存失败')
 revision=result.rev
 $('state').textContent='独立演示 · 已保存'
 return result
}
window.addEventListener('beforeunload',e=>{if(saving||dirty){e.preventDefault();e.returnValue=true}})

function save(redraw=true,extra={}){
 if(redraw)render()
 const snapshot=structuredClone(data)
 saving++
 $('state').textContent='正在保存…'
 queue=queue.then(()=>{
  if(!dirty)return put({data:snapshot,...extra})
 }).catch(fail).finally(()=>saving--)
 return queue
}
function resetDemo(){
 if(confirm('仅恢复本账号模拟数据，清除当前修改？')){
  data=seed()
  $('period').selectedIndex=$('day').selectedIndex=$('flow').selectedIndex=0
  save(true,{reset:true})
 }
}
const prices={__proto__:null,'鱼籽炸酱面':22,'红烧牛肉面':26,'番茄鸡蛋面':16,'红油拌面':15,'卤蛋':3,'酸梅汤':6}
function date(i){return new Date(Date.now()+28800000-i*86400000).toISOString().slice(0,10)}
const days=Array.from({length:30},(_,i)=>date(i))
$('day').innerHTML=days.map(d=>'<option>'+d+'</option>').join('')
$('menu').textContent=Object.entries(prices).map(([k,v])=>k+' ¥'+v).join(' / ')
function seed(){return days.flatMap((d,i)=>[...Object.entries(prices).map(([k,p],j)=>{let q=Math.max(1,31-j*4)+(i*(j+5))%11;return {d,k,q,a:p*q}}),{d,k:'食材采购',a:-670-i*3}])}
function num(v){if(!isNaN(v))return +v;let n=0,t=0;for(let c of v.replaceAll('两','二')){let x='零一二三四五六七八九'.indexOf(c);if(x>=0)t=x;else{n+=(t||1)*({十:10,百:100,千:1000}[c]);t=0}}return n+t}
function item(s){s=s.trim().replace(/[﹑、,，] *(?=总计|合计|共计|总共|一共|花了|每)/g,'').replace(/[！!？?。.]$/,'')
 if(/未售|没售|没有卖|没卖|未卖|没出售|没卖出|库存|剩下|还剩|剩了|报损|赠送|作废|取消|退回|免费|明天|上周|上月|前几天|[年月日号]|[零一二两三四五六七八九][百千][一二两三四五六七八九](?![十百千])/.test(s.replace(/^(今日|昨日)/,'')))return
 const d=date(/^昨天|^昨日/.test(s)?1:/^前天/.test(s)?2:0)
 const x=rawItem(s.replace(/^(昨天|昨日|前天)/,'').replace('鱼籽面','鱼籽炸酱面'))
 return x?{...x,d}:undefined
}
function rawItem(s){s=s.replace(/\s/g,'').replace(/块钱$/,'块').replace(/元钱$/,'元').replace(/鱼仔|鱼子/g,'鱼籽').replace(/杂酱|炸浆/g,'炸酱').replace(/西红柿/g,'番茄').replace(/^(今天|今日)/,'')
let n=s.match(/\d+(?:\.\d+)?|[零一二三四五六七八九十百千两]+/g)
if(!n)return
if(/^(进|买|采购|付|支出)/.test(s)){
 if(/[-负退]/.test(s))return
 const unit=s.match(/([\d.零一二三四五六七八九十百千两]+)(公斤|斤|箱|袋|瓶|包|个|千克|件|盒|份|筐)[^\d零一二三四五六七八九十百千两每]{0,12}每\2([\d.零一二三四五六七八九十百千两]+)(元|块)钱?$/)
 let a
 if(unit&&n.length===2)a=num(unit[1])*num(unit[3])
 else{
  let total=s.match(/(?:花了|合计|总计|共计|总共|一共|实付|共花)([\d.零一二三四五六七八九十百千两]+)(?:元|块)?钱?$/)
  if(total)a=num(total[1])
  else if(n.length===1&&!/每|单价/.test(s)&&s.endsWith(n[0]+'元')||n.length===1&&!/每|单价/.test(s)&&s.endsWith(n[0]+'块'))a=num(n[0])
  else return
 }
 if(a>=.01&&a<=100000)return {d:days[0],k:s,a:-Math.round(a*100)/100}
 return
}
if(/元|块|退款|取消|退了|[-负]/.test(s))return
let names=Object.keys(prices).filter(k=>s.includes(k));if(!names.length)names=['红烧牛肉面','鱼籽炸酱面'].filter(k=>prices[k]&&s.includes(k.slice(2)));if(names.length>1)names=names.filter(k=>!names.some(j=>j!==k&&j.includes(k)));let q=num(n[0]);if(names.length===1&&n.length===1&&Number.isInteger(q)&&q>0&&q<10000)return {k:names[0],d:days[0],a:Math.round(q*prices[names[0]]*100)/100,q}}
let draft=[]
function rollDay(){
 if(days[0]===date(0))return
 days.splice(0,30,...Array.from({length:30},(_,i)=>date(i)))
 $('day').innerHTML=days.map(d=>'<option>'+d+'</option>').join('')
 draft=[];$('check').textContent='已跨日，请重新解析';render()
}
function parse(){rollDay();draft=$('line').value.replace(/[，,、]\s*(?=每|总计|合计|共计|总共|一共|花了)/g,'').replace(/然后|另外|还卖了|又卖了/g,'，').split(/[，,。；;、\n]+/).filter(s=>s.trim()).map(item);$('check').innerHTML=!draft.length||draft.some(x=>!x)?'<span class="warn">请核对数量、日期和金额。请说一百二十或一百零二，勿用一百二。例：买菜共计80元，买了10斤肉每斤15元。</span>':draft.map(x=>'<b>'+x.d+'</b>'+desc(x)).join('')+'<button class="primary" onclick="commit()">确认入账</button>'}
$('line').oninput=()=>{draft=[];$('check').innerHTML=''}
function commit(){rollDay();if(!draft.length||draft.some(x=>!x))return;if(draft.some(x=>data.some(y=>y.d===x.d&&(y.k===x.k&&x.a===y.a||y.lines?.some(l=>l.name===x.k))))&&!confirm('已有同菜品订单或相同流水。确认是另外的线下交易？'))return
 $('day').value=draft[0].d;data.unshift(...draft);draft=[];$('check').innerHTML=$('line').value='';$('period').selectedIndex=0;save().then(()=>{if(!dirty)say('账本已更新')})}
let recorder,clock,requesting=false
function micUI(mode,msg){
 $('micNote').textContent=msg
 $('mic').disabled=mode==='wait'
 $('mic').classList.toggle('recording',mode==='record')
 $('mic').textContent=mode==='record'?'停止并识别':'开始录音'
 for(const id of ['importAudio','parseBill','line'])$(id).disabled=mode!=='idle'
}
function canReplace(){
 return !$('line').value.trim()||confirm('识别成功后会替换当前未提交的文字，继续吗？')
}
async function decodeBill(blob){
 micUI('wait','正在离线识别…')
 try{
  if(!blob.size||blob.size>12582912)throw Error('请选用 12 MB 以内的短录音')
  const ctx=new OfflineAudioContext(1,1,16000)
  const audio=await ctx.decodeAudioData(await blob.arrayBuffer()).catch(()=>null)
  if(!audio)throw Error('音频无法解码，请换用 WAV 或 MP3')
  if(audio.duration>45||audio.duration<.3)throw Error('请录制 0.3 至 45 秒的音频')
  const mono=audio.getChannelData(0)
  const pcm=Int16Array.from(mono,v=>Math.round(Math.max(-1,Math.min(1,v))*32767))
  const res=await fetch('store/dictate',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:pcm.buffer,signal:AbortSignal.timeout(95000)})
  if(!res.ok)throw Error('本机语音服务未连接，请检查服务配置')
  const result=await res.json()
  if(!result.text)throw Error(result.error||'未听清，请靠近麦克风重试')
  $('line').value=result.text.trim()
  parse()
  micUI('idle',draft.length&&draft.every(Boolean)?'请核对明细，确认后才入账。':'请修正文字后重新解析。')
 }catch(e){micUI('idle',e.message||'识别失败，请重试')}
}
$('soundFile').onchange=e=>{
 const file=e.target.files[0];e.target.value=''
 if(file&&canReplace())decodeBill(file)
}
async function listen(){
 if(recorder?.state==='recording'){recorder.stop();return}
 if(requesting||!canReplace())return
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return micUI('idle','当前浏览器不能录音，支持导入音频。')
 requesting=true
 micUI('wait','等待麦克风授权…')
 let stream
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}})
  const parts=[],start=Date.now()
  recorder=new MediaRecorder(stream)
  recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
  recorder.onstop=()=>{
   clearInterval(clock)
   stream.getTracks().forEach(t=>t.stop())
   const blob=new Blob(parts,{type:recorder.mimeType})
   recorder=null;decodeBill(blob)
  }
  recorder.start()
  micUI('record','录音中 · 0 秒')
  clock=setInterval(()=>{
   const t=Math.floor((Date.now()-start)/1000)
   $('micNote').textContent='录音中 · '+t+' 秒'
   if(t>=44&&recorder?.state==='recording')recorder.stop()
  },250)
 }catch(e){
  stream?.getTracks().forEach(t=>t.stop())
  micUI('idle',e.name==='NotAllowedError'?'麦克风权限被拒绝，可在浏览器中允许或导入录音。':'无法打开麦克风，请检查设备或导入录音。')
 }finally{requesting=false}
}
window.addEventListener('pagehide',()=>{recorder?.stream.getTracks().forEach(t=>t.stop())})
function desc(x){return '<p>'+esc(x.k)+(x.q&&!x.auto?' × '+x.q:'')+'　¥'+Number(x.a).toFixed(2)+'</p>'}
function render(){
let end=$('day').selectedIndex,range=days.slice(end,end+Number($('period').value)),rows=data.filter(x=>range.includes(x.d)),sum=xs=>xs.reduce((a,x)=>a+Math.round(x.a*100),0)/100
$('report').innerHTML=['销售收入','采购支出','收支差额'].map((k,i)=>'<div><small>'+range.length+' 天 · '+k+'</small><b class="number">¥'+[sum(rows.filter(x=>x.q)),-sum(rows.filter(x=>!x.q)),sum(rows)][i].toFixed(2)+'</b></div>').join('')
let a=days.map(d=>sum(data.filter(x=>x.d===d&&x.q))),max=Math.max(...a,1)
$('chart').innerHTML='<p>每日销售额</p><div style="display:flex;gap:3px;align-items:end;height:100px">'+a.map((v,i)=>'<button title="'+days[i]+' ¥'+v+'" style="flex:1;padding:0;background:'+(range.includes(days[i])?'var(--accent)':'#c2d6cd')+';height:'+Math.max(3,v/max*100)+'%" onclick="$(\'day\').selectedIndex='+i+';render()"></button>').reverse().join('')+'</div>'
const flow=$('flow').selectedIndex
const visible=rows.filter(x=>[true,x.q,!x.q][flow])
$('flowResult').textContent=visible.length+' 笔 · ¥'+sum(visible).toFixed(2)
$('history').innerHTML=range.map(d=>'<hr><b>'+d+'</b>'+visible.filter(x=>x.d===d).map(x=>x.auto?desc(x):'<div class="row">'+desc(x)+'<button onclick="adjust('+data.indexOf(x)+')">修改</button><button onclick="if(confirm(\'删除此笔？\')){data.splice('+data.indexOf(x)+',1);save()}">删除</button></div>').join('')).join('')
const prior=days.slice(end+range.length,end+range.length*2)
const baseline=data.filter(x=>prior.includes(x.d)&&x.q)
const prev=sum(baseline),today=sum(rows.filter(x=>x.q))
$('compareSales').textContent=prior.length===range.length&&prev>0&&new Set(baseline.map(x=>x.d)).size===range.length?'较前'+(range.length===1?'一天':' 7 天')+'销售额 '+(today>=prev?'+':'')+((today/prev-1)*100).toFixed(1)+'%　·　上期 ¥'+prev.toFixed(2):'上期暂无完整销售记录'
const week=data.filter(x=>days.slice(0,7).includes(x.d))
let avg=[0,0]
for(const x of week)for(const l of x.lines||[{cat:noodles.has(x.k)?'面食':'',name:x.k,n:x.q}]){
 if(l.cat==='面食'||!l.cat&&noodles.has(l.name))avg[/鱼籽/.test(l.name)?0:1]+=l.n/7
}
$('suggest').innerHTML='<p>面条 <b>'+ (Math.ceil(avg.reduce((a,b)=>a+b)*$('weather').value)*.15).toFixed(2)+' kg</b>　鱼籽 <b>'+Math.ceil(avg[0]*$('weather').value)*15+' g</b></p><small>近 7 天日均 '+avg.reduce((a,b)=>a+b).toFixed(1)+' 碗，其中鱼籽面 '+avg[0].toFixed(1)+' 碗。按天气系数上取整，每碗面 150 g，鱼籽面每碗用鱼籽 15 g。天气系数和用量为演示假设。</small>'
const weather=Number($('weather').value),reserve=Number($('reserve').value)
const need=Math.ceil((avg[0]+avg[1])*weather)*150
const roe=Math.ceil(avg[0]*weather)*15
const buy=(qty,id,unit)=>Math.max(0,Math.ceil((qty*reserve-Number($(id).value)*unit)-1e-7))
$('suggest').innerHTML+=['flour','roe'].every(id=>$(id).validity.valid&&$(id).value!==''&&Number($(id).value)>=0)?
 '<p class="hero" style="padding:14px;border-radius:10px">建议采购 · 面条 '+(buy(need,'flour',1000)/1000).toFixed(3)+' kg　鱼籽 '+buy(roe,'roe',1)+' g</p><small>需求加安全余量后扣除余货，仅作测算，不自动入账。</small>':'<p>请填非负库存，面条精确到 0.1 kg，鱼籽精确到克。</p>'
}

function exportPrep(){
 const details=$('suggest').innerText
 if(!details.includes('建议采购'))return say('请先核对库存')
 const text=['陶仙居 · '+date(-1)+' 备料清单',$('weather').selectedOptions[0].textContent,'现有面条 '+$('flour').value+' kg，鱼籽 '+$('roe').value+' g','预留 '+Math.round((+$('reserve').value-1)*100)+'%',details].join('\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/plain;charset=utf-8'}))
 a.download=date(-1)+'-备料清单.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}

const noodles=new Set(Object.keys(prices).slice(0,4))
init()
setInterval(rollDay,60000)
function adjust(i){
 const x=data[i];if(!x||x.auto)return
 const v=prompt(x.q?'更正销售件数（保留原单价）':'更正采购支出（元）',x.q||-x.a)
 if(!v||!/^\d+(\.\d{1,2})?$/.test(v)||+v<=0||+v>100000||(x.q&&!Number.isInteger(+v)))return
 if(x.q){x.a=Math.round(x.a*100/x.q*Number(v))/100;x.q=+v}else{x.a=-Number(v);x.k='采购更正 · '+x.k.split('花了')[0].slice(0,12)}
 save()
}
function exportRows(){
 const month=$('day').value.slice(0,7)
 const csv=[['日期','项目','数量','收支金额（元）'],...data.filter(x=>x.d.startsWith(month)).map(x=>[x.d,x.k,x.auto?'':x.q||'',x.a.toFixed(2)])]
 const content=csv.map(row=>row.map((v,i)=>'"'+(i===1?"'":"")+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a');a.download=month+'-流水.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+content],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}

function workView(i){
 const grid=document.querySelector('main>.grid')
 const left=grid.firstElementChild,right=grid.lastElementChild
 Array.from(document.querySelectorAll('#workViews button')).forEach((b,j)=>{b.classList.toggle('primary',i===j);b.setAttribute('aria-pressed',i===j)})
 grid.style.display=i?'block':''
 left.hidden=i===3;right.hidden=i>0&&i!==3
 left.firstElementChild.hidden=i===2
 left.lastElementChild.hidden=i===1
}
