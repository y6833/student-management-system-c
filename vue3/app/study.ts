import request from '@/utils/request'

import {studyCalendar} from '@/utils/studyReport.js'

interface Plan { id:number; title:string; progress:number; endDate:string|null }
interface Log { studyDate:string; studyDuration:number }
interface Exam { examDate:string; examId:string; scores: Array<{courseId:string;subject:number|null;status:string;max:number}> }

function day(offset:number){
  const today=new Date()
  today.setDate(today.getDate()+offset)
  return [today.getFullYear(),today.getMonth()+1,today.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
}

async function readList<T>(path:string,params:Record<string,string>={}):Promise<T[]>{
  const res=await request.get<unknown,{code:string|number; data:T[];msg:string}>(path,{params})
  if(Number(res.code)!==200 || !Array.isArray(res.data))throw new Error(res.msg || '加载失败')
  return res.data
}

export async function studySnapshot(){
  const [plans,logs,exams]=await Promise.allSettled([
    readList<Plan>('/student/learning/plans'),
    readList<Log>('/student/learning/efficiency/getByDateRange',{startDate:day(-27),endDate:day(0)}),
    readList<Exam>('/user/score/growth')
  ])
  const pending=plans.status==='fulfilled'?plans.value.filter(p=>p.progress<100).sort((a,b)=>(a.endDate||"9999").localeCompare(b.endDate||"9999")):null
  const calendar=logs.status==='fulfilled'?studyCalendar(new Date(),logs.value):null
  const minutes=calendar?.week??null
  const latest=exams.status==='fulfilled'?exams.value[0]:null
  const total=latest?.scores.find(s=>s.courseId==='sum')
  const rate=total && total.status==='normal' && total.subject!=null && total.max>0 ?
    Math.round(1000*total.subject/total.max)/10:null
  const deadline=pending?.[0]?.endDate?.slice(0,10)
  return {calendar,minutes,pending,rate,latest,overdue:!!deadline && deadline<day(0),failed:[plans,logs,exams].some(r=>r.status==='rejected')}
}
