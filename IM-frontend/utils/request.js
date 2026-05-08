import { useUserStore } from '@/pinia/user'

// 配置基础URL
const BASE_URL = 'http://192.168.249.144:8080/api' // 后端API地址
// const BASE_URL = 'http://localhost:8080/api'
export const baseUrl = BASE_URL; // 导出供上传文件等使用

// 记录最后登录时间
let lastLoginTime = 0;
let isFirstRequest = true;

/**
 * 处理大整数ID，确保精度不丢失
 * @param {number|string} id - 需要处理的ID
 * @returns {string} - 处理后的精确ID字符串
 */
export const formatPreciseId = (id) => {
  // 如果已经是字符串且不是科学计数法，直接返回
  if (typeof id === 'string' && !id.includes('e')) {
    return id;
  }
  
  // 使用JSON.stringify可以保留JavaScript数值的完整精度
  // 然后移除引号得到纯数字字符串
  return JSON.stringify(id).replace(/^"|"$/g, '');
};

/**
 * 检查请求数据中的ID字段并确保精度
 * @param {Object} data - 请求数据
 * @returns {Object} - 处理后的数据
 */
export const ensurePreciseIds = (data) => {
  if (!data || typeof data !== 'object') {
    return data;
  }
  
  const idFields = ['id', 'userId', 'targetUserId', 'friendId', 'requestId', 'groupId'];
  let processedData = { ...data };
  
  for (const field of idFields) {
    if (processedData[field] !== undefined) {
      const originalValue = processedData[field];
      
      // 检测是否是大数值且是否会有精度丢失
      if (typeof originalValue === 'number' && 
          String(originalValue) !== String(Number(originalValue))) {
        console.warn(`ID精度问题: ${field}=${originalValue}, 转换为字符串后=${String(originalValue)}`);
        processedData[field] = formatPreciseId(originalValue);
        console.log(`已修正字段 ${field} 值为: ${processedData[field]}`);
      }
      // 即使是字符串，也确保格式正确（处理科学计数法）
      else if (typeof originalValue === 'string' && originalValue.includes('e')) {
        processedData[field] = formatPreciseId(Number(originalValue));
        console.log(`已将科学计数法转换为精确字符串: ${field}=${processedData[field]}`);
      }
    }
  }
  
  return processedData;
}

/**
 * 处理响应数据中的大整数ID，确保精度不丢失
 * @param {Object|Array} data - 响应数据
 * @returns {Object|Array} - 处理后的数据
 */
export const processPreciseIdsInResponse = (data) => {
  if (!data) return data;
  
  // 处理数组
  if (Array.isArray(data)) {
    return data.map(item => processPreciseIdsInResponse(item));
  }
  
  // 处理对象
  if (typeof data === 'object') {
    const result = { ...data };
    const idFields = ['id', 'userId', 'userId1', 'userId2', 'targetUserId', 'friendId', 'requestId', 'groupId', 'senderId', 'receiverId'];
    
    for (const field of idFields) {
      if (result[field] !== undefined) {
        const originalValue = result[field];
        
        // 检测是否是大数值且是否会有精度丢失
        if (typeof originalValue === 'number' && 
            String(originalValue) !== String(Number(originalValue))) {
          console.warn(`响应数据ID精度问题: ${field}=${originalValue}, 转换为字符串后=${String(originalValue)}`);
          result[field] = formatPreciseId(originalValue);
          console.log(`已修正响应字段 ${field} 值为: ${result[field]}`);
        }
      }
    }
    
    // 递归处理嵌套对象
    for (const key in result) {
      if (result[key] && typeof result[key] === 'object') {
        result[key] = processPreciseIdsInResponse(result[key]);
      }
    }
    
    return result;
  }
  
  return data;
};

