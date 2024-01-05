import { exit } from 'process'
import { end, init, setCache, setLog } from '@utils/tools'
import path from 'path'
import { sendMail } from '@services/sendMail'
import { sendMsg } from '@services/sendSlack'
import dayjs from '@utils/dayjs'

//設定跨腳本全域變數,執行檔名紀錄log使用
process.env.filename = path.basename(__filename)
//初始化批次程式共用設定
init()

//載入相關套件
import axios, { AxiosRequestConfig } from 'axios'
import qs from 'qs'

import OneWeekData from '../cache/oneWeekData.json'

//主程式
const main = async () => {
  //批次主要執行邏輯在這
  try {
    const url = 'https://opendata.cwa.gov.tw/api/v1/rest/datastore/F-D0047-061'
    //doSomething
    const axiosConfig: AxiosRequestConfig = {
      method: 'GET',
      params: {
        Authorization: process.env.CWB_APIKEY,
        format: 'JSON',
        locationName: ['信義區', '松山區'],
        elementName: ['AT', 'T', 'PoP6h'],
        timeFrom: dayjs().add(1, 'day').format('YYYY-MM-DDT00:00:00'),
        timeTo: dayjs().add(2, 'day').format('YYYY-MM-DDT00:00:00')
      },
      paramsSerializer: params => {
        return qs.stringify(params, { arrayFormat: 'comma' })
      },
      // paramsSerializer: params => {
      //   return qs.stringify(params, { indices: false })
      // },
      timeout: 3000,
      baseURL: url
    }

    // 添加响应拦截器
    axios.interceptors.response.use(
      function (response) {
        // 2xx 范围内的状态码都会触发该函数。
        return response
      },
      function () {
        // 超出 2xx 范围的状态码都会触发该函数。
        //若非2xx回應exception不合適，回傳空值
        return { data: '' }
      }
    )

    // 隔天的天氣資料
    const axiosRes = await axios(axiosConfig)

    //所需欄位解析
    const locationsName = axiosRes.data.records.locations[0].locationsName //台北市
    const locationData = axiosRes.data.records.locations[0].location //行政區資料

    type DataAttr = {
      [area: string]: {
        [date: string]: { time: string; AT: number; T: number; PoP6h: number }[]
      }
    }
    const tomorrowData = {} as DataAttr
    for (let x = 0; x < locationData.length; x++) {
      const item = locationData[x]
      const area = item.locationName as string
      for (let clock = 0; clock < 24; clock = clock + 3) {
        let index = clock / 3
        const date = dayjs(item.weatherElement[0].time[index].dataTime).format('MM/DD')
        const time = dayjs(item.weatherElement[0].time[index].dataTime).format('HH')
        const AT = Number(item.weatherElement[0].time[index].elementValue[0].value)
        const T = Number(item.weatherElement[1].time[index].elementValue[0].value)
        index = Math.floor(clock / 3 / 2)
        const PoP6h = Number(item.weatherElement[2].time[index].elementValue[0].value)
        if (!(area in tomorrowData)) {
          tomorrowData[area] = {}
        }
        if (date in tomorrowData[area]) {
          tomorrowData[area][date] = [...tomorrowData[area][date], { time, AT, T, PoP6h }]
        } else {
          tomorrowData[area][date] = [{ time, AT, T, PoP6h }]
        }
      }
    }

    type AreaType = keyof typeof OneWeekData
    const area = '信義區' as AreaType
    const areaData = OneWeekData[area]
    type DateType = keyof typeof areaData

    //清除舊資料
    const areas = Object.keys(OneWeekData) as AreaType[]
    areas.map(area => {
      const areaData = OneWeekData[area]
      // type DateType = keyof typeof areaData
      const deleteDay = dayjs().subtract(7, 'day').format('MM/DD')
      delete areaData[deleteDay as DateType]
    })

    const saveOneWeekData = {
      信義區: { ...OneWeekData['信義區'], ...tomorrowData['信義區'] },
      松山區: { ...OneWeekData['松山區'], ...tomorrowData['松山區'] }
    }

    setCache({
      filename: 'oneWeekData.json',
      dataString: JSON.stringify(saveOneWeekData)
    })
    const today = dayjs().format('MM/DD')
    const tomorrow = dayjs().add(1, 'day').format('MM/DD')
    let slackMsg = `--------------${today}--------------\r\n`

    //拷貝一份一週天氣資料
    const areaReportData = Object.assign({}, saveOneWeekData)
    //僅保留今明兩日資料
    Object.keys(saveOneWeekData).map(area => {
      const areaData = areaReportData[area as AreaType]
      Object.keys(areaData).map(date => {
        if (date !== today && date !== tomorrow) {
          delete areaData[date as DateType]
        }
      })
    })

    slackMsg += `縣市：${locationsName} \r\n`
    //迴圈顯示行政區天氣比較資料
    Object.keys(areaReportData).map(area => {
      const areaData = areaReportData[area as AreaType]
      const today = dayjs().format('MM/DD')
      const tomorrow = dayjs().add(1, 'day').format('MM/DD')
      const todayT = areaData[today as DateType].map(p => p.T)
      const tomorrowT = areaData[tomorrow as DateType].map(p => p.T)
      const tomorrowTH = Math.max(...tomorrowT)
      const tomorrowTL = Math.min(...tomorrowT)
      const diffTH = tomorrowTH - Math.max(...todayT)
      const diffTL = tomorrowTL - Math.min(...todayT)
      const diffTHIcon = diffTH === 0 ? '😑' : diffTH < 0 ? '🥶' : '🥵'
      const diffTLIcon = diffTL === 0 ? '😑' : diffTL < 0 ? '🥶' : '🥵'
      // console.log(`today=${today} tomorrow=${tomorrow}`)
      // console.log('高溫差:' + area + tomorrowTH + ' ' + Math.max(...todayT))
      // console.log('低溫差:' + area + tomorrowTL + ' ' + Math.min(...todayT))
      slackMsg += `行政區：${area}\r\n`
      slackMsg += `說明：${area}今明兩天天氣預報，溫差比較\r\n`
      slackMsg += `明日溫度差：高溫${tomorrowTH}${diffTHIcon}(${diffTH}) 低溫${tomorrowTL}${diffTLIcon}(${diffTL})`

      // for
      Object.keys(areaData).map(date => {
        const oneDayData = areaData[date as DateType]
        slackMsg += `
          日期：${date}
          體感溫度: ${Math.min(...oneDayData.map(p => p.AT))} - ${Math.max(
          ...oneDayData.map(p => p.AT)
        )} °C
          氣溫: ${Math.min(...oneDayData.map(p => p.T))} - ${Math.max(
          ...oneDayData.map(p => p.T)
        )} °C
          降雨機率: ${Math.min(...oneDayData.map(p => p.PoP6h))} - ${Math.max(
          ...oneDayData.map(p => p.PoP6h)
        )} %
        `
      })
      slackMsg += `--------我是分隔線--------\r\n`
    })

    const { status, data } = await sendMsg(slackMsg)
    console.log(status + data)
    //紀錄log
    setLog('log content')
  } catch (error) {
    //紀錄錯誤
    console.log(error)
    setLog(JSON.stringify(error))
  }

  //紀錄log結束程式
  end()
  exit()
}

//執行主程式
main()
