import { init, use } from 'echarts/core'
import { LineChart, RadarChart, BarChart } from 'echarts/charts'
import { GridComponent, RadarComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'

use([LineChart,RadarChart,BarChart,GridComponent,RadarComponent,SVGRenderer])
const blue='#3058ef',orange='#f87826'
const text={fontSize:11,color:'#60729a'}
function svg(option,height){
  const chart=init(null,null,{renderer:'svg',ssr:true,width:330,height})
  try{
    chart.setOption({animation:false,textStyle:{fontFamily:'sans-serif'},...option})
    return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(chart.renderToSVGString())
  } finally {chart.dispose()}
}
export function trendPlot(points){
  return svg({
    grid:{top:24,left:39,right:12,bottom:24},
    xAxis:{type:'category',axisLine:{show:false},axisTick:{show:false},axisLabel:text,data:points.map(p=>p.date.slice(5))},
    yAxis:{type:'value',min:0,max:100,interval:50,axisLabel:{...text,formatter:'{value}%'},splitLine:{lineStyle:{color:'#e5ecff',type:'dashed'}}},
    series:[{type:'line',symbol:'circle',symbolSize:8,color:blue,lineStyle:{width:3},connectNulls:false,
      areaStyle:{color:'#edf2ff'},label:{show:true,position:'top',color:blue,fontSize:11,formatter:'{c}%'},
      data:points.map((p,i)=>p.rate==null?null:{value:p.rate,itemStyle:{color:i===points.length-1?orange:blue}})}]
  },148)
}
export function radarPlot(subjects){
  const rows=subjects.filter(s=>s.own!=null)
  if(rows.length<3 || rows.length>10)return null
  const data=[{value:rows.map(s=>s.own),name:'本人',symbolSize:5,lineStyle:{width:2},areaStyle:{opacity:0.12}}]
  if(rows.every(s=>s.mean!=null)) data.push({value:rows.map(s=>s.mean),name:'年级',symbolSize:4,lineStyle:{type:'dashed'}})
  return svg({color:[blue,orange],radar:{center:['50%','51%'],radius:73,splitNumber:4,axisNameGap:8,
    axisName:{color:'#213c70',fontSize:12},splitArea:{areaStyle:{color:['#edf3ff','white']}},
    splitLine:{lineStyle:{color:'#d3dfff'}},axisLine:{lineStyle:{color:'#d3dfff'}},
    indicator:rows.map(s=>({name:s.course.length>5?s.course.slice(0,4)+'…':s.course,max:100,min:0}))},
    series:[{type:'radar',data}]},211)
}
export function weekPlot(days,week){
  return svg({grid:{top:20,bottom:22,left:2,right:2},
    xAxis:{type:'category',data:days.map(d=>d.slice(5)),axisLabel:{...text,interval:0},axisLine:{show:false},axisTick:{show:false}},
    yAxis:{type:'value',show:false,min:0,max:Math.max(1,...week.minutes)},
    series:[{type:'bar',barWidth:15,itemStyle:{borderRadius:[5,5,0,0]},label:{show:true,position:'top',color:'#415680',fontSize:11},
      data:week.minutes.map((value,i)=>({value,itemStyle:{color:i===6?orange:blue}}))}]},108)
}
