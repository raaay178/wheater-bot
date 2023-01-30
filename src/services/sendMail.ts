import nodemailer, { SendMailOptions } from 'nodemailer'

export const sendMail = ({ to, subject, html }: SendMailOptions) => {
  //宣告發信物件
  const transporter = nodemailer.createTransport({
    host: String(process.env.MAILER_HOST),
    port: 587,
    auth: {
      type: 'LOGIN',
      user: String(process.env.MAILER_USERNAME),
      pass: String(process.env.MAILER_PASSWORD)
    }
  })

  const options = {
    //寄件者
    from: String(process.env.MAILER_FROM),
    //收件者
    to: to || 'ray.liu@accuhit.net',
    //主旨
    subject: subject || '這是 node.js 發送的測試信件', // Subject line
    //嵌入 html 的內文
    html:
      html ||
      '<h2>Why and How</h2> <p>The <a href="http://en.wikipedia.org/wiki/Lorem_ipsum" title="Lorem ipsum - Wikipedia, the free encyclopedia">Lorem ipsum</a> text is typically composed of pseudo-Latin words. It is commonly used as placeholder text to examine or demonstrate the visual effects of various graphic design. Since the text itself is meaningless, the viewers are therefore able to focus on the overall layout without being attracted to the text.</p>'
  }

  //發送信件方法
  const rs: Promise<boolean> = new Promise((resolve, reject) => {
    transporter.sendMail(options, function (error, info) {
      if (error) {
        console.log(error)
        reject(false)
      } else {
        console.log('訊息發送: ' + info.response)
        resolve(true)
      }
    })
  })
  return rs
}

type DataAttr = {
  id: number
  email: string
  userName: string
  hashToken: string
}
type MailContentAttr = {
  to: string
  subject: string
  html: string
}
export const getMailContent = (type: 'register' | 'forgot', data: DataAttr): MailContentAttr => {
  let subject = ''
  let html = ''
  const { id, userName, hashToken, email } = data

  const htmlHead = `
      <style>
          #welcome {
            margin-bottom: 1em;
          }
          .link-button {
              display: inline-block;
              text-align: center;
              text-decoration: none;
              width: 100px;
              color: white;
              background: #33aaff;
              border-radius: 8px;
              border: none;
              padding: 5px;
          }
          #footer, #footer-notice {
              font-size: 0.8em;
          }
      </style>
      <div id='container'>
  `
  const htmlFoot = `
          <div id='footer'>
              此為系統信件，請勿直接回覆。</br>
              <!--
              如有使用問題或企業合作請來信:<a href="mailto:accuhello@accuhit.net">accuhello@accuhit.net</a>
              -->
          </div>
      </div>
  `
  switch (type) {
    case 'register':
      subject = '3DM短網址管理站【註冊申請】'
      html = `
        <div id='welcome'>${userName} 您好！</div>
        <div id='content'>
                歡迎使用3DM短網址管理站！網址簡化、成效分析、廣告優化，一站管理！</br>
                </br>
                <b>點擊開通馬上體驗>> </b><a class='link-button' href='${process.env.APP_URL}/verify?type=register&uid=${id}&token=${hashToken}'>立即開通</a></br>
                </br>
        </div>
        <div id='footer-notice'>愛酷智能科技祝您有愉快的體驗 😀</br></div>
      `
      break

    case 'forgot':
      subject = '3DM短網址管理站【密碼重設】'
      html = `
        <div id='welcome'>${userName} 您好~密碼遺失了嗎？別擔心😀！</div>
        <div id='content'>
                <a class='link-button' href='${process.env.APP_URL}/reset?uid=${id}&token=${hashToken}'>重設密碼</a></br>
                </br>
        </div>
        <div id='footer-notice'>若無需要重新設定密碼，請忽略此通知信</br></div>
      `
      break
  }
  return { to: email, subject, html: htmlHead + html + htmlFoot }
}
