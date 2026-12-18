# 闲学学生端 Vue 3 H5

在本目录运行 `npm ci --ignore-scripts`，然后运行 `npm run dev` 或 `npm run build`。构建输出到 `dist/build/h5`。默认接口为 `http://localhost:9001/sms`，部署前可在本目录的 .env.production 中设置 VUE_APP_BASE_URL。

共享页面、样式和图标在 `../uniapp`，Vue 3 入口、学习概览及类型在 `app`。启动和构建时，stage.cjs 会把共享文件复制到 src，再覆盖 Vue 3 专用文件。请直接编辑源文件，开发中修改后重新运行 `node stage.cjs` 同步。删除或重命名源文件后请清理生成的 src 再构建。

现有页面保留 Options API，新增学习概览使用 TypeScript。构建中的 tsc 校验 TypeScript 文件，单文件组件由 uni-app 编译。原 Vue 2 H5 仍可从 ../h5 构建。
