// One offline recognizer per local store. No audio files or transcript logs.
const {spawn}=require('node:child_process')
const readline=require('node:readline')
let worker,pending,idle
function finish(result){
 if(!pending)return
 clearTimeout(pending.timer)
 pending.resolve(result)
 pending=null
 idle=setTimeout(()=>{worker?.kill();worker=null},300000)
 idle.unref()
}
module.exports=function transcribe(bytes){
 if(pending)return Promise.resolve({error:'上一段仍在识别，请稍后再试'})
 if(!worker){
  const child=spawn(process.env.TXJ_PYTHON||'python',['-X','utf8','-u','transcribe.py'],{
   cwd:__dirname,windowsHide:true,stdio:['pipe','pipe','ignore'],env:{...process.env,HF_HUB_OFFLINE:'1'}})
  worker=child
  const fail=()=>{if(worker===child){worker=null;finish({error:'本机识别模型不可用，请检查 Python 和离线模型'})}}
  child.once('error',fail);child.once('exit',fail);child.stdin.on('error',fail)
  readline.createInterface({input:child.stdout}).on('line',line=>{
   if(child!==worker)return
   try{finish(JSON.parse(line))}catch{finish({error:'未能读取识别结果'})}
  })
 }
 clearTimeout(idle)
 return new Promise(resolve=>{
  pending={resolve,timer:setTimeout(()=>{worker?.kill();worker=null;finish({error:'识别超时，请分段录音'})},90000)}
  worker.stdin.write(bytes+'\n')
 })
}