// 请求函数
const request = (options) => {
  return new Promise((resolve, reject) => {
    // 动态获取userStore
    const userStore = useUserStore()
    
    // 获取当前时间
    const now = Date.now();
    
    // 对于登录请求，记录时间
    if (options.url && options.url.includes('/auth/login')) {
      lastLoginTime = now;
      isFirstRequest = true;
      console.log('记录登录时间:', new Date(lastLoginTime).toLocaleTimeString());
    }
    
    // 处理刚登录后的首次请求延迟
    const executeRequest = () => {
      // 请求前处理
      const header = {
        'Content-Type': options.header?.['Content-Type'] || options.header?.['content-type'] || 'application/json'
      }
      
      // 添加token认证头，适配后端SaToken配置
      if (userStore.token) {
        // 后端SaToken配置中token-name为Authorization，直接使用纯token
        // 对于特殊的上传请求，确保不带Bearer前缀
        if (options.isUpload) {
          // 去掉可能已有的Bearer前缀
          let tokenValue = userStore.token
          if (tokenValue.startsWith('Bearer ')) {
            tokenValue = tokenValue.substring(7).trim()
          }
          header.Authorization = tokenValue
        } else {
          header.Authorization = userStore.token
        }
      } else {
        console.log('请求未携带token，用户可能未登录')
      }
      
      // 检查和处理请求数据中的大整数ID
      let processedData = options.data
      if (processedData && typeof processedData === 'object') {
        // 处理可能包含的大整数ID字段
        const idFields = ['id', 'userId', 'targetUserId', 'friendId', 'requestId']
        for (const field of idFields) {
          if (processedData[field] !== undefined) {
            const originalValue = processedData[field]
            // 检测是否是大数值且是否会有精度丢失
            if (typeof originalValue === 'number' && String(originalValue) !== String(Number(originalValue))) {
              console.warn(`检测到可能的ID精度问题: ${field}=${originalValue}, String=${String(originalValue)}`)
              // 使用JSON.stringify保留精度
              const preciseValue = JSON.stringify(originalValue).replace(/^"|"$/g, '')
              processedData = {
                ...processedData,
                [field]: preciseValue
              }
              console.log(`已处理${field}为精确字符串: ${preciseValue}`)
            }
          }
        }
      }
      
      // 打印请求信息，便于调试
      console.log('请求信息:', {
        url: BASE_URL + options.url,
        method: options.method || 'GET',
        data: processedData,
      })
      console.log('请求头:', JSON.stringify(header))
      
      uni.request({
        url: BASE_URL + options.url,
        method: options.method || 'GET',
        data: processedData,
        header,
        success: (res) => {
          // 打印响应数据，便于调试
          console.log('响应状态码:', res.statusCode)
          console.log('响应头:', JSON.stringify(res.header || {}))
          console.log('响应数据:', res.data)
          
          // 处理HTTP状态码
          if (res.statusCode === 401) {
            console.log('收到401未授权响应，处理登录过期情况', options.url)
            console.log('401错误详细信息:', res.data)
            
            // 对于获取用户信息的API，特殊处理
            if (options.url === '/users/current' || options.isUserInfo) {
              console.log('获取用户信息时遇到401，返回错误但不清除登录状态和跳转')
              reject({ code: 401, message: '获取用户信息失败', details: res.data })
              return
            }
            
            // 其他API调用遇到401，清除用户状态并跳转登录页
            handleUnauthorized()
            reject({ code: 401, message: '登录已过期，请重新登录', details: res.data })
            return
          }

          if (res.statusCode !== 200) {
            console.log(`收到错误状态码: ${res.statusCode}`, res.data)
            uni.showToast({
              title: '服务器错误，请稍后重试',
              icon: 'none'
            })
            reject({ ...res.data, statusCode: res.statusCode })
            return
          }
          
          // 请求成功但业务状态不成功
          if (res.data.code !== undefined && res.data.code !== 200) {
            console.log(`业务状态码不为200: ${res.data.code}`, res.data)
            // Token过期处理
            if (res.data.code === 401) {
              handleUnauthorized()
            } else {
              uni.showToast({
                title: res.data.msg || res.data.message || '请求失败',
                icon: 'none'
              })
            }
            reject(res.data)
            return
          }
          
          // 请求成功
          // 如果响应采用API包装格式（有code和data字段）
          if (res.data.code !== undefined) {
            console.log('请求成功，返回数据', res.data.data)
            
            // 处理响应数据中的大整数ID
            const processedData = processPreciseIdsInResponse(res.data.data);
            
            // 登录响应特别处理，确保用户ID精度不丢失
            if (options.url && options.url.includes('/auth/login') && processedData && processedData.user && processedData.user.id) {
              console.log('登录响应用户ID处理:', {
                原始ID: res.data.data.user.id,
                处理后ID: processedData.user.id
              });
            }
            
            resolve(processedData);
          } else {
            // 直接返回数据（没有包装的情况）
            console.log('请求成功，返回数据', res.data)
            
            // 处理响应数据中的大整数ID
            const processedData = processPreciseIdsInResponse(res.data);
            
            resolve(processedData);
          }
        },
        fail: (err) => {
          console.error('请求失败', err)
          
          // 处理CORS错误
          if (err.errMsg && (err.errMsg.includes('fail') || err.errMsg.includes('abort'))) {
            console.error('可能是CORS错误或网络问题:', err.errMsg)
            
            uni.showToast({
              title: '网络请求失败，请检查网络连接或联系管理员',
              icon: 'none',
              duration: 3000
            })
          } else {
            uni.showToast({
              title: '网络错误，请检查网络连接',
              icon: 'none'
            })
          }
          
          // 如果是登录请求失败，提供更详细的反馈
          if (options.url && options.url.includes('/auth/login')) {
            console.error('登录请求失败，详细信息:', err)
          }
          
          reject(err)
        }
      })
    }
    
    // 判断是否需要延迟执行
    const timeSinceLogin = now - lastLoginTime;
    
    // 登录后首次请求延迟较小
    if (isFirstRequest && 
        options.url && 
        !options.url.includes('/auth/login') && 
        timeSinceLogin < 2000) {
        
      // 后端已优化token处理，可以缩短延迟时间
      const delayTime = 500; 
      console.log(`登录后首次请求，添加${delayTime}ms延迟确保token生效...`);
      isFirstRequest = false; // 标记为非首次请求
      
      setTimeout(() => {
        console.log('延迟结束，开始执行请求...');
        executeRequest();
      }, delayTime);
    } else {
      // 非延迟情况，直接执行
      executeRequest();
    }
  })
}

// 处理未授权（401）响应的通用函数
const handleUnauthorized = () => {
  try {
    // 尝试导入并获取userStore
    const userStore = useUserStore()
    
    // 如果有token，才执行清除操作（防止连续多次调用）
    if (userStore.token) {
      console.log('清除用户登录状态')
      userStore.clearUserInfo()
      
      uni.showToast({
        title: '登录已过期，请重新登录',
        icon: 'none',
        duration: 2000
      })
      
      // 跳转到登录页
      setTimeout(() => {
        uni.reLaunch({
          url: '/pages/login/login'
        })
      }, 2000)
    }
  } catch (e) {
    console.error('处理未授权状态时出错:', e)
    
    // 如果无法获取userStore，至少清除本地存储的token
    uni.removeStorageSync('token')
    
    uni.showToast({
      title: '登录已过期，请重新登录',
      icon: 'none'
    })
    
    // 跳转到登录页
    setTimeout(() => {
      uni.reLaunch({
        url: '/pages/login/login'
      })
    }, 1500)
  }
}

export default request