import * as dotenv from 'dotenv' // see https://github.com/motdotla/dotenv#how-do-i-use-dotenv-with-import
import dayjs from '@utils/dayjs'

//初始化環境變數，並記錄log啟動戳記
export const init = () => {
  //環境變數載入
  dotenv.config()
  setLog('START')
}

//統一結束動作，並記錄log結束戳記
export const end = () => {
  setLog('DONE')
}

//紀錄log。每次寫一筆，每行開頭會紀錄時間戳記。
import fs from 'fs'
export const setLog = (log: string) => {
  const jobName = process.env.filename
  const dirName = String(process.env.filename).slice(0, -3)
  const basePath = './log/'
  const env = process.env.NODE_ENV ? `_${process.env.NODE_ENV}` : ''
  const today = dayjs().tz().format('YYYY-MM-DD')
  const now = dayjs().tz().format('YYYY-MM-DD HH:mm:ss')
  const path = `${basePath}/${dirName}/${jobName}_${today}${env}.log`
  const logData = `[${now}] ${log}\r\n`
  if (!fs.existsSync(`${basePath}/${dirName}`)) {
    fs.mkdirSync(`${basePath}/${dirName}`)
  }
  fs.appendFileSync(path, logData)
}

type SetCacheInput = { filename: string; dataString: string }
export const setCache = ({ filename, dataString }: SetCacheInput) => {
  // const filename = '72hData.json'
  const basePath = './cache'
  // const today = dayjs().tz().format('YYYY-MM-DD')
  // const now = dayjs().tz().format('YYYY-MM-DD HH:mm:ss')
  const path = `${basePath}/${filename}`
  // const logData = `[${now}] ${log}\r\n`
  // fs.appendFileSync(path, logData)
  fs.writeFileSync(path, dataString)
}
