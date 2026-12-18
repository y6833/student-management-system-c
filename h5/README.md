# 学生端 H5 构建

保留原有 HBuilderX 入口 `../uniapp`。也可以在本目录通过独立的 Vue 2 编译工具链构建网页版。验证环境为 Node.js 24 和 npm 11。

```powershell
npm ci --legacy-peer-deps --ignore-scripts
$env:VUE_APP_BASE_URL = "http://localhost:9001/sms"
npm run build
```

将 `dist/h5` 放在站点根目录。手机访问时，请将 API 地址换成设备可以访问的后端地址。只在前端配置公开的 API 地址。

构建脚本临时复制源码，跳过原项目的依赖目录和编译产物。静态 HTML 引用 uni-app 提供的基础样式，Vue 配置使用配套的模板编译器。
