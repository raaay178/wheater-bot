import dayjs from '@utils/dayjs'
import { exit } from 'process'

const delay = (sec: number): Promise<void> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      resolve()
    }, sec * 1000)
  })
}

const runClock = async () => {
  const ringTime = dayjs().add(10, 'second').toDate()
  const action = (ringTime: string | number | dayjs.Dayjs | Date | null | undefined) => {
    console.log('Ding! ')
    console.log('Ding! Ding!! ')
    console.log('Ding! Ding!! Ding!!!')
    console.log(`It's times up`)
    console.log(`Your alarm clock ${dayjs(ringTime).format('YYYY/MM/DD HH:mm:ss')}`)
  }
  const rs = await clock(ringTime)
  if (rs) {
    // do action
    action(ringTime)
    exit()
  }
}

const clock = async (ringTime: Date) => {
  const now = new Date()
  const time = dayjs(now).format('YYYY/MM/DD HH:mm:ss')
  // 顯示秒數
  console.log(time)
  // 到達秒數回傳
  if (now >= ringTime) {
    return true
  }
  // 延遲一秒後做遞迴
  await delay(1)
  await clock(ringTime)
  return false
}
runClock()
