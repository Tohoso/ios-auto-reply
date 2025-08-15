/**
 * ChatWork Auto Reply - Google Apps Script
 * ChatWorkに自動返信を送信する機能
 */

// 設定値（実際の値に置き換えてください）
const CONFIG = {
  CHATWORK_API_TOKEN: 'YOUR_API_TOKEN',  // ChatWork APIトークン
  ROOM_ID: 'YOUR_ROOM_ID',               // 対象ルームID
  DEFAULT_REPLY: 'お疲れ様です。確認いたします。' // デフォルト返信メッセージ
};

// 返信テンプレート
const REPLY_TEMPLATES = {
  business: [
    'お疲れ様です。確認いたします。',
    '承知いたしました。対応いたします。',
    'ありがとうございます。検討いたします。',
    'お疲れ様です。後ほど回答いたします。'
  ],
  casual: [
    '了解です！',
    '確認しました',
    'ありがとうございます',
    'わかりました'
  ],
  afterHours: [
    'お疲れ様です。明日確認いたします。',
    '時間外のため、翌営業日に対応いたします。',
    'お疲れ様でした。明日回答いたします。'
  ],
  meeting: [
    '会議中のため、後ほど確認いたします。',
    '会議終了後に対応いたします。',
    '会議中につき、少々お待ちください。'
  ]
};

/**
 * ChatWorkにメッセージを送信する
 * @param {string} message - 送信するメッセージ
 * @param {string} roomId - 送信先ルームID（オプション）
 * @return {Object} 送信結果
 */
