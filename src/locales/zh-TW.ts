/** Traditional Chinese (zh-TW) — default locale */
const zhTW = {
  /* ─── Common ───────────────────────────────────────────── */
  common: {
    close: '關閉',
    cancel: '取消',
    confirm: '確認',
    delete: '刪除',
    done: '完成',
    back: '返回',
    discardChangesTitle: '放棄尚未儲存的變更？',
    discardChangesDesc: '你尚未儲存的內容將會遺失。確定要離開這個畫面嗎？',
    discardChangesConfirm: '放棄變更',
    skipToMain: '跳至主要內容',
    goHome: '前往首頁',
    understand: '了解',
    loading: '載入中…',
    or: '或',
    expand: '展開',
    collapse: '收合',
  },

  /* ─── ReceivePage ──────────────────────────────────────── */
  receive: {
    myAccount: '我的帳戶',
    addAccount: '新增帳戶',
    importAccounts: '匯入帳戶',
    emptyHint: '新增帳戶或臨時收款，立即產生 TWQR 個人轉帳 QR Code。',
    loadSample: '載入範例帳戶',
    loadSampleHint: '展示用範例帳戶，非真實帳號，可隨時刪除',
    sampleLabel: '範例',
    generateQR: '產生 QR Code',
    quickAccess: '臨時收款',
    quickAccessShort: '臨時收款',
    quickAccessDesc: '不建立帳戶，直接輸入帳號產生 QR Code',
    quickAccessTitle: '臨時收款',
    quickAccessGenerate: '產生 QR Code',
    quickAccessSave: '儲存此帳戶',
    quickAccessSaved: '已儲存帳戶',
    addNote: '新增轉帳備註',
    noteBadge: '寫入 QR',
    noteTitle: '轉帳備註',
    noteLabel: '轉帳備註',
    notePlaceholder: '輸入備註，最多 19 字…',
    noteCompatHint: '會寫入 QR Code。部分銀行跨行僅顯示前 7–10 個中文字，建議避免 Emoji 或特殊符號。',
    clearNote: '清除備註',
  },

  /* ─── AmountInput ──────────────────────────────────────── */
  amount: {
    label: '轉帳金額',
    clearAmount: '清除金額',
    keypad: '數字鍵盤',
    backspace: '刪除一位數字',
    zeroHint: '不輸入金額，由付款方自行填入',
    maxHint: (max: string) => `上限 NT$${max}`,
    payerEnter: '金額由付款方輸入',
  },

  /* ─── QRDisplay ────────────────────────────────────────── */
  qr: {
    title: '收款 QR Code',
    enlargeQR: '放大 QR Code',
    share: '分享',
    revealAccount: '顯示帳號',
    hideAccount: '隱藏帳號',
    copyAccount: '複製帳號',
    notePrefix: '備註：',
    safetyReminder: '請於轉帳 App 核對帳號及戶名後再轉帳',
    copiedAccount: '已複製帳號',
    copyFailed: '複製失敗',
    fullscreenLabel: '全螢幕 QR Code',
    fullscreenClose: '關閉全螢幕',
    fullscreenHint: '點擊任意處返回',
    shareTitle: 'OpenTWQR 收款',
    shareImageTitle: 'OpenTWQR 收款碼',
    shareText: (amount: string, bankName: string) => {
      let s = '收款';
      if (amount) s += ` ${amount}`;
      if (bankName) s += ` — ${bankName}`;
      return s;
    },
    switchPrev: '上一個帳戶',
    switchNext: '下一個帳戶',
    currentAccountLive: (name: string, current: number, total: number) => `${name}，第 ${current} / ${total} 個帳戶`,
  },

  /* ─── Share menu ───────────────────────────────────────── */
  share: {
    menuLabel: '分享方式',
    copyText: '複製轉帳資訊',
    copyTextDesc: '複製銀行代碼、帳號與金額（純文字）',
    textAccountLabel: '帳號：',
    textAmountLabel: '金額：',
    textNoteLabel: '備註：',
    copiedText: '已複製轉帳資訊',
    copyLink: '複製連結',
    copyLinkDesc: '一鍵複製收款連結',
    shareLink: '分享連結',
    shareLinkDesc: '透過其他 App 傳送連結',
    protectedLink: '限時／加密連結',
    protectedLinkDesc: '設定有效期限或密碼後分享',
    copyImage: '複製圖片',
    copyImageDesc: '複製 QR Code 圖片到剪貼簿',
    shareImage: '分享圖片',
    shareImageDesc: '將 QR Code 圖片傳送給對方',
    downloadImage: '下載圖片',
    downloadImageDesc: '儲存 QR Code 至裝置',
    copiedLink: '已複製連結',
    copiedImage: '已複製圖片',
    downloadedImage: '已下載圖片',
    shareFailed: '分享失敗',
    downloadFailed: '下載失敗',
  },

  /* ─── LinkSettingsDialog ───────────────────────────────── */
  linkSettings: {
    title: '分享連結設定',
    expiryLabel: '連結到期時間',
    expiryOptions: {
      0: '不限制',
      600: '10 分鐘',
      3600: '1 小時',
      86400: '1 天',
    } as Record<number, string>,
    passwordLabel: '連結密碼',
    passwordOptional: '（選填）',
    passwordPlaceholder: '不設定密碼則留空',
    creating: '建立連結中…',
    copyLinkAction: '複製連結',
    unsupportedBrowser: '受保護的分享連結需要較新的加密支援，請改用已安裝的 OpenTWQR App 或較新的瀏覽器。',
    createFailed: '建立連結失敗',
  },

  /* ─── AccountsPage ─────────────────────────────────────── */
  accounts: {
    title: '帳戶管理',
    importLabel: '匯入帳戶',
    addLabel: '新增帳戶',
    emptyTitle: '尚無帳戶',
    emptyHint: '新增收款帳戶即可開始透過 OpenTWQR 收款。',
    listTitle: '已儲存帳戶',
    listDesc: '點一下即可切換預設收款帳戶，或點擊右側按鈕編輯與刪除。',
    selectAccount: (name: string) => `選擇 ${name} 帳戶`,
    editAccount: '編輯帳戶',
    deleteAccount: '刪除帳戶',
    deleteTitle: '刪除帳戶',
    deleteDesc: '此帳戶將永久從此裝置上移除。',
    editTitle: '編輯帳戶',
    addTitle: '新增帳戶',
  },

  /* ─── AccountForm ──────────────────────────────────────── */
  form: {
    bankLabel: '金融機構',
    bankHint: '收款帳戶所屬的金融機構',
    bankPlaceholder: '請選擇金融機構…',
    accountLabel: '帳號',
    accountPlaceholder: '輸入帳號…',
    accountHint: '10–16 位數字，不含分行代碼',
    nicknameLabel: '帳戶暱稱（選填）',
    nicknamePlaceholder: '例如：薪轉戶、常用帳戶…',
    nicknameHint: '方便區分不同帳戶用途',
    iconLabel: '自訂圖示（選填）',
    iconHint: '可以填入圖片網址，也可以填入官網網址',
    saveAccount: '儲存帳戶',
    selectBank: '請選擇金融機構',
    invalidAccount: '請輸入帳號',
    shortAccountConfirmTitle: '確認儲存較短帳號',
    shortAccountWarn: (n: number) => `此帳號僅 ${n} 碼，低於一般金融機構帳號的標準下限（10 碼）。若為電子支付帳號，確定要儲存嗎？`,
    duplicateExact: '此帳戶已存在',
    duplicateConfirmTitle: '確認新增重複帳戶',
    duplicateWarn: '此機構帳號已有相同紀錄，確定要再新增嗎？',
    addAnyway: '仍要新增',
    saveShort: '確認儲存',
  },

  /* ─── BankSelect ───────────────────────────────────────── */
  bankSelect: {
    title: '選擇金融機構',
    searchPlaceholder: '搜尋名稱、俗稱或代碼…',
    searchLabel: '搜尋機構名稱、俗稱或代碼',
    found: (count: number) => `找到 ${count} 間機構`,
    noResult: (q: string) => `找不到「${q}」的搜尋結果`,
  },

  accountPicker: {
    title: '選擇收款帳戶',
    description: '切換帳戶時，轉帳金額與轉帳備註都會保留。',
    manageAccounts: '管理帳戶',
    selected: '目前預設',
    openLabel: '選擇其他帳戶',
  },

  /* ─── SettingsPage ─────────────────────────────────────── */
  settings: {
    title: '設定',
  },

  /* ─── QRSettingsSection ────────────────────────────────── */
  qrSettings: {
    settingsTitle: 'QR Code 顯示設定',
    settingsDesc: '自訂顯示內容與外觀樣式',
    settingsModalTitle: 'QR Code 顯示設定',
    logoTitle: '顯示機構 Logo',
    logoDesc: 'QR Code 中央嵌入機構 Logo',
    showAccountTitle: '顯示帳號',
    showAccountDesc: '在 QR Code 下方顯示帳號',
    institutionNameTitle: '顯示機構名稱',
    institutionNameDesc: 'QR Code 下方標示金融機構名稱',
    customNameTitle: '預設卡片抬頭',
    customNameDesc: 'QR Code 上方顯示預設抬頭文字（僅顯示於卡片）',
    customNamePlaceholder: '例如：小明…',
    customNameModalTitle: '預設卡片抬頭',
    customNameClear: '清除',
    /* QR style settings */
    styleTitle: 'QR Code 外觀',
    dotStyleTitle: '點陣形狀',
    dotStyleSquare: '方形',
    dotStyleRounded: '圓角',
    dotStyleDots: '圓點',
    eyeStyleTitle: '定位框形狀',
    eyeStyleSquare: '方形',
    eyeStyleRounded: '圓角',
    styleSummary: (dot: string, eye: string) => `點陣：${dot}・定位框：${eye}`,
  },

  /* ─── Appearance & Security sections ───────────────────── */
  personalization: {
    appearanceTitle: '外觀與顯示',
    securityTitle: '隱私與安全',
    /* Accent color */
    accentTitle: '自訂主題色',
    accentDesc: '選擇偏好的介面主題色彩',
    accentPresetsLabel: '預設主題色彩',
    accentSliderLabel: '自由調整色相',
    accentHueLabel: '色相角度',
    resetColor: '還原預設色彩',
    resetColorShort: '還原預設',
    /* App lock */
    appLockTitle: '鎖定保護',
    appLockDesc: '透過指紋、Face ID 或螢幕解鎖保護 App',
    appLockUnavailableDesc: '此裝置不支援生物辨識或螢幕鎖定',
    appLockUnsupported: '此瀏覽器不支援鎖定保護',
    lockTimeoutTitle: '背景鎖定時間',
    lockTimeoutLabel: '背景鎖定時間',
    lockTimeoutOptions: {
      0: '立即',
      30_000: '30 秒',
      180_000: '3 分',
      600_000: '10 分',
      3_600_000: '1 小時',
    } as Record<number, string>,
    /* Privacy blur */
    privacyBlurTitle: '背景自動模糊',
    privacyBlurDesc: '切換至背景時自動模糊畫面，保護隱私',
  },

  /* ─── AccentColor presets ──────────────────────────────── */
  accentPresets: {
    25: '珊瑚紅',
    70: '琥珀橘',
    145: '翡翠綠',
    180: '青碧',
    216: '品牌藍',
    270: '薰衣紫',
    330: '玫瑰粉',
  } as Record<number, string>,

  /* ─── BackupSection ────────────────────────────────────── */
  backup: {
    sectionTitle: '資料備份',
    exportTitle: '匯出備份',
    exportDesc: '選擇要備份的項目，產生備份字串',
    importTitle: '匯入備份',
    importDesc: '貼上備份字串，還原帳戶或設定',
    storageWarningTitle: '儲存注意事項',
    storageWarning: '你的資料僅儲存於此裝置的瀏覽器中，清除瀏覽資料或解除安裝可能導致資料遺失。建議定期備份。',
    storageWarningIOS: '在 iOS/iPadOS 上，若未將應用程式加入主畫面，Safari 可能在 7 天無使用後自動清除資料。',
  },

  /* ─── ExportDialog ─────────────────────────────────────── */
  exportDialog: {
    title: '匯出備份',
    subtitle: '選擇要備份的項目，產生備份字串',
    categoriesLabel: '備份項目',
    catAccounts: '收款帳戶',
    catAccountsDesc: (n: number) => `${n} 個帳戶`,
    catStyle: '風格',
    catStyleAccent: '主題色彩',
    catStyleQR: 'QR Code 樣式',
    catPreferences: '偏好設定',
    catPrefsMode: '外觀模式',
    catPrefsLocale: '語系',
    catPaymentLinks: (n: number) => `轉帳 App 連動（${n} 個）`,
    passwordLabel: '設定密碼',
    passwordOptional: '（選填）',
    passwordPlaceholder: '不設定密碼則留空',
    confirmPasswordLabel: '確認密碼',
    confirmPasswordPlaceholder: '再次輸入密碼',
    infoWithPassword: '你的帳戶資料將以 AES-256 加密，匯入時需輸入密碼。',
    infoWithoutPassword: '不設定密碼時，任何人取得此字串皆可匯入。',
    passwordMismatch: '密碼不一致',
    exporting: '匯出中…',
    export: '匯出',
    copyBackup: '複製備份字串',
    copied: '已複製',
    shareViaApp: '透過其他 App 分享',
    shared: '已分享',
    copyFailed: '複製失敗',
    shareFailed: '分享失敗',
    unsupportedBrowser: '加密備份需要較新的加密支援，請改用已安裝的 OpenTWQR App 或較新的瀏覽器。',
    exportFailed: '匯出失敗',
  },

  /* ─── ImportDialog ─────────────────────────────────────── */
  importDialog: {
    title: '匯入備份',
    subtitle: '貼上備份字串，預覽並選擇要還原的項目',
    inputPlaceholder: 'OTWQR1-…',
    inputLabel: '備份字串',
    passwordLabel: '輸入密碼',
    passwordPlaceholder: '輸入匯出時設定的密碼',
    emptyInput: '請貼上備份字串',
    invalidString: '無效的備份字串',
    wrongPassword: '密碼錯誤',
    unsupportedBrowser: '這份備份需要較新的加密支援才能開啟，請改用已安裝的 OpenTWQR App 或較新的瀏覽器。',
    importError: '匯入失敗，字串可能已損壞',
    importing: '匯入中…',
    import: '匯入',
    summary: (total: number, newCount: number) =>
      `共 ${total} 個帳戶，${newCount} 個為新帳戶`,
    selectAll: '全選',
    selectNewOnly: '只選新帳戶',
    existing: '已存在',
    nicknamePlaceholder: '帳戶暱稱（選填）',
    addNickname: '新增暱稱',
    selectLabel: (checked: boolean, name: string) =>
      `${checked ? '取消選取' : '選取'} ${name}`,
    confirmImport: '確認匯入',
    catAccounts: '收款帳戶',
    catStyle: '風格',
    catStyleAccent: '主題色彩',
    catStyleQR: 'QR Code 樣式',
    catPreferences: '偏好設定',
    catPrefsMode: '外觀模式',
    catPrefsLocale: '語系',
    catPaymentLinks: (n: number) => `轉帳 App 連動（${n} 個）`,
    paymentLinkConflict: '已有相同設定',
    paymentLinkOverwrite: '覆蓋',
    paymentLinkKeep: '保留',
    paymentLinksNewDesc: (n: number) => `+${n} 個新連結將直接新增`,
    successTitle: '匯入完成',
    successDesc: (n: number) => n === 0 ? '所選帳戶已是最新狀態，無需更新' : `成功處理 ${n} 個帳戶`,
    settingsApplied: '風格與偏好設定已套用',
  },

  /* ─── SafetySection ────────────────────────────────────── */
  safety: {
    infoTitle: '隱私與安全資訊',
    infoDesc: '了解資料保護與轉帳安全注意事項',
    modalTitle: '隱私與安全',
    privacyTitle: '隱私聲明',
    privacyDesc: '所有 QR Code 皆在裝置上產生，帳戶資料不會上傳至任何伺服器。',
    securityTitle: '安全提醒',
    securityDesc: '轉帳前請於轉帳 App 核對收款帳號與戶名，確認無誤再執行。',
    scamTitle: '防範詐騙',
    scamDesc: '切勿依不明來源帳號轉帳。若被要求代收再轉出，極可能為詐騙手法。',
  },

  /* ─── AboutSection ─────────────────────────────────────── */
  about: {
    sectionTitle: '關於',
    sponsorTitle: '贊助開發者',
    sponsorDesc: '請 AI 吃點 Token，支持專案持續維護',
    githubTitle: 'GitHub 原始碼',
    githubDesc: '檢視原始碼、回報問題或參與貢獻',
    disclaimerTitle: '免責聲明',
    disclaimerHint: '了解本專案聲明與責任範圍',
    disclaimerDesc: 'OpenTWQR 為社群獨立開發的開源專案，與財金資訊股份有限公司及 TWQR、台灣 Pay 等無任何隸屬或背書關係。本專案不處理任何金流，僅提供 QR Code 的產生、顯示與分享功能。',
    guideTitle: 'TWQR 使用說明',
    guideDesc: '轉帳用途、手續費與限額提醒',
    guideModalTitle: 'TWQR 使用說明',
    guideTransferTitle: '用於個人轉帳，非商店付款',
    guideTransferDesc: '本工具產生的 QR Code 用於個人帳號轉帳，並非商店購物付款碼。任何支援 TWQR 及銀行轉帳、且內有帳戶存款餘額的銀行或電子支付 App 皆可掃描轉帳。',
    guideFeeTitle: '跨行手續費參考',
    guideFeeDesc: '同行轉帳免手續費。一般跨行轉帳為 NT$500 以下每帳戶每日 1 次免費（超過 NT$10）、NT$501–1,000 收 NT$10、NT$1,001 以上收 NT$15；部分銀行或電子支付 App 亦不定期提供免手續費優惠。',
    guideLimitTitle: '單筆轉帳限額',
    guideLimitDesc: '一般非約定轉帳單筆上限多為 NT$30,000–50,000（單日 NT$100,000／單月 NT$200,000），實際額度依各金融機構規定為準。',
    versionTitle: '版本資訊',
    versionDesc: (hash: string) => `建置版本：${hash}`,
    checkUpdateTitle: '檢查更新',
    checkUpdateDesc: '手動檢查是否有新版本可用',
    checkingUpdate: '檢查中…',
    upToDate: '已是最新版本',
    updateAvailable: '發現新版本，點此重新載入',
    checkFailed: '檢查失敗，請稍後再試',
  },

  /* ─── Bottom Navigation ────────────────────────────────── */
  nav: {
    receive: '收款',
    scan: '掃描',
    accounts: '帳戶',
    settings: '設定',
    ariaLabel: '主要導覽',
  },

  /* ─── ScanPage ─────────────────────────────────────────── */
  scan: {
    title: '掃描 QR Code',
    hint: '將 QR Code 對準框內',
    unsupportedTitle: '不支援掃描功能',
    unsupportedDesc: '你的瀏覽器不支援相機掃描，請改用圖片上傳或更換瀏覽器。',
    permissionTitle: '需要相機權限',
    permissionDesc: '請允許使用相機以掃描 QR Code。',
    noCameraTitle: '找不到相機',
    noCameraDesc: '你的裝置似乎沒有可用的相機，可改用圖片上傳方式。',
    unknownErrorTitle: '相機發生錯誤',
    unknownErrorDesc: '啟動相機時發生未預期的錯誤，你可以重試或改用圖片上傳。',
    uploadImage: '上傳圖片',
    torchOn: '開啟閃光燈',
    torchOff: '關閉閃光燈',
    noQRFound: '圖片中未偵測到 QR Code',
    decodeFailed: '無法解碼圖片',
    unknownBank: '未知機構',
    amount: '金額',
    note: '備註',
    openBankApp: '開啟轉帳 App',
    openLink: '開啟連結',
    showQR: '顯示 QR Code',
    copyAccount: '複製帳號',
    copiedAccount: '已複製帳號',
    copyRaw: '複製內容',
    copied: '已複製',
    rescan: '重新掃描',
    rawResult: '掃描結果',
    retry: '重試',
    /** Transfer app selection list */
    selectPaymentApp: '選擇轉帳 App',
    sameBankFreeBadge: '已儲存同機構帳戶',
    autoCopyHint: '點開並複製帳號',
    copiedAndOpening: '已複製帳號，正在開啟 App…',
    feeInfoTitle: '轉帳手續費說明',
    feeInfoSameBank: '同機構轉帳免收手續費。',
    feeInfoCrossBank: '跨行轉帳分級：NT$500 以下每帳戶每日 1 次免手續費（超過 NT$10）、NT$501–1,000 收 NT$10、NT$1,001 以上收 NT$15。',
    feeInfoPromo: '部分銀行數位帳戶或電子支付 App 亦提供每月跨行免手續費次數或活動優惠，實際費用依各機構公告為準。',
  },

  /* ─── URL Scheme Settings ──────────────────────────────── */
  urlScheme: {
    sectionTitle: '進階設定',
    infoTitle: '轉帳 App 連動',
    infoDesc: '進階選用功能：自行設定轉帳 App 的深層連結後，掃描 QR Code 可一鍵開啟對應 App（未帶入帳號的連結會自動先複製帳號）。不設定也能正常掃描與複製帳號。',
    manageTitle: '轉帳 App 連動',
    entryRow: '轉帳 App 連動',
    entryDesc: '自訂掃碼後要一鍵開啟的銀行或支付 App',
    configCount: (n: number) => `${n} 個 App`,
    configuredTitle: '已設定的轉帳 App',
    emptyTitle: '尚未設定轉帳 App',
    emptyHint: '可選進階功能：自行加入常用 App 的轉帳連結或深層連結，掃碼後即可一鍵開啟。',
    addBank: '新增 App 連動',
    addLabel: '新增連動',
    editTitle: '編輯 App 連動',
    addTitle: '新增 App 連動',
    urlLabel: '轉帳 URL',
    transferUrlLabel: '轉帳 URL',
    urlPlaceholder: 'mybank://transfer?acct={account}',
    placeholderHelp: '轉帳 URL 變數',
    phAccount: '帳號',
    phPaddedAccount: '16 位帳號（前面補 0）',
    phBankCode: '機構代碼',
    phAmount: '金額（新台幣）',
    phAmountCents: '金額（分，新台幣×100）',
    phNote: '備註（已 URL 編碼）',

    deleteTitle: '刪除 App 連動',
    deleteConfirm: '確定要刪除此 App 連動設定嗎？此操作無法復原。',
    save: '儲存',
    testLabel: '測試連動',
    testTitle: '測試 App 連動',
    testDesc: '填入測試資料，確認轉帳 URL 是否能正確開啟轉帳 App。',
    testBankCodeLabel: '機構代碼（選填）',
    testBankCodePlaceholder: '輸入收款方機構代碼（3 碼）',
    testAccountLabel: '帳號（選填）',
    testAccountPlaceholder: '輸入測試帳號，不填則留空',
    testAmountLabel: '金額（選填）',
    testAmountPlaceholder: '留空則帶入 0（不指定金額）',
    testNoteLabel: '備註（選填）',
    testNotePlaceholder: '最多 19 字…',
    testOpen: '開啟測試連結',
    testAppHint: '若無法自動開啟，可能是此裝置未安裝對應 App，或轉帳 URL／備援 URL 有誤。',
    testLaunchUrlHint: '這個備援 URL 不會帶入帳號或金額，只在你限制「同機構才帶入資料」時，作為跨機構掃碼的開啟 App 入口。',

    // Same-institution-only
    sameInstitutionOnlyLabel: '僅在同機構時帶入資料',
    sameInstitutionOnlySummary: '限制轉帳 URL 只在掃到同機構收款碼時使用。',
    sameInstitutionOnlyHint: '開啟後，主轉帳 URL 只會在掃描到相同機構的 QR Code 時帶入帳號與金額。若你仍想在跨機構時顯示這個 App，可另外填寫下方的備援開啟 URL。',
    sameInstitutionBadge: '同機構帶入資料',
    allInstitutionsBadge: '所有機構皆可用',
    sameInstitutionNoFallbackHint: '跨機構掃碼時不顯示這個 App',
    launchUrlLabel: '跨機構備援開啟 URL（選填）',
    launchUrlBadge: '跨機構僅開啟 App',
    launchUrlPlaceholder: '跨機構時僅開啟 App 的連結…',
    launchUrlHint: '填寫後，跨機構掃碼時仍會顯示這個 App，但只會開啟 App，不會帶入帳號、金額或備註。留空則跨機構時不顯示。',

    // Intent parse
    modeIntent: 'Intent 解析',
    modeManifest: 'Manifest 解析',
    modeManual: '自訂 URL',
    importIntentDesc: '貼上從 Shortcut Maker 複製的 Intent 資訊，自動轉換為 intent:// 連結。支援多行格式與 Intent URI 格式。',
    importLaunchApp: '開啟 Shortcut Maker',
    importPasteLabel: '貼上 Intent 資訊',
    importPastePlaceholder: 'Action=android.intent.action.VIEW\nPackage Name=com.example.app\nClass Name=...\nExtras=>\nkey:value\n\n或 #Intent;action=...;package=...;end',
    importParse: '解析',
    importPasteBtn: '貼上並解析',
    importParsed: '解析結果',
    importAction: '動作',
    importPackage: '套件名稱',
    importClass: '類別名稱',
    importData: 'Data URI',
    importExtras: '附加參數',
    importPreview: '產生的 Intent URL',
    importFallback: '未安裝時導向 Google Play 商店',
    importParseError: '無法解析，請確認格式正確。至少需包含「套件名稱」（Package Name）。',

    // Manifest import
    manifestLaunchApp: '開啟 App Manager',
    manifestDesc: '貼上從 App Manager 複製的 AndroidManifest.xml 內容，自動解析 OpenTWQR 可開啟的深層連結（Deep Link）。僅支援含有 BROWSABLE 的 Activity。App Manager 可透過 F-Droid 免費下載。',
    manifestPasteLabel: '貼上 AndroidManifest.xml',
    manifestPastePlaceholder: '<?xml version="1.0" encoding="utf-8"?>\n<manifest package="com.example.app">\n  <application>\n    <activity android:name="...">\n      <intent-filter>...</intent-filter>\n    </activity>\n  </application>\n</manifest>',
    manifestParseError: '找不到 OpenTWQR 可用的深層連結。請確認貼上的內容為完整的 AndroidManifest.xml，且 App 有宣告含 BROWSABLE 的 Intent Filter。',
    manifestResultTitle: '找到的深層連結',
    errorParseManifestFirst: '請先貼上並解析 AndroidManifest.xml',

    // Form validation
    errorSelectBank: '請先選擇金融機構',
    errorUrlTemplate: '請輸入轉帳 URL',
    errorUnsafeUrl: '不支援此類網址協定，請輸入有效的 App 連結或網址',
    errorParseFirst: '請先貼上並解析 Intent 資訊',

    // Intent guide
    guideTitle: '設定指南',
    guideTabIntent: 'Intent 解析',
    guideTabManifest: 'Manifest 解析',
    guideStep1Title: '開啟 Shortcut Maker',
    guideStep1Desc: '點擊下方按鈕開啟 Shortcut Maker。',
    guideStep1Launch: '開啟 Shortcut Maker',
    guideStep2Title: '進入 App 列表',
    guideStep2Desc: '點擊「Activity」、「Inner Link」或其他相關區塊，進入 App 列表頁面。',
    guideStep3Title: '選擇 App 與 Activity',
    guideStep3Desc: '在列表中找到目標 App，並尋找含有 Data URI（自訂 URL scheme，例如 myapp://…）的 Activity。只有這類 Activity 才宣告了 CATEGORY_BROWSABLE，才能從 OpenTWQR 啟動。一般的主啟動器（Launcher / MAIN）Activity 在這裡不會生效。',
    guideStep4Title: '複製 Activity 資訊',
    guideStep4Desc: '點進 Activity 詳情頁面後，點擊「編輯 Intent」按鈕，再點擊右上角的複製按鈕即可取得完整資訊。',
    guideNote: '注意：Shortcut Maker 複製的內容並非標準 Intent 格式，貼到「Intent 解析」頁籤後 OpenTWQR 會自動轉換。提示：只有含有 Data URI（自訂 URL scheme 或 HTTPS App Links）的 Activity 才能從 OpenTWQR 啟動，收款或轉帳功能通常位於獨立的深層連結（deep link）Activity。',

    // Manifest guide steps
    guideManifestStep1Title: '安裝並開啟 App Manager',
    guideManifestStep1Desc: '點擊下方按鈕開啟 App Manager。若尚未安裝，將前往 F-Droid 下載頁面（此 App 不在 Google Play 上架）。',
    guideManifestStep1Launch: '開啟 App Manager',
    guideManifestStep2Title: '找到目標 App',
    guideManifestStep2Desc: '在 App Manager 的 App 清單中，找到要連動的轉帳 App，點擊進入詳細頁面。',
    guideManifestStep3Title: '查看 Manifest',
    guideManifestStep3Desc: '在 App 詳細頁中，點擊「Manifest」頁籤，即可查看完整的 AndroidManifest.xml 內容。',
    guideManifestStep4Title: '複製並貼上',
    guideManifestStep4Desc: '點擊 Manifest 頁面右上角的複製或分享按鈕，複製全部 XML 內容。回到 OpenTWQR 後，在「Manifest 解析」頁籤貼上即可自動解析。',
    guideManifestNote: '只有宣告 CATEGORY_BROWSABLE 的 Activity 才能從 OpenTWQR 開啟。若解析後找不到深層連結，代表該 App 可能不支援這種整合方式。',
  },

  /* ─── AuthLockScreen ───────────────────────────────────── */
  auth: {
    promptDesc: '請驗證身分以解鎖應用程式',
    unlock: '解鎖',
    authenticating: '驗證中…',
    authFailed: '驗證失敗，請再試一次',
  },

  /* ─── SharedPage ───────────────────────────────────────── */
  shared: {
    needPasswordTitle: '需要密碼',
    needPasswordDesc: '此收款連結受密碼保護，請輸入密碼以查看。',
    passwordPlaceholder: '輸入密碼…',
    passwordLabel: '連結密碼',
    wrongPassword: '密碼錯誤，請重新輸入',
    unlocking: '解鎖中…',
    unlock: '解鎖',
    expiredTitle: '連結已過期',
    expiredDesc: '此收款連結已超過有效期限，無法繼續使用。',
    unsupportedTitle: '無法開啟此連結',
    unsupportedDesc: '這個連結需要較新的加密支援，請改用已安裝的 OpenTWQR App 或較新的瀏覽器開啟。',
    invalidTitle: '連結無效',
    invalidDesc: '此收款連結無法解析，可能已損壞或格式不正確。',
  },

  /* ─── ThemeToggle ──────────────────────────────────────── */
  theme: {
    system: '跟隨系統',
    light: '淺色模式',
    dark: '深色模式',
  },

  /* ─── LanguageToggle ───────────────────────────────────── */
  language: {
    toggleLabel: '切換語言',
  },

  /* ─── InstallPrompt ────────────────────────────────────── */
  install: {
    dismiss: '關閉安裝提示',
    ariaLabel: '安裝應用程式',
    title: '安裝 OpenTWQR',
    chromiumDesc: '安裝至主畫面，離線也能使用，收款更快速。',
    chromiumButton: '安裝應用程式',
    iosInstructionBefore: '點擊底部',
    iosInstructionAfter: '分享按鈕，再選擇「',
    iosActionLabel: '加入主畫面',
    iosInstructionEnd: '」即可安裝。',
  },

  /* ─── ReloadPrompt ─────────────────────────────────────── */
  reload: {
    newVersion: '有新版本可用',
    update: '更新',
    later: '稍後',
    dismiss: '關閉',
  },
  /* ─── ErrorBoundary ────────────────────────────────────── */
  errorBoundary: {
    title: '發生錯誤',
    desc: '應用程式發生預期外的錯誤，請重新整理後再試。',
    refresh: '重新整理',
  },
  /* ─── ShareTarget ─────────────────────────────────────── */
  shareTarget: {
    prompt: '要用這個收款帳戶做什麼？',
    addAccount: '存為我的帳戶',
    addAccountDesc: '加入收款帳戶清單，方便下次產生 QR Code',
    pay: '前往轉帳',
    payDesc: '查看轉帳資訊，並複製帳號或開啟 QR Code',
  },
  /* ─── DangerSection ─────────────────────────────────── */
  danger: {
    sectionTitle: '危險操作',
    resetTitle: '重置所有資料',
    resetDesc: '清除所有帳戶、設定與偏好設定，回復初始狀態',
    resetConfirmTitle: '確定要重置所有資料？',
    resetConfirmDesc: '此操作將永久清除此裝置上的所有帳戶、轉帳 App 連動與偏好設定，無法復原。',
    resetConfirm: '重置所有資料',
    resetCancel: '取消',
  },
} as const;

/**
 * Recursively widen string literal types to `string` so that en-US (and
 * future locales) can satisfy the same shape without matching the exact
 * Chinese characters.  Function signatures are preserved as-is.
 */
type Widen<T> =
  T extends (...args: infer A) => infer R ? (...args: A) => Widen<R>
  : T extends Record<string, unknown> ? { [K in keyof T]: Widen<T[K]> }
  : T extends string ? string
  : T extends number ? number
  : T;

export default zhTW;
export type Translations = Widen<typeof zhTW>;
