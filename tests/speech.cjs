const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const decode=require('../backend/dictation.js')
;(async()=>{
 const results=[]
 for(let i=1;i<=10;i++){
  const filename=String(i).padStart(2,'0')+'.wav'
  const wav=fs.readFileSync(path.join(__dirname,'语音样例',filename))
  const start=wav.indexOf('data')+8
  assert.ok(start>7)
  const {text,error}=await decode(wav.subarray(start).toString('base64'))
  if(error)throw Error(error)
  results.push({filename,text})
  console.log(filename,text)
 }
 console.log(JSON.stringify(results))
 process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)})
