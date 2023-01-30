import { exit } from 'process'
import { end, init, setCache, setLog } from '@utils/tools'
import path from 'path'
import { sendMail } from '@services/sendMail'
import dayjs from 'dayjs'

//設定跨腳本全域變數,執行檔名紀錄log使用
process.env.filename = path.basename(__filename)
//初始化批次程式共用設定
init()

//載入相關套件
import axios, { AxiosRequestConfig } from 'axios'
import qs from 'qs'

import LastDay72hData from '../cache/72hData.json'

//主程式
const main = async () => {
  //批次主要執行邏輯在這
  try {
    // const url = `https://opendata.cwb.gov.tw/api/v1/rest/datastore/F-D0047-061?Authorization=${process.env.CWB_APIKEY}&format=JSON&locationName=%E4%BF%A1%E7%BE%A9%E5%8D%80,%E6%9D%BE%E5%B1%B1%E5%8D%80&elementName=AT,T,PoP6h`
    const url = 'https://opendata.cwb.gov.tw/api/v1/rest/datastore/F-D0047-061'
    //doSomething
    const axiosConfig: AxiosRequestConfig = {
      method: 'GET',
      params: {
        Authorization: process.env.CWB_APIKEY,
        format: 'JSON',
        locationName: ['信義區', '松山區'],
        elementName: ['AT', 'T', 'PoP6h']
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

    const axiosRes = await axios(axiosConfig)

    //所需欄位解析
    const locationsName = axiosRes.data.records.locations[0].locationsName //台北市
    const locationData = axiosRes.data.records.locations[0].location

    type DataAttr = {
      [area: string]: {
        [date: string]: { time: string; AT: number; T: number; PoP6h: number }[]
      }
    }
    const Data = {} as DataAttr
    for (let x = 0; x < locationData.length; x++) {
      const item = locationData[x]
      const area = item.locationName as string
      for (let clock = 0; clock < 24; clock++) {
        let index = clock
        const date = dayjs(item.weatherElement[0].time[index].dataTime).format('MM/DD')
        const time = dayjs(item.weatherElement[0].time[index].dataTime).format('HH')
        const AT = Number(item.weatherElement[0].time[index].elementValue[0].value)
        const T = Number(item.weatherElement[1].time[index].elementValue[0].value)
        index = Math.floor(clock / 2)
        const PoP6h = Number(item.weatherElement[2].time[index].elementValue[0].value)
        // console.log(area)
        // console.log({ date, time, AT, T, PoP6h })
        if (!(area in Data)) {
          Data[area] = {}
        }
        if (date in Data[area]) {
          Data[area][date] = [...Data[area][date], { time, AT, T, PoP6h }]
        } else {
          Data[area][date] = [{ time, AT, T, PoP6h }]
        }
      }
    }
    // console.log(Data)
    setCache({ filename: '72hData.json', dataString: JSON.stringify(Data) })

    type AreaType = keyof typeof LastDay72hData
    const testArea = '信義區' as AreaType
    const areaData = LastDay72hData[testArea]
    type DateType = keyof typeof areaData

    const today = dayjs().format('MM/DD')
    const yesterday = dayjs(today).subtract(1, 'day').format('MM/DD')
    let yesterdayData = ''
    const lastDay72hData = JSON.parse(JSON.stringify(LastDay72hData))
    if (testArea in lastDay72hData) {
      if (today in lastDay72hData[testArea]) {
        console.log(`${today} in LastDay72hData`)
        // const yesterday = dayjs(today).subtract(1, 'day').format('MM/DD')
        // const data = lastDay72hData[testArea][today as DateType]
        yesterdayData = lastDay72hData[testArea][yesterday as DateType]
        // console.log(yesterdayData)
      } else {
        console.log(`${today} not in LastDay72hData`)
      }
    } else {
      console.log(`${testArea} not in LastDay72hData`)
    }
    // console.log(yesterdayData)
    // setCache({ filename: '72hData.json', dataString: JSON.stringify(Data) })

    let html = ''
    html += `
    <style>
      .table {
        display: flex;
        border: solid 0.5px darkorange;
      }
      .item div {
        display: block;
        padding: 5px;
        border: solid 0.5px darkorange;
      }
      .item-title div{
        width: 100px;
        border: solid 0.5px darkorange;
      }
    </style>
    `
    html += `縣市：${locationsName}</br>`
    Object.keys(Data).map(area => {
      const areaData = Data[area]
      // console.log(typeof yesterdayData)
      // console.log(yesterdayData)
      const diffTH =
        Math.max(...Data[area][today].map(p => p.T)) -
        Math.max(...LastDay72hData[area as AreaType][yesterday as DateType].map(p => p.T))
      console.log(
        'area:' +
          area +
          Math.max(...Data[area][today].map(p => p.T)) +
          ' ' +
          Math.max(...LastDay72hData[area as AreaType][yesterday as DateType].map(p => p.T))
      )
      console.log(
        'area:' +
          area +
          Math.min(...Data[area][today].map(p => p.T)) +
          ' ' +
          Math.min(...LastDay72hData[area as AreaType][yesterday as DateType].map(p => p.T))
      )
      const diffTL =
        Math.min(...Data[area][today].map(p => p.T)) -
        Math.min(...LastDay72hData[area as AreaType][yesterday as DateType].map(p => p.T))
      html += `行政區：${area}</br>`
      html += `說明：${area}未來72小時天氣預報</br>`
      html += `明日溫度差：高溫${diffTH} 低溫${diffTL}</br>`
      // for
      Object.keys(areaData).map(date => {
        html += `<div class='item'>日期：${date}</div>`
        html += `<div class='table'>`
        html += `<div class='item item-title'>`
        html += `<div>時段：</div>`
        html += `<div>氣溫(體感)：</div>`
        html += `<div>氣溫：</div>`
        html += `<div>降雨機率：</div>`
        html += `</div>`
        const oneDayData = areaData[date]
        oneDayData.map(item => {
          const { time, AT, T, PoP6h } = item
          html += `<div class='item'>`
          html += `<div>${time}</div>`
          html += `<div>${AT}°C</div>`
          html += `<div>${T}°C</div>`
          html += `<div>${PoP6h}%</div>`
          html += `</div>`
        })
        html += `</div>`
      })
    })

    // console.log(html)
    const to = 'ray.liu@accuhit.net'
    // const to = 'wish810519@hotmail.com'
    const subject = '今日天氣'
    const mailSetting = { to, subject, html }
    const rs = await sendMail(mailSetting)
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
