// The cache and its pending writes share one storage entry so a quota failure cannot split them.
const path=key=>key+'.offline.v1'
export function cached(key){
  const raw=localStorage.getItem(path(key))
  if(raw===null)return null
  const data=JSON.parse(raw)
  if(!Array.isArray(data.rows)||!Array.isArray(data.jobs))throw Error('离线记录无法读取，请勿清除本机数据')
  return data
}
function write(key,state){
  try{localStorage.setItem(path(key),JSON.stringify(state))}
  catch{throw Error('离线保存失败，请检查本机存储空间')}
  return state
}
export function enable(key,rows){
  return cached(key)||write(key,{rows,jobs:[],stamp:Date.now()})
}
export function disable(key){
  if(cached(key)?.jobs.length)throw Error('请先处理待同步记录')
  localStorage.removeItem(path(key))
}
export function display(state){
  const ids=new Set(state.jobs.map(j=>j.card.id))
  return [...state.jobs.filter(j=>!j.remove).map(j=>j.card),...state.rows.filter(r=>!ids.has(r.id))]
}
export function queue(key,card,remove=false){
  const state=cached(key)
  if(!state)throw Error('离线模式已关闭，请刷新')
  const old=state.jobs.find(j=>j.card.id===card.id)
  const current=old?.card||state.rows.find(r=>r.id===card.id)
  if(old?.issue || (current?.revision||0)!==(card.revision||0))throw Error('记录已变更，请刷新后处理')
  state.jobs=state.jobs.filter(j=>j!==old)
  // A timed-out create may already exist on the server. Only cancel unsent creates locally.
  if(!(remove && !card.revision && !old?.attempted)){
    state.jobs.push({card,remove,attempted:!!old?.attempted})
  }
  return write(key,state)
}
export function resolveJob(key,job,newId){
  const state=cached(key)
  const index=state?.jobs.findIndex(j=>j.card.id===job.card.id)
  if(index==null||index<0||JSON.stringify(state.jobs[index])!==JSON.stringify(job))throw Error('记录已变化，请刷新')
  state.jobs.splice(index,1)
  if(newId)state.jobs.push({card:{...job.card,id:newId,revision:0,hasPhoto:!!job.card.photo},remove:false})
  return write(key,state)
}
function matchesRemote(card,remote){
  if(!remote||remote.revision!==(card.revision||0)+1||card.photo)return false
  if(card.photo==='' && remote.hasPhoto)return false
  return ['course','topic','reason','question','answer','exam','examId','level','due']
    .every(k=>(card[k]??'')===(remote[k]??''))
}
export async function syncBook(key,api,check){
  check()
  const rows=await api.list()
  check()
  const state=cached(key)
  if(!state)throw Error('离线模式已关闭')
  state.rows=rows
  state.stamp=Date.now()
  write(key,state)
  for(const job of [...state.jobs]){
    check()
    if(job.issue)continue
    const {card,remove}=job
    const remote=state.rows.find(r=>r.id===card.id)
    if((remove&&!remote)||(!remove&&job.attempted&&matchesRemote(card,remote))){
      state.jobs.splice(state.jobs.indexOf(job),1)
    }else if((remote?.revision||0)!==(card.revision||0)){
      job.issue='云端版本已变化'
    }else{
      job.attempted=true
      write(key,state)
      const snapshot=JSON.stringify(state)
      try{
        if(remove)await api.delete(card)
        else await api.save(card)
      }catch(e){
        if(![400,409].includes(e.code))throw e
        job.issue=e.message
      }
      check()
      if(JSON.stringify(cached(key))!==snapshot)throw Error('本机记录已更新，请重新同步')
      if(!job.issue){
        state.jobs.splice(state.jobs.indexOf(job),1)
        state.rows=state.rows.filter(r=>r.id!==card.id)
        if(!remove)state.rows.unshift({...card,revision:(card.revision||0)+1,
          hasPhoto:card.photo==null?!!remote?.hasPhoto:!!card.photo,photo:null})
      }
    }
    write(key,state)
  }
  return state
}
