export function matches(query,...fields){
  const terms=query.trim().toLowerCase().split(/\s+/)
  const text=fields.join(' ').toLowerCase()
  return terms.every(word=>text.includes(word))
}

export function practiceList(tasks,tab,query,latest){
  return tasks.filter(t=>{
    const done=t.choice!=null
    if(tab===0?done:!done || (tab===2 && t.choice===t.correct))return false
    return matches(query,t.course,t.topic,t.question)
  }).sort((a,b)=>Number(b.id===latest)-Number(a.id===latest))
}
