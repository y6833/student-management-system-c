const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../uniapp')
const src=path.join(__dirname,'src')
fs.mkdirSync(src,{recursive:true})
// Never resolve the Vue 2 node_modules tracked by the original HBuilderX project.
for(const name of ['api','utils','pages','components','static','uni.scss','App.vue','pages.json']){
  fs.cpSync(path.join(root,name),path.join(src,name),{recursive:true})
}
const manifest=fs.readFileSync(path.join(root,'manifest.json'),'utf8')
fs.writeFileSync(path.join(src,'manifest.json'),manifest.replace(/"vueVersion"\s*:\s*"2"/,'"vueVersion":"3"'))
fs.cpSync(path.join(__dirname,'app'),src,{recursive:true})