function sendChatWorkMessage(message, roomId = CONFIG.ROOM_ID) {
  try {
    // ChatWork API エンドポイント
    const url = `https://api.chatwork.com/v2/rooms/${roomId}/messages`;
    
    // リクエストオプション
    const options = {
      'method': 'POST',
      'headers': {
        'X-ChatWorkToken': CONFIG.CHATWORK_API_TOKEN,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      'payload': `body=${encodeURIComponent(message)}`
    };
    
    // API実行
    const response = UrlFetchApp.fetch(url, options);
    
    if (response.getResponseCode() !== 200) {
      throw new Error(`ChatWork API Error: ${response.getResponseCode()}`);
    }
    
    const result = JSON.parse(response.getContentText());
    
    console.log('Message sent successfully:', result);
    
    return {
      status: 'success',
      messageId: result.message_id,
      message: message,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('Error sending ChatWork message:', error);
    return {
      status: 'error',
      message: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * 自動返信を送信する
 * @param {string} replyType - 返信タイプ（business/casual/afterHours/meeting）
 * @param {string} customMessage - カスタムメッセージ（オプション）
 * @return {Object} 送信結果
 */
function sendAutoReply(replyType = 'business', customMessage = null) {
  try {
    let message;
    
    if (customMessage) {
      message = customMessage;
    } else {
      // 返信タイプに応じてメッセージを選択
      const templates = REPLY_TEMPLATES[replyType] || REPLY_TEMPLATES.business;
      const randomIndex = Math.floor(Math.random() * templates.length);
      message = templates[randomIndex];
    }
    
    // メッセージ送信
    const result = sendChatWorkMessage(message);
    
    // ログ記録
    logAutoReply(replyType, message, result);
    
    return result;
    
  } catch (error) {
    console.error('Error in sendAutoReply:', error);
    return {
      status: 'error',
      message: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * 時間帯に応じた自動返信
 * @return {Object} 送信結果
 */
function sendTimeBasedReply() {
  try {
    const now = new Date();
    const hour = now.getHours();
    let replyType;
    
    // 時間帯による返信タイプの決定
    if (hour >= 9 && hour < 18) {
      replyType = 'business';  // 営業時間内
    } else if (hour >= 18 && hour < 22) {
      replyType = 'casual';    // 夕方
    } else {
      replyType = 'afterHours'; // 時間外
    }
    
    return sendAutoReply(replyType);
    
  } catch (error) {
    console.error('Error in sendTimeBasedReply:', error);
    return {
      status: 'error',
      message: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * 複数の返信を順次送信
 * @param {Array} messages - 送信するメッセージの配列
 * @param {number} interval - 送信間隔（秒）
 * @return {Array} 送信結果の配列
 */
function sendMultipleReplies(messages, interval = 5) {
  const results = [];
  
  try {
    messages.forEach((message, index) => {
      // 間隔を空けて送信
      if (index > 0) {
        Utilities.sleep(interval * 1000);
      }
      
      const result = sendChatWorkMessage(message);
      results.push(result);
    });
    
    return results;
    
  } catch (error) {
    console.error('Error in sendMultipleReplies:', error);
    results.push({
      status: 'error',
      message: error.message,
      timestamp: new Date().toISOString()
    });
    return results;
  }
}

/**
 * 自動返信のログを記録
 * @param {string} replyType - 返信タイプ
 * @param {string} message - 送信メッセージ
 * @param {Object} result - 送信結果
 */
function logAutoReply(replyType, message, result) {
  try {
    const logData = {
      timestamp: new Date().toISOString(),
      replyType: replyType,
      message: message,
      status: result.status,
      messageId: result.messageId || null,
      error: result.status === 'error' ? result.message : null
    };
    
    console.log('Auto Reply Log:', JSON.stringify(logData));
    
    // スプレッドシートにログを保存（オプション）
    // saveLogToSpreadsheet(logData);
    
  } catch (error) {
    console.error('Error logging auto reply:', error);
  }
}

/**
 * Webアプリのエントリーポイント（GET）
 * @param {Object} e - リクエストパラメータ
 * @return {ContentService} レスポンス
 */
function doGet(e) {
  try {
    const action = e.parameter.action || 'send';
    const replyType = e.parameter.type || 'business';
    const customMessage = e.parameter.message || null;
    
    let result;
    
    switch (action) {
      case 'send':
        result = sendAutoReply(replyType, customMessage);
        break;
        
      case 'timeBased':
        result = sendTimeBasedReply();
        break;
        
      case 'test':
        result = testConfiguration();
        break;
        
      default:
        result = sendAutoReply(replyType, customMessage);
    }
    
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    console.error('Error in doGet:', error);
    return ContentService
      .createTextOutput(JSON.stringify({
        status: 'error',
        message: error.message,
        timestamp: new Date().toISOString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Webアプリのエントリーポイント（POST）
 * @param {Object} e - リクエストパラメータ
 * @return {ContentService} レスポンス
 */
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action || 'send';
    
    let result;
    
    switch (action) {
      case 'send':
        result = sendAutoReply(data.replyType, data.message);
        break;
        
      case 'multiple':
        result = sendMultipleReplies(data.messages, data.interval);
        break;
        
      default:
        throw new Error('Unknown action');
    }
    
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    console.error('Error in doPost:', error);
    return ContentService
      .createTextOutput(JSON.stringify({
        status: 'error',
        message: error.message,
        timestamp: new Date().toISOString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * 設定をテストする
 * @return {Object} テスト結果
 */
function testConfiguration() {
  try {
    console.log('Testing ChatWork Auto Reply configuration...');
    
    // APIトークンとルームIDの確認
    if (CONFIG.CHATWORK_API_TOKEN === 'YOUR_API_TOKEN') {
      throw new Error('ChatWork APIトークンが設定されていません');
    }
    
    if (CONFIG.ROOM_ID === 'YOUR_ROOM_ID') {
      throw new Error('ルームIDが設定されていません');
    }
    
    // テストメッセージ送信
    const testMessage = '[テスト] 自動返信機能のテストです';
    const result = sendChatWorkMessage(testMessage);
    
    if (result.status === 'success') {
      console.log('Configuration test passed!');
      return {
        status: 'success',
        message: 'Configuration test completed successfully',
        testMessageId: result.messageId
      };
    } else {
      throw new Error(`Test failed: ${result.message}`);
    }
    
  } catch (error) {
    console.error('Configuration test failed:', error);
    return {
      status: 'error',
      message: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * 定期実行用の関数
 * 時間ベースのトリガーで実行される
 */
function scheduledAutoReply() {
  try {
    console.log('Executing scheduled auto reply...');
    
    const result = sendTimeBasedReply();
    
    if (result.status === 'error') {
      // エラー通知（オプション）
      sendErrorNotification(result.message);
    }
    
    return result;
    
  } catch (error) {
    console.error('Error in scheduledAutoReply:', error);
    sendErrorNotification(error.message);
  }
}

/**
 * エラー通知を送信
 * @param {string} errorMessage - エラーメッセージ
 */
function sendErrorNotification(errorMessage) {
  try {
    // メール通知やSlack通知などを実装
    console.error('Auto Reply Error:', errorMessage);
    
    // 例：管理者にメール送信
    // MailApp.sendEmail({
    //   to: 'admin@example.com',
    //   subject: '[ChatWork Auto Reply] Error Notification',
    //   body: `エラーが発生しました: ${errorMessage}`
    // });
    
  } catch (error) {
    console.error('Error sending error notification:', error);
  }
}

