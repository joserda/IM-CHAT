/**
 * 文件上传工具类
 */

// 上传前压缩图片（适用于头像等需要保持较小体积的场景）
export const compressImage = (filePath, options = {}) => {
  return new Promise((resolve, reject) => {
    const defaultOptions = {
      quality: 80, // 压缩质量0-100
      width: 800,  // 最大宽度
      height: 800, // 最大高度
      canvasId: 'compressCanvas' // 用于压缩的canvas ID
    }
    
    const finalOptions = { ...defaultOptions, ...options }
    
    // 获取图片信息
    uni.getImageInfo({
      src: filePath,
      success: (imageInfo) => {
        console.log('原始图片信息:', imageInfo);
        
        // 有些平台可能无法正确获取图片尺寸
        if (!imageInfo.width || !imageInfo.height) {
          console.warn('无法获取图片尺寸信息，跳过压缩直接使用原图');
          resolve(filePath);
          return;
        }
        
        // 计算压缩后的尺寸
        let targetWidth = imageInfo.width
        let targetHeight = imageInfo.height
        
        // 限制最大尺寸
        if (targetWidth > finalOptions.width || targetHeight > finalOptions.height) {
          const ratio = Math.min(
            finalOptions.width / targetWidth, 
            finalOptions.height / targetHeight
          )
          targetWidth = Math.floor(targetWidth * ratio)
          targetHeight = Math.floor(targetHeight * ratio)
        }
        
        console.log('压缩目标尺寸:', { targetWidth, targetHeight });
        
        // 使用canvas压缩
        const ctx = uni.createCanvasContext(finalOptions.canvasId)
        
        // 清空画布
        ctx.clearRect(0, 0, targetWidth, targetHeight);
        
        // 绘制图像
        ctx.drawImage(filePath, 0, 0, targetWidth, targetHeight)
        ctx.draw(false, () => {
          // 使用setTimeout确保canvas已经渲染完成
          setTimeout(() => {
            uni.canvasToTempFilePath({
              canvasId: finalOptions.canvasId,
              x: 0,
              y: 0,
              width: targetWidth,
              height: targetHeight,
              destWidth: targetWidth,
              destHeight: targetHeight,
              quality: finalOptions.quality / 100,
              fileType: 'jpg',
              success: (res) => {
                console.log('图片压缩成功:', res.tempFilePath);
                resolve(res.tempFilePath)
              },
              fail: (err) => {
                console.error('图片压缩失败:', err)
                // 压缩失败则使用原图
                console.log('使用原图:', filePath);
                resolve(filePath)
              }
            })
          }, 500) // 增加超时时间，确保canvas绘制完成
        })
      },
      fail: (err) => {
        console.error('获取图片信息失败:', err)
        // 获取失败则使用原图
        console.log('使用原图:', filePath);
        resolve(filePath)
      }
    })
  })
}

// 校验图片（类型、大小等）
export const validateImage = (file, options = {}) => {
  const defaultOptions = {
    maxSize: 5 * 1024 * 1024,  // 默认最大5MB
    allowedTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    checkSize: true,
    checkType: true
  }
  
  const finalOptions = { ...defaultOptions, ...options }
  
  return new Promise((resolve, reject) => {
    // 检查文件对象是否有效
    if (!file) {
      reject(new Error('文件不能为空'))
      return
    }
    
    // 校验文件大小
    if (finalOptions.checkSize && file.size > finalOptions.maxSize) {
      reject(new Error(`文件大小不能超过${Math.floor(finalOptions.maxSize / 1024 / 1024)}MB`))
      return
    }
    
    // 校验文件类型
    if (finalOptions.checkType) {
      const fileName = file.name || ''
      const fileExtension = fileName.split('.').pop().toLowerCase()
      
      if (!finalOptions.allowedTypes.includes(fileExtension)) {
        reject(new Error(`只支持${finalOptions.allowedTypes.join('、')}格式的图片`))
        return
      }
    }
    
    // 通过校验
    resolve(file)
  })
}

