<template>
  <view class="find">
    <image src="/static/study-search.svg" mode="aspectFit"/>
    <input :value="query" :placeholder="placeholder" :aria-label="placeholder" confirm-type="search" maxlength="80" @input="$emit('change',$event.detail.value)"/>
    <button v-if="query" @click="$emit('change','')">清空</button>
  </view>
</template>
<script>
export default {props:{query:String,placeholder:String},emits:['change']}
</script>
<style scoped>
.find{display:flex;align-items:center;gap:9px;background:white;border:1px solid #dee6ff;border-radius:14px;margin:12px 0;padding:0 12px}
.find image{width:18px;height:18px}
.find input{flex:1;min-width:0;height:44px;font-size:14px;color:#142e65}
.find button{background:none;color:#345afa;font-size:13px;margin:0;padding:0 4px;line-height:38px}
.find button:after{border:0}
</style>
