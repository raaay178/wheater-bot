import axios, { AxiosRequestConfig } from 'axios'

export const sendMsg = async (msg: string) => {
  const url = process.env.SLACK_WEBHOOK_URL
  //doSomething
  const axiosConfig: AxiosRequestConfig = {
    method: 'POST',
    data: JSON.stringify({
      text: msg
    }),
    headers: {
      'Content-Type': 'application/json'
    },
    timeout: 3000,
    baseURL: url
  }

  // 添加响应拦截器
  // axios.interceptors.response.use(
  //   function (response) {
  //     // 2xx 范围内的状态码都会触发该函数。
  //     return response
  //   },
  //   function () {
  //     // 超出 2xx 范围的状态码都会触发该函数。
  //     //若非2xx回應exception不合適，回傳空值
  //     return { data: '' }
  //   }
  // )

  // 隔天的天氣資料
  const axiosRes = await axios(axiosConfig)
  const { status, data } = axiosRes
  // console.log(status)
  // console.log(data)
  return { status, data }
}
