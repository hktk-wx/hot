export const SOURCE_LABEL: Record<string, string> = {
  weibo: '微博',
  zhihu: '知乎',
  baidu: '百度',
  bilibili: 'B站',
  bing: 'Bing',
  'google-news': 'Google',
  '36kr': '36氪',
  sspai: '少数派',
  x: 'X',
};

export function sourceLabel(id: string): string {
  return SOURCE_LABEL[id] ?? id;
}
