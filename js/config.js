// 網站設定。教師模式 PIN 只用來避免學生誤開，不是資安措施。
window.IDR_CONFIG = {
  storagePrefix: 'idr:v1:',
  teacherPin: '0000',
  onlineVersion: '線上整合版 0.1（2026-11-27）',
  // 串接真實 AI：把 enabled 改成 true，填入 endpoint 與 key。預設關閉，使用離線規則提示。
  ai: { enabled: false, endpoint: '', apiKey: '', model: '', timeoutMs: 12000 }
};
