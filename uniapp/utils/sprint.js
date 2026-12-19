export function daysUntil(today,date){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return null
  const end=Date.parse(date)
  if(!Number.isFinite(end)||new Date(end).toISOString().slice(0,10)!==date)return null
  return (end-Date.parse(today))/86400000
}

// Minute estimates are suggestions. Only actual answers and saved progress change the source data.
export function sprint(today,target,budget,cards,plans,practice){
  const days=daysUntil(today,target)
  const active=days!=null&&days>=0
  const near=active&&days<=3
  const tasks=[]
  const groups=new Map()
  for(const card of cards){
    if(!card.due||card.due>today)continue
    if(!groups.has(card.course))groups.set(card.course,[])
    groups.get(card.course).push(card)
  }
  for(const [course,rows] of groups){
    const first=rows.map(c=>c.due).sort()[0]
    tasks.push({kind:'review',id:course,title:course+' · 错题重练',detail:rows.length+' 道到期'+(first<today?'，含逾期题':''),
      priority:near?0:1,date:first,unit:5,count:rows.length})
  }
  for(const p of plans){
    if(p.progress>=100)continue
    const date=p.endDate?.slice(0,10)||'9999-12-31'
    tasks.push({kind:'plan',id:p.id,title:p.title,detail:p.progress+'% · '+(!p.endDate?'未设截止日':date<today?'已逾期':date===today?'今天截止':date.slice(5)+' 截止'),
      date,priority:date<=today?0:active&&date<=target?2:4,unit:5,count:3})
  }
  const pending=practice.filter(p=>p.choice==null)
  if(pending.length)tasks.push({kind:'practice',id:'practice',title:'随堂练习',detail:pending.length+' 道待作答',
    date:today,priority:3,unit:5,count:pending.length})
  tasks.sort((a,b)=>a.priority-b.priority||a.date.localeCompare(b.date)||Number(b.kind==='review')-Number(a.kind==='review')||b.count-a.count)
  let left=budget
  for(const task of tasks){
    task.minutes=Math.min(left,task.unit*Math.min(task.count,3))
    left-=task.minutes
  }
  const upcoming=cards.filter(c=>c.due&&c.due>today&&(!active||c.due<=target))
  return {days,tasks,minutes:budget-left,upcoming}
}
