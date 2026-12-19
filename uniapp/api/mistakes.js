import request from '@/utils/request'
import {cached,display} from '@/utils/offlineBook'

const path='/student/mistakes'
async function unwrap(call){
  const result=await call
  if(Number(result.code)!==200)throw Object.assign(Error(result.msg || '云端操作失败'),{code:Number(result.code)})
  return result.data
}
export const cloudBook=()=>unwrap(request.get(path))
export async function reviewBook(key){
  const state=cached(key)
  if(!state)return cloudBook()
  if(typeof navigator!=='undefined' && navigator.onLine===false)return display(state)
  try{
    const rows=await cloudBook()
    const latest=cached(key)
    return latest?display({...latest,rows}):rows
  }catch(e){
    if(e.offline)return display(cached(key)||state)
    throw e
  }
}
export const cloudPhoto=id=>unwrap(request.get(path+'/'+encodeURIComponent(id)+'/photo'))
export const putCard=card=>unwrap(request.put(path,card))
export const deleteCard=card=>unwrap(request.delete(path+'/'+encodeURIComponent(card.id),{params:{revision:card.revision}}))

export function pickPhoto(camera,done,fail){
  const input=document.createElement('input')
  input.type='file'
  input.accept='image/*'
  if(camera)input.setAttribute('capture','environment')
  input.onchange=async()=>{
    const file=input.files[0]
    if(!file)return
    if(file.size>20000000 || !/^image\/(jpeg|png|webp)$/i.test(file.type))return fail()
    const url=URL.createObjectURL(file)
    try{
      const img=new Image()
      img.src=url
      await img.decode()
      const canvas=document.createElement('canvas')
      const ratio=Math.min(1,1440/Math.max(img.width,img.height))
      for(const scale of [1,.8,.6,.4]){
        canvas.width=Math.max(1,Math.round(img.width*ratio*scale))
        canvas.height=Math.max(1,Math.round(img.height*ratio*scale))
        const context=canvas.getContext('2d')
        context.fillStyle='white'
        context.fillRect(0,0,canvas.width,canvas.height)
        context.drawImage(img,0,0,canvas.width,canvas.height)
        const jpeg=canvas.toDataURL('image/jpeg',.8)
        if(jpeg.length<=320000 && jpeg.startsWith('data:image/jpeg;base64,'))return done(jpeg)
      }
      fail()
    }catch{fail()}finally{URL.revokeObjectURL(url)}
  }
  input.click()
}