// 选择图片并处理（结合了选择、校验、压缩等步骤）
export const chooseAndProcessImage = async (options = {}) => {
  const defaultOptions = {
    count: 1,
    sizeType: ['compressed', 'original'], // 添加original选项，确保可以获取原图
    sourceType: ['album', 'camera'],
    compress: true,
    validate: true,
    maxSize: 5 * 1024 * 1024,
    allowedTypes: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    compressOptions: {
      quality: 80,
      width: 800,
      height: 800
    },
    // 是否在压缩失败时跳过压缩
    skipCompressOnError: true
  }
  
  const finalOptions = { ...defaultOptions, ...options }
  
  try {
    console.log('开始选择图片...');
    // 1. 选择图片
    const result = await new Promise((resolve, reject) => {
      uni.chooseImage({
        count: finalOptions.count,
        sizeType: finalOptions.sizeType,
        sourceType: finalOptions.sourceType,
        success: res => {
          console.log('选择图片成功:', res);
          resolve(res);
        },
        fail: err => {
          console.error('选择图片失败:', err);
          reject(err);
        }
      });
    });
    
    if (!result || !result.tempFilePaths || result.tempFilePaths.length === 0) {
      console.error('选择图片失败: 没有获取到图片路径');
      throw new Error('没有获取到图片，请重试');
    }
    
    // 取第一张图片
    const imagePath = result.tempFilePaths[0];
    const imageFile = result.tempFiles && result.tempFiles[0];
    
    console.log('已选择图片:', { 
      path: imagePath, 
      size: imageFile ? imageFile.size : '未知',
      type: imageFile ? imageFile.type : '未知' 
    });
    
    // 由于APP环境中，需要转换文件对象，创建File对象
    const file = await convertUniFileToWebFile(imagePath, imageFile);
    
    // 在APP中不必再压缩，uni-app会自动处理
    return file;
  } catch (error) {
    console.error('选择和处理图片失败:', error);
    throw error;
  }
}

// 将uni-app中的文件转换为标准Web File对象
export const convertUniFileToWebFile = async (filePath, fileInfo = null) => {
  // 检查当前环境
  // #ifdef APP-PLUS
  // APP环境下，直接返回一个包含path属性的对象，用于后续上传
  return {
    path: filePath,
    name: fileInfo?.name || getFileNameFromPath(filePath),
    size: fileInfo?.size || 0,
    type: fileInfo?.type || getMimeTypeFromPath(filePath),
    // 用于在上传时使用uni.uploadFile替代fetch/xhr上传
    _isUniAppFile: true
  };
  // #endif
  
  // #ifndef APP-PLUS
  // 非APP环境（如H5），尝试获取File对象
  if (fileInfo && fileInfo instanceof File) {
    return fileInfo;
  }
  
  // 如果不是File对象，尝试从路径获取文件内容
  try {
    const response = await fetch(filePath);
    const blob = await response.blob();
    const fileName = fileInfo?.name || getFileNameFromPath(filePath);
    const fileType = fileInfo?.type || getMimeTypeFromPath(filePath);
    
    return new File([blob], fileName, { type: fileType });
  } catch (error) {
    console.error('转换文件失败:', error);
    // 返回一个包含基本信息的对象
    return {
      path: filePath,
      name: fileInfo?.name || getFileNameFromPath(filePath),
      size: fileInfo?.size || 0,
      type: fileInfo?.type || getMimeTypeFromPath(filePath)
    };
  }
  // #endif
}

// 从路径获取文件名
export const getFileNameFromPath = (path) => {
  if (!path) return 'unknown_file';
  return path.split('/').pop() || 'unknown_file';
}

// 从路径获取MIME类型
export const getMimeTypeFromPath = (path) => {
  if (!path) return 'application/octet-stream';
  
  const extension = path.split('.').pop()?.toLowerCase();
  
  const mimeTypes = {
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'gif': 'image/gif',
    'webp': 'image/webp',
    'pdf': 'application/pdf',
    'doc': 'application/msword',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'xls': 'application/vnd.ms-excel',
    'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'ppt': 'application/vnd.ms-powerpoint',
    'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'mp3': 'audio/mpeg',
    'mp4': 'video/mp4',
    'txt': 'text/plain'
  };
  
  return mimeTypes[extension] || 'application/octet-stream';
} 