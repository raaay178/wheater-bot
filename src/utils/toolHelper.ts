export const paramIsEmpty = (param: string | number, allowSpace?: boolean): boolean => {
  //參數不存在
  if (param === null || param === undefined) {
    return true
  }
  ///型別不為數字且不允許空白
  if (!allowSpace && typeof param !== 'number') {
    if (!param.trim()) {
      return true
    }
  }
  return false
}

export const isNumeric = (val: string | number | boolean | object): boolean => {
  const type = typeof val
  switch (type) {
    case 'number':
      return !isNaN(Number(val))

    default:
      return false
  }
}

import { URL } from 'url'
export const parseURL = (targetUrl: string) => {
  const urlData = new URL(targetUrl)
  const domain = urlData.origin
  const path = urlData.pathname + urlData.search
  return { domain, path }
}
