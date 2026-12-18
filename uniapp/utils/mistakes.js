export function day(offset=0, now=new Date()){
  const date=new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset)
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(x=>String(x).padStart(2,'0')).join('-')
}

export function review(card,correct,now=new Date()){
  const level=correct ? Math.min(card.level+1,3) : 0
  return {...card,level,due:level===3 ? null : day([1,2,7][level],now)}
}

export function dueCount(cards,today=day()){
  return cards.filter(c=>c.due && c.due<=today).length
}

export function lostSubjects(subjects){
  return subjects.filter(s=>s.own!=null && Number(s.subject)<Number(s.max))
    .sort((a,b)=>a.own-b.own)
}

export function bookKey(base,user){
  if(!user.token || !user.roleId) throw Error('请重新登录')
  return 'xianxue.mistakes.v1.'+JSON.stringify([base,user.roleId])
}

export function readBook(key){
  const raw=localStorage.getItem(key)
  if(raw===null)return []
  const rows=JSON.parse(raw)
  if(!Array.isArray(rows)||rows.some(c=>!c?.id || ![0,1,2,3].includes(c.level)))throw Error('记录无法读取')
  return rows
}

// Preserve the complete 800-character stem, four 240-character options and explanation.
export function practiceCard(task){
  const letters='ABCD'
  const question=[task.question,...task.options.map((option,i)=>letters[i]+' · '+option)].join('\n')
  const answer='我选了 '+letters[task.choice]+'，正确答案 '+letters[task.correct]+'。'+task.explanation
  return {course:task.course,topic:task.topic,question,answer,reason:'其他'}
}
