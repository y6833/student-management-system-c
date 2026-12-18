const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

// HBuilderX 项目自带已跟踪的 node_modules。只复制构建输入，避免两套编译依赖混用。
const source = path.resolve(__dirname, '../uniapp')
const input = fs.mkdtempSync(path.join(__dirname, '.h5-src-'))
const files = ['api', 'pages', 'utils', 'components', 'static', 'main.js', 'App.vue',
  'uni.scss', 'manifest.json', 'pages.json', 'uni.promisify.adaptor.js']
try {
  for (const item of files) {
    fs.cpSync(path.join(source, item), path.join(input, item), { recursive: true })
  }
  const build = spawnSync(process.execPath, [
    require.resolve('@vue/cli-service/bin/vue-cli-service.js'), 'uni-build'
  ], {
    cwd: __dirname,
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      UNI_PLATFORM: 'h5',
      UNI_CLI_CONTEXT: __dirname,
      UNI_INPUT_DIR: input,
      UNI_OUTPUT_DIR: path.join(__dirname, 'dist/h5')
    }
  })
  if (build.error) throw build.error
  process.exitCode = build.status ?? 1
} finally {
  if (path.dirname(input) === __dirname && path.basename(input).startsWith('.h5-src-')) {
    fs.rmSync(input, { recursive: true, force: true })
  }
}
