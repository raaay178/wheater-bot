import { exec, spawn } from 'child_process'
import { CronJob } from 'cron'
import console from 'console'

// 總共分為六個區塊：秒 分鐘 小時 天 月份 星期幾
// 秒：0-59
// 分鐘：0-59
// 小時：0-23
// 天：1-31
// 月份：0-11（1~12月，特別注意月份是從0開始）
// 星期幾：0-6（星期日~星期六，Sun~Sat）
const job = new CronJob('0 0 21 * * *', () => {
  exec('npm run run-job src/index.ts')
})
// const job = new CronJob('* * * * * *', () => {
// exec版本
// exec('npm run run-job src/index.ts', (error, stdout, stderr) => {
//   if (error) {
//     console.error(`exec error: ${error}`)
//     return
//   }
//   console.log(`stdout: ${stdout}`)
//   console.error(`stderr: ${stderr}`)
// })

// spawn版本
// const cmdRs = spawn('date')
// cmdRs.stdout.on('data', output => {
//   // the output data is captured and printed in the callback
//   console.log('Output: ', output.toString())
// })
// })
job.start()
